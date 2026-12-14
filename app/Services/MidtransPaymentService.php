<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Events\OrderStatusChanged;
use App\Events\PaymentFailed;
use App\Events\PaymentSucceeded;
use App\Models\Order;
use App\Models\OrderStatusHistory;
use App\Models\Payment;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class MidtransPaymentService
{
    public function __construct(
        private CapacityService $capacityService,
    ) {}

    public function isConfigured(): bool
    {
        return filled(config('services.midtrans.server_key')) && filled(config('services.midtrans.client_key'));
    }

    public function snapScriptUrl(): string
    {
        return (bool) config('services.midtrans.is_production', false)
            ? 'https://app.midtrans.com/snap/snap.js'
            : 'https://app.sandbox.midtrans.com/snap/snap.js';
    }

    public function snapApiUrl(): string
    {
        return (bool) config('services.midtrans.is_production', false)
            ? 'https://app.midtrans.com/snap/v1/transactions'
            : 'https://app.sandbox.midtrans.com/snap/v1/transactions';
    }

    public function createSnapTransaction(Order $order, Payment $payment): ?string
    {
        $serverKey = (string) config('services.midtrans.server_key', '');

        if ($serverKey === '') {
            return null;
        }

        $order->loadMissing(['user', 'cake']);

        $payload = [
            'transaction_details' => [
                'order_id' => $order->order_number,
                'gross_amount' => $order->total_price,
            ],
            'item_details' => [
                [
                    'id' => 'CAKE-'.$order->cake_id,
                    'price' => $order->total_price - $order->delivery_fee - $order->payment_fee,
                    'quantity' => 1,
                    'name' => mb_substr($order->cake->name, 0, 50),
                ],
                ...($order->delivery_fee > 0 ? [[
                    'id' => 'DELIVERY-FEE',
                    'price' => $order->delivery_fee,
                    'quantity' => 1,
                    'name' => 'Ongkos Kirim',
                ]] : []),
                ...($order->payment_fee > 0 ? [[
                    'id' => 'PAYMENT-FEE',
                    'price' => $order->payment_fee,
                    'quantity' => 1,
                    'name' => 'Biaya Layanan Midtrans',
                ]] : []),
            ],
            'customer_details' => [
                'first_name' => $order->user->name,
                'email' => $order->user->email,
                'phone' => $order->user->phone ?? '',
            ],
        ];

        try {
            $response = Http::withBasicAuth($serverKey, '')
                ->acceptJson()
                ->timeout(15)
                ->post($this->snapApiUrl(), $payload);

            if (! $response->successful()) {
                Log::warning('Midtrans Snap creation failed', [
                    'order_number' => $order->order_number,
                    'status' => $response->status(),
                    'body' => $response->body(),
                ]);

                return null;
            }

            $token = $response->json('token');

            if (is_string($token) && $token !== '') {
                $payment->update([
                    'snap_token' => $token,
                    'raw_response' => $response->json(),
                ]);

                return $token;
            }
        } catch (\Throwable $exception) {
            Log::error('Midtrans Snap exception', [
                'order_number' => $order->order_number,
                'message' => $exception->getMessage(),
            ]);
        }

        return null;
    }

    public function apiBaseUrl(): string
    {
        return (bool) config('services.midtrans.is_production', false)
            ? 'https://api.midtrans.com'
            : 'https://api.sandbox.midtrans.com';
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    public function applyTransactionStatus(Order $order, array $payload): bool
    {
        $transactionStatus = (string) ($payload['transaction_status'] ?? '');
        $fraudStatus = (string) ($payload['fraud_status'] ?? 'accept');
        $transactionId = $payload['transaction_id'] ?? null;
        $paymentType = $payload['payment_type'] ?? null;

        $shouldReleaseCapacity = false;
        $previousPaymentStatus = $order->payment_status;
        $previousOrderStatus = $order->order_status;
        $resolvedPaymentStatus = $previousPaymentStatus;
        $resolvedOrderStatus = $previousOrderStatus;
        $resolvedNotes = '';

        DB::transaction(function () use (
            $order,
            $transactionStatus,
            $fraudStatus,
            $transactionId,
            $paymentType,
            $payload,
            &$shouldReleaseCapacity,
            &$resolvedPaymentStatus,
            &$resolvedOrderStatus,
            &$resolvedNotes,
        ): void {
            $previousOrderStatus = $order->order_status;

            [$paymentRecordStatus, $paymentStatus, $orderStatus, $notes] = match (true) {
                $transactionStatus === 'capture' && $fraudStatus === 'accept',
                $transactionStatus === 'settlement' => [
                    'settlement',
                    PaymentStatus::Paid,
                    OrderStatus::PaymentConfirmed,
                    'Pembayaran Midtrans berhasil dikonfirmasi.',
                ],
                $transactionStatus === 'pending' => [
                    'pending',
                    PaymentStatus::Pending,
                    OrderStatus::AwaitingPayment,
                    'Menunggu penyelesaian pembayaran di Midtrans.',
                ],
                $transactionStatus === 'expire' => [
                    'expire',
                    PaymentStatus::Expired,
                    OrderStatus::Rejected,
                    'Pembayaran Midtrans kedaluwarsa; kapasitas dikembalikan.',
                ],
                in_array($transactionStatus, ['cancel', 'deny'], true) => [
                    $transactionStatus,
                    PaymentStatus::Failed,
                    OrderStatus::Rejected,
                    "Pembayaran Midtrans ({$transactionStatus}); kapasitas dikembalikan.",
                ],
                default => [
                    $transactionStatus ?: 'pending',
                    $order->payment_status,
                    $order->order_status,
                    'Notifikasi status Midtrans diterima.',
                ],
            };

            if ($order->payment !== null) {
                $order->payment->update([
                    'midtrans_transaction_id' => is_string($transactionId) ? $transactionId : $order->payment->midtrans_transaction_id,
                    'payment_type' => is_string($paymentType) ? $paymentType : $order->payment->payment_type,
                    'status' => $paymentRecordStatus,
                    'raw_response' => $payload,
                    'paid_at' => $paymentStatus === PaymentStatus::Paid ? ($order->payment->paid_at ?? now()) : $order->payment->paid_at,
                ]);
            }

            $order->update([
                'payment_status' => $paymentStatus->value,
                'order_status' => $orderStatus->value,
            ]);

            if ($previousOrderStatus !== $orderStatus) {
                OrderStatusHistory::query()->create([
                    'order_id' => $order->id,
                    'changed_by_user_id' => null,
                    'from_status' => $previousOrderStatus->value,
                    'to_status' => $orderStatus->value,
                    'notes' => $notes,
                ]);
            }

            if ($orderStatus === OrderStatus::Rejected) {
                $shouldReleaseCapacity = true;
            }

            $resolvedPaymentStatus = $paymentStatus;
            $resolvedOrderStatus = $orderStatus;
            $resolvedNotes = $notes;
        });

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

    public function syncStatus(Order $order): ?string
    {
        $serverKey = (string) config('services.midtrans.server_key', '');

        if ($serverKey === '' || ! filled($order->order_number)) {
            return null;
        }

        $apiUrl = $this->apiBaseUrl().'/v2/'.$order->order_number.'/status';

        try {
            $response = Http::withBasicAuth($serverKey, '')
                ->acceptJson()
                ->timeout(10)
                ->get($apiUrl);

            if (! $response->successful()) {
                return null;
            }

            /** @var array<string, mixed> $data */
            $data = (array) $response->json();
            $this->applyTransactionStatus($order, $data);

            return (string) ($data['transaction_status'] ?? null);
        } catch (\Throwable $exception) {
            Log::warning('Midtrans syncStatus error', [
                'order_number' => $order->order_number,
                'error' => $exception->getMessage(),
            ]);

            return null;
        }
    }

    public function verifySignature(
        string $orderId,
        string $statusCode,
        string $grossAmount,
        string $signatureKey,
    ): bool {
        $serverKey = (string) config('services.midtrans.server_key', '');

        if ($serverKey === '' || $signatureKey === '') {
            return false;
        }

        $expected = hash('sha512', $orderId.$statusCode.$grossAmount.$serverKey);

        return hash_equals($expected, $signatureKey);
    }
}
