<?php

namespace App\Models;

use Database\Factories\DecorationFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * @property int $id
 * @property string $slug
 * @property string $name
 * @property string $input_type
 * @property int $default_price
 * @property int $sort_order
 * @property bool $is_active
 */
#[Fillable(['slug', 'name', 'input_type', 'default_price', 'sort_order', 'is_active'])]
class Decoration extends Model
{
    /** @use HasFactory<DecorationFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'default_price' => 'integer',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    /**
     * @return BelongsToMany<Cake, $this>
     */
    public function cakes(): BelongsToMany
    {
        return $this->belongsToMany(Cake::class, 'cake_decorations')
            ->withPivot('additional_price')
            ->withTimestamps();
    }
}
