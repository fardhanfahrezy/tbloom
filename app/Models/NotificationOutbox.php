<?php

namespace App\Models;

use App\Enums\NotificationOutboxStatus;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property string $idempotency_key
 * @property string $event_name
 * @property int|null $order_id
 * @property string $recipient_type
 * @property string $recipient_phone
 * @property string $message
 * @property NotificationOutboxStatus $status
 * @property string|null $provider_message_id
 * @property string|null $provider_delivery_status
 * @property string|null $last_webhook_hash
 * @property int $attempts
 * @property int $max_attempts
 * @property string|null $last_error
 * @property CarbonImmutable|null $dispatched_at
 * @property CarbonImmutable|null $sent_at
 */
#[Fillable([
    'idempotency_key',
    'event_name',
    'order_id',
    'recipient_type',
    'recipient_phone',
    'message',
    'status',
    'provider_message_id',
    'provider_delivery_status',
    'last_webhook_hash',
    'attempts',
    'max_attempts',
    'last_error',
    'dispatched_at',
    'sent_at',
])]
class NotificationOutbox extends Model
{
    protected $table = 'notification_outbox';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => NotificationOutboxStatus::class,
            'attempts' => 'integer',
            'max_attempts' => 'integer',
            'dispatched_at' => 'datetime',
            'sent_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Order, $this>
     */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    /**
     * @return HasMany<NotificationLog, $this>
     */
    public function logs(): HasMany
    {
        return $this->hasMany(NotificationLog::class, 'outbox_id');
    }
}
