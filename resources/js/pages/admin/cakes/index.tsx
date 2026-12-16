import { Head, Link, router } from '@inertiajs/react';
import { Eye, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { CakeImage } from '@/components/cake-image-placeholder';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { FlashBanner } from '@/components/flash-banner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { formatRupiah } from '@/lib/utils';
import admin from '@/routes/admin';

type CakeRow = {
    id: number;
    name: string;
    slug: string;
    image_url: string | null;
    base_price: number;
    starting_price: number;
    production_days: number;
    minimum_order_days: number;
    allow_image_upload: boolean;
    is_active: boolean;
    category: { id: number; name: string; slug: string } | null;
};

type CategoryOption = {
    id: number;
    name: string;
    slug: string;
};

type Props = {
    cakes: CakeRow[];
    categories?: CategoryOption[];
    filters?: {
        category: string;
        search: string;
    };
};

export default function AdminCakesIndex({
    cakes,
    categories = [],
    filters = { category: '', search: '' },
}: Props) {
    const [searchQuery, setSearchQuery] = useState(filters.search);
    const [deleteTarget, setDeleteTarget] = useState<CakeRow | null>(null);
    const [deleting, setDeleting] = useState(false);

    const applyFilter = (categorySlug: string, searchValue: string) => {
        router.get(
            admin.cakes.index(),
            {
                ...(categorySlug ? { category: categorySlug } : {}),
                ...(searchValue.trim() ? { search: searchValue.trim() } : {}),
            },
            {
                preserveState: true,
                preserveScroll: true,
            },
        );
    };

    const confirmDelete = () => {
        if (!deleteTarget) {
            return;
        }

        setDeleting(true);
        router.delete(admin.cakes.destroy({ cake: deleteTarget.id }).url, {
            preserveScroll: true,
            onFinish: () => {
                setDeleting(false);
                setDeleteTarget(null);
            },
        });
    };

    return (
        <>
            <Head title="Katalog Kue — Admin TBloom Cake" />

            <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                        <h1 className="type-page-title">Katalog Kue</h1>
                        <p className="max-w-[65ch] text-sm leading-relaxed text-muted-foreground">
                            Kelola produk kue, foto, harga dasar, estimasi
                            produksi, dan opsi personalisasi.
                        </p>
                    </div>
                    <Button asChild>
                        <Link href={admin.cakes.create()}>
                            <Plus
                                aria-hidden="true"
                                className="mr-1.5 size-4"
                            />
                            Tambah Kue
                        </Link>
                    </Button>
                </div>

                <FlashBanner />

                <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilter(filters.category, searchQuery);
                        }}
                        className="flex flex-1 gap-2 sm:max-w-sm"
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
                                        applyFilter(filters.category, '');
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

                    {categories.length > 0 && (
                        <div className="w-full sm:w-56">
                            <NativeSelect
                                aria-label="Filter kategori kue"
                                value={filters.category}
                                onChange={(e) =>
                                    applyFilter(e.target.value, searchQuery)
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
                    )}
                </div>

                {cakes.length === 0 ? (
                    <div className="rounded-xl border border-border bg-card p-10 text-center">
                        <p className="text-base font-medium">
                            {filters.category !== '' || filters.search !== ''
                                ? 'Tidak ada produk kue yang sesuai filter.'
                                : 'Belum ada produk kue di katalog.'}
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {filters.category !== '' || filters.search !== ''
                                ? 'Ubah kata kunci pencarian atau pilih semua kategori.'
                                : 'Mulai tambahkan produk kue pertama Anda agar tampil di halaman depan.'}
                        </p>
                        {filters.category !== '' || filters.search !== '' ? (
                            <Button
                                type="button"
                                variant="outline"
                                className="mt-4"
                                onClick={() => {
                                    setSearchQuery('');
                                    applyFilter('', '');
                                }}
                            >
                                Tampilkan Semua Kue
                            </Button>
                        ) : (
                            <Button asChild className="mt-4">
                                <Link href={admin.cakes.create()}>
                                    Tambah Kue Pertama
                                </Link>
                            </Button>
                        )}
                    </div>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {cakes.map((cake) => (
                            <div
                                key={cake.id}
                                className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm"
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
                                    <p className="type-meta type-numeral mt-1 text-muted-foreground">
                                        Produksi {cake.production_days} hari •
                                        Min. H-{cake.minimum_order_days}
                                        {cake.allow_image_upload
                                            ? ' • Upload foto aktif'
                                            : ''}
                                    </p>

                                    <div className="mt-auto flex items-center gap-2 pt-4">
                                        <Button
                                            asChild
                                            variant="secondary"
                                            size="sm"
                                        >
                                            <Link
                                                href={admin.cakes.show({
                                                    cake: cake.id,
                                                })}
                                            >
                                                <Eye
                                                    aria-hidden="true"
                                                    className="mr-1.5 size-3.5"
                                                />
                                                Detail
                                            </Link>
                                        </Button>
                                        <Button
                                            asChild
                                            variant="outline"
                                            size="sm"
                                            className="flex-1"
                                        >
                                            <Link
                                                href={admin.cakes.edit({
                                                    cake: cake.id,
                                                })}
                                            >
                                                <Pencil
                                                    aria-hidden="true"
                                                    className="mr-1.5 size-3.5"
                                                />
                                                Ubah
                                            </Link>
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() =>
                                                setDeleteTarget(cake)
                                            }
                                            aria-label={`Hapus ${cake.name}`}
                                        >
                                            <Trash2
                                                aria-hidden="true"
                                                className="size-4 text-destructive"
                                            />
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <ConfirmDialog
                open={deleteTarget !== null}
                onOpenChange={(open) => {
                    if (!open && !deleting) {
                        setDeleteTarget(null);
                    }
                }}
                title="Hapus Produk Kue?"
                description={
                    deleteTarget
                        ? `Produk "${deleteTarget.name}" akan dihapus permanen dari katalog. Tindakan ini tidak dapat dibatalkan.`
                        : ''
                }
                confirmLabel="Hapus Kue"
                processing={deleting}
                onConfirm={confirmDelete}
            />
        </>
    );
}

AdminCakesIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Katalog Kue', href: admin.cakes.index() },
    ],
};
