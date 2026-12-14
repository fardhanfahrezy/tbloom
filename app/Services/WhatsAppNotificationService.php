<?php

namespace App\Services;

use App\Enums\NotificationEventType;
use App\Enums\NotificationOutboxStatus;
use App\Enums\OrderStatus;
use App\Events\OrderCancelled;
use App\Events\OrderCompleted;
use App\Events\OrderCreated;
use App\Events\OrderStatusChanged;
use App\Events\PaymentFailed;
use App\Events\PaymentSucceeded;
use App\Jobs\SendWhatsAppNotificationJob;
use App\Models\NotificationLog;
use App\Models\NotificationOutbox;
use App\Models\NotificationSetting;
use App\Models\Order;
use App\Models\StoreSetting;
use App\Support\PhoneNumber;
use Illuminate\Database\QueryException;
use Illuminate\Events\Dispatcher;
use Throwable;

class WhatsAppNotificationService
{
    /**
     * @return array<class-string, string>
     */
    public function subscribe(Dispatcher $events): array
    {
        return [
            OrderCreated::class => 'handleOrderCreated',
            PaymentSucceeded::class => 'handlePaymentSucceeded',
            PaymentFailed::class => 'handlePaymentFailed',
            OrderStatusChanged::class => 'handleOrderStatusChanged',
            OrderCancelled::class => 'handleOrderCancelled',
            OrderCompleted::class => 'handleOrderCompleted',
        ];
    }

    public function handleOrderCreated(OrderCreated $event): void
    {
        $this->dispatchOrderEvent(
            event: NotificationEventType::OrderCreated,
            order: $event->order,
            adminMessage: fn (Order $order): string => $this->buildAdminOrderCreatedMessage($order),
            customerMessage: fn (Order $order): string => $this->buildCustomerOrderCreatedMessage($order),
        );
    }

    public function handlePaymentSucceeded(PaymentSucceeded $event): void
    {
        $this->dispatchOrderEvent(
            event: NotificationEventType::PaymentSucceeded,
            order: $event->order,
            adminMessage: fn (Order $order): string => $this->buildAdminPaymentSucceededMessage($order),
            customerMessage: fn (Order $order): string => $this->buildCustomerPaymentSucceededMessage($order),
        );
    }

    public function handlePaymentFailed(PaymentFailed $event): void
    {
        $this->dispatchOrderEvent(
            event: NotificationEventType::PaymentFailed,
            order: $event->order,
            adminMessage: fn (Order $order): string => $this->buildAdminPaymentFailedMessage($order, $event->reason),
            customerMessage: fn (Order $order): string => $this->buildCustomerPaymentFailedMessage($order, $event->reason),
        );
    }

    public function handleOrderStatusChanged(OrderStatusChanged $event): void
    {
        $suffix = "{$event->previousStatus->value}-to-{$event->newStatus->value}";

        $this->dispatchOrderEvent(
            event: NotificationEventType::OrderStatusChanged,
            order: $event->order,
            adminMessage: null,
            customerMessage: fn (Order $order): string => $this->buildCustomerStatusChangedMessage($order, $event->newStatus),
            keySuffix: $suffix,
        );
    }

    public function handleOrderCancelled(OrderCancelled $event): void
    {
        $this->dispatchOrderEvent(
            event: NotificationEventType::OrderCancelled,
            order: $event->order,
            adminMessage: fn (Order $order): string => $this->buildAdminCancelledMessage($order, $event->reason),
            customerMessage: fn (Order $order): string => $this->buildCustomerCancelledMessage($order, $event->reason),
        );
    }

    public function handleOrderCompleted(OrderCompleted $event): void
    {
        $this->dispatchOrderEvent(
            event: NotificationEventType::OrderCompleted,
            order: $event->order,
            adminMessage: fn (Order $order): string => $this->buildAdminCompletedMessage($order),
            customerMessage: fn (Order $order): string => $this->buildCustomerCompletedMessage($order),
        );
    }

    /**
     * @param  (callable(Order): string)|null  $adminMessage
     * @param  (callable(Order): string)|null  $customerMessage
     */
    private function dispatchOrderEvent(
        NotificationEventType $event,
        Order $order,
        ?callable $adminMessage,
        ?callable $customerMessage,
        ?string $keySuffix = null,
    ): void {
        $setting = NotificationSetting::current();

        if (! $setting->is_enabled || ! $setting->isEventEnabled($event)) {
            return;
        }

        $order->loadMissing(['user:id,name,phone', 'cake:id,name']);
        $suffix = $keySuffix !== null ? ":{$keySuffix}" : '';

        if ($adminMessage !== null) {
            $this->enqueueForAdmin(
                setting: $setting,
                event: $event,
                order: $order,
                idempotencyKey: "order:{$order->id}:event:{$event->value}:recipient:admin{$suffix}",
                message: $adminMessage($order),
            );
        }

        if ($customerMessage !== null) {
            $this->enqueueForCustomer(
                event: $event,
                order: $order,
                idempotencyKey: "order:{$order->id}:event:{$event->value}:recipient:customer{$suffix}",
                message: $customerMessage($order),
            );
        }
    }

