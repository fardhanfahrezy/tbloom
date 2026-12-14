<?php

namespace App\Http\Requests\Admin;

use App\Enums\NotificationEventType;
use App\Support\PhoneNumber;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateNotificationSettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'is_enabled' => ['required', 'boolean'],
            'admin_whatsapp_number' => [
                'nullable',
                'string',
                'max:30',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if ($value === null || trim((string) $value) === '') {
                        return;
                    }

                    if (! PhoneNumber::isValidIndonesianMobile((string) $value)) {
                        $fail('Nomor WhatsApp admin harus berupa nomor seluler Indonesia yang valid (contoh: 0812... atau 62812...).');
                    }
                },
            ],
            'fonnte_token' => ['nullable', 'string', 'max:500'],
            'webhook_secret' => ['nullable', 'string', 'max:255'],
            'enabled_events' => ['nullable', 'array'],
            'enabled_events.*' => ['string', Rule::in(NotificationEventType::businessEventValues())],
        ];
    }
}
