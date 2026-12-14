<?php

namespace App\Http\Requests\Admin;

use App\Support\PhoneNumber;
use Illuminate\Foundation\Http\FormRequest;

class SendTestNotificationRequest extends FormRequest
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
            'target_phone' => [
                'required',
                'string',
                'max:30',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if (! PhoneNumber::isValidIndonesianMobile((string) $value)) {
                        $fail('Nomor WhatsApp tujuan harus berupa nomor seluler Indonesia yang valid.');
                    }
                },
            ],
            'message' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
