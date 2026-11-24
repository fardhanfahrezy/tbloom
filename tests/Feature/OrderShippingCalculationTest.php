<?php

use App\Models\Cake;
use App\Models\Category;
use App\Models\Order;
use App\Models\PickupDeliveryTimeSlot;
use App\Models\StoreSetting;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

beforeEach(function () {
    Cache::flush();

    StoreSetting::setValue('store_address', 'Jl. Mayor Sastraatmaja No.2, Margadadi, Kec. Indramayu, Jawa Barat 45211');
    StoreSetting::setValue('store_latitude', '-6.3264500');
    StoreSetting::setValue('store_longitude', '108.3200500');
    StoreSetting::setValue('shipping_base_fee', '10000');
    StoreSetting::setValue('shipping_base_distance_km', '2');
    StoreSetting::setValue('shipping_rate_per_km', '3000');
    StoreSetting::setValue('shipping_max_distance_km', '0');
    StoreSetting::setValue('midtrans_fee_type', 'percent');
    StoreSetting::setValue('midtrans_fee_value', '2');

    config()->set('services.midtrans.server_key', 'SB-Mid-server-test-key');
    config()->set('services.midtrans.client_key', 'SB-Mid-client-test-key');
});

test('customer can search address and reverse geocode via nominatim proxy', function () {
    Http::fake([
        'https://nominatim.openstreetmap.org/search*' => Http::response([
            [
                'display_name' => 'Jl. Jend. Sudirman, Indramayu, Jawa Barat',
                'lat' => '-6.3301000',
                'lon' => '108.3255000',
            ],
        ], 200),
        'https://nominatim.openstreetmap.org/reverse*' => Http::response([
            'display_name' => 'Margadadi, Kec. Indramayu, Jawa Barat',
        ], 200),
    ]);

    $customer = User::factory()->create();

    $this->actingAs($customer)
        ->getJson(route('orders.shipping.search', ['q' => 'Jl. Sudirman Indramayu']))
        ->assertOk()
        ->assertJsonPath('results.0.display_name', 'Jl. Jend. Sudirman, Indramayu, Jawa Barat')
        ->assertJsonPath('results.0.latitude', -6.3301);

    $this->actingAs($customer)
        ->getJson(route('orders.shipping.reverse', ['latitude' => -6.3301, 'longitude' => 108.3255]))
        ->assertOk()
        ->assertJsonPath('address', 'Margadadi, Kec. Indramayu, Jawa Barat');
});

test('preview and checkout calculate delivery fee via OSRM and apply midtrans percent fee on subtotal plus shipping', function () {
    Http::fake([
        'https://router.project-osrm.org/route/*' => Http::response([
            'routes' => [
                [
                    'distance' => 4200, // 4.2 km -> base 2km (10.000) + ceil(2.2)=3km * 3.000 = 19.000
                    'duration' => 600,
                    'geometry' => [
                        'coordinates' => [
                            [108.32005, -6.32645],
                            [108.34005, -6.34000],
                        ],
                    ],
                ],
            ],
        ], 200),
        'https://app.sandbox.midtrans.com/snap/v1/transactions' => Http::response([
            'token' => 'snap-token-shipping-123',
        ], 201),
    ]);

    $customer = User::factory()->create();
    $category = Category::factory()->create(['is_active' => true]);
    $cake = Cake::factory()->create([
        'category_id' => $category->id,
        'base_price' => 200000,
        'minimum_order_days' => 1,
        'is_active' => true,
    ]);
    $slot = PickupDeliveryTimeSlot::query()->create([
        'label' => '13:00 - 15:00',
        'start_time' => '13:00:00',
        'end_time' => '15:00:00',
        'is_active' => true,
    ]);
    $requiredDate = now('Asia/Jakarta')->addDays(2)->toDateString();

    // subtotal = 200.000, delivery_fee = 19.000, payment_base = 219.000, 2% = 4.380, total = 223.380
    $this->actingAs($customer)
        ->postJson(route('orders.preview'), [
            'cake_id' => $cake->id,
            'required_date' => $requiredDate,
            'fulfillment_method' => 'delivery',
            'delivery_latitude' => -6.3400000,
            'delivery_longitude' => 108.3400500,
            'payment_method' => 'midtrans',
        ])
        ->assertOk()
        ->assertJsonPath('shipping.distance_km', 4.2)
        ->assertJsonPath('shipping.delivery_fee', 19000)
        ->assertJsonPath('pricing.delivery_fee', 19000)
        ->assertJsonPath('pricing.payment_fee', 4380)
        ->assertJsonPath('pricing.total_price', 223380);

    $this->actingAs($customer)->post(route('orders.store'), [
        'cake_id' => $cake->id,
        'required_date' => $requiredDate,
        'recipient_name' => 'Budi Santoso',
        'cake_message' => 'Happy Birthday',
        'fulfillment_method' => 'delivery',
        'delivery_address' => 'Jl. Raya Margadadi No. 10, Indramayu',
        'delivery_latitude' => -6.3400000,
        'delivery_longitude' => 108.3400500,
        'delivery_fee' => 1, // Tampered value must be ignored
        'delivery_time' => $slot->label,
        'payment_method' => 'midtrans',
    ])->assertRedirect();

    $order = Order::query()->latest('id')->firstOrFail();

    expect($order->delivery_fee)->toBe(19000)
        ->and($order->delivery_distance_km)->toBe(4.2)
        ->and($order->payment_fee)->toBe(4380)
        ->and($order->total_price)->toBe(223380);

    Http::assertSent(function ($request) {
        if (! str_contains($request->url(), 'snap/v1/transactions')) {
            return false;
        }

        $items = $request['item_details'] ?? [];

        return collect($items)->contains(fn ($item) => ($item['id'] ?? '') === 'DELIVERY-FEE' && ($item['price'] ?? 0) === 19000);
    });
});

