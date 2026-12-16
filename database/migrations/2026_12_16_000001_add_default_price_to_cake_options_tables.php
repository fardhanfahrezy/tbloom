<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        foreach (['sizes', 'flavors', 'fillings'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table): void {
                $table->unsignedBigInteger('default_price')->default(0)->after('name');
            });
        }

        foreach (['cake_sizes', 'cake_flavors', 'cake_fillings'] as $pivotTable) {
            Schema::table($pivotTable, function (Blueprint $table): void {
                $table->unsignedBigInteger('additional_price')->nullable()->default(null)->change();
            });
        }
    }

    public function down(): void
    {
        foreach (['cake_sizes', 'cake_flavors', 'cake_fillings'] as $pivotTable) {
            Schema::table($pivotTable, function (Blueprint $table): void {
                $table->unsignedBigInteger('additional_price')->default(0)->nullable(false)->change();
            });
        }

        foreach (['sizes', 'flavors', 'fillings'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table): void {
                $table->dropColumn('default_price');
            });
        }
    }
};
