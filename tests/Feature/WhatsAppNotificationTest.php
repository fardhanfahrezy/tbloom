<?php

use App\Enums\FulfillmentMethod;
use App\Enums\NotificationEventType;
use App\Enums\NotificationOutboxStatus;
use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Events\OrderCreated;
use App\Models\Cake;
use App\Models\DailyCapacity;
use App\Models\NotificationLog;
use App\Models\NotificationOutbox;
use App\Models\NotificationSetting;
use App\Models\Order;
use App\Models\Payment;
use App\Models\PickupDeliveryTimeSlot;
use App\Models\StoreSetting;
use App\Models\User;
use App\Services\OrderLifecycleService;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;

function createSampleOrderForNotification(User $customer, Cake $cake, OrderStatus $status = OrderStatus::Pending, PaymentStatus $paymentStatus = PaymentStatus::Unpaid): Order
{
    $date = now('Asia/Jakarta')->addDays(3)->toDateString();

    $order = Order::query()->create([
        'order_number' => 'TBL-WA-'.strtoupper(bin2hex(random_bytes(3))),
        'user_id' => $customer->id,
        'cake_id' => $cake->id,
        'order_date' => now('Asia/Jakarta')->toDateString(),
        'required_date' => $date,
        'recipient_name' => $customer->name,
        'fulfillment_method' => FulfillmentMethod::Pickup->value,
        'delivery_date' => $date,
        'delivery_time' => '10:00 - 12:00',
        'payment_method' => PaymentMethod::Midtrans->value,
        'base_price_snapshot' => 150000,
        'size_price_snapshot' => 0,
        'flavor_price_snapshot' => 0,
        'filling_price_snapshot' => 0,
        'delivery_fee' => 0,
        'payment_fee' => 4000,
        'total_price' => 154000,
        'payment_status' => $paymentStatus->value,
        'order_status' => $status->value,
    ]);

    Payment::query()->create([
        'order_id' => $order->id,
        'provider' => PaymentMethod::Midtrans->value,
        'gross_amount' => 154000,
        'fee_amount' => 4000,
        'status' => 'pending',
    ]);

    return $order;
}

test('non-admin users cannot access admin notification endpoints', function () {
    $customer = User::factory()->create();
    $owner = User::factory()->owner()->create();

    $this->actingAs($customer)->get(route('admin.notifications.index'))->assertForbidden();
    $this->actingAs($owner)->get(route('admin.notifications.index'))->assertForbidden();
    $this->actingAs($customer)->put(route('admin.notifications.settings.update'), [])->assertForbidden();
    $this->actingAs($customer)->post(route('admin.notifications.test'), [])->assertForbidden();
});

test('admin can configure fonnte settings without exposing token and send test message', function () {
    Http::fake([
        'https://api.fonnte.com/send' => Http::response([
            'status' => true,
            'id' => ['msg-test-001'],
        ], 200),
    ]);

    $admin = User::factory()->admin()->create();
    StoreSetting::setValue('whatsapp_admin_number', '628111111111');

    $this->actingAs($admin)
        ->put(route('admin.notifications.settings.update'), [
            'is_enabled' => true,
            'admin_whatsapp_number' => '081234567890',
            'fonnte_token' => 'secret-fonnte-token-9876',
            'webhook_secret' => 'wh-secret-123',
            'enabled_events' => NotificationEventType::businessEventValues(),
        ])
        ->assertRedirect();

    $setting = NotificationSetting::current();
    expect($setting->is_enabled)->toBeTrue()
        ->and($setting->admin_whatsapp_number)->toBe('6281234567890')
        ->and($setting->resolvedToken())->toBe('secret-fonnte-token-9876')
        ->and(StoreSetting::getValue('whatsapp_admin_number'))->toBe('628111111111');

    $this->actingAs($admin)
        ->get(route('admin.notifications.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/notifications/index')
            ->where('setting.has_token', true)
            ->where('setting.masked_token', fn (string $masked): bool => str_ends_with($masked, '9876') && ! str_contains($masked, 'secret-fonnte-token'))
            ->where('setting.is_enabled', true)
        );

    $this->actingAs($admin)
        ->post(route('admin.notifications.test'), [
            'target_phone' => '081234567890',
            'message' => 'Tes notifikasi Fonnte',
        ])
        ->assertRedirect();

    $outbox = NotificationOutbox::query()->where('event_name', 'TestMessage')->firstOrFail();
    expect($outbox->status)->toBe(NotificationOutboxStatus::Sent)
        ->and($outbox->provider_message_id)->toBe('msg-test-001');
});

