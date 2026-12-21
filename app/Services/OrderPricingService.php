<?php

namespace App\Services;

use App\Enums\PaymentMethod;
use App\Models\Cake;
use App\Models\Decoration;
use App\Models\StoreSetting;
use Illuminate\Support\Collection;

class OrderPricingService
{
    /**
     * @return array{type: string, value: float}
     */
    public function feeConfig(): array
    {
        return StoreSetting::midtransFeeConfig();
    }

    /**
     * @param  array<int, int>  $decorationIds
     * @return array{
     *     base_price: int,
     *     size_price: int,
     *     flavor_price: int,
     *     filling_price: int,
     *     decoration_price: int,
     *     subtotal: int,
     *     delivery_fee: int,
     *     payment_fee: int,
     *     total_price: int
     * }
     */
    public function calculate(
        Cake $cake,
        ?int $sizeId,
        ?int $flavorId,
        ?int $fillingId,
        PaymentMethod $paymentMethod,
        int $deliveryFee = 0,
        array $decorationIds = [],
    ): array {
        $sizePrice = $sizeId !== null
            ? Cake::resolveOptionPrice($this->findOption($cake, 'sizes', $sizeId))
            : 0;
        $flavorPrice = $flavorId !== null
            ? Cake::resolveOptionPrice($this->findOption($cake, 'flavors', $flavorId))
            : 0;
        $fillingPrice = $fillingId !== null
            ? Cake::resolveOptionPrice($this->findOption($cake, 'fillings', $fillingId))
            : 0;
        $decorations = $this->resolveDecorations($cake, $decorationIds);
        $decorationPrice = (int) $decorations->sum(fn (Decoration $d): int => Cake::resolveOptionPrice($d));

        $basePrice = $cake->base_price;
        $subtotal = $basePrice + $sizePrice + $flavorPrice + $fillingPrice + $decorationPrice;
        $normalizedDeliveryFee = max(0, $deliveryFee);
        $paymentBase = $subtotal + $normalizedDeliveryFee;
        $paymentFee = $paymentMethod === PaymentMethod::Midtrans
            ? $this->calculateMidtransFee($paymentBase)
            : 0;

        return [
            'base_price' => $basePrice,
            'size_price' => $sizePrice,
            'flavor_price' => $flavorPrice,
            'filling_price' => $fillingPrice,
            'decoration_price' => $decorationPrice,
            'subtotal' => $subtotal,
            'delivery_fee' => $normalizedDeliveryFee,
            'payment_fee' => $paymentFee,
            'total_price' => $paymentBase + $paymentFee,
        ];
    }

    /**
     * @param  array<int, int>  $decorationIds
     * @return Collection<int, Decoration>
     */
    public function resolveDecorations(Cake $cake, array $decorationIds): Collection
    {
        $uniqueIds = array_values(array_unique(array_filter(array_map('intval', $decorationIds), fn (int $id): bool => $id > 0)));

        if ($uniqueIds === []) {
            return collect();
        }

        if ($cake->relationLoaded('decorations')) {
            return $cake->decorations
                ->where('is_active', true)
                ->whereIn('id', $uniqueIds)
                ->sortBy('sort_order')
                ->values();
        }

        return $cake->decorations()
            ->where('decorations.is_active', true)
            ->whereIn('decorations.id', $uniqueIds)
            ->orderBy('sort_order')
            ->orderBy('decorations.id')
            ->get();
    }

    public function calculateMidtransFee(int $subtotal): int
    {
        $config = $this->feeConfig();

        if ($config['type'] === 'percent') {
            return (int) ceil($subtotal * ($config['value'] / 100));
        }

        return (int) round($config['value']);
    }

    private function findOption(Cake $cake, string $relation, int $optionId): mixed
    {
        if ($cake->relationLoaded($relation)) {
            return $cake->getRelation($relation)->firstWhere('id', $optionId);
        }

        return match ($relation) {
            'sizes' => $cake->sizes()->where('sizes.id', $optionId)->first(),
            'flavors' => $cake->flavors()->where('flavors.id', $optionId)->first(),
            'fillings' => $cake->fillings()->where('fillings.id', $optionId)->first(),
            default => null,
        };
    }
}
