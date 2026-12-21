<?php

namespace App\Services;

use App\Enums\FulfillmentMethod;
use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Events\OrderCancelled;
use App\Events\OrderCompleted;
use App\Events\OrderCreated;
use App\Events\OrderStatusChanged;
use App\Events\PaymentFailed;
use App\Events\PaymentSucceeded;
use App\Models\Cake;
use App\Models\Order;
use App\Models\OrderStatusHistory;
use App\Models\Payment;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class OrderLifecycleService
{
    public function __construct(
        private CapacityService $capacityService,
        private OrderPricingService $pricingService,
        private MidtransPaymentService $midtransService,
    ) {}

    /**
     * Place a new catalog order atomically (capacity lock, pricing snapshot, payment record, history, Snap, event).
     *
     * @param  array<string, mixed>  $validated
     * @param  array{delivery_fee: int, distance_km: float|null, latitude: float|null, longitude: float|null}  $shipping
     * @return array{order: Order, payment: Payment}
     */
    public function place(
        User $user,
        Cake $cake,
        array $validated,
        ?string $uploadedImagePath,
        array $shipping,
    ): array {
        $requiredDate = $this->capacityService->parseDate((string) $validated['required_date']);
        $paymentMethod = PaymentMethod::from((string) $validated['payment_method']);
        $fulfillmentMethod = FulfillmentMethod::from((string) $validated['fulfillment_method']);

        /** @var array{order: Order, payment: Payment} $created */
        $created = DB::transaction(function () use (
            $user,
            $validated,
            $cake,
            $requiredDate,
            $paymentMethod,
            $fulfillmentMethod,
            $uploadedImagePath,
            $shipping,
        ): array {
            $this->capacityService->reserve($requiredDate);

            $decorationIds = is_array($validated['decoration_ids'] ?? null)
                ? array_values(array_unique(array_map('intval', $validated['decoration_ids'])))
                : [];
            $selectedDecorations = $this->pricingService->resolveDecorations($cake, $decorationIds);

            $pricing = $this->pricingService->calculate(
                $cake,
                isset($validated['size_id']) ? (int) $validated['size_id'] : null,
                isset($validated['flavor_id']) ? (int) $validated['flavor_id'] : null,
                isset($validated['filling_id']) ? (int) $validated['filling_id'] : null,
                $paymentMethod,
                $shipping['delivery_fee'],
                $decorationIds,
            );

            $initialOrderStatus = $paymentMethod === PaymentMethod::Midtrans
                ? OrderStatus::AwaitingPayment
                : OrderStatus::Pending;

            $initialPaymentStatus = $paymentMethod === PaymentMethod::Midtrans
                ? PaymentStatus::Pending
                : PaymentStatus::Unpaid;

            $order = Order::query()->create([
                'order_number' => $this->generateOrderNumber($this->capacityService->today()),
                'user_id' => $user->id,
                'cake_id' => $cake->id,
                'size_id' => $validated['size_id'] ?? null,
                'flavor_id' => $validated['flavor_id'] ?? null,
                'filling_id' => $validated['filling_id'] ?? null,
                'order_date' => $this->capacityService->today()->toDateString(),
                'required_date' => $requiredDate->toDateString(),
                'recipient_name' => $validated['recipient_name'],
                'recipient_age' => isset($validated['recipient_age']) ? (int) $validated['recipient_age'] : null,
                'cake_message' => filled($validated['cake_message'] ?? null) ? $validated['cake_message'] : null,
                'special_notes' => $validated['special_notes'] ?? null,
                'uploaded_image' => $uploadedImagePath,
                'fulfillment_method' => $fulfillmentMethod->value,
                'delivery_address' => $fulfillmentMethod === FulfillmentMethod::Delivery
                    ? ($validated['delivery_address'] ?? null)
                    : null,
                'delivery_latitude' => $shipping['latitude'],
                'delivery_longitude' => $shipping['longitude'],
                'delivery_distance_km' => $shipping['distance_km'],
                'delivery_date' => $requiredDate->toDateString(),
                'delivery_time' => $validated['delivery_time'],
                'payment_method' => $paymentMethod->value,
                'base_price_snapshot' => $pricing['base_price'],
                'size_price_snapshot' => $pricing['size_price'],
                'flavor_price_snapshot' => $pricing['flavor_price'],
                'filling_price_snapshot' => $pricing['filling_price'],
                'decoration_price_snapshot' => $pricing['decoration_price'],
                'delivery_fee' => $pricing['delivery_fee'],
                'payment_fee' => $pricing['payment_fee'],
                'total_price' => $pricing['total_price'],
                'payment_status' => $initialPaymentStatus->value,
                'order_status' => $initialOrderStatus->value,
            ]);

            if ($selectedDecorations->isNotEmpty()) {
                $order->decorations()->attach(
                    $selectedDecorations->mapWithKeys(fn ($decoration): array => [
                        $decoration->id => [
                            'name_snapshot' => $decoration->name,
                            'price_snapshot' => Cake::resolveOptionPrice($decoration),
                        ],
                    ])->all(),
                );
            }

            $payment = Payment::query()->create([
                'order_id' => $order->id,
                'provider' => $paymentMethod->value,
                'gross_amount' => $pricing['total_price'],
                'fee_amount' => $pricing['payment_fee'],
                'status' => 'pending',
            ]);

            OrderStatusHistory::query()->create([
                'order_id' => $order->id,
                'changed_by_user_id' => $user->id,
                'from_status' => null,
                'to_status' => $initialOrderStatus->value,
                'notes' => 'Pesanan dibuat oleh pelanggan.',
            ]);

            return [
                'order' => $order,
                'payment' => $payment,
            ];
        });

        if ($paymentMethod === PaymentMethod::Midtrans) {
            $this->midtransService->createSnapTransaction($created['order'], $created['payment']);
        }

        try {
            OrderCreated::dispatch($created['order']);
        } catch (\Throwable $exception) {
            report($exception);
        }

        return $created;
    }

    /**
     * Transition an order's status by Admin, recording history, releasing capacity on rejection, and dispatching events.
     */
    public function transitionByAdmin(
        Order $order,
        User $actor,
        OrderStatus $newStatus,
        bool $markPaid,
        ?string $notes = null,
    ): void {
        $previousStatus = $order->order_status;
        $previousPaymentStatus = $order->payment_status;

        DB::transaction(function () use ($order, $actor, $newStatus, $markPaid, $notes, &$previousStatus, &$previousPaymentStatus): void {
            /** @var Order $lockedOrder */
            $lockedOrder = Order::query()
                ->with('payment')
                ->whereKey($order->id)
                ->lockForUpdate()
                ->firstOrFail();

            $previousStatus = $lockedOrder->order_status;
            $previousPaymentStatus = $lockedOrder->payment_status;

            $lockedOrder->order_status = $newStatus;

            if ($markPaid) {
                $lockedOrder->payment_status = PaymentStatus::Paid;
                $lockedOrder->payment?->update([
                    'status' => 'settlement',
                    'paid_at' => now(),
                ]);
            } elseif ($newStatus === OrderStatus::Rejected && $lockedOrder->payment_status !== PaymentStatus::Paid) {
                $lockedOrder->payment_status = PaymentStatus::Failed;
            }

            $lockedOrder->save();

            OrderStatusHistory::query()->create([
                'order_id' => $lockedOrder->id,
                'changed_by_user_id' => $actor->id,
                'from_status' => $previousStatus->value,
                'to_status' => $newStatus->value,
                'notes' => $notes ?? ($markPaid ? 'Pembayaran dikonfirmasi & status diperbarui Admin.' : 'Status pesanan diperbarui oleh Admin.'),
            ]);
        });

        if ($newStatus === OrderStatus::Rejected) {
            $this->capacityService->releaseForOrder($order);
        }

        DB::afterCommit(function () use ($order, $previousStatus, $newStatus, $previousPaymentStatus, $markPaid, $notes): void {
            try {
                if ($markPaid && $previousPaymentStatus !== PaymentStatus::Paid) {
                    PaymentSucceeded::dispatch($order);
                }

                if ($previousStatus !== $newStatus) {
                    if ($newStatus === OrderStatus::Completed) {
                        OrderCompleted::dispatch($order);
                    } elseif ($newStatus === OrderStatus::Rejected) {
                        OrderCancelled::dispatch($order, (string) ($notes ?? ''));
                    } else {
                        OrderStatusChanged::dispatch($order, $previousStatus, $newStatus);
                    }
                }
            } catch (\Throwable $exception) {
                report($exception);
            }
        });
    }

    /**
     * Apply a Midtrans payment notification or status payload to an order without regressing progressed orders.
     *
     * @param  array<string, mixed>  $payload
     */
    public function applyPaymentOutcome(Order $order, array $payload): bool
    {
        $parsed = $this->midtransService->parseTransactionPayload($payload);
        $shouldReleaseCapacity = false;
        $previousPaymentStatus = $order->payment_status;
        $previousOrderStatus = $order->order_status;
        $resolvedPaymentStatus = $previousPaymentStatus;
        $resolvedOrderStatus = $previousOrderStatus;
        $resolvedNotes = $parsed['notes'];

        DB::transaction(function () use (
            $order,
            $parsed,
            $payload,
            &$shouldReleaseCapacity,
            &$previousPaymentStatus,
            &$previousOrderStatus,
            &$resolvedPaymentStatus,
            &$resolvedOrderStatus,
        ): void {
            /** @var Order $lockedOrder */
            $lockedOrder = Order::query()->with('payment')->lockForUpdate()->findOrFail($order->id);

            $previousPaymentStatus = $lockedOrder->payment_status;
            $previousOrderStatus = $lockedOrder->order_status;

            $orderStatus = $parsed['order_status'] ?? $previousOrderStatus;
            $paymentStatus = $parsed['payment_status'] ?? $previousPaymentStatus;

            // Guard against late or replayed webhooks regressing an order already accepted/in-production/completed/rejected.
            if (in_array($previousOrderStatus, [
                OrderStatus::Accepted,
                OrderStatus::Processing,
                OrderStatus::CompletedProduction,
                OrderStatus::ReadyOrShipping,
                OrderStatus::Completed,
                OrderStatus::Rejected,
            ], true)) {
                $orderStatus = $previousOrderStatus;
            }

            if ($lockedOrder->payment !== null) {
                $lockedOrder->payment->update([
                    'midtrans_transaction_id' => $parsed['transaction_id'] ?? $lockedOrder->payment->midtrans_transaction_id,
                    'payment_type' => $parsed['payment_type'] ?? $lockedOrder->payment->payment_type,
                    'status' => $parsed['payment_record_status'],
                    'raw_response' => $payload,
                    'paid_at' => $paymentStatus === PaymentStatus::Paid ? ($lockedOrder->payment->paid_at ?? now()) : $lockedOrder->payment->paid_at,
                ]);
            }

            $lockedOrder->update([
                'payment_status' => $paymentStatus->value,
                'order_status' => $orderStatus->value,
            ]);

            if ($previousOrderStatus !== $orderStatus) {
                OrderStatusHistory::query()->create([
                    'order_id' => $lockedOrder->id,
                    'changed_by_user_id' => null,
                    'from_status' => $previousOrderStatus->value,
                    'to_status' => $orderStatus->value,
                    'notes' => $parsed['notes'],
                ]);
            }

            if ($orderStatus === OrderStatus::Rejected && $previousOrderStatus !== OrderStatus::Rejected) {
                $shouldReleaseCapacity = true;
            }

            $resolvedPaymentStatus = $paymentStatus;
            $resolvedOrderStatus = $orderStatus;
        });

        $order->refresh();

        if ($shouldReleaseCapacity) {
            $this->capacityService->releaseForOrder($order);
        }

        DB::afterCommit(function () use (
            $order,
            $previousPaymentStatus,
            $resolvedPaymentStatus,
            $previousOrderStatus,
            $resolvedOrderStatus,
            $resolvedNotes,
        ): void {
            try {
                $handledByPaymentEvent = false;

                if ($previousPaymentStatus !== PaymentStatus::Paid && $resolvedPaymentStatus === PaymentStatus::Paid) {
                    PaymentSucceeded::dispatch($order);
                    $handledByPaymentEvent = true;
                } elseif (
                    $previousPaymentStatus !== $resolvedPaymentStatus
                    && in_array($resolvedPaymentStatus, [PaymentStatus::Failed, PaymentStatus::Expired], true)
                ) {
                    PaymentFailed::dispatch($order, $resolvedNotes);
                    $handledByPaymentEvent = true;
                }

                if (! $handledByPaymentEvent && $previousOrderStatus !== $resolvedOrderStatus) {
                    OrderStatusChanged::dispatch($order, $previousOrderStatus, $resolvedOrderStatus);
                }
            } catch (\Throwable $exception) {
                report($exception);
            }
        });

        return true;
    }

    public function syncMidtransStatus(Order $order): ?string
    {
        $data = $this->midtransService->fetchTransactionStatus($order);

        if ($data === null) {
            return null;
        }

        $this->applyPaymentOutcome($order, $data);

        return (string) ($data['transaction_status'] ?? null);
    }

    private function generateOrderNumber(CarbonInterface $today): string
    {
        return 'TBL-'.$today->format('Ymd').'-'.Str::upper(Str::random(6));
    }
}