test('order creation dispatches OrderCreated notifications without blocking checkout even when fonnte fails', function () {
    config()->set('queue.default', 'sync');

    Http::fake([
        'https://api.fonnte.com/send' => Http::response([
            'status' => false,
            'reason' => 'Device disconnected',
        ], 500),
    ]);

    NotificationSetting::query()->create([
        'is_enabled' => true,
        'admin_whatsapp_number' => '6281200001111',
        'fonnte_token' => 'token-valid',
        'enabled_events' => NotificationEventType::businessEventValues(),
    ]);

    $customer = User::factory()->create(['phone' => '6281299990000']);
    $cake = Cake::factory()->create(['minimum_order_days' => 2, 'is_active' => true]);
    $slot = PickupDeliveryTimeSlot::factory()->create(['is_active' => true]);
    $date = now('Asia/Jakarta')->addDays(3)->toDateString();
    DailyCapacity::factory()->create(['production_date' => $date, 'max_capacity' => 5, 'used_capacity' => 0]);

    $this->actingAs($customer)
        ->post(route('orders.store'), [
            'cake_id' => $cake->id,
            'required_date' => $date,
            'delivery_time' => $slot->label,
            'recipient_name' => 'Alya',
            'fulfillment_method' => FulfillmentMethod::Pickup->value,
            'payment_method' => PaymentMethod::Cash->value,
        ])
        ->assertRedirect();

    expect(Order::query()->count())->toBe(1);
    expect(NotificationOutbox::query()->where('event_name', 'OrderCreated')->count())->toBe(2);
    expect(NotificationLog::query()->where('event_name', 'OrderCreated')->where('status', 'failed')->count())->toBeGreaterThanOrEqual(2);
});

test('payment, status change, cancellation, and completion events send notifications idempotently with fallback admin number', function () {
    config()->set('queue.default', 'sync');

    Http::fake([
        'https://api.fonnte.com/send' => Http::response([
            'status' => true,
            'id' => ['fonnte-msg-777'],
        ], 200),
    ]);

    StoreSetting::setValue('whatsapp_admin_number', '6281355556666');
    NotificationSetting::query()->create([
        'is_enabled' => true,
        'admin_whatsapp_number' => null,
        'fonnte_token' => 'token-valid',
        'enabled_events' => NotificationEventType::businessEventValues(),
    ]);

    $admin = User::factory()->admin()->create();
    $customer = User::factory()->create(['phone' => '6281211112222']);
    $cake = Cake::factory()->create();

    $order = createSampleOrderForNotification($customer, $cake, OrderStatus::AwaitingPayment, PaymentStatus::Pending);

    // Idempotency check for OrderCreated
    OrderCreated::dispatch($order);
    OrderCreated::dispatch($order);
    expect(NotificationOutbox::query()->where('order_id', $order->id)->where('event_name', 'OrderCreated')->count())->toBe(2);

    // Admin phone fell back to store_settings
    expect(
        NotificationOutbox::query()
            ->where('order_id', $order->id)
            ->where('recipient_type', 'admin')
            ->value('recipient_phone')
    )->toBe('6281355556666');

    // PaymentSucceeded via OrderLifecycleService (does not duplicate OrderStatusChanged)
    app(OrderLifecycleService::class)->applyPaymentOutcome($order, [
        'transaction_status' => 'settlement',
        'fraud_status' => 'accept',
        'transaction_id' => 'mid-1',
        'payment_type' => 'qris',
    ]);

    expect(NotificationOutbox::query()->where('order_id', $order->id)->where('event_name', 'PaymentSucceeded')->count())->toBe(2);
    expect(NotificationOutbox::query()->where('order_id', $order->id)->where('event_name', 'OrderStatusChanged')->count())->toBe(0);

    // OrderStatusChanged via Admin order update to Processing
    $this->actingAs($admin)
        ->patch(route('admin.orders.status', $order), [
            'order_status' => OrderStatus::Processing->value,
        ])
        ->assertRedirect();

    expect(NotificationOutbox::query()->where('order_id', $order->id)->where('event_name', 'OrderStatusChanged')->count())->toBe(1);

    // OrderCompleted via Admin order update (does not duplicate OrderStatusChanged)
    $this->actingAs($admin)
        ->patch(route('admin.orders.status', $order), [
            'order_status' => OrderStatus::Completed->value,
        ])
        ->assertRedirect();

    expect(NotificationOutbox::query()->where('order_id', $order->id)->where('event_name', 'OrderCompleted')->count())->toBe(2);
    expect(NotificationOutbox::query()->where('order_id', $order->id)->where('event_name', 'OrderStatusChanged')->count())->toBe(1);

    // PaymentFailed via Midtrans expire (does not duplicate OrderCancelled)
    $order2 = createSampleOrderForNotification($customer, $cake, OrderStatus::AwaitingPayment, PaymentStatus::Pending);
    app(OrderLifecycleService::class)->applyPaymentOutcome($order2, [
        'transaction_status' => 'expire',
        'transaction_id' => 'mid-2',
    ]);

    expect(NotificationOutbox::query()->where('order_id', $order2->id)->where('event_name', 'PaymentFailed')->count())->toBe(2);
    expect(NotificationOutbox::query()->where('order_id', $order2->id)->where('event_name', 'OrderCancelled')->count())->toBe(0);

    // OrderCancelled via Admin rejection
    $order3 = createSampleOrderForNotification($customer, $cake, OrderStatus::Pending, PaymentStatus::Paid);
    $this->actingAs($admin)
        ->patch(route('admin.orders.status', $order3), [
            'order_status' => OrderStatus::Rejected->value,
            'notes' => 'Stok bahan habis',
        ])
        ->assertRedirect();

    expect(NotificationOutbox::query()->where('order_id', $order3->id)->where('event_name', 'OrderCancelled')->count())->toBe(2);
    expect(NotificationOutbox::query()->where('order_id', $order3->id)->where('event_name', 'OrderStatusChanged')->count())->toBe(0);
});

