<?php

namespace App\Http\Controllers;

use App\Models\Cake;
use App\Models\Category;
use App\Models\DailyVisitStat;
use App\Services\CapacityService;
use App\Support\WhatsAppUrl;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CatalogController extends Controller
{
    public function __construct(private CapacityService $capacityService) {}

    public function landing(): Response
    {
        DailyVisitStat::recordVisit();

        $featuredCakes = Cake::query()
            ->with([
                'category:id,name,slug',
                'sizes:id,default_price',
                'flavors:id,default_price',
                'fillings:id,default_price',
            ])
            ->where('is_active', true)
            ->whereHas('category', fn ($query) => $query->where('is_active', true))
            ->latest('id')
            ->limit(4)
            ->get()
            ->map(fn (Cake $cake): array => $this->formatCakeCard($cake));

        return Inertia::render('welcome', [
            'featuredCakes' => $featuredCakes,
        ]);
    }

    public function index(Request $request): Response|RedirectResponse
    {
        if ($request->user()?->isOwner()) {
            return to_route('owner.catalog.index', $request->only(['category', 'search']));
        }

        if ($request->user()?->isAdmin()) {
            return to_route('admin.cakes.index', $request->only(['category', 'search']));
        }

        DailyVisitStat::recordVisit();

        $selectedCategory = $request->string('category')->trim()->toString();
        $search = $request->string('search')->trim()->toString();

        $categories = Category::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'slug']);

        $cakes = Cake::query()
            ->with([
                'category:id,name,slug',
                'sizes:id,default_price',
                'flavors:id,default_price',
                'fillings:id,default_price',
            ])
            ->where('is_active', true)
            ->whereHas('category', fn ($query) => $query->where('is_active', true))
            ->when($selectedCategory !== '', function ($query) use ($selectedCategory): void {
                $query->whereHas('category', fn ($q) => $q->where('slug', $selectedCategory));
            })
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('name', 'ilike', "%{$search}%")
                        ->orWhere('description', 'ilike', "%{$search}%");
                });
            })
            ->latest('id')
            ->get()
            ->map(fn (Cake $cake): array => $this->formatCakeCard($cake));

        return Inertia::render('katalog/index', [
            'categories' => $categories,
            'cakes' => $cakes,
            'filters' => [
                'category' => $selectedCategory,
                'search' => $search,
            ],
        ]);
    }

    public function show(Request $request, Cake $cake): Response|RedirectResponse
    {
        if ($request->user()?->isOwner()) {
            return to_route('owner.catalog.show', $cake);
        }

        if ($request->user()?->isAdmin()) {
            return to_route('admin.cakes.show', $cake);
        }

        $cake->load([
            'category:id,name,slug,is_active',
            'sizes' => fn ($query) => $query->where('is_active', true)->orderBy('name'),
            'flavors' => fn ($query) => $query->where('is_active', true)->orderBy('name'),
            'fillings' => fn ($query) => $query->where('is_active', true)->orderBy('name'),
            'decorations' => fn ($query) => $query->where('is_active', true)->orderBy('sort_order')->orderBy('id'),
        ]);

        abort_unless($cake->is_active && ($cake->category->is_active ?? false), 404);

        return Inertia::render('cakes/show', [
            'cake' => [
                'id' => $cake->id,
                'name' => $cake->name,
                'slug' => $cake->slug,
                'description' => $cake->description,
                'image_url' => $cake->image_url,
                'base_price' => $cake->base_price,
                'allow_image_upload' => $cake->allow_image_upload,
                'production_days' => $cake->production_days,
                'minimum_order_days' => $cake->minimum_order_days,
                'category' => [
                    'id' => $cake->category->id,
                    'name' => $cake->category->name,
                    'slug' => $cake->category->slug,
                ],
                'sizes' => $cake->sizes->map(fn ($size): array => [
                    'id' => $size->id,
                    'name' => $size->name,
                    'additional_price' => Cake::resolveOptionPrice($size),
                ])->values(),
                'flavors' => $cake->flavors->map(fn ($flavor): array => [
                    'id' => $flavor->id,
                    'name' => $flavor->name,
                    'additional_price' => Cake::resolveOptionPrice($flavor),
                ])->values(),
                'fillings' => $cake->fillings->map(fn ($filling): array => [
                    'id' => $filling->id,
                    'name' => $filling->name,
                    'additional_price' => Cake::resolveOptionPrice($filling),
                ])->values(),
                'decorations' => $cake->decorations->map(fn ($decoration): array => [
                    'id' => $decoration->id,
                    'name' => $decoration->name,
                    'slug' => $decoration->slug,
                    'input_type' => $decoration->input_type,
                    'additional_price' => Cake::resolveOptionPrice($decoration),
                ])->values(),
            ],
            'earliestDateLabel' => $this->capacityService->earliestValidDate($cake)->format('d M Y'),
            'whatsappUrl' => WhatsAppUrl::customCakeUrl($cake->name),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatCakeCard(Cake $cake): array
    {
        return [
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
            'category' => $cake->category ? [
                'id' => $cake->category->id,
                'name' => $cake->category->name,
                'slug' => $cake->category->slug,
            ] : null,
        ];
    }
}
