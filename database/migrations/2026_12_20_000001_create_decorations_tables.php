<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('decorations', function (Blueprint $table): void {
            $table->id();
            $table->string('slug', 60)->unique();
            $table->string('name');
            $table->string('input_type', 20);
            $table->unsignedBigInteger('default_price')->default(0);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('cake_decorations', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('cake_id')->constrained('cakes')->cascadeOnDelete();
            $table->foreignId('decoration_id')->constrained('decorations')->cascadeOnDelete();
            $table->unsignedBigInteger('additional_price')->nullable()->default(null);
            $table->timestamps();

            $table->unique(['cake_id', 'decoration_id']);
        });

        Schema::create('order_decorations', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->foreignId('decoration_id')->nullable()->constrained('decorations')->nullOnDelete();
            $table->string('name_snapshot');
            $table->unsignedBigInteger('price_snapshot')->default(0);
            $table->timestamps();
        });

        Schema::table('orders', function (Blueprint $table): void {
            $table->unsignedBigInteger('decoration_price_snapshot')->default(0)->after('filling_price_snapshot');
        });

        $now = now();
        $staticDecorations = [
            ['slug' => 'buah', 'name' => 'Buah', 'input_type' => 'checkbox', 'default_price' => 0, 'sort_order' => 1, 'is_active' => true],
            ['slug' => 'mini-crown', 'name' => 'Mini Crown', 'input_type' => 'option', 'default_price' => 0, 'sort_order' => 2, 'is_active' => true],
            ['slug' => 'mid-crown', 'name' => 'Mid Crown', 'input_type' => 'option', 'default_price' => 0, 'sort_order' => 3, 'is_active' => true],
            ['slug' => 'big-crown', 'name' => 'Big Crown', 'input_type' => 'option', 'default_price' => 0, 'sort_order' => 4, 'is_active' => true],
        ];

        foreach ($staticDecorations as $decoration) {
            DB::table('decorations')->updateOrInsert(
                ['slug' => $decoration['slug']],
                [
                    ...$decoration,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
            );
        }
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->dropColumn('decoration_price_snapshot');
        });

        Schema::dropIfExists('order_decorations');
        Schema::dropIfExists('cake_decorations');
        Schema::dropIfExists('decorations');
    }
};