test('missing admin whatsapp number skips admin notification and records reason in logs', function () {
    config()->set('queue.default', 'sync');
    Http::fake();

    NotificationSetting::query()->create([
        'is_enabled' => true,
        'admin_whatsapp_number' => null,
        'fonnte_token' => 'token-valid',
        'enabled_events' => NotificationEventType::businessEventValues(),
    ]);

    $customer = User::factory()->create(['phone' => '6281211112222']);
    $cake = Cake::factory()->create();
    $order = createSampleOrderForNotification($customer, $cake);

    OrderCreated::dispatch($order);

    $skippedLog = NotificationLog::query()
        ->where('order_id', $order->id)
        ->where('recipient_type', 'admin')
        ->where('status', 'skipped')
        ->first();

    expect($skippedLog)->not->toBeNull()
        ->and($skippedLog->error_message)->toContain('Nomor WhatsApp admin belum dikonfigurasi');
});

test('fonnte webhook verifies secret, updates delivery status idempotently, and admin can retry failed outbox', function () {
    config()->set('queue.default', 'sync');

    NotificationSetting::query()->create([
        'is_enabled' => true,
        'admin_whatsapp_number' => '6281200001111',
        'fonnte_token' => 'token-valid',
        'webhook_secret' => 'fonnte-secret-xyz',
        'enabled_events' => NotificationEventType::businessEventValues(),
    ]);

    $outbox = NotificationOutbox::query()->create([
        'idempotency_key' => 'webhook-test-1',
        'event_name' => 'OrderCreated',
        'recipient_type' => 'customer',
        'recipient_phone' => '6281211112222',
        'message' => 'Halo',
        'status' => NotificationOutboxStatus::Sent,
        'provider_message_id' => 'fn-999',
        'attempts' => 1,
        'max_attempts' => 3,
    ]);

    // Invalid secret rejected
    $this->postJson(route('api.webhooks.fonnte.status'), [
        'id' => 'fn-999',
        'status' => 'delivered',
    ], ['X-Fonnte-Secret' => 'wrong-secret'])->assertForbidden();

    // Secret passed solely via query string is rejected
    $this->postJson(route('api.webhooks.fonnte.status', ['secret' => 'fonnte-secret-xyz']), [
        'id' => 'fn-999',
        'status' => 'delivered',
    ])->assertForbidden();

    // Valid secret updates outbox
    $this->postJson(route('api.webhooks.fonnte.status'), [
        'id' => 'fn-999',
        'stateid' => '1',
        'status' => 'delivered',
        'state' => '1',
    ], ['X-Fonnte-Secret' => 'fonnte-secret-xyz'])->assertOk();

    expect($outbox->fresh()->provider_delivery_status)->toBe('delivered');
    expect(NotificationLog::query()->where('outbox_id', $outbox->id)->count())->toBe(1);

    // Duplicate callback is idempotent
    $this->postJson(route('api.webhooks.fonnte.status'), [
        'id' => 'fn-999',
        'stateid' => '1',
        'status' => 'delivered',
        'state' => '1',
    ], ['X-Fonnte-Secret' => 'fonnte-secret-xyz'])
        ->assertOk()
        ->assertJson(['message' => 'Sudah diproses.']);

    expect(NotificationLog::query()->where('outbox_id', $outbox->id)->count())->toBe(1);

    // Admin retry failed outbox
    $failedOutbox = NotificationOutbox::query()->create([
        'idempotency_key' => 'retry-test-1',
        'event_name' => 'OrderCreated',
        'recipient_type' => 'customer',
        'recipient_phone' => '6281211112222',
        'message' => 'Ulangi',
        'status' => NotificationOutboxStatus::Failed,
        'attempts' => 3,
        'max_attempts' => 3,
        'last_error' => 'Timeout',
    ]);

    Http::fake([
        'https://api.fonnte.com/send' => Http::response(['status' => true, 'id' => ['fn-retry-1']], 200),
    ]);

    $admin = User::factory()->admin()->create();
    $this->actingAs($admin)
        ->post(route('admin.notifications.retry', $failedOutbox))
        ->assertRedirect();

    expect($failedOutbox->fresh()->status)->toBe(NotificationOutboxStatus::Sent)
        ->and($failedOutbox->fresh()->provider_message_id)->toBe('fn-retry-1');
});
