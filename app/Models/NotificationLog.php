<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int|null $outbox_id
 * @property int|null $order_id
 * @property string $event_name
 * @property string $recipient_type
 * @property string $recipient_phone
 * @property string $message
 * @property string $status
 * @property string|null $provider_message_id
 * @property int $attempt_number
 * @property int|null $http_status
 * @property array<string, mixed>|null $provider_response
 * @property string|null $error_message
 * @property CarbonImmutable|null $sent_at
 */
#[Fillable([
    'outbox_id',
    'order_id',
    'event_name',
    'recipient_type',
    'recipient_phone',
    'message',
    'status',
    'provider_message_id',
    'attempt_number',
    'http_status',
    'provider_response',
    'error_message',
    'sent_at',
])]
class NotificationLog extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'attempt_number' => 'integer',
            'http_status' => 'integer',
            'provider_response' => 'array',
            'sent_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<NotificationOutbox, $this>
     */
    public function outbox(): BelongsTo
    {
        return $this->belongsTo(NotificationOutbox::class, 'outbox_id');
    }

    /**
     * @return BelongsTo<Order, $this>
     */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
