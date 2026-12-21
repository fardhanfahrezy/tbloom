<?php

namespace App\Services;

use App\Enums\FulfillmentMethod;
use App\Enums\PaymentMethod;
use App\Models\Cake;
use Illuminate\Validation\ValidationException;

class OrderQuoteService
{
    public function __construct(
        private CapacityService $capacityService,
        private OrderPricingService $pricingService,
        private ShippingService $shippingService,
    ) {}

    /**
     * Resolve live pricing, shipping route/fee, and date/capacity availability for checkout preview.
     *
     * @param  array<string, mixed>  $input
     * @return array{
     *     pricing: array{
     *         base_price: int,
     *         size_price: int,
     *         flavor_price: int,
     *         filling_price: int,
     *         decoration_price: int,
     *         subtotal: int,
     *         delivery_fee: int,
     *         payment_fee: int,
     *         total_price: int
     *     },
     *     shipping: array<string, mixed>|null,
     *     date: array{
     *         valid: bool,
     *         available: bool,
     *         remaining_capacity: int,
     *         message: string|null
     *     },
     *     earliest_date: string
     * }
     */
    public function quotePreview(Cake $cake, array $input): array
    {
        $fulfillmentMethod = FulfillmentMethod::tryFrom((string) ($input['fulfillment_method'] ?? FulfillmentMethod::Pickup->value))
            ?? FulfillmentMethod::Pickup;
        $paymentMethod = PaymentMethod::tryFrom((string) ($input['payment_method'] ?? PaymentMethod::Cash->value))
            ?? PaymentMethod::Cash;

        $shipping = null;
        $deliveryFee = 0;

        if (
            $fulfillmentMethod === FulfillmentMethod::Delivery
            && isset($input['delivery_latitude'], $input['delivery_longitude'])
        ) {
            $shipping = $this->shippingService->calculateRoute(
                (float) $input['delivery_latitude'],
                (float) $input['delivery_longitude'],
            );

            if ($shipping['success'] && $shipping['within_range']) {
                $deliveryFee = $shipping['delivery_fee'];
            }
        }

        $decorationIds = is_array($input['decoration_ids'] ?? null)
            ? array_values(array_map('intval', $input['decoration_ids']))
            : [];

        $pricing = $this->pricingService->calculate(
            $cake,
            isset($input['size_id']) ? (int) $input['size_id'] : null,
            isset($input['flavor_id']) ? (int) $input['flavor_id'] : null,
            isset($input['filling_id']) ? (int) $input['filling_id'] : null,
            $paymentMethod,
            $deliveryFee,
            $decorationIds,
        );

        $earliest = $this->capacityService->earliestValidDate($cake);
        $dateResult = [
            'valid' => false,
            'available' => false,
            'remaining_capacity' => 0,
            'message' => null,
        ];

        if (! empty($input['required_date'])) {
            $parsedDate = $this->capacityService->parseDate((string) $input['required_date']);
            $eligible = $this->capacityService->isDateEligibleForCake($cake, $parsedDate);
            $availability = $this->capacityService->checkAvailability($parsedDate);

            if (! $eligible) {
                $dateResult['message'] = "Pemesanan kue ini minimal H-{$cake->minimum_order_days} (paling cepat {$earliest->format('d M Y')}).";
            } elseif ($availability['is_closed']) {
                $dateResult['valid'] = true;
                $dateResult['message'] = 'Pemesanan pada tanggal tersebut sedang ditutup oleh toko.';
            } elseif (! $availability['is_available']) {
                $dateResult['valid'] = true;
                $dateResult['message'] = 'Kapasitas produksi pada tanggal tersebut sudah penuh.';
            } else {
                $dateResult = [
                    'valid' => true,
                    'available' => true,
                    'remaining_capacity' => $availability['remaining_capacity'],
                    'message' => "Tersedia ({$availability['remaining_capacity']} slot kue tersisa).",
                ];
            }
        }

        return [
            'pricing' => $pricing,
            'shipping' => $shipping,
            'date' => $dateResult,
            'earliest_date' => $earliest->format('Y-m-d'),
        ];
    }

    /**
     * Resolve and validate delivery coordinates and fee for order submission.
     *
     * @param  array<string, mixed>  $validated
     * @return array{delivery_fee: int, distance_km: float|null, latitude: float|null, longitude: float|null}
     */
    public function resolveShippingForCheckout(FulfillmentMethod $fulfillmentMethod, array $validated): array
    {
        if ($fulfillmentMethod !== FulfillmentMethod::Delivery) {
            return [
                'delivery_fee' => 0,
                'distance_km' => null,
                'latitude' => null,
                'longitude' => null,
            ];
        }

        $latitude = (float) $validated['delivery_latitude'];
        $longitude = (float) $validated['delivery_longitude'];
        $shipping = $this->shippingService->calculateRoute($latitude, $longitude);

        if (! $shipping['success'] || ! $shipping['within_range']) {
            throw ValidationException::withMessages([
                'delivery_address' => $shipping['message'] ?? 'Gagal menghitung jarak dan ongkos kirim.',
            ]);
        }

        return [
            'delivery_fee' => $shipping['delivery_fee'],
            'distance_km' => $shipping['distance_km'],
            'latitude' => $latitude,
            'longitude' => $longitude,
        ];
    }
}
