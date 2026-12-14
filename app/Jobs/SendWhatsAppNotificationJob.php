<?php

namespace App\Jobs;

use App\Enums\NotificationEventType;
use App\Enums\NotificationOutboxStatus;
use App\Models\NotificationLog;
use App\Models\NotificationOutbox;
use App\Models\NotificationSetting;
use App\Services\FonnteService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use RuntimeException;
use Throwable;

class SendWhatsAppNotificationJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public int $timeout = 20;

    /**
     * @var array<int, int>
     */
    public array $backoff = [10, 60, 180];

    public function __construct(
        public int $outboxId,
    ) {}

    public function handle(FonnteService $fonnteService): void
    {
        /** @var NotificationOutbox|null $outbox */
        $outbox = NotificationOutbox::query()->find($this->outboxId);

        if ($outbox === null || $outbox->status === NotificationOutboxStatus::Sent) {
            return;
        }

        $setting = NotificationSetting::current();

        if (! $setting->is_enabled && $outbox->event_name !== NotificationEventType::TestMessage->value) {
            $outbox->update([
                'status' => NotificationOutboxStatus::Skipped,
                'last_error' => 'Integrasi WhatsApp sedang dinonaktifkan.',
            ]);

            NotificationLog::query()->create([
                'outbox_id' => $outbox->id,
                'order_id' => $outbox->order_id,
                'event_name' => $outbox->event_name,
                'recipient_type' => $outbox->recipient_type,
                'recipient_phone' => $outbox->recipient_phone,
                'message' => $outbox->message,
                'status' => NotificationOutboxStatus::Skipped->value,
                'attempt_number' => $outbox->attempts + 1,
                'error_message' => 'Integrasi WhatsApp sedang dinonaktifkan.',
            ]);

            return;
        }

        $attemptNumber = $outbox->attempts + 1;
        $outbox->update([
            'status' => NotificationOutboxStatus::Processing,
            'attempts' => $attemptNumber,
        ]);

        $token = $setting->resolvedToken() ?? '';
        $result = $fonnteService->sendMessage($outbox->recipient_phone, $outbox->message, $token);

        NotificationLog::query()->create([
            'outbox_id' => $outbox->id,
            'order_id' => $outbox->order_id,
            'event_name' => $outbox->event_name,
            'recipient_type' => $outbox->recipient_type,
            'recipient_phone' => $outbox->recipient_phone,
            'message' => $outbox->message,
            'status' => $result['success']
                ? NotificationOutboxStatus::Sent->value
                : NotificationOutboxStatus::Failed->value,
            'provider_message_id' => $result['provider_message_id'],
            'attempt_number' => $attemptNumber,
            'http_status' => $result['http_status'],
            'provider_response' => $result['provider_response'],
            'error_message' => $result['error_message'],
            'sent_at' => $result['success'] ? now() : null,
        ]);

        if ($result['success']) {
            $outbox->update([
                'status' => NotificationOutboxStatus::Sent,
                'provider_message_id' => $result['provider_message_id'],
                'provider_delivery_status' => 'sent',
                'last_error' => null,
                'sent_at' => now(),
            ]);

            return;
        }

        $outbox->update([
            'status' => NotificationOutboxStatus::Failed,
            'last_error' => $result['error_message'],
        ]);

        throw new RuntimeException($result['error_message'] ?? 'Pengiriman notifikasi WhatsApp gagal.');
    }

    public function failed(?Throwable $exception): void
    {
        $outbox = NotificationOutbox::query()->find($this->outboxId);

        if ($outbox === null || $outbox->status === NotificationOutboxStatus::Sent) {
            return;
        }

        $outbox->update([
            'status' => NotificationOutboxStatus::Failed,
            'last_error' => $exception?->getMessage() ?? $outbox->last_error,
        ]);
    }
}
