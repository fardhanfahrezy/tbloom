<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * @property int $id
 * @property string $key
 * @property string|null $value
 */
#[Fillable(['key', 'value'])]
class StoreSetting extends Model
{
    private const string CACHE_KEY = 'store_settings:all';

    public const string DEFAULT_STORE_ADDRESS = 'Jl. Mayor Sastraatmaja No.2, Margadadi, Kec. Indramayu, Kabupaten Indramayu, Jawa Barat 45211';

    public const float DEFAULT_STORE_LATITUDE = -6.3264500;

    public const float DEFAULT_STORE_LONGITUDE = 108.3200500;

    public static function getValue(string $key, ?string $default = null): ?string
    {
        /** @var array<string, string|null> $settings */
        $settings = Cache::rememberForever(
            self::CACHE_KEY,
            fn (): array => static::query()->pluck('value', 'key')->all(),
        );

        return $settings[$key] ?? $default;
    }

    public static function setValue(string $key, ?string $value): void
    {
        self::setValues([$key => $value]);
    }

    /**
     * @param  array<string, string|null>  $values
     */
    public static function setValues(array $values): void
    {
        if ($values === []) {
            return;
        }

        DB::transaction(function () use ($values): void {
            foreach ($values as $key => $value) {
                static::query()->updateOrCreate(['key' => $key], ['value' => $value]);
            }
        });

        Cache::forget(self::CACHE_KEY);
    }

    public static function defaultDailyCapacity(): int
    {
        return max(1, (int) self::getValue('default_daily_capacity', '5'));
    }

    /**
     * @return array{type: string, value: float}
     */
    public static function midtransFeeConfig(): array
    {
        $type = self::getValue('midtrans_fee_type', 'fixed') === 'percent'
            ? 'percent'
            : 'fixed';
        $value = max(0.0, (float) self::getValue('midtrans_fee_value', '4000'));

        return [
            'type' => $type,
            'value' => $value,
        ];
    }

    /**
     * @return array{address: string, latitude: float, longitude: float}
     */
    public static function storeLocation(): array
    {
        return [
            'address' => self::getValue('store_address', self::DEFAULT_STORE_ADDRESS) ?? self::DEFAULT_STORE_ADDRESS,
            'latitude' => (float) (self::getValue('store_latitude', (string) self::DEFAULT_STORE_LATITUDE) ?? self::DEFAULT_STORE_LATITUDE),
            'longitude' => (float) (self::getValue('store_longitude', (string) self::DEFAULT_STORE_LONGITUDE) ?? self::DEFAULT_STORE_LONGITUDE),
        ];
    }

    /**
     * @return array{
     *     base_fee: int,
     *     base_distance_km: float,
     *     rate_per_km: int,
     *     max_distance_km: float
     * }
     */
    public static function shippingTariff(): array
    {
        return [
            'base_fee' => max(0, (int) self::getValue('shipping_base_fee', '10000')),
            'base_distance_km' => max(0.0, (float) self::getValue('shipping_base_distance_km', '2')),
            'rate_per_km' => max(0, (int) self::getValue('shipping_rate_per_km', '3000')),
            'max_distance_km' => max(0.0, (float) self::getValue('shipping_max_distance_km', '0')),
        ];
    }
}
