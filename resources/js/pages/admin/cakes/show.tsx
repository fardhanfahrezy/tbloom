import { Head, Link } from '@inertiajs/react';
import {
    ArrowLeft,
    CalendarClock,
    Clock,
    ImagePlus,
    Pencil,
} from 'lucide-react';
import { CakeImage } from '@/components/cake-image-placeholder';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatRupiah } from '@/lib/utils';
import admin from '@/routes/admin';

type OptionRow = {
    id: number;
    name: string;
    is_active: boolean;
    additional_price: number;
};

type Props = {
    cake: {
        id: number;
        name: string;
        slug: string;
        description: string | null;
        image_url: string | null;
        base_price: number;
        allow_image_upload: boolean;
        production_days: number;
        minimum_order_days: number;
        is_active: boolean;
        category: {
            id: number;
            name: string;
            is_active: boolean;
        } | null;
        sizes: OptionRow[];
        flavors: OptionRow[];
        fillings: OptionRow[];
        decorations: OptionRow[];
    };
};

function OptionTable({ title, items }: { title: string; items: OptionRow[] }) {
    return (
        <div className="space-y-2 rounded-lg bg-muted/40 p-4">
            <h3 className="text-sm font-semibold">{title}</h3>
            {items.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                    Belum ada opsi terpasang.
                </p>
            ) : (
                <div className="divide-y divide-border border-t border-border">
                    {items.map((item) => (
                        <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 py-2 text-sm"
                        >
                            <span className="flex items-center gap-2">
                                <span>{item.name}</span>
                                {!item.is_active && (
                                    <Badge variant="outline">Nonaktif</Badge>
                                )}
                            </span>
                            <span className="type-numeral font-medium text-primary">
                                {item.additional_price > 0
                                    ? `+${formatRupiah(item.additional_price)}`
                                    : 'Termasuk'}
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default function AdminCakeShow({ cake }: Props) {
    return (
        <>
            <Head title={`${cake.name} — Katalog Admin TBloom Cake`} />

            <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <Button asChild variant="outline" size="sm">
                        <Link href={admin.cakes.index()}>
                            <ArrowLeft
                                aria-hidden="true"
                                className="mr-1.5 size-4"
                            />
                            Kembali ke Katalog Kue
                        </Link>
                    </Button>

                    <Button asChild size="sm">
                        <Link href={admin.cakes.edit({ cake: cake.id })}>
                            <Pencil
                                aria-hidden="true"
                                className="mr-1.5 size-3.5"
                            />
                            Ubah Kue
                        </Link>
                    </Button>
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                    <div className="space-y-4">
                        <div className="aspect-[4/3] overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                            <CakeImage
                                name={cake.name}
                                imageUrl={cake.image_url}
                            />
                        </div>

                        <div className="grid gap-3 rounded-xl border border-border bg-card p-4 text-sm sm:grid-cols-2">
                            <div className="flex items-center gap-2.5">
                                <Clock
                                    aria-hidden="true"
                                    className="size-4 shrink-0 text-primary"
                                />
                                <span>
                                    Estimasi produksi:{' '}
                                    <strong className="type-numeral font-semibold">
                                        {cake.production_days} hari
                                    </strong>
                                </span>
                            </div>
                            <div className="flex items-center gap-2.5">
                                <CalendarClock
                                    aria-hidden="true"
                                    className="size-4 shrink-0 text-primary"
                                />
                                <span>
                                    Pesan minimal:{' '}
                                    <strong className="type-numeral font-semibold">
                                        H-{cake.minimum_order_days}
                                    </strong>
                                </span>
                            </div>
                            <div className="flex items-center gap-2.5 sm:col-span-2">
                                <ImagePlus
                                    aria-hidden="true"
                                    className="size-4 shrink-0 text-primary"
                                />
                                <span>
                                    Upload foto referensi:{' '}
                                    <strong>
                                        {cake.allow_image_upload
                                            ? 'Diizinkan untuk pelanggan'
                                            : 'Tidak diaktifkan'}
                                    </strong>
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-5 rounded-xl border border-border bg-card p-6 shadow-sm">
                        <div className="flex flex-wrap items-center gap-2">
                            {cake.category && (
                                <Badge variant="secondary">
                                    {cake.category.name}
                                </Badge>
                            )}
                            <Badge
                                variant={
                                    cake.is_active ? 'outline' : 'destructive'
                                }
                            >
                                {cake.is_active
                                    ? 'Aktif di Katalog Publik'
                                    : 'Nonaktif (Tersembunyi)'}
                            </Badge>
                        </div>

                        <div>
                            <h1 className="type-page-title">{cake.name}</h1>
                            <p className="type-numeral mt-2 text-2xl font-bold text-primary">
                                {formatRupiah(cake.base_price)}
                            </p>
                            <p className="type-meta text-muted-foreground">
                                Harga dasar produk sebelum tambahan opsi
                            </p>
                        </div>

                        {cake.description && (
                            <p className="max-w-[65ch] text-sm leading-relaxed text-muted-foreground">
                                {cake.description}
                            </p>
                        )}

                        <div className="space-y-3 border-t border-border pt-4">
                            <h2 className="type-card-title">
                                Opsi &amp; Tambahan Harga Terpasang
                            </h2>
                            <OptionTable
                                title="Ukuran (Sizes)"
                                items={cake.sizes}
                            />
                            <OptionTable
                                title="Rasa (Flavors)"
                                items={cake.flavors}
                            />
                            <OptionTable
                                title="Isian (Fillings)"
                                items={cake.fillings}
                            />
                            <OptionTable
                                title="Hiasan (Decorations)"
                                items={cake.decorations}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

AdminCakeShow.layout = {
    breadcrumbs: [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Katalog Kue', href: admin.cakes.index() },
        { title: 'Detail Kue', href: admin.cakes.index() },
    ],
};
