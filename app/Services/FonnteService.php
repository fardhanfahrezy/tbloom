<?php

namespace App\Services;

use App\Models\NotificationSetting;
use App\Support\PhoneNumber;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class FonnteService
{
    /**
     * Send a WhatsApp text message using the configured DB or .env Fonnte token.
     *
     * @return array{
     *     success: bool,
     *     http_status: int|null,
     *     provider_message_id: string|null,
     *     provider_response: array<string, mixed>|null,
     *     error_message: string|null
     * }
     */
    public function sendWithConfiguredToken(string $targetPhone, string $message): array
    {
        $token = (string) (NotificationSetting::current()->resolvedToken() ?? '');

        return $this->sendMessage($targetPhone, $message, $token);
    }

    /**
     * Send a WhatsApp text message via Fonnte API without exposing credentials.
     *
     * @return array{
     *     success: bool,
     *     http_status: int|null,
     *     provider_message_id: string|null,
     *     provider_response: array<string, mixed>|null,
     *     error_message: string|null
     * }
     */
    public function sendMessage(string $targetPhone, string $message, string $token): array
    {
        if (! PhoneNumber::isValidIndonesianMobile($targetPhone)) {
            return [
                'success' => false,
                'http_status' => null,
                'provider_message_id' => null,
                'provider_response' => null,
                'error_message' => 'Nomor WhatsApp tujuan tidak valid.',
            ];
        }

        if (trim($token) === '') {
            return [
                'success' => false,
                'http_status' => null,
                'provider_message_id' => null,
                'provider_response' => null,
                'error_message' => 'API token Fonnte belum dikonfigurasi.',
            ];
        }

        $normalizedTarget = PhoneNumber::normalize($targetPhone);
        $apiUrl = (string) config('services.fonnte.api_url', 'https://api.fonnte.com/send');

        try {
            $response = Http::withHeaders([
                'Authorization' => $token,
            ])
                ->timeout(15)
                ->asForm()
                ->post($apiUrl, [
                    'target' => $normalizedTarget,
                    'message' => $message,
                ]);

            $json = $response->json();
            $payload = is_array($json) ? $this->sanitizeResponse($json) : ['raw_status' => $response->status()];
            $providerStatus = is_array($json) ? ($json['status'] ?? null) : null;
            $isSuccess = $response->successful() && ($providerStatus === true || $providerStatus === 1 || $providerStatus === 'true' || $providerStatus === null);

            $providerMessageId = $this->extractMessageId(is_array($json) ? $json : []);
            $errorMessage = null;

            if (! $isSuccess) {
                $reason = is_array($json) ? ($json['reason'] ?? $json['detail'] ?? $json['message'] ?? null) : null;
                $errorMessage = is_string($reason) && $reason !== ''
                    ? $reason
                    : "Fonnte API mengembalikan status HTTP {$response->status()}.";
            }

            return [
                'success' => $isSuccess,
                'http_status' => $response->status(),
                'provider_message_id' => $providerMessageId,
                'provider_response' => $payload,
                'error_message' => $errorMessage,
            ];
        } catch (Throwable $exception) {
            Log::warning('Fonnte notification request failed.', [
                'target' => $normalizedTarget,
                'error' => $exception->getMessage(),
            ]);

            return [
                'success' => false,
                'http_status' => null,
                'provider_message_id' => null,
                'provider_response' => null,
                'error_message' => $exception->getMessage(),
            ];
        }
    }

    /**
     * @param  array<string, mixed>  $json
     */
    private function extractMessageId(array $json): ?string
    {
        $id = $json['id'] ?? null;

        if (is_array($id) && isset($id[0])) {
            return (string) $id[0];
        }

        if (is_string($id) || is_int($id)) {
            $stringId = (string) $id;

            return $stringId !== '' ? $stringId : null;
        }

        return null;
    }

    /**
     * @param  array<string, mixed>  $json
     * @return array<string, mixed>
     */
    private function sanitizeResponse(array $json): array
    {
        unset($json['token'], $json['authorization'], $json['secret']);

        return $json;
    }
}
