<?php

namespace App\Http\Controllers\Owner;

use App\Enums\PaymentStatus;
use App\Http\Controllers\Controller;
use App\Models\Cake;
use App\Models\Category;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CatalogController extends Controller
{
    public function index(Request $request): Response
    {
        $selectedCategory = $request->string('category')->trim()->toString();
        $search = $request->string('search')->trim()->toString();
        $statusFilter = $request->string('status')->trim()->toString();

        $categories = Category::query()
            ->orderBy('name')
            ->get(['id', 'name', 'slug']);

        $cakes = Cake::query()
            ->with([
                'category:id,name,slug,is_active',
                'sizes:id,default_price',
                'flavors:id,default_price',
                'fillings:id,default_price',
            ])
            ->withCount('orders')
            ->withSum([
                'orders as paid_revenue' => fn ($query) => $query->where('payment_status', PaymentStatus::Paid->value),
            ], 'total_price')
            ->filterCatalog($search, $selectedCategory)
            ->when($statusFilter === 'active', fn ($query) => $query->where('is_active', true))
            ->when($statusFilter === 'inactive', fn ($query) => $query->where('is_active', false))
            ->latest('id')
            ->get()
            ->map(fn (Cake $cake): array => [
                'id' => $cake->id,
                'name' => $cake->name,
                'slug' => $cake->slug,
                'description' => $cake->description,
                'image_url' => $cake->image_url,
                'base_price' => $cake->base_price,
                'starting_price' => $cake->startingPrice(),
                'production_days' => $cake->production_days,
                'minimum_order_days' => $cake->minimum_order_days,
                'allow_image_upload' => $cake->allow_image_upload,
                'is_active' => $cake->is_active,
                'orders_count' => (int) ($cake->getAttribute('orders_count') ?? 0),
                'paid_revenue' => (int) ($cake->getAttribute('paid_revenue') ?? 0),
                'category' => $cake->category ? [
                    'id' => $cake->category->id,
                    'name' => $cake->category->name,
                    'slug' => $cake->category->slug,
                ] : null,
            ]);

        return Inertia::render('owner/catalog/index', [
            'categories' => $categories,
            'cakes' => $cakes,
            'filters' => [
                'category' => $selectedCategory,
                'search' => $search,
                'status' => $statusFilter,
            ],
        ]);
    }

    public function show(Cake $cake): Response
    {
        $cake->load([
            'category:id,name,slug,is_active',
            'sizes' => fn ($query) => $query->orderBy('name'),
            'flavors' => fn ($query) => $query->orderBy('name'),
            'fillings' => fn ($query) => $query->orderBy('name'),
            'decorations' => fn ($query) => $query->orderBy('sort_order')->orderBy('id'),
        ]);

        $ordersCount = $cake->orders()->count();
        $paidRevenue = (int) $cake->orders()
            ->where('payment_status', PaymentStatus::Paid->value)
            ->sum('total_price');

        return Inertia::render('owner/catalog/show', [
            'cake' => [
                'id' => $cake->id,
                'name' => $cake->name,
                'slug' => $cake->slug,
                'description' => $cake->description,
                'image_url' => $cake->image_url,
                'base_price' => $cake->base_price,
                'starting_price' => $cake->startingPrice(),
                'allow_image_upload' => $cake->allow_image_upload,
                'production_days' => $cake->production_days,
                'minimum_order_days' => $cake->minimum_order_days,
                'is_active' => $cake->is_active,
                'orders_count' => $ordersCount,
                'paid_revenue' => $paidRevenue,
                'category' => $cake->category ? [
                    'id' => $cake->category->id,
                    'name' => $cake->category->name,
                    'is_active' => $cake->category->is_active,
                ] : null,
                'sizes' => $cake->sizes->map(fn ($s): array => [
                    'id' => $s->id,
                    'name' => $s->name,
                    'is_active' => (bool) $s->is_active,
                    'additional_price' => Cake::resolveOptionPrice($s),
                ])->values(),
                'flavors' => $cake->flavors->map(fn ($f): array => [
                    'id' => $f->id,
                    'name' => $f->name,
                    'is_active' => (bool) $f->is_active,
                    'additional_price' => Cake::resolveOptionPrice($f),
                ])->values(),
                'fillings' => $cake->fillings->map(fn ($fl): array => [
                    'id' => $fl->id,
                    'name' => $fl->name,
                    'is_active' => (bool) $fl->is_active,
                    'additional_price' => Cake::resolveOptionPrice($fl),
                ])->values(),
                'decorations' => $cake->decorations->map(fn ($d): array => [
                    'id' => $d->id,
                    'name' => $d->name,
                    'input_type' => $d->input_type,
                    'is_active' => (bool) $d->is_active,
                    'additional_price' => Cake::resolveOptionPrice($d),
                ])->values(),
            ],
        ]);
    }
}
