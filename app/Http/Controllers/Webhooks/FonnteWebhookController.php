<?php

namespace App\Http\Controllers\Webhooks;

use App\Enums\NotificationOutboxStatus;
use App\Http\Controllers\Controller;
use App\Models\NotificationLog;
use App\Models\NotificationOutbox;
use App\Models\NotificationSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FonnteWebhookController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $expectedSecret = NotificationSetting::current()->resolvedWebhookSecret();

        if ($expectedSecret === null || $expectedSecret === '') {
            return response()->json(['message' => 'Webhook secret belum dikonfigurasi.'], 403);
        }

        $providedSecret = $this->extractProvidedSecret($request);

        if ($providedSecret === '' || ! hash_equals($expectedSecret, $providedSecret)) {
            return response()->json(['message' => 'Secret webhook tidak valid.'], 403);
        }

        $providerMessageId = trim((string) $request->input('id', ''));
        $rawStatus = strtolower(trim((string) $request->input('status', '')));
        $stateId = trim((string) $request->input('stateid', ''));
        $state = trim((string) $request->input('state', ''));

        if ($providerMessageId === '') {
            return response()->json(['message' => 'Parameter id wajib diisi.'], 422);
        }

        /** @var NotificationOutbox|null $outbox */
        $outbox = NotificationOutbox::query()
            ->where('provider_message_id', $providerMessageId)
            ->first();

        if ($outbox === null) {
            return response()->json(['message' => 'Pesan tidak ditemukan.'], 404);
        }

        $callbackHash = hash('sha256', implode('|', [$providerMessageId, $stateId, $rawStatus, $state]));

        if ($outbox->last_webhook_hash === $callbackHash) {
            return response()->json(['message' => 'Sudah diproses.']);
        }

        $updates = [
            'last_webhook_hash' => $callbackHash,
        ];

        $mappedLogStatus = $outbox->status->value;

        if (in_array($rawStatus, ['failed', 'expired', 'invalid'], true)) {
            $updates['status'] = NotificationOutboxStatus::Failed;
            $updates['provider_delivery_status'] = $rawStatus;
            $updates['last_error'] = "Status callback Fonnte: {$rawStatus}"
                .($state !== '' ? " (state: {$state})" : '');
            $mappedLogStatus = NotificationOutboxStatus::Failed->value;
        } elseif (in_array($rawStatus, ['sent', 'delivered', 'read'], true)) {
            $updates['status'] = NotificationOutboxStatus::Sent;
            $updates['provider_delivery_status'] = $rawStatus;
            $updates['sent_at'] = $outbox->sent_at ?? now();
            $mappedLogStatus = NotificationOutboxStatus::Sent->value;
        } elseif ($rawStatus !== '') {
            $updates['provider_delivery_status'] = $rawStatus;
        }

        $outbox->update($updates);

        $sanitizedPayload = collect($request->all())
            ->except(['secret', 'token', 'authorization'])
            ->all();

        NotificationLog::query()->create([
            'outbox_id' => $outbox->id,
            'order_id' => $outbox->order_id,
            'event_name' => $outbox->event_name,
            'recipient_type' => $outbox->recipient_type,
            'recipient_phone' => $outbox->recipient_phone,
            'message' => $outbox->message,
            'status' => $mappedLogStatus,
            'provider_message_id' => $providerMessageId,
            'attempt_number' => max(1, $outbox->attempts),
            'http_status' => 200,
            'provider_response' => ['webhook' => $sanitizedPayload],
            'error_message' => $updates['last_error'] ?? null,
            'sent_at' => $mappedLogStatus === NotificationOutboxStatus::Sent->value ? now() : null,
        ]);

        return response()->json(['message' => 'OK']);
    }

    private function extractProvidedSecret(Request $request): string
    {
        $headerSecret = (string) $request->header('X-Fonnte-Secret', '');

        if ($headerSecret !== '') {
            return trim($headerSecret);
        }

        $bearer = (string) $request->bearerToken();

        if ($bearer !== '') {
            return trim($bearer);
        }

        $authHeader = (string) $request->header('Authorization', '');

        if ($authHeader !== '') {
            return trim($authHeader);
        }

        return trim((string) ($request->input('secret') ?? $request->input('token') ?? ''));
    }
}
