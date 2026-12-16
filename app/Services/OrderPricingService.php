<?php

namespace App\Services;

use App\Enums\PaymentMethod;
use App\Models\Cake;
use App\Models\StoreSetting;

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
     * @return array{
     *     base_price: int,
     *     size_price: int,
     *     flavor_price: int,
     *     filling_price: int,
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
    ): array {
        $sizePrice = $sizeId !== null
            ? $this->resolveOptionPrice($this->findOptionPivotPrice($cake, 'sizes', $sizeId))
            : 0;
        $flavorPrice = $flavorId !== null
            ? $this->resolveOptionPrice($this->findOptionPivotPrice($cake, 'flavors', $flavorId))
            : 0;
        $fillingPrice = $fillingId !== null
            ? $this->resolveOptionPrice($this->findOptionPivotPrice($cake, 'fillings', $fillingId))
            : 0;

        $basePrice = $cake->base_price;
        $subtotal = $basePrice + $sizePrice + $flavorPrice + $fillingPrice;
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
            'subtotal' => $subtotal,
            'delivery_fee' => $normalizedDeliveryFee,
            'payment_fee' => $paymentFee,
            'total_price' => $paymentBase + $paymentFee,
        ];
    }

    public function calculateMidtransFee(int $subtotal): int
    {
        $config = $this->feeConfig();

        if ($config['type'] === 'percent') {
            return (int) ceil($subtotal * ($config['value'] / 100));
        }

        return (int) round($config['value']);
    }

    private function findOptionPivotPrice(Cake $cake, string $relation, int $optionId): mixed
    {
        if ($cake->relationLoaded($relation)) {
            return $cake->getRelation($relation)->firstWhere('id', $optionId)?->pivot?->getAttribute('additional_price');
        }

        return match ($relation) {
            'sizes' => $cake->sizes()->where('sizes.id', $optionId)->first()?->pivot?->getAttribute('additional_price'),
            'flavors' => $cake->flavors()->where('flavors.id', $optionId)->first()?->pivot?->getAttribute('additional_price'),
            'fillings' => $cake->fillings()->where('fillings.id', $optionId)->first()?->pivot?->getAttribute('additional_price'),
            default => null,
        };
    }

    private function resolveOptionPrice(mixed $pivotPrice): int
    {
        if ($pivotPrice === null) {
            return 0;
        }

        return max(0, (int) $pivotPrice);
    }
}
