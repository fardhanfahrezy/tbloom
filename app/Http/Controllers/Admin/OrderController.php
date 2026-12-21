<?php

namespace App\Http\Controllers\Admin;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderStatusHistory;
use App\Models\StoreSetting;
use App\Services\OrderLifecycleService;
use App\Services\OrderPricingService;
use App\Services\ShippingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    public function __construct(
        private OrderPricingService $pricingService,
        private ShippingService $shippingService,
        private OrderLifecycleService $lifecycleService,
    ) {}

    public function index(Request $request): Response
    {
        $selectedStatus = $request->string('status')->trim()->toString();
        $search = $request->string('search')->trim()->toString();
        $requiredDate = $request->string('date')->trim()->toString();

        $orders = Order::query()
            ->with(['user:id,name,phone', 'cake:id,name'])
            ->when($selectedStatus !== '', function ($query) use ($selectedStatus): void {
                $query->where('order_status', $selectedStatus);
            })
            ->when($requiredDate !== '', function ($query) use ($requiredDate): void {
                $query->whereDate('required_date', $requiredDate);
            })
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('order_number', 'ilike', "%{$search}%")
                        ->orWhereHas('user', function ($uq) use ($search): void {
                            $uq->where('name', 'ilike', "%{$search}%")
                                ->orWhere('phone', 'ilike', "%{$search}%");
                        })
                        ->orWhereHas('cake', fn ($cq) => $cq->where('name', 'ilike', "%{$search}%"));
                });
            })
            ->latest('id')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (Order $order): array => [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'customer_name' => $order->user->name,
                'customer_phone' => $order->user->phone,
                'cake_name' => $order->cake->name,
                'required_date' => $order->required_date->format('d M Y'),
                'delivery_time' => $order->delivery_time,
                'fulfillment_method' => $order->fulfillment_method->value,
                'fulfillment_label' => $order->fulfillment_method->label(),
                'payment_method_label' => $order->payment_method->label(),
                'payment_status' => $order->payment_status->value,
                'payment_status_label' => $order->payment_status->label(),
                'order_status' => $order->order_status->value,
                'order_status_label' => $order->order_status->label($order->fulfillment_method->value),
                'total_price' => $order->total_price,
                'created_at' => $order->created_at?->timezone('Asia/Jakarta')->format('d M Y H:i') ?? '',
            ]);

        return Inertia::render('admin/orders/index', [
            'orders' => $orders,
            'selectedStatus' => $selectedStatus,
            'filters' => [
                'status' => $selectedStatus,
                'search' => $search,
                'date' => $requiredDate,
            ],
            'statusOptions' => OrderStatus::options(),
            'feeConfig' => $this->pricingService->feeConfig(),
            'storeLocation' => $this->shippingService->storeLocation(),
            'shippingConfig' => $this->shippingService->tariffConfig(),
        ]);
    }

    public function show(Order $order): Response
    {
        $order->load([
            'user:id,name,email,phone',
            'cake:id,name,slug,image',
            'size:id,name',
            'flavor:id,name',
            'filling:id,name',
            'decorations' => fn ($query) => $query->orderBy('sort_order')->orderBy('decorations.id'),
            'payment',
            'statusHistories.changedBy:id,name',
        ]);

        return Inertia::render('admin/orders/show', [
            'order' => [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'order_date' => $order->order_date->format('d M Y'),
                'required_date' => $order->required_date->format('d M Y'),
                'delivery_time' => $order->delivery_time,
                'fulfillment_method' => $order->fulfillment_method->value,
                'fulfillment_label' => $order->fulfillment_method->label(),
                'delivery_address' => $order->delivery_address,
                'delivery_latitude' => $order->delivery_latitude,
                'delivery_longitude' => $order->delivery_longitude,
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
                'customer' => [
                    'name' => $order->user->name,
                    'email' => $order->user->email,
                    'phone' => $order->user->phone,
                ],
                'cake_name' => $order->cake->name,
                'size_name' => $order->size?->name,
                'flavor_name' => $order->flavor?->name,
                'filling_name' => $order->filling?->name,
                'decorations' => $order->decorations->map(fn ($d): array => [
                    'id' => $d->id,
                    'name' => (string) ($d->getRelation('pivot')->getAttribute('name_snapshot') ?? $d->name),
                    'price_snapshot' => (int) ($d->getRelation('pivot')->getAttribute('price_snapshot') ?? 0),
                ])->values(),
                'payment_type' => $order->payment?->payment_type,
                'histories' => $order->statusHistories->map(fn (OrderStatusHistory $history): array => [
                    'id' => $history->id,
                    'to_status_label' => OrderStatus::tryFrom($history->to_status)?->label($order->fulfillment_method->value) ?? $history->to_status,
                    'notes' => $history->notes,
                    'changed_by' => $history->changedBy->name ?? 'Sistem',
                    'created_at' => $history->created_at?->timezone('Asia/Jakarta')->format('d M Y H:i') ?? '',
                ])->values(),
            ],
            'statusOptions' => OrderStatus::options($order->fulfillment_method->value),
            'storeLocation' => $this->shippingService->storeLocation(),
        ]);
    }

    public function updateStatus(Request $request, Order $order): RedirectResponse
    {
        $validated = $request->validate([
            'order_status' => ['required', Rule::enum(OrderStatus::class)],
            'mark_paid' => ['sometimes', 'boolean'],
            'notes' => ['nullable', 'string', 'max:500'],
        ], [
            'order_status.required' => 'Status pesanan wajib dipilih.',
        ]);

        $newStatus = OrderStatus::from($validated['order_status']);
        $markPaid = (bool) ($validated['mark_paid'] ?? false);

        $this->lifecycleService->transitionByAdmin(
            $order,
            $request->user(),
            $newStatus,
            $markPaid,
            $validated['notes'] ?? null,
        );

        return back()->with('success', 'Status pesanan berhasil diperbarui.');
    }

    public function syncPayment(Order $order): RedirectResponse
    {
        $order->loadMissing('payment');

        $status = $this->lifecycleService->syncMidtransStatus($order);

        if ($status === 'settlement' || $status === 'capture') {
            return back()->with('success', 'Pembayaran Midtrans berhasil disinkronkan sebagai Lunas.');
        }

        if ($status === null) {
            return back()->with('info', 'Belum dapat mengambil pembaruan status dari Midtrans. Pastikan kunci Midtrans aktif.');
        }

        return back()->with('info', 'Status pembayaran Midtrans terkini: '.$order->fresh()->payment_status->label().'.');
    }

    public function updatePaymentFee(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'midtrans_fee_type' => ['required', Rule::in(['fixed', 'percent'])],
            'midtrans_fee_value' => ['required', 'numeric', 'min:0', 'max:1000000'],
        ], [
            'midtrans_fee_value.required' => 'Nilai biaya layanan wajib diisi.',
        ]);

        if ($validated['midtrans_fee_type'] === 'percent' && (float) $validated['midtrans_fee_value'] > 100) {
            return back()->withErrors([
                'midtrans_fee_value' => 'Persentase biaya layanan maksimal 100%.',
            ]);
        }

        StoreSetting::setValues([
            'midtrans_fee_type' => $validated['midtrans_fee_type'],
            'midtrans_fee_value' => (string) $validated['midtrans_fee_value'],
        ]);

        return back()->with('success', 'Pengaturan biaya layanan Midtrans berhasil disimpan.');
    }

    public function updateShippingSettings(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'store_address' => ['required', 'string', 'max:500'],
            'store_latitude' => ['required', 'numeric', 'between:-90,90'],
            'store_longitude' => ['required', 'numeric', 'between:-180,180'],
            'shipping_base_fee' => ['required', 'integer', 'min:0', 'max:10000000'],
            'shipping_base_distance_km' => ['required', 'numeric', 'min:0', 'max:100'],
            'shipping_rate_per_km' => ['required', 'integer', 'min:0', 'max:1000000'],
            'shipping_max_distance_km' => ['required', 'numeric', 'min:0', 'max:500'],
        ]);

        StoreSetting::setValues([
            'store_address' => $validated['store_address'],
            'store_latitude' => (string) $validated['store_latitude'],
            'store_longitude' => (string) $validated['store_longitude'],
            'shipping_base_fee' => (string) $validated['shipping_base_fee'],
            'shipping_base_distance_km' => (string) $validated['shipping_base_distance_km'],
            'shipping_rate_per_km' => (string) $validated['shipping_rate_per_km'],
            'shipping_max_distance_km' => (string) $validated['shipping_max_distance_km'],
        ]);

        return back()->with('success', 'Pengaturan lokasi toko & tarif ongkos kirim berhasil disimpan.');
    }
}
