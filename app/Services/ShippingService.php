<?php

namespace App\Services;

use App\Models\StoreSetting;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class ShippingService
{
    public const DEFAULT_STORE_ADDRESS = 'Jl. Mayor Sastraatmaja No.2, Margadadi, Kec. Indramayu, Kabupaten Indramayu, Jawa Barat 45211';

    public const DEFAULT_STORE_LATITUDE = -6.3264500;

    public const DEFAULT_STORE_LONGITUDE = 108.3200500;

    /**
     * @return array{address: string, latitude: float, longitude: float}
     */
    public function storeLocation(): array
    {
        return [
            'address' => StoreSetting::getValue('store_address', self::DEFAULT_STORE_ADDRESS) ?? self::DEFAULT_STORE_ADDRESS,
            'latitude' => (float) (StoreSetting::getValue('store_latitude', (string) self::DEFAULT_STORE_LATITUDE) ?? self::DEFAULT_STORE_LATITUDE),
            'longitude' => (float) (StoreSetting::getValue('store_longitude', (string) self::DEFAULT_STORE_LONGITUDE) ?? self::DEFAULT_STORE_LONGITUDE),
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
    public function tariffConfig(): array
    {
        return [
            'base_fee' => max(0, (int) StoreSetting::getValue('shipping_base_fee', '10000')),
            'base_distance_km' => max(0.0, (float) StoreSetting::getValue('shipping_base_distance_km', '2')),
            'rate_per_km' => max(0, (int) StoreSetting::getValue('shipping_rate_per_km', '3000')),
            'max_distance_km' => max(0.0, (float) StoreSetting::getValue('shipping_max_distance_km', '0')),
        ];
    }

    /**
     * Search address candidates via Nominatim (proxied & cached).
     *
     * @return array<int, array{display_name: string, latitude: float, longitude: float}>
     */
    public function searchAddress(string $query): array
    {
        $normalized = mb_strtolower(trim($query));
        if (mb_strlen($normalized) < 3) {
            return [];
        }

        $cacheKey = 'osm:nominatim:search:'.sha1($normalized);

        /** @var array<int, array{display_name: string, latitude: float, longitude: float}> */
        return Cache::remember($cacheKey, now()->addHours(2), function () use ($query): array {
            $baseUrl = rtrim((string) config('services.osm.nominatim_url', 'https://nominatim.openstreetmap.org'), '/');
            $userAgent = (string) config('services.osm.user_agent', 'TBloomCakeApp/1.0');

            try {
                $response = Http::withHeaders([
                    'User-Agent' => $userAgent,
                    'Accept-Language' => 'id,en',
                ])
                    ->acceptJson()
                    ->timeout(8)
                    ->get("{$baseUrl}/search", [
                        'q' => $query,
                        'format' => 'jsonv2',
                        'countrycodes' => 'id',
                        'limit' => 5,
                        'addressdetails' => 1,
                    ]);

                if (! $response->successful()) {
                    Log::warning('Nominatim search failed', ['status' => $response->status()]);

                    return [];
                }

                $items = $response->json();
                if (! is_array($items)) {
                    return [];
                }

                $results = [];
                foreach ($items as $item) {
                    if (! is_array($item) || ! isset($item['lat'], $item['lon'], $item['display_name'])) {
                        continue;
                    }

                    $results[] = [
                        'display_name' => (string) $item['display_name'],
                        'latitude' => round((float) $item['lat'], 7),
                        'longitude' => round((float) $item['lon'], 7),
                    ];
                }

                return $results;
            } catch (\Throwable $exception) {
                Log::warning('Nominatim search exception', ['message' => $exception->getMessage()]);

                return [];
            }
        });
    }

    /**
     * Reverse geocode coordinates to a human-readable address via Nominatim.
     */
    public function reverseGeocode(float $latitude, float $longitude): ?string
    {
        $lat = round($latitude, 6);
        $lng = round($longitude, 6);
        $cacheKey = "osm:nominatim:reverse:{$lat}:{$lng}";

        return Cache::remember($cacheKey, now()->addHours(2), function () use ($lat, $lng): ?string {
            $baseUrl = rtrim((string) config('services.osm.nominatim_url', 'https://nominatim.openstreetmap.org'), '/');
            $userAgent = (string) config('services.osm.user_agent', 'TBloomCakeApp/1.0');

            try {
                $response = Http::withHeaders([
                    'User-Agent' => $userAgent,
                    'Accept-Language' => 'id,en',
                ])
                    ->acceptJson()
                    ->timeout(8)
                    ->get("{$baseUrl}/reverse", [
                        'lat' => $lat,
                        'lon' => $lng,
                        'format' => 'jsonv2',
                    ]);

                if (! $response->successful()) {
                    return null;
                }

                $displayName = $response->json('display_name');

                return is_string($displayName) && $displayName !== '' ? $displayName : null;
            } catch (\Throwable $exception) {
                Log::warning('Nominatim reverse exception', ['message' => $exception->getMessage()]);

                return null;
            }
        });
    }

    /**
     * Calculate driving route distance and shipping fee via OSRM.
     *
     * @return array{
     *     success: bool,
     *     within_range: bool,
     *     distance_km: float,
     *     duration_minutes: int,
     *     delivery_fee: int,
     *     geometry: array<int, array{0: float, 1: float}>,
     *     message: string|null
     * }
     */
    public function calculateRoute(float $destLatitude, float $destLongitude): array
    {
        $store = $this->storeLocation();
        $tariff = $this->tariffConfig();

        $srcLat = round($store['latitude'], 6);
        $srcLng = round($store['longitude'], 6);
        $dstLat = round($destLatitude, 6);
        $dstLng = round($destLongitude, 6);

        $cacheKey = "osm:osrm:route:{$srcLat},{$srcLng}:{$dstLat},{$dstLng}";

        /** @var array{ok: bool, distance_meters?: float, duration_seconds?: float, geometry?: array<int, array{0: float, 1: float}>, error?: string} $route */
        $route = Cache::remember($cacheKey, now()->addMinutes(30), function () use ($srcLat, $srcLng, $dstLat, $dstLng): array {
            $baseUrl = rtrim((string) config('services.osm.osrm_url', 'https://router.project-osrm.org'), '/');
            $userAgent = (string) config('services.osm.user_agent', 'TBloomCakeApp/1.0');

            try {
                $response = Http::withHeaders([
                    'User-Agent' => $userAgent,
                ])
                    ->acceptJson()
                    ->timeout(10)
                    ->get("{$baseUrl}/route/v1/driving/{$srcLng},{$srcLat};{$dstLng},{$dstLat}", [
                        'overview' => 'full',
                        'geometries' => 'geojson',
                    ]);

                if (! $response->successful()) {
                    Log::warning('OSRM route request failed', ['status' => $response->status()]);

                    return ['ok' => false, 'error' => 'Gagal menghitung jarak pengiriman. Silakan coba lagi, pilih Ambil Sendiri di Toko, atau hubungi kami via WhatsApp.'];
                }

                $routes = $response->json('routes');
                if (! is_array($routes) || $routes === []) {
                    return ['ok' => false, 'error' => 'Rute perjalanan ke titik tujuan tidak ditemukan. Geser pin ke jalan terdekat.'];
                }

                $first = $routes[0];
                $distanceMeters = (float) ($first['distance'] ?? 0);
                $durationSeconds = (float) ($first['duration'] ?? 0);
                $coordinates = $first['geometry']['coordinates'] ?? [];

                $polyline = [];
                if (is_array($coordinates)) {
                    foreach ($coordinates as $coord) {
                        if (is_array($coord) && count($coord) >= 2) {
                            // OSRM GeoJSON returns [lng, lat]; Leaflet expects [lat, lng].
                            $polyline[] = [(float) $coord[1], (float) $coord[0]];
                        }
                    }
                }

                return [
                    'ok' => true,
                    'distance_meters' => $distanceMeters,
                    'duration_seconds' => $durationSeconds,
                    'geometry' => $polyline,
                ];
            } catch (\Throwable $exception) {
                Log::warning('OSRM route exception', ['message' => $exception->getMessage()]);

                return ['ok' => false, 'error' => 'Layanan perhitungan jarak sedang tidak merespons. Silakan coba lagi, pilih Ambil Sendiri di Toko, atau pesan via WhatsApp.'];
            }
        });

        if (! $route['ok']) {
            Cache::forget($cacheKey);

            return [
                'success' => false,
                'within_range' => false,
                'distance_km' => 0.0,
                'duration_minutes' => 0,
                'delivery_fee' => 0,
                'geometry' => [],
                'message' => $route['error'] ?? 'Gagal menghitung jarak pengiriman.',
            ];
        }

        $distanceKm = round(((float) ($route['distance_meters'] ?? 0.0)) / 1000, 2);
        $durationMinutes = max(1, (int) ceil(((float) ($route['duration_seconds'] ?? 0.0)) / 60));

        if ($tariff['max_distance_km'] > 0 && $distanceKm > $tariff['max_distance_km']) {
            return [
                'success' => true,
                'within_range' => false,
                'distance_km' => $distanceKm,
                'duration_minutes' => $durationMinutes,
                'delivery_fee' => 0,
                'geometry' => $route['geometry'] ?? [],
                'message' => "Jarak pengiriman ({$distanceKm} km) melebihi batas maksimal {$tariff['max_distance_km']} km.",
            ];
        }

        $deliveryFee = $this->calculateFee($distanceKm, $tariff);

        return [
            'success' => true,
            'within_range' => true,
            'distance_km' => $distanceKm,
            'duration_minutes' => $durationMinutes,
            'delivery_fee' => $deliveryFee,
            'geometry' => $route['geometry'] ?? [],
            'message' => null,
        ];
    }

    /**
     * Base fee covers up to base_distance_km; each extra km (rounded up) adds rate_per_km.
     *
     * @param  array{base_fee: int, base_distance_km: float, rate_per_km: int, max_distance_km: float}  $tariff
     */
    public function calculateFee(float $distanceKm, array $tariff): int
    {
        if ($distanceKm <= $tariff['base_distance_km']) {
            return $tariff['base_fee'];
        }

        $extraKm = (int) ceil($distanceKm - $tariff['base_distance_km']);

        return $tariff['base_fee'] + ($extraKm * $tariff['rate_per_km']);
    }
}
