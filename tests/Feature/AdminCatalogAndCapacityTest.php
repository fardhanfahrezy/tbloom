<?php

use App\Enums\FulfillmentMethod;
use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Models\Cake;
use App\Models\Category;
use App\Models\DailyCapacity;
use App\Models\Decoration;
use App\Models\Filling;
use App\Models\Flavor;
use App\Models\Order;
use App\Models\Size;
use App\Models\StoreSetting;
use App\Models\User;
use App\Services\ImageUploadService;
use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

test('non-admin users cannot access admin catalog or capacity routes', function () {
    $customer = User::factory()->create();
    $this->actingAs($customer);

    $this->get(route('admin.dashboard'))->assertForbidden();
    $this->get(route('admin.categories.index'))->assertForbidden();
    $this->get(route('admin.cakes.index'))->assertForbidden();
    $this->get(route('admin.capacities.index'))->assertForbidden();
});

test('admin can manage categories and cannot delete category with existing cakes', function () {
    $admin = User::factory()->admin()->create();
    $this->actingAs($admin);

    $this->post(route('admin.categories.store'), [
        'name' => 'Korean Bento',
    ])->assertRedirect();

    $category = Category::query()->where('name', 'Korean Bento')->firstOrFail();
    expect($category->slug)->toBe('korean-bento');

    Cake::factory()->create(['category_id' => $category->id]);

    $this->delete(route('admin.categories.destroy', $category))
        ->assertSessionHasErrors('category');

    expect($category->fresh())->not->toBeNull();
});

test('admin can create and update cakes with option prices', function () {
    $admin = User::factory()->admin()->create();
    $this->actingAs($admin);

    $category = Category::factory()->create();
    $size = Size::factory()->create();
    $flavor = Flavor::factory()->create();
    $filling = Filling::factory()->create();

    $this->post(route('admin.cakes.store'), [
        'category_id' => $category->id,
        'name' => 'Signature Matcha Cake',
        'description' => 'Matcha sponge lembut',
        'base_price' => 210000,
        'allow_image_upload' => true,
        'production_days' => 2,
        'minimum_order_days' => 3,
        'is_active' => true,
        'sizes' => [['id' => $size->id, 'additional_price' => 45000]],
        'flavors' => [['id' => $flavor->id, 'additional_price' => 15000]],
        'fillings' => [['id' => $filling->id, 'additional_price' => 20000]],
    ])->assertRedirect(route('admin.cakes.index'));

    $cake = Cake::query()->where('name', 'Signature Matcha Cake')->firstOrFail();
    expect($cake->sizes()->first()?->pivot->additional_price)->toBe(45000);
    expect($cake->flavors()->first()?->pivot->additional_price)->toBe(15000);
    expect($cake->fillings()->first()?->pivot->additional_price)->toBe(20000);
});

test('admin can manage options sizes flavors and fillings', function () {
    $admin = User::factory()->admin()->create();
    $this->actingAs($admin);

    $this->post(route('admin.options.store', ['type' => 'flavors']), [
        'name' => 'Earl Grey',
    ])->assertRedirect();

    expect(Flavor::query()->where('name', 'Earl Grey')->exists())->toBeTrue();
});

test('admin cannot lower daily max_capacity below used_capacity', function () {
    $admin = User::factory()->admin()->create();
    $this->actingAs($admin);

    $date = now('Asia/Jakarta')->addDays(3)->toDateString();

    DailyCapacity::factory()->create([
        'production_date' => $date,
        'max_capacity' => 6,
        'used_capacity' => 4,
    ]);

    $this->post(route('admin.capacities.store'), [
        'production_date' => $date,
        'max_capacity' => 3,
        'is_closed' => false,
    ])->assertSessionHasErrors('max_capacity');

    $this->patch(route('admin.capacities.default'), [
        'default_daily_capacity' => 8,
    ])->assertRedirect();

    expect(StoreSetting::getValue('default_daily_capacity'))->toBe('8');
});

