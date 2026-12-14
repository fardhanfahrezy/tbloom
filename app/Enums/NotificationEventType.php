<?php

namespace App\Enums;

enum NotificationEventType: string
{
    case OrderCreated = 'OrderCreated';
    case PaymentSucceeded = 'PaymentSucceeded';
    case PaymentFailed = 'PaymentFailed';
    case OrderStatusChanged = 'OrderStatusChanged';
    case OrderCancelled = 'OrderCancelled';
    case OrderCompleted = 'OrderCompleted';
    case TestMessage = 'TestMessage';

    public function label(): string
    {
        return match ($this) {
            self::OrderCreated => 'Pesanan Dibuat',
            self::PaymentSucceeded => 'Pembayaran Berhasil',
            self::PaymentFailed => 'Pembayaran Gagal / Kedaluwarsa',
            self::OrderStatusChanged => 'Status Pesanan Berubah',
            self::OrderCancelled => 'Pesanan Dibatalkan / Ditolak',
            self::OrderCompleted => 'Pesanan Selesai',
            self::TestMessage => 'Pesan Pengujian',
        };
    }

    /**
     * @return list<string>
     */
    public static function businessEventValues(): array
    {
        return [
            self::OrderCreated->value,
            self::PaymentSucceeded->value,
            self::PaymentFailed->value,
            self::OrderStatusChanged->value,
            self::OrderCancelled->value,
            self::OrderCompleted->value,
        ];
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    public static function businessEventOptions(): array
    {
        return array_map(
            fn (string $value): array => [
                'value' => $value,
                'label' => self::from($value)->label(),
            ],
            self::businessEventValues(),
        );
    }
}
