<?php

use App\Models\Cake;
use App\Models\Category;
use App\Models\DailyVisitStat;
use App\Models\Filling;
use App\Models\Flavor;
use App\Models\Size;
use App\Models\StoreSetting;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('editorial landing page renders up to 4 featured active cakes and records daily visit', function () {
    $activeCategory = Category::factory()->create(['name' => 'Vintage Cake', 'slug' => 'vintage-cake', 'is_active' => true]);
    $inactiveCategory = Category::factory()->create(['is_active' => false]);

    Cake::factory()->count(5)->create([
        'category_id' => $activeCategory->id,
        'is_active' => true,
    ]);
    Cake::factory()->create([
        'category_id' => $activeCategory->id,
        'name' => 'Hidden Draft Cake',
        'is_active' => false,
    ]);
    Cake::factory()->create([
        'category_id' => $inactiveCategory->id,
        'name' => 'Inactive Category Cake',
        'is_active' => true,
    ]);

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('welcome')
            ->has('featuredCakes', 4)
            ->where('whatsappUrl', fn (string $url): bool => str_starts_with($url, 'https://wa.me/'))
        );

    expect(DailyVisitStat::query()->sum('visits_count'))->toBe(1);
});

test('public catalog page renders active cakes and filters by category slug and search term', function () {
    $catA = Category::factory()->create(['slug' => 'bento']);
    $catB = Category::factory()->create(['slug' => 'floral']);

    Cake::factory()->create(['category_id' => $catA->id, 'name' => 'Ribbon Bento']);
    Cake::factory()->create(['category_id' => $catB->id, 'name' => 'Meadow Floral']);
    Cake::factory()->create(['category_id' => $catB->id, 'name' => 'Hidden Cake', 'is_active' => false]);

    $this->get(route('catalog.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('katalog/index')
            ->has('categories', 2)
            ->has('cakes', 2)
        );

    $this->get(route('catalog.index', ['category' => 'bento']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('cakes', 1)
            ->where('cakes.0.name', 'Ribbon Bento')
        );

    $this->get(route('catalog.index', ['search' => 'Meadow']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('cakes', 1)
            ->where('cakes.0.name', 'Meadow Floral')
        );
});

test('public cake detail shows active options and returns 404 for inactive cake', function () {
    $category = Category::factory()->create(['is_active' => true]);
    $cake = Cake::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    $size = Size::factory()->create(['name' => 'Medium 20cm', 'is_active' => true]);
    $cake->sizes()->attach($size->id, ['additional_price' => 50000]);

    $this->get(route('cakes.show', $cake->slug))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('cakes/show')
            ->where('cake.id', $cake->id)
            ->has('cake.sizes', 1)
            ->where('cake.sizes.0.additional_price', 50000)
        );

    $inactiveCake = Cake::factory()->create(['category_id' => $category->id, 'is_active' => false]);
    $this->get(route('cakes.show', $inactiveCake->slug))->assertNotFound();
});

test('admin and owner are redirected from public catalog to their sidebar catalogs', function () {
    $category = Category::factory()->create(['is_active' => true]);
    $cake = Cake::factory()->create(['category_id' => $category->id, 'is_active' => true]);

    $admin = User::factory()->admin()->create();
    $owner = User::factory()->owner()->create();

    $this->actingAs($admin)
        ->get(route('catalog.index'))
        ->assertRedirect(route('admin.cakes.index'));

    $this->actingAs($admin)
        ->get(route('cakes.show', $cake->slug))
        ->assertRedirect(route('admin.cakes.show', $cake));

    $this->actingAs($admin)
        ->get(route('admin.cakes.show', $cake))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/cakes/show')
            ->where('cake.id', $cake->id)
        );

    $this->actingAs($owner)
        ->get(route('catalog.index'))
        ->assertRedirect(route('owner.catalog.index'));

    $this->actingAs($owner)
        ->get(route('cakes.show', $cake->slug))
        ->assertRedirect(route('owner.catalog.show', $cake->slug));

    $this->actingAs($owner)
        ->get(route('owner.catalog.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('owner/catalog/index')
            ->has('cakes', 1)
        );

    $this->actingAs($owner)
        ->get(route('owner.catalog.show', $cake->slug))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('owner/catalog/show')
            ->where('cake.id', $cake->id)
        );
});

test('daily visit stat is deduplicated per session and store setting cache invalidates on update', function () {
    $this->get(route('home'))->assertOk();
    $this->get(route('catalog.index'))->assertOk();

    expect(DailyVisitStat::query()->sum('visits_count'))->toBe(1);

    StoreSetting::setValue('default_daily_capacity', '7');
    expect(StoreSetting::getValue('default_daily_capacity'))->toBe('7');

    StoreSetting::setValue('default_daily_capacity', '9');
    expect(StoreSetting::getValue('default_daily_capacity'))->toBe('9');
});

test('catalog starting_price sums base_price and cheapest attached size, flavor, and filling across all views', function () {
    $category = Category::factory()->create(['is_active' => true]);
    $cake = Cake::factory()->create([
        'category_id' => $category->id,
        'base_price' => 10000,
        'is_active' => true,
    ]);

    $sizeSmall = Size::factory()->create(['default_price' => 30000, 'is_active' => true]);
    $sizeLarge = Size::factory()->create(['default_price' => 60000, 'is_active' => true]);
    $flavorDefault = Flavor::factory()->create(['default_price' => 15000, 'is_active' => true]);
    $flavorOverride = Flavor::factory()->create(['default_price' => 25000, 'is_active' => true]);
    $filling = Filling::factory()->create(['default_price' => 5000, 'is_active' => true]);

    $cake->sizes()->attach([
        $sizeSmall->id => ['additional_price' => null],
        $sizeLarge->id => ['additional_price' => null],
    ]);
    $cake->flavors()->attach([
        $flavorDefault->id => ['additional_price' => null],
        $flavorOverride->id => ['additional_price' => 10000],
    ]);
    $cake->fillings()->attach([
        $filling->id => ['additional_price' => null],
    ]);

    // 10000 (base) + 30000 (sizeSmall default) + 10000 (flavorOverride pivot) + 5000 (filling default) = 55000
    $expectedStartingPrice = 55000;

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('featuredCakes.0.starting_price', $expectedStartingPrice)
        );

    $this->get(route('catalog.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('cakes.0.starting_price', $expectedStartingPrice)
        );

    $admin = User::factory()->admin()->create();
    $this->actingAs($admin)
        ->get(route('admin.cakes.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('cakes.0.starting_price', $expectedStartingPrice)
        );

    $owner = User::factory()->owner()->create();
    $this->actingAs($owner)
        ->get(route('owner.catalog.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('cakes.0.starting_price', $expectedStartingPrice)
        );
});