test('admin dashboard renders actionable orders and today-tomorrow schedule', function () {
    $admin = User::factory()->admin()->create();
    $customer = User::factory()->create(['name' => 'Rina Sari']);
    $cake = Cake::factory()->create(['name' => 'Strawberry Shortcake']);

    $now = now('Asia/Jakarta');
    $today = $now->toDateString();
    $tomorrow = $now->copy()->addDay()->toDateString();
    $nextWeek = $now->copy()->addDays(5)->toDateString();

    Order::query()->create([
        'order_number' => 'TBL-TEST-001',
        'user_id' => $customer->id,
        'cake_id' => $cake->id,
        'order_date' => $today,
        'required_date' => $today,
        'recipient_name' => 'Rina Sari',
        'fulfillment_method' => FulfillmentMethod::Pickup->value,
        'delivery_date' => $today,
        'delivery_time' => '10:00 - 12:00',
        'payment_method' => PaymentMethod::Cash->value,
        'base_price_snapshot' => 150000,
        'size_price_snapshot' => 0,
        'flavor_price_snapshot' => 0,
        'filling_price_snapshot' => 0,
        'delivery_fee' => 0,
        'payment_fee' => 0,
        'total_price' => 150000,
        'payment_status' => PaymentStatus::Pending->value,
        'order_status' => OrderStatus::Pending->value,
    ]);

    Order::query()->create([
        'order_number' => 'TBL-TEST-002',
        'user_id' => $customer->id,
        'cake_id' => $cake->id,
        'order_date' => $today,
        'required_date' => $tomorrow,
        'recipient_name' => 'Budi',
        'fulfillment_method' => FulfillmentMethod::Delivery->value,
        'delivery_date' => $tomorrow,
        'delivery_time' => '14:00 - 16:00',
        'payment_method' => PaymentMethod::Midtrans->value,
        'base_price_snapshot' => 200000,
        'size_price_snapshot' => 0,
        'flavor_price_snapshot' => 0,
        'filling_price_snapshot' => 0,
        'delivery_fee' => 15000,
        'payment_fee' => 4500,
        'total_price' => 219500,
        'payment_status' => PaymentStatus::Paid->value,
        'order_status' => OrderStatus::Processing->value,
    ]);

    Order::query()->create([
        'order_number' => 'TBL-TEST-003',
        'user_id' => $customer->id,
        'cake_id' => $cake->id,
        'order_date' => $today,
        'required_date' => $today,
        'recipient_name' => 'Ditolak',
        'fulfillment_method' => FulfillmentMethod::Pickup->value,
        'delivery_date' => $today,
        'delivery_time' => '16:00 - 18:00',
        'payment_method' => PaymentMethod::Cash->value,
        'base_price_snapshot' => 150000,
        'size_price_snapshot' => 0,
        'flavor_price_snapshot' => 0,
        'filling_price_snapshot' => 0,
        'delivery_fee' => 0,
        'payment_fee' => 0,
        'total_price' => 150000,
        'payment_status' => PaymentStatus::Failed->value,
        'order_status' => OrderStatus::Rejected->value,
    ]);

    Order::query()->create([
        'order_number' => 'TBL-TEST-004',
        'user_id' => $customer->id,
        'cake_id' => $cake->id,
        'order_date' => $today,
        'required_date' => $nextWeek,
        'recipient_name' => 'Nanti',
        'fulfillment_method' => FulfillmentMethod::Pickup->value,
        'delivery_date' => $nextWeek,
        'delivery_time' => '10:00 - 12:00',
        'payment_method' => PaymentMethod::Cash->value,
        'base_price_snapshot' => 150000,
        'size_price_snapshot' => 0,
        'flavor_price_snapshot' => 0,
        'filling_price_snapshot' => 0,
        'delivery_fee' => 0,
        'payment_fee' => 0,
        'total_price' => 150000,
        'payment_status' => PaymentStatus::Pending->value,
        'order_status' => OrderStatus::PaymentConfirmed->value,
    ]);

    $this->actingAs($admin)
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/dashboard')
            ->where('stats.pendingOrders', 2)
            ->has('actionableOrders', 2)
            ->where('actionableOrders.0.order_number', 'TBL-TEST-001')
            ->where('actionableOrders.1.order_number', 'TBL-TEST-004')
            ->has('upcomingSchedule', 2)
            ->where('upcomingSchedule.0.order_number', 'TBL-TEST-001')
            ->where('upcomingSchedule.0.schedule_day', 'today')
            ->where('upcomingSchedule.1.order_number', 'TBL-TEST-002')
            ->where('upcomingSchedule.1.schedule_day', 'tomorrow')
        );
});

it('throws instead of returning a broken path when public storage upload fails', function (): void {
    $file = UploadedFile::fake()->image('cake.png', 200, 200);

    $diskMock = Mockery::mock(Filesystem::class);
    $diskMock->shouldReceive('put')->andReturn(false);
    $diskMock->shouldReceive('putFileAs')->andReturn(false);

    Storage::shouldReceive('disk')
        ->with('public')
        ->andReturn($diskMock);

    $service = new ImageUploadService;

    expect(fn (): string => $service->storeAsWebp($file, 'cakes'))
        ->toThrow(RuntimeException::class);
});

