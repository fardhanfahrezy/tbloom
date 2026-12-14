<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Order;
use App\Models\Payment;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class MidtransPaymentService
{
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
     * Parse a Midtrans status/webhook payload into domain payment and order statuses.
     *
     * @param  array<string, mixed>  $payload
     * @return array{
     *     payment_record_status: string,
     *     payment_status: PaymentStatus|null,
     *     order_status: OrderStatus|null,
     *     notes: string,
     *     transaction_id: string|null,
     *     payment_type: string|null
     * }
     */
    public function parseTransactionPayload(array $payload): array
    {
        $transactionStatus = (string) ($payload['transaction_status'] ?? '');
        $fraudStatus = (string) ($payload['fraud_status'] ?? 'accept');
        $transactionId = is_string($payload['transaction_id'] ?? null) ? $payload['transaction_id'] : null;
        $paymentType = is_string($payload['payment_type'] ?? null) ? $payload['payment_type'] : null;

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
                $transactionStatus !== '' ? $transactionStatus : 'pending',
                null,
                null,
                'Notifikasi status Midtrans diterima.',
            ],
        };

        return [
            'payment_record_status' => $paymentRecordStatus,
            'payment_status' => $paymentStatus,
            'order_status' => $orderStatus,
            'notes' => $notes,
            'transaction_id' => $transactionId,
            'payment_type' => $paymentType,
        ];
    }

    /**
     * Fetch the latest transaction status payload from Midtrans HTTP API.
     *
     * @return array<string, mixed>|null
     */
    public function fetchTransactionStatus(Order $order): ?array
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

            /** @var array<string, mixed> */
            return (array) $response->json();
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
