<?php

use App\Enums\FulfillmentMethod;
use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Enums\UserRole;
use App\Models\Cake;
use App\Models\Order;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('non-owner users cannot access owner routes', function () {
    $admin = User::factory()->admin()->create();
    $this->actingAs($admin);

    $this->get(route('owner.dashboard'))->assertForbidden();
    $this->get(route('owner.admins.index'))->assertForbidden();
});

test('owner can view dashboard stats and manage admin accounts', function () {
    $owner = User::factory()->owner()->create();
    User::factory()->count(2)->create();

    $this->actingAs($owner);

    $this->get(route('owner.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('owner/dashboard')
            ->where('stats.totalCustomers', 2)
        );

    $this->post(route('owner.admins.store'), [
        'name' => 'Admin Operasional',
        'email' => 'admin.baru@tbloom.test',
        'phone' => '081299998888',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
    ])->assertRedirect();

    $createdAdmin = User::query()->where('email', 'admin.baru@tbloom.test')->firstOrFail();
    expect($createdAdmin->role)->toBe(UserRole::Admin)
        ->and($createdAdmin->is_active)->toBeTrue()
        ->and($createdAdmin->email_verified_at)->not->toBeNull()
        ->and($createdAdmin->phone_verified_at)->not->toBeNull();

    $this->patch(route('owner.admins.toggle-active', $createdAdmin))
        ->assertRedirect();

    expect($createdAdmin->fresh()->is_active)->toBeFalse();
});

test('owner dashboard includes monthly comparison, top cakes, and order status summary', function () {
    $owner = User::factory()->owner()->create();
    $customer = User::factory()->create();
    $cakeA = Cake::factory()->create(['name' => 'Berry Velvet']);
    $cakeB = Cake::factory()->create(['name' => 'Matcha Cream']);

    $now = now('Asia/Jakarta');
    $thisMonth = $now->toDateString();
    $lastMonth = $now->copy()->subMonthNoOverflow()->toDateString();

    Order::query()->create([
        'order_number' => 'TBL-OWN-001',
        'user_id' => $customer->id,
        'cake_id' => $cakeA->id,
        'order_date' => $thisMonth,
        'required_date' => $thisMonth,
        'recipient_name' => 'Sinta',
        'fulfillment_method' => FulfillmentMethod::Pickup->value,
        'delivery_date' => $thisMonth,
        'delivery_time' => '10:00 - 12:00',
        'payment_method' => PaymentMethod::Midtrans->value,
        'base_price_snapshot' => 250000,
        'size_price_snapshot' => 0,
        'flavor_price_snapshot' => 0,
        'filling_price_snapshot' => 0,
        'delivery_fee' => 0,
        'payment_fee' => 4500,
        'total_price' => 254500,
        'payment_status' => PaymentStatus::Paid->value,
        'order_status' => OrderStatus::Completed->value,
    ]);

    Order::query()->create([
        'order_number' => 'TBL-OWN-002',
        'user_id' => $customer->id,
        'cake_id' => $cakeA->id,
        'order_date' => $lastMonth,
        'required_date' => $lastMonth,
        'recipient_name' => 'Bima',
        'fulfillment_method' => FulfillmentMethod::Pickup->value,
        'delivery_date' => $lastMonth,
        'delivery_time' => '12:00 - 14:00',
        'payment_method' => PaymentMethod::Cash->value,
        'base_price_snapshot' => 150000,
        'size_price_snapshot' => 0,
        'flavor_price_snapshot' => 0,
        'filling_price_snapshot' => 0,
        'delivery_fee' => 0,
        'payment_fee' => 0,
        'total_price' => 150000,
        'payment_status' => PaymentStatus::Paid->value,
        'order_status' => OrderStatus::Processing->value,
    ]);

    Order::query()->create([
        'order_number' => 'TBL-OWN-003',
        'user_id' => $customer->id,
        'cake_id' => $cakeB->id,
        'order_date' => $thisMonth,
        'required_date' => $thisMonth,
        'recipient_name' => 'Dina',
        'fulfillment_method' => FulfillmentMethod::Pickup->value,
        'delivery_date' => $thisMonth,
        'delivery_time' => '14:00 - 16:00',
        'payment_method' => PaymentMethod::Cash->value,
        'base_price_snapshot' => 180000,
        'size_price_snapshot' => 0,
        'flavor_price_snapshot' => 0,
        'filling_price_snapshot' => 0,
        'delivery_fee' => 0,
        'payment_fee' => 0,
        'total_price' => 180000,
        'payment_status' => PaymentStatus::Pending->value,
        'order_status' => OrderStatus::Pending->value,
    ]);

    Order::query()->create([
        'order_number' => 'TBL-OWN-004',
        'user_id' => $customer->id,
        'cake_id' => $cakeB->id,
        'order_date' => $thisMonth,
        'required_date' => $thisMonth,
        'recipient_name' => 'Batal',
        'fulfillment_method' => FulfillmentMethod::Pickup->value,
        'delivery_date' => $thisMonth,
        'delivery_time' => '16:00 - 18:00',
        'payment_method' => PaymentMethod::Cash->value,
        'base_price_snapshot' => 180000,
        'size_price_snapshot' => 0,
        'flavor_price_snapshot' => 0,
        'filling_price_snapshot' => 0,
        'delivery_fee' => 0,
        'payment_fee' => 0,
        'total_price' => 180000,
        'payment_status' => PaymentStatus::Failed->value,
        'order_status' => OrderStatus::Rejected->value,
    ]);

    $this->actingAs($owner)
        ->get(route('owner.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('owner/dashboard')
            ->where('stats.totalRevenue', 400000)
            ->where('stats.currentMonthRevenue', 250000)
            ->where('stats.previousMonthRevenue', 150000)
            ->where('stats.totalOrders', 4)
            ->has('topCakes', 2)
            ->where('topCakes.0.slug', $cakeA->slug)
            ->where('topCakes.0.orders_count', 2)
            ->where('topCakes.1.slug', $cakeB->slug)
            ->where('topCakes.1.orders_count', 1)
            ->where('orderStatusSummary.awaiting', 1)
            ->where('orderStatusSummary.inProgress', 1)
            ->where('orderStatusSummary.completed', 1)
            ->where('orderStatusSummary.rejected', 1)
        );
});
