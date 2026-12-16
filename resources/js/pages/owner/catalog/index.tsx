import { Head, Link, router } from '@inertiajs/react';
import { CalendarClock, Eye, Search, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { CakeImage } from '@/components/cake-image-placeholder';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { formatRupiah } from '@/lib/utils';
import owner from '@/routes/owner';

type OwnerCakeItem = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    image_url: string | null;
    base_price: number;
    starting_price: number;
    production_days: number;
    minimum_order_days: number;
    allow_image_upload: boolean;
    is_active: boolean;
    orders_count: number;
    paid_revenue: number;
    category: {
        id: number;
        name: string;
        slug: string;
    } | null;
};

type CategoryItem = {
    id: number;
    name: string;
    slug: string;
};

type Props = {
    categories: CategoryItem[];
    cakes: OwnerCakeItem[];
    filters: {
        category: string;
        search: string;
        status: string;
    };
};

export default function OwnerCatalogIndex({
    categories,
    cakes,
    filters,
}: Props) {
    const [searchQuery, setSearchQuery] = useState(filters.search);

    const applyFilter = (
        categorySlug: string,
        searchValue: string,
        statusValue: string,
    ) => {
        router.get(
            owner.catalog.index(),
            {
                ...(categorySlug ? { category: categorySlug } : {}),
                ...(searchValue.trim() ? { search: searchValue.trim() } : {}),
                ...(statusValue ? { status: statusValue } : {}),
            },
            {
                preserveState: true,
                preserveScroll: true,
            },
        );
    };

    return (
        <>
            <Head title="Katalog Kue — Owner TBloom Cake" />

            <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6">
                <div className="space-y-1">
                    <h1 className="type-page-title">
                        Katalog Kue (Monitoring)
                    </h1>
                    <p className="max-w-[65ch] text-sm leading-relaxed text-muted-foreground">
                        Pantau seluruh produk katalog beserta status tayang,
                        jumlah pesanan, dan pendapatan per kue. Pengelolaan CRUD
                        produk dilakukan oleh tim Admin.
                    </p>
                </div>

                <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilter(
                                filters.category,
                                searchQuery,
                                filters.status,
                            );
                        }}
                        className="flex flex-1 gap-2 lg:max-w-sm"
                    >
                        <div className="relative flex-1">
                            <Search
                                aria-hidden="true"
                                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                            />
                            <Input
                                type="search"
                                aria-label="Cari produk kue"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Cari nama kue..."
                                className={
                                    searchQuery !== '' ? 'pr-9 pl-9' : 'pl-9'
                                }
                            />
                            {searchQuery !== '' && (
                                <button
                                    type="button"
                                    aria-label="Hapus pencarian"
                                    onClick={() => {
                                        setSearchQuery('');
                                        applyFilter(
                                            filters.category,
                                            '',
                                            filters.status,
                                        );
                                    }}
                                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-sm p-1 text-muted-foreground transition-colors hover:text-foreground"
                                >
                                    <X
                                        aria-hidden="true"
                                        className="size-3.5"
                                    />
                                </button>
                            )}
                        </div>
                        <Button type="submit" variant="secondary">
                            Cari
                        </Button>
                    </form>

                    <div className="grid gap-2 sm:grid-cols-2 lg:flex lg:items-center">
                        <div className="sm:w-52">
                            <NativeSelect
                                aria-label="Filter kategori"
                                value={filters.category}
                                onChange={(e) =>
                                    applyFilter(
                                        e.target.value,
                                        searchQuery,
                                        filters.status,
                                    )
                                }
                            >
                                <option value="">Semua Kategori</option>
                                {categories.map((category) => (
                                    <option
                                        key={category.id}
                                        value={category.slug}
                                    >
                                        {category.name}
                                    </option>
                                ))}
                            </NativeSelect>
                        </div>

                        <div className="sm:w-44">
                            <NativeSelect
                                aria-label="Filter status tayang"
                                value={filters.status}
                                onChange={(e) =>
                                    applyFilter(
                                        filters.category,
                                        searchQuery,
                                        e.target.value,
                                    )
                                }
                            >
                                <option value="">Semua Status</option>
                                <option value="active">Aktif</option>
                                <option value="inactive">Nonaktif</option>
                            </NativeSelect>
                        </div>
                    </div>
                </div>

                {cakes.length === 0 ? (
                    <div className="rounded-xl border border-border bg-card p-10 text-center">
                        <p className="text-base font-medium">
                            Belum ada produk kue yang sesuai filter saat ini.
                        </p>
                        {(filters.category !== '' ||
                            filters.search !== '' ||
                            filters.status !== '') && (
                            <Button
                                type="button"
                                variant="outline"
                                className="mt-4"
                                onClick={() => {
                                    setSearchQuery('');
                                    applyFilter('', '', '');
                                }}
                            >
                                Reset Filter
                            </Button>
                        )}
                    </div>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {cakes.map((cake) => (
                            <article
                                key={cake.id}
                                className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs"
                            >
                                <div className="aspect-[4/3] w-full overflow-hidden border-b border-border">
                                    <CakeImage
                                        name={cake.name}
                                        imageUrl={cake.image_url}
                                    />
                                </div>

                                <div className="flex flex-1 flex-col p-5">
                                    <div className="flex flex-wrap items-center gap-2">
                                        {cake.category && (
                                            <Badge variant="secondary">
                                                {cake.category.name}
                                            </Badge>
                                        )}
                                        <Badge
                                            variant={
                                                cake.is_active
                                                    ? 'outline'
                                                    : 'destructive'
                                            }
                                        >
                                            {cake.is_active
                                                ? 'Aktif'
                                                : 'Nonaktif'}
                                        </Badge>
                                    </div>

                                    <h2 className="type-card-title mt-2.5">
                                        {cake.name}
                                    </h2>

                                    <div className="mt-1">
                                        <span className="type-meta block text-muted-foreground">
                                            Mulai dari
                                        </span>
                                        <p className="type-numeral text-base font-bold text-primary">
                                            {formatRupiah(cake.starting_price)}
                                        </p>
                                    </div>

                                    <p className="type-meta type-numeral mt-1 flex items-center gap-1.5 text-muted-foreground">
                                        <CalendarClock
                                            aria-hidden="true"
                                            className="size-3.5"
                                        />
                                        Produksi {cake.production_days} hari •
                                        Min. H-{cake.minimum_order_days}
                                    </p>

                                    <div className="mt-4 flex items-center justify-between gap-2 rounded-lg bg-muted/50 px-3 py-2 text-xs">
                                        <span className="type-numeral flex items-center gap-1.5 font-medium text-foreground">
                                            <ShoppingBag
                                                aria-hidden="true"
                                                className="size-3.5 text-primary"
                                            />
                                            {cake.orders_count} pesanan
                                        </span>
                                        <span className="type-numeral font-semibold text-primary">
                                            {formatRupiah(cake.paid_revenue)}
                                        </span>
                                    </div>

                                    <div className="mt-4 pt-1">
                                        <Button
                                            asChild
                                            variant="outline"
                                            size="sm"
                                            className="w-full"
                                        >
                                            <Link
                                                href={owner.catalog.show({
                                                    cake: cake.slug,
                                                })}
                                            >
                                                <Eye
                                                    aria-hidden="true"
                                                    className="mr-1.5 size-3.5"
                                                />
                                                Detail &amp; Simulasi Harga
                                            </Link>
                                        </Button>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}

OwnerCatalogIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard Owner', href: owner.dashboard() },
        { title: 'Katalog Kue', href: owner.catalog.index() },
    ],
};