test('delivery checkout rejects missing coordinates or distances beyond max limit when configured', function () {
    Http::fake([
        'https://router.project-osrm.org/route/*' => Http::response([
            'routes' => [
                [
                    'distance' => 30000, // 30 km
                    'duration' => 2400,
                    'geometry' => ['coordinates' => []],
                ],
            ],
        ], 200),
    ]);

    StoreSetting::setValue('shipping_max_distance_km', '15');

    $customer = User::factory()->create();
    $category = Category::factory()->create(['is_active' => true]);
    $cake = Cake::factory()->create([
        'category_id' => $category->id,
        'base_price' => 150000,
        'minimum_order_days' => 1,
        'is_active' => true,
    ]);
    $slot = PickupDeliveryTimeSlot::query()->create([
        'label' => '10:00 - 12:00',
        'start_time' => '10:00:00',
        'end_time' => '12:00:00',
        'is_active' => true,
    ]);
    $requiredDate = now('Asia/Jakarta')->addDays(2)->toDateString();

    $this->actingAs($customer)->post(route('orders.store'), [
        'cake_id' => $cake->id,
        'required_date' => $requiredDate,
        'recipient_name' => 'Siti',
        'cake_message' => 'HBD',
        'fulfillment_method' => 'delivery',
        'delivery_address' => 'Alamat tanpa koordinat',
        'delivery_time' => $slot->label,
        'payment_method' => 'midtrans',
    ])->assertSessionHasErrors('delivery_address');

    $this->actingAs($customer)->post(route('orders.store'), [
        'cake_id' => $cake->id,
        'required_date' => $requiredDate,
        'recipient_name' => 'Siti',
        'cake_message' => 'HBD',
        'fulfillment_method' => 'delivery',
        'delivery_address' => 'Alamat jauh 30km',
        'delivery_latitude' => -6.5000000,
        'delivery_longitude' => 108.5000000,
        'delivery_time' => $slot->label,
        'payment_method' => 'midtrans',
    ])->assertSessionHasErrors('delivery_address');
});

test('admin can update store location and shipping tariff settings', function () {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)->patch(route('admin.orders.shipping-settings'), [
        'store_address' => 'Jl. Mayor Sastraatmaja No.2, Indramayu',
        'store_latitude' => -6.3265,
        'store_longitude' => 108.3201,
        'shipping_base_fee' => 12000,
        'shipping_base_distance_km' => 3,
        'shipping_rate_per_km' => 3500,
        'shipping_max_distance_km' => 0,
    ])->assertRedirect();

    expect(StoreSetting::getValue('shipping_base_fee'))->toBe('12000')
        ->and(StoreSetting::getValue('shipping_rate_per_km'))->toBe('3500')
        ->and(StoreSetting::getValue('shipping_max_distance_km'))->toBe('0');
});
