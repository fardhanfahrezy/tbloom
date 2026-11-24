<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->decimal('delivery_latitude', 10, 7)->nullable()->after('delivery_address');
            $table->decimal('delivery_longitude', 10, 7)->nullable()->after('delivery_latitude');
            $table->decimal('delivery_distance_km', 6, 2)->nullable()->after('delivery_longitude');
            $table->unsignedBigInteger('delivery_fee')->default(0)->after('filling_price_snapshot');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn([
                'delivery_latitude',
                'delivery_longitude',
                'delivery_distance_km',
                'delivery_fee',
            ]);
        });
    }
};