    public function sendTestMessage(string $targetPhone, ?string $customMessage = null): NotificationOutbox
    {
        $normalizedPhone = PhoneNumber::normalize($targetPhone);
        $message = filled($customMessage)
            ? trim((string) $customMessage)
            : 'Pesan pengujian TBloom Cake: integrasi WhatsApp Fonnte aktif dan siap digunakan.';

        $outbox = NotificationOutbox::query()->create([
            'idempotency_key' => 'test:'.now()->format('YmdHisu').':'.bin2hex(random_bytes(4)),
            'event_name' => NotificationEventType::TestMessage->value,
            'order_id' => null,
            'recipient_type' => 'test',
            'recipient_phone' => $normalizedPhone,
            'message' => $message,
            'status' => NotificationOutboxStatus::Pending,
            'attempts' => 0,
            'max_attempts' => 1,
            'dispatched_at' => now(),
        ]);

        try {
            SendWhatsAppNotificationJob::dispatchSync($outbox->id);
        } catch (Throwable) {
            // Kegagalan pengiriman test sudah dicatat pada notification_outbox dan notification_logs.
        }

        return $outbox->refresh();
    }

    public function retryOutbox(NotificationOutbox $outbox): void
    {
        $outbox->update([
            'status' => NotificationOutboxStatus::Pending,
            'attempts' => 0,
            'last_error' => null,
            'dispatched_at' => now(),
        ]);

        try {
            SendWhatsAppNotificationJob::dispatch($outbox->id);
        } catch (Throwable $exception) {
            report($exception);
        }
    }

    public function resolveAdminPhone(NotificationSetting $setting): ?string
    {
        $primary = $setting->admin_whatsapp_number;

        if (is_string($primary) && PhoneNumber::isValidIndonesianMobile($primary)) {
            return PhoneNumber::normalize($primary);
        }

        $fallback = StoreSetting::getValue('whatsapp_admin_number');

        if (is_string($fallback) && PhoneNumber::isValidIndonesianMobile($fallback)) {
            return PhoneNumber::normalize($fallback);
        }

        return null;
    }

    private function enqueueForAdmin(
        NotificationSetting $setting,
        NotificationEventType $event,
        Order $order,
        string $idempotencyKey,
        string $message,
    ): void {
        $adminPhone = $this->resolveAdminPhone($setting);

        if ($adminPhone === null) {
            $this->recordSkippedLog(
                event: $event,
                order: $order,
                recipientType: 'admin',
                recipientPhone: '-',
                message: $message,
                reason: 'Nomor WhatsApp admin belum dikonfigurasi pada pengaturan notifikasi maupun pengaturan toko.',
            );

            return;
        }

        $this->createOutboxAndDispatch(
            event: $event,
            order: $order,
            recipientType: 'admin',
            recipientPhone: $adminPhone,
            idempotencyKey: $idempotencyKey,
            message: $message,
        );
    }

    private function enqueueForCustomer(
        NotificationEventType $event,
        Order $order,
        string $idempotencyKey,
        string $message,
    ): void {
        $rawPhone = $order->user?->phone;

        if (! is_string($rawPhone) || ! PhoneNumber::isValidIndonesianMobile($rawPhone)) {
            $this->recordSkippedLog(
                event: $event,
                order: $order,
                recipientType: 'customer',
                recipientPhone: is_string($rawPhone) && $rawPhone !== '' ? $rawPhone : '-',
                message: $message,
                reason: 'Nomor WhatsApp pelanggan tidak tersedia atau tidak valid.',
            );

            return;
        }

        $this->createOutboxAndDispatch(
            event: $event,
            order: $order,
            recipientType: 'customer',
            recipientPhone: PhoneNumber::normalize($rawPhone),
            idempotencyKey: $idempotencyKey,
            message: $message,
        );
    }

    private function createOutboxAndDispatch(
        NotificationEventType $event,
        Order $order,
        string $recipientType,
        string $recipientPhone,
        string $idempotencyKey,
        string $message,
    ): void {
        if (NotificationOutbox::query()->where('idempotency_key', $idempotencyKey)->exists()) {
            return;
        }

        try {
            $outbox = NotificationOutbox::query()->create([
                'idempotency_key' => $idempotencyKey,
                'event_name' => $event->value,
                'order_id' => $order->id,
                'recipient_type' => $recipientType,
                'recipient_phone' => $recipientPhone,
                'message' => $message,
                'status' => NotificationOutboxStatus::Pending,
                'attempts' => 0,
                'max_attempts' => 3,
                'dispatched_at' => now(),
            ]);
        } catch (QueryException) {
            return;
        }

        try {
            SendWhatsAppNotificationJob::dispatch($outbox->id);
        } catch (Throwable $exception) {
            report($exception);
        }
    }

