<?php

namespace App\Models;

use App\Enums\NotificationEventType;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property bool $is_enabled
 * @property string|null $admin_whatsapp_number
 * @property string|null $fonnte_token
 * @property string|null $webhook_secret
 * @property array<int, string>|null $enabled_events
 * @property int|null $updated_by_user_id
 */
#[Fillable([
    'is_enabled',
    'admin_whatsapp_number',
    'fonnte_token',
    'webhook_secret',
    'enabled_events',
    'updated_by_user_id',
])]
#[Hidden(['fonnte_token', 'webhook_secret'])]
class NotificationSetting extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_enabled' => 'boolean',
            'fonnte_token' => 'encrypted',
            'webhook_secret' => 'encrypted',
            'enabled_events' => 'array',
        ];
    }

    public static function current(): self
    {
        /** @var self|null $setting */
        $setting = static::query()->first();

        if ($setting !== null) {
            return $setting;
        }

        return static::query()->create([
            'is_enabled' => false,
            'enabled_events' => NotificationEventType::businessEventValues(),
        ]);
    }

    public function isEventEnabled(NotificationEventType $event): bool
    {
        if ($event === NotificationEventType::TestMessage) {
            return true;
        }

        $events = $this->enabled_events;

        if (! is_array($events)) {
            return true;
        }

        return in_array($event->value, $events, true);
    }

    public function resolvedToken(): ?string
    {
        if (is_string($this->fonnte_token) && $this->fonnte_token !== '') {
            return $this->fonnte_token;
        }

        $envToken = config('services.fonnte.token');

        return is_string($envToken) && $envToken !== '' ? $envToken : null;
    }

    public function maskedToken(): ?string
    {
        $token = $this->fonnte_token;

        if (! is_string($token) || $token === '') {
            return null;
        }

        $length = mb_strlen($token);

        if ($length <= 4) {
            return str_repeat('•', $length);
        }

        return str_repeat('•', max(4, $length - 4)).mb_substr($token, -4);
    }

    public function resolvedWebhookSecret(): ?string
    {
        if (is_string($this->webhook_secret) && $this->webhook_secret !== '') {
            return $this->webhook_secret;
        }

        $envSecret = config('services.fonnte.webhook_secret');

        return is_string($envSecret) && $envSecret !== '' ? $envSecret : null;
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function updatedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by_user_id');
    }
}
