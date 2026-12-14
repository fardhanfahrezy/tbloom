<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notification_settings', function (Blueprint $table) {
            $table->id();
            $table->boolean('is_enabled')->default(false);
            $table->string('admin_whatsapp_number', 30)->nullable();
            $table->text('fonnte_token')->nullable();
            $table->text('webhook_secret')->nullable();
            $table->json('enabled_events')->nullable();
            $table->foreignId('updated_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('notification_outbox', function (Blueprint $table) {
            $table->id();
            $table->string('idempotency_key')->unique();
            $table->string('event_name', 60);
            $table->foreignId('order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->string('recipient_type', 20);
            $table->string('recipient_phone', 30);
            $table->text('message');
            $table->string('status', 20)->default('pending');
            $table->string('provider_message_id', 100)->nullable()->index();
            $table->string('provider_delivery_status', 40)->nullable();
            $table->string('last_webhook_hash', 64)->nullable();
            $table->unsignedSmallInteger('attempts')->default(0);
            $table->unsignedSmallInteger('max_attempts')->default(3);
            $table->text('last_error')->nullable();
            $table->timestamp('dispatched_at')->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'created_at']);
            $table->index(['event_name', 'created_at']);
        });

        Schema::create('notification_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('outbox_id')->nullable()->constrained('notification_outbox')->nullOnDelete();
            $table->foreignId('order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->string('event_name', 60);
            $table->string('recipient_type', 20);
            $table->string('recipient_phone', 30);
            $table->text('message');
            $table->string('status', 20);
            $table->string('provider_message_id', 100)->nullable()->index();
            $table->unsignedSmallInteger('attempt_number')->default(1);
            $table->unsignedSmallInteger('http_status')->nullable();
            $table->json('provider_response')->nullable();
            $table->text('error_message')->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'created_at']);
            $table->index(['event_name', 'status']);
            $table->index(['recipient_phone']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notification_logs');
        Schema::dropIfExists('notification_outbox');
        Schema::dropIfExists('notification_settings');
    }
};
