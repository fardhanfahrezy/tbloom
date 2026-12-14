<?php

namespace App\Http\Controllers\Admin;

use App\Enums\NotificationEventType;
use App\Enums\NotificationOutboxStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SendTestNotificationRequest;
use App\Http\Requests\Admin\UpdateNotificationSettingsRequest;
use App\Models\NotificationLog;
use App\Models\NotificationOutbox;
use App\Models\NotificationSetting;
use App\Models\StoreSetting;
use App\Services\WhatsAppNotificationService;
use App\Support\PhoneNumber;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class NotificationController extends Controller
{
    public function __construct(
        private WhatsAppNotificationService $notificationService,
    ) {}

    public function index(Request $request): Response
    {
        $setting = NotificationSetting::current();

        $statusFilter = $request->string('status')->trim()->toString();
        $eventFilter = $request->string('event')->trim()->toString();
        $recipientFilter = $request->string('recipient_type')->trim()->toString();
        $search = $request->string('search')->trim()->toString();

        $logs = NotificationLog::query()
            ->with(['order:id,order_number', 'outbox:id,status,provider_delivery_status'])
            ->when($statusFilter !== '', fn ($q) => $q->where('status', $statusFilter))
            ->when($eventFilter !== '', fn ($q) => $q->where('event_name', $eventFilter))
            ->when($recipientFilter !== '', fn ($q) => $q->where('recipient_type', $recipientFilter))
            ->when($search !== '', function ($q) use ($search): void {
                $q->where(function ($sub) use ($search): void {
                    $sub->where('recipient_phone', 'ilike', "%{$search}%")
                        ->orWhere('message', 'ilike', "%{$search}%")
                        ->orWhereHas('order', fn ($oq) => $oq->where('order_number', 'ilike', "%{$search}%"));
                });
            })
            ->latest('id')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (NotificationLog $log): array => [
                'id' => $log->id,
                'outbox_id' => $log->outbox_id,
                'can_retry' => $log->outbox_id !== null
                    && $log->outbox?->status === NotificationOutboxStatus::Failed,
                'order_number' => $log->order?->order_number,
                'event_name' => $log->event_name,
                'event_label' => NotificationEventType::tryFrom($log->event_name)?->label() ?? $log->event_name,
                'recipient_type' => $log->recipient_type,
                'recipient_phone' => $log->recipient_phone,
                'message' => $log->message,
                'status' => $log->status,
                'provider_message_id' => $log->provider_message_id,
                'provider_delivery_status' => $log->outbox?->provider_delivery_status,
                'attempt_number' => $log->attempt_number,
                'http_status' => $log->http_status,
                'error_message' => $log->error_message,
                'created_at' => $log->created_at?->timezone('Asia/Jakarta')->format('d M Y H:i') ?? '',
            ]);

        $fallbackStorePhone = StoreSetting::getValue('whatsapp_admin_number');

        return Inertia::render('admin/notifications/index', [
            'setting' => [
                'is_enabled' => $setting->is_enabled,
                'admin_whatsapp_number' => $setting->admin_whatsapp_number ?? '',
                'fallback_whatsapp_number' => is_string($fallbackStorePhone) ? $fallbackStorePhone : '',
                'has_token' => filled($setting->fonnte_token),
                'has_env_token' => filled(config('services.fonnte.token')),
                'masked_token' => $setting->maskedToken(),
                'has_webhook_secret' => filled($setting->webhook_secret) || filled(config('services.fonnte.webhook_secret')),
                'enabled_events' => $setting->enabled_events ?? NotificationEventType::businessEventValues(),
            ],
            'stats' => [
                'sent' => NotificationOutbox::query()->where('status', NotificationOutboxStatus::Sent->value)->count(),
                'pending' => NotificationOutbox::query()->whereIn('status', [
                    NotificationOutboxStatus::Pending->value,
                    NotificationOutboxStatus::Processing->value,
                ])->count(),
                'failed' => NotificationOutbox::query()->where('status', NotificationOutboxStatus::Failed->value)->count(),
            ],
            'eventOptions' => NotificationEventType::businessEventOptions(),
            'logs' => $logs,
            'filters' => [
                'status' => $statusFilter,
                'event' => $eventFilter,
                'recipient_type' => $recipientFilter,
                'search' => $search,
            ],
        ]);
    }

    public function updateSettings(UpdateNotificationSettingsRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $setting = NotificationSetting::current();

        $rawAdminNumber = trim((string) ($validated['admin_whatsapp_number'] ?? ''));

        $updates = [
            'is_enabled' => (bool) $validated['is_enabled'],
            'admin_whatsapp_number' => $rawAdminNumber !== '' ? PhoneNumber::normalize($rawAdminNumber) : null,
            'enabled_events' => $validated['enabled_events'] ?? NotificationEventType::businessEventValues(),
            'updated_by_user_id' => $request->user()->id,
        ];

        $newToken = trim((string) ($validated['fonnte_token'] ?? ''));
        if ($newToken !== '') {
            $updates['fonnte_token'] = $newToken;
        }

        $newSecret = trim((string) ($validated['webhook_secret'] ?? ''));
        if ($newSecret !== '') {
            $updates['webhook_secret'] = $newSecret;
        }

        $setting->update($updates);

        return back()->with('success', 'Pengaturan notifikasi WhatsApp Fonnte berhasil disimpan.');
    }

    public function sendTest(SendTestNotificationRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        $outbox = $this->notificationService->sendTestMessage(
            (string) $validated['target_phone'],
            $validated['message'] ?? null,
        );

        if ($outbox->status === NotificationOutboxStatus::Sent) {
            return back()->with('success', 'Pesan pengujian berhasil dikirim melalui Fonnte.');
        }

        return back()->with('error', $outbox->last_error ?? 'Pengiriman pesan pengujian gagal. Periksa log notifikasi.');
    }

    public function retry(NotificationOutbox $outbox): RedirectResponse
    {
        if ($outbox->status !== NotificationOutboxStatus::Failed) {
            return back()->with('info', 'Hanya notifikasi dengan status gagal yang dapat dikirim ulang.');
        }

        $this->notificationService->retryOutbox($outbox);

        return back()->with('success', 'Notifikasi gagal telah dimasukkan kembali ke antrean pengiriman.');
    }
}
