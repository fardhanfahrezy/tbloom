<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->string('cake_message')->nullable()->change();
        });
    }

    public function down(): void
    {
        DB::table('orders')
            ->whereNull('cake_message')
            ->update(['cake_message' => '']);

        Schema::table('orders', function (Blueprint $table) {
            $table->string('cake_message')->nullable(false)->change();
        });
    }
};