    private function recordSkippedLog(
        NotificationEventType $event,
        Order $order,
        string $recipientType,
        string $recipientPhone,
        string $message,
        string $reason,
    ): void {
        NotificationLog::query()->create([
            'outbox_id' => null,
            'order_id' => $order->id,
            'event_name' => $event->value,
            'recipient_type' => $recipientType,
            'recipient_phone' => $recipientPhone,
            'message' => $message,
            'status' => NotificationOutboxStatus::Skipped->value,
            'attempt_number' => 1,
            'error_message' => $reason,
        ]);
    }

    private function formatRupiah(int $amount): string
    {
        return 'Rp '.number_format($amount, 0, ',', '.');
    }

    private function buildAdminOrderCreatedMessage(Order $order): string
    {
        $cakeName = $order->cake->name ?? 'Kue Katalog';
        $customerName = $order->user->name ?? $order->recipient_name;
        $date = $order->required_date->format('d M Y');
        $total = $this->formatRupiah($order->total_price);

        return "Pesanan Baru TBloom Cake\n"
            ."No. Pesanan: {$order->order_number}\n"
            ."Pelanggan: {$customerName}\n"
            ."Kue: {$cakeName}\n"
            ."Jadwal: {$date} ({$order->delivery_time})\n"
            ."Metode: {$order->fulfillment_method->label()} • {$order->payment_method->label()}\n"
            ."Total: {$total}";
    }

    private function buildCustomerOrderCreatedMessage(Order $order): string
    {
        $cakeName = $order->cake->name ?? 'Kue Katalog';
        $customerName = $order->user->name ?? $order->recipient_name;
        $date = $order->required_date->format('d M Y');
        $total = $this->formatRupiah($order->total_price);

        return "Halo {$customerName}, pesanan TBloom Cake Anda berhasil dibuat!\n"
            ."No. Pesanan: {$order->order_number}\n"
            ."Kue: {$cakeName}\n"
            ."Jadwal: {$date} ({$order->delivery_time})\n"
            ."Total: {$total}\n"
            ."Status saat ini: {$order->order_status->label($order->fulfillment_method->value)}.";
    }

    private function buildAdminPaymentSucceededMessage(Order $order): string
    {
        $customerName = $order->user->name ?? $order->recipient_name;
        $total = $this->formatRupiah($order->total_price);

        return "Pembayaran Lunas — TBloom Cake\n"
            ."No. Pesanan: {$order->order_number}\n"
            ."Pelanggan: {$customerName}\n"
            ."Total: {$total}\n"
            .'Pesanan siap untuk dikonfirmasi dan diproses.';
    }

    private function buildCustomerPaymentSucceededMessage(Order $order): string
    {
        $customerName = $order->user->name ?? $order->recipient_name;
        $total = $this->formatRupiah($order->total_price);

        return "Halo {$customerName}, pembayaran untuk pesanan {$order->order_number} sebesar {$total} telah kami terima. Terima kasih!";
    }

    private function buildAdminPaymentFailedMessage(Order $order, string $reason): string
    {
        $detail = $reason !== '' ? "\nKeterangan: {$reason}" : '';

        return "Pembayaran Gagal/Kedaluwarsa — TBloom Cake\n"
            ."No. Pesanan: {$order->order_number}{$detail}";
    }

    private function buildCustomerPaymentFailedMessage(Order $order, string $reason): string
    {
        $customerName = $order->user->name ?? $order->recipient_name;
        $detail = $reason !== '' ? " ({$reason})" : '';

        return "Halo {$customerName}, pembayaran untuk pesanan {$order->order_number} gagal atau kedaluwarsa{$detail}. Silakan buat pesanan ulang apabila masih membutuhkan kue.";
    }

    private function buildCustomerStatusChangedMessage(Order $order, OrderStatus $newStatus): string
    {
        $customerName = $order->user->name ?? $order->recipient_name;
        $statusLabel = $newStatus->label($order->fulfillment_method->value);

        return "Halo {$customerName}, status pesanan {$order->order_number} kini diperbarui menjadi: {$statusLabel}.";
    }

    private function buildAdminCancelledMessage(Order $order, string $reason): string
    {
        $detail = $reason !== '' ? "\nAlasan: {$reason}" : '';

        return "Pesanan Dibatalkan/Ditolak — TBloom Cake\n"
            ."No. Pesanan: {$order->order_number}{$detail}";
    }

    private function buildCustomerCancelledMessage(Order $order, string $reason): string
    {
        $customerName = $order->user->name ?? $order->recipient_name;
        $detail = $reason !== '' ? " Keterangan: {$reason}" : '';

        return "Halo {$customerName}, mohon maaf pesanan {$order->order_number} dibatalkan/ditolak.{$detail}";
    }

    private function buildAdminCompletedMessage(Order $order): string
    {
        return "Pesanan Selesai — TBloom Cake\n"
            ."No. Pesanan: {$order->order_number} telah selesai diterima pelanggan.";
    }

    private function buildCustomerCompletedMessage(Order $order): string
    {
        $customerName = $order->user->name ?? $order->recipient_name;

        return "Halo {$customerName}, pesanan {$order->order_number} telah selesai. Terima kasih telah memesan di TBloom Cake!";
    }
}
