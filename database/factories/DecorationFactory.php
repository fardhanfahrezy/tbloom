<?php

namespace Database\Factories;

use App\Models\Decoration;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Decoration>
 */
class DecorationFactory extends Factory
{
    public function definition(): array
    {
        $name = fake()->unique()->word().' '.fake()->unique()->word();

        return [
            'slug' => Str::slug($name).'-'.fake()->unique()->numberBetween(100, 999),
            'name' => $name,
            'input_type' => 'checkbox',
            'default_price' => 0,
            'sort_order' => 10,
            'is_active' => true,
        ];
    }

    public function checkbox(): static
    {
        return $this->state(fn (): array => ['input_type' => 'checkbox']);
    }

    public function option(): static
    {
        return $this->state(fn (): array => ['input_type' => 'option']);
    }
}
