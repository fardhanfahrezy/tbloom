<?php

namespace App\Http\Controllers;

use App\Enums\FulfillmentMethod;
use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Http\Requests\StoreOrderRequest;
use App\Models\Cake;
use App\Models\Order;
use App\Models\OrderStatusHistory;
use App\Models\PickupDeliveryTimeSlot;
use App\Services\CapacityService;
use App\Services\ImageUploadService;
use App\Services\MidtransPaymentService;
use App\Services\OrderLifecycleService;
use App\Services\OrderPricingService;
use App\Services\OrderQuoteService;
use App\Services\ShippingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    public function __construct(
        private CapacityService $capacityService,
        private OrderPricingService $pricingService,
        private MidtransPaymentService $midtransService,
        private ImageUploadService $imageUploadService,
        private ShippingService $shippingService,
        private OrderQuoteService $quoteService,
        private OrderLifecycleService $lifecycleService,
    ) {}

    public function index(Request $request): Response
    {
        $orders = Order::query()
            ->with(['cake:id,name,slug,image', 'size:id,name', 'flavor:id,name', 'filling:id,name'])
            ->where('user_id', $request->user()->id)
            ->latest('id')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (Order $order): array => [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'required_date' => $order->required_date->format('d M Y'),
                'delivery_time' => $order->delivery_time,
                'fulfillment_method' => $order->fulfillment_method->value,
                'fulfillment_label' => $order->fulfillment_method->label(),
                'payment_method' => $order->payment_method->value,
                'payment_method_label' => $order->payment_method->label(),
                'payment_status' => $order->payment_status->value,
                'payment_status_label' => $order->payment_status->label(),
                'order_status' => $order->order_status->value,
                'order_status_label' => $order->order_status->label($order->fulfillment_method->value),
                'total_price' => $order->total_price,
                'cake' => [
                    'name' => $order->cake->name,
                    'slug' => $order->cake->slug,
                    'image_url' => $order->cake->image_url,
                ],
                'created_at' => $order->created_at?->timezone('Asia/Jakarta')->format('d M Y H:i') ?? '',
            ]);

        return Inertia::render('orders/index', [
            'orders' => $orders,
        ]);
    }

    public function create(Request $request, Cake $cake): Response
    {
        $cake->load([
            'category:id,name,slug,is_active',
            'sizes' => fn ($query) => $query->where('is_active', true)->orderBy('name'),
            'flavors' => fn ($query) => $query->where('is_active', true)->orderBy('name'),
            'fillings' => fn ($query) => $query->where('is_active', true)->orderBy('name'),
            'decorations' => fn ($query) => $query->where('is_active', true)->orderBy('sort_order')->orderBy('id'),
        ]);

        abort_unless($cake->is_active && ($cake->category->is_active ?? false), 404);

        $rawDecorationIds = $request->input('decoration_ids', []);
        $requestedDecorationIds = is_array($rawDecorationIds)
            ? array_values(array_unique(array_filter(array_map('intval', $rawDecorationIds), fn (int $id): bool => $id > 0)))
            : [];
        $validDecorationIds = $cake->decorations
            ->whereIn('id', $requestedDecorationIds)
            ->pluck('id')
            ->values()
            ->all();

        $earliestDate = $this->capacityService->earliestValidDate($cake);
        $timeSlots = PickupDeliveryTimeSlot::query()
            ->where('is_active', true)
            ->orderBy('start_time')
            ->get(['id', 'label']);

        return Inertia::render('orders/create', [
            'cake' => [
                'id' => $cake->id,
                'name' => $cake->name,
                'slug' => $cake->slug,
                'image_url' => $cake->image_url,
                'base_price' => $cake->base_price,
                'allow_image_upload' => $cake->allow_image_upload,
                'production_days' => $cake->production_days,
                'minimum_order_days' => $cake->minimum_order_days,
                'sizes' => $cake->sizes->map(fn ($s): array => [
                    'id' => $s->id,
                    'name' => $s->name,
                    'additional_price' => Cake::resolveOptionPrice($s),
                ])->values(),
                'flavors' => $cake->flavors->map(fn ($f): array => [
                    'id' => $f->id,
                    'name' => $f->name,
                    'additional_price' => Cake::resolveOptionPrice($f),
                ])->values(),
                'fillings' => $cake->fillings->map(fn ($fl): array => [
                    'id' => $fl->id,
                    'name' => $fl->name,
                    'additional_price' => Cake::resolveOptionPrice($fl),
                ])->values(),
                'decorations' => $cake->decorations->map(fn ($d): array => [
                    'id' => $d->id,
                    'name' => $d->name,
                    'slug' => $d->slug,
                    'input_type' => $d->input_type,
                    'additional_price' => Cake::resolveOptionPrice($d),
                ])->values(),
            ],
            'initialSelection' => [
                'size_id' => $request->integer('size_id') ?: ($cake->sizes->first()->id ?? null),
                'flavor_id' => $request->integer('flavor_id') ?: ($cake->flavors->first()->id ?? null),
                'filling_id' => $request->integer('filling_id') ?: ($cake->fillings->first()->id ?? null),
                'decoration_ids' => $validDecorationIds,
            ],
            'timeSlots' => $timeSlots,
            'earliestDate' => $earliestDate->format('Y-m-d'),
            'earliestDateLabel' => $earliestDate->format('d M Y'),
            'unavailableDates' => $this->capacityService->unavailableDatesInRange($earliestDate),
            'feeConfig' => $this->pricingService->feeConfig(),
            'storeLocation' => $this->shippingService->storeLocation(),
            'shippingConfig' => $this->shippingService->tariffConfig(),
            'customer' => [
                'name' => $request->user()->name,
                'phone' => $request->user()->phone,
            ],
        ]);
    }

    public function preview(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'cake_id' => ['required', 'integer', 'exists:cakes,id'],
            'required_date' => ['nullable', 'date_format:Y-m-d'],
            'size_id' => ['nullable', 'integer'],
            'flavor_id' => ['nullable', 'integer'],
            'filling_id' => ['nullable', 'integer'],
            'decoration_ids' => ['nullable', 'array'],
            'decoration_ids.*' => ['integer'],
            'fulfillment_method' => ['nullable', Rule::enum(FulfillmentMethod::class)],
            'delivery_latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'delivery_longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'payment_method' => ['nullable', Rule::enum(PaymentMethod::class)],
        ]);

        /** @var Cake $cake */
        $cake = Cake::query()->findOrFail($validated['cake_id']);

        return response()->json($this->quoteService->quotePreview($cake, $validated));
    }

    public function store(StoreOrderRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        /** @var Cake $cake */
        $cake = Cake::query()->findOrFail($validated['cake_id']);
        $fulfillmentMethod = FulfillmentMethod::from($validated['fulfillment_method']);
        $shipping = $this->quoteService->resolveShippingForCheckout($fulfillmentMethod, $validated);

        $uploadedImagePath = $request->hasFile('uploaded_image') && $cake->allow_image_upload
            ? $this->imageUploadService->storeAsWebp($request->file('uploaded_image'), 'orders')
            : null;

        $created = $this->lifecycleService->place(
            $request->user(),
            $cake,
            $validated,
            $uploadedImagePath,
            $shipping,
        );

        return to_route('orders.show', $created['order'])
            ->with('success', 'Pesanan berhasil dibuat! Silakan periksa detail pesanan dan pembayaran Anda.');
    }

    public function show(Request $request, Order $order): Response
    {
        abort_unless($order->user_id === $request->user()->id, 403);

        if ($order->payment_method === PaymentMethod::Midtrans && $order->payment_status !== PaymentStatus::Paid) {
            $this->lifecycleService->syncMidtransStatus($order);
            $order->refresh();
        }

        $order->load([
            'cake:id,name,slug,image',
            'size:id,name',
            'flavor:id,name',
            'filling:id,name',
            'decorations' => fn ($query) => $query->orderBy('sort_order')->orderBy('decorations.id'),
            'payment',
            'statusHistories.changedBy:id,name',
        ]);

        return Inertia::render('orders/show', [
            'order' => [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'order_date' => $order->order_date->format('d M Y'),
                'required_date' => $order->required_date->format('d M Y'),
                'delivery_time' => $order->delivery_time,
                'fulfillment_method' => $order->fulfillment_method->value,
                'fulfillment_label' => $order->fulfillment_method->label(),
                'delivery_address' => $order->delivery_address,
                'delivery_distance_km' => $order->delivery_distance_km,
                'recipient_name' => $order->recipient_name,
                'recipient_age' => $order->recipient_age,
                'cake_message' => $order->cake_message,
                'special_notes' => $order->special_notes,
                'uploaded_image_url' => $order->uploaded_image_url,
                'payment_method' => $order->payment_method->value,
                'payment_method_label' => $order->payment_method->label(),
                'payment_status' => $order->payment_status->value,
                'payment_status_label' => $order->payment_status->label(),
                'order_status' => $order->order_status->value,
                'order_status_label' => $order->order_status->label($order->fulfillment_method->value),
                'base_price_snapshot' => $order->base_price_snapshot,
                'size_price_snapshot' => $order->size_price_snapshot,
                'flavor_price_snapshot' => $order->flavor_price_snapshot,
                'filling_price_snapshot' => $order->filling_price_snapshot,
                'decoration_price_snapshot' => $order->decoration_price_snapshot,
                'delivery_fee' => $order->delivery_fee,
                'payment_fee' => $order->payment_fee,
                'total_price' => $order->total_price,
                'cake' => [
                    'name' => $order->cake->name,
                    'slug' => $order->cake->slug,
                    'image_url' => $order->cake->image_url,
                ],
                'size_name' => $order->size?->name,
                'flavor_name' => $order->flavor?->name,
                'filling_name' => $order->filling?->name,
                'decorations' => $order->decorations->map(fn ($d): array => [
                    'id' => $d->id,
                    'name' => (string) ($d->getRelation('pivot')->getAttribute('name_snapshot') ?? $d->name),
                    'price_snapshot' => (int) ($d->getRelation('pivot')->getAttribute('price_snapshot') ?? 0),
                ])->values(),
                'snap_token' => $order->payment?->snap_token,
                'histories' => $order->statusHistories->map(fn (OrderStatusHistory $history): array => [
                    'id' => $history->id,
                    'to_status' => $history->to_status,
                    'to_status_label' => OrderStatus::tryFrom($history->to_status)?->label($order->fulfillment_method->value) ?? $history->to_status,
                    'notes' => $history->notes,
                    'changed_by' => $history->changedBy->name ?? 'Sistem',
                    'created_at' => $history->created_at?->timezone('Asia/Jakarta')->format('d M Y H:i') ?? '',
                ])->values(),
            ],
            'midtrans' => [
                'clientKey' => config('services.midtrans.client_key'),
                'snapScriptUrl' => $this->midtransService->snapScriptUrl(),
            ],
        ]);
    }

    public function syncPayment(Request $request, Order $order): RedirectResponse
    {
        abort_unless($order->user_id === $request->user()->id, 403);

        $status = $this->lifecycleService->syncMidtransStatus($order);

        if ($status === 'settlement' || $status === 'capture') {
            return back()->with('success', 'Pembayaran berhasil diverifikasi! Pesanan Anda kini sedang diproses.');
        }

        return back()->with('info', 'Status pembayaran saat ini: '.$order->fresh()->payment_status->label());
    }
}