it('uses master option default_price when cake option additional_price is null and allows per-cake override', function (): void {
    $admin = User::factory()->admin()->create();
    $category = Category::factory()->create();

    $this->actingAs($admin)
        ->post(route('admin.options.store', ['type' => 'sizes']), [
            'name' => 'Jumbo 24cm',
            'default_price' => 75000,
        ])
        ->assertRedirect();

    $size = Size::query()->where('name', 'Jumbo 24cm')->firstOrFail();
    expect($size->default_price)->toBe(75000);

    $this->actingAs($admin)
        ->post(route('admin.cakes.store'), [
            'category_id' => $category->id,
            'name' => 'Default Price Cake',
            'base_price' => 100000,
            'allow_image_upload' => false,
            'production_days' => 2,
            'minimum_order_days' => 2,
            'is_active' => true,
            'sizes' => [['id' => $size->id, 'additional_price' => null]],
        ])
        ->assertRedirect();

    $cake = Cake::query()->where('name', 'Default Price Cake')->firstOrFail();

    expect($cake->sizes()->first()?->pivot->additional_price)->toBeNull();
    expect(Cake::resolveOptionPrice($cake->sizes()->first()))->toBe(75000);

    // Updating master default_price automatically updates cakes using null pivot
    $this->actingAs($admin)
        ->patch(route('admin.options.update', ['type' => 'sizes', 'id' => $size->id]), [
            'name' => 'Jumbo 24cm',
            'default_price' => 85000,
            'is_active' => true,
        ])
        ->assertRedirect();

    expect(Cake::resolveOptionPrice($cake->fresh()->sizes()->first()))->toBe(85000);

    // Per-cake override takes precedence over master default_price
    $cake->sizes()->updateExistingPivot($size->id, ['additional_price' => 95000]);
    expect(Cake::resolveOptionPrice($cake->fresh()->sizes()->first()))->toBe(95000);
});

test('static decorations are seeded, cannot be created or deleted, and only default_price and is_active can be updated', function () {
    $admin = User::factory()->admin()->create();
    $this->actingAs($admin);

    $decorations = Decoration::query()->orderBy('sort_order')->get();
    expect($decorations->pluck('slug')->all())->toBe(['buah', 'mini-crown', 'mid-crown', 'big-crown'])
        ->and($decorations->where('slug', 'buah')->first()?->input_type)->toBe('checkbox')
        ->and($decorations->where('input_type', 'option')->count())->toBe(3);

    $buah = $decorations->firstWhere('slug', 'buah');

    $this->get(route('admin.options.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/options/index')
            ->has('decorations', 4)
            ->where('decorations.0.slug', 'buah')
            ->where('decorations.0.input_type', 'checkbox')
        );

    $this->post('/admin/options/decorations', [
        'name' => 'Pita Emas',
        'default_price' => 10000,
    ])->assertNotFound();

    $this->delete("/admin/options/decorations/{$buah->id}")
        ->assertMethodNotAllowed();

    $this->patch(route('admin.options.update', ['type' => 'decorations', 'id' => $buah->id]), [
        'name' => 'Nama Diubah',
        'default_price' => 15000,
        'is_active' => false,
    ])->assertRedirect();

    $buah->refresh();
    expect($buah->name)->toBe('Buah')
        ->and($buah->default_price)->toBe(15000)
        ->and($buah->is_active)->toBeFalse();
});

test('admin can attach decorations to a cake with default or overridden price', function () {
    $admin = User::factory()->admin()->create();
    $category = Category::factory()->create();
    $buah = Decoration::query()->where('slug', 'buah')->firstOrFail();
    $miniCrown = Decoration::query()->where('slug', 'mini-crown')->firstOrFail();
    $buah->update(['default_price' => 15000]);
    $miniCrown->update(['default_price' => 25000]);

    $this->actingAs($admin)
        ->post(route('admin.cakes.store'), [
            'category_id' => $category->id,
            'name' => 'Crown Birthday Cake',
            'base_price' => 200000,
            'allow_image_upload' => false,
            'production_days' => 2,
            'minimum_order_days' => 2,
            'is_active' => true,
            'decorations' => [
                ['id' => $buah->id, 'additional_price' => null],
                ['id' => $miniCrown->id, 'additional_price' => 30000],
            ],
        ])
        ->assertRedirect(route('admin.cakes.index'));

    $cake = Cake::query()->where('name', 'Crown Birthday Cake')->with('decorations')->firstOrFail();
    expect(Cake::resolveOptionPrice($cake->decorations->firstWhere('slug', 'buah')))->toBe(15000)
        ->and(Cake::resolveOptionPrice($cake->decorations->firstWhere('slug', 'mini-crown')))->toBe(30000)
        ->and($cake->startingPrice())->toBe(200000);
});
