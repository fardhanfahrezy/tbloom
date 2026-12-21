import { Head, Link } from '@inertiajs/react';
import {
    ArrowLeft,
    CalendarClock,
    Clock,
    DollarSign,
    ImagePlus,
    ShoppingBag,
} from 'lucide-react';
import { useState } from 'react';
import { CakeImage } from '@/components/cake-image-placeholder';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { formatRupiah } from '@/lib/utils';
import owner from '@/routes/owner';

type CakeOptionItem = {
    id: number;
    name: string;
    is_active: boolean;
    additional_price: number;
};

type DecorationOptionItem = CakeOptionItem & {
    input_type: 'checkbox' | 'option';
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
        orders_count: number;
        paid_revenue: number;
        category: {
            id: number;
            name: string;
            is_active: boolean;
        } | null;
        sizes: CakeOptionItem[];
        flavors: CakeOptionItem[];
        fillings: CakeOptionItem[];
        decorations: DecorationOptionItem[];
    };
};

export default function OwnerCatalogShow({ cake }: Props) {
    const [selectedSizeId, setSelectedSizeId] = useState<number | null>(
        cake.sizes[0]?.id ?? null,
    );
    const [selectedFlavorId, setSelectedFlavorId] = useState<number | null>(
        cake.flavors[0]?.id ?? null,
    );
    const [selectedFillingId, setSelectedFillingId] = useState<number | null>(
        cake.fillings[0]?.id ?? null,
    );
    const [selectedCheckboxIds, setSelectedCheckboxIds] = useState<number[]>(
        [],
    );
    const [selectedCrownId, setSelectedCrownId] = useState<number | null>(null);

    const checkboxDecorations = cake.decorations.filter(
        (d) => d.input_type === 'checkbox',
    );
    const optionDecorations = cake.decorations.filter(
        (d) => d.input_type === 'option',
    );
    const selectedDecorationIds = [
        ...selectedCheckboxIds,
        ...(selectedCrownId !== null ? [selectedCrownId] : []),
    ];

    const selectedSize = cake.sizes.find((s) => s.id === selectedSizeId);
    const selectedFlavor = cake.flavors.find((f) => f.id === selectedFlavorId);
    const selectedFilling = cake.fillings.find(
        (fl) => fl.id === selectedFillingId,
    );
    const decorationTotal = cake.decorations
        .filter((d) => selectedDecorationIds.includes(d.id))
        .reduce((sum, d) => sum + d.additional_price, 0);

    const simulatedTotal =
        cake.base_price +
        (selectedSize?.additional_price ?? 0) +
        (selectedFlavor?.additional_price ?? 0) +
        (selectedFilling?.additional_price ?? 0) +
        decorationTotal;

    return (
        <>
            <Head title={`${cake.name} — Katalog Owner TBloom Cake`} />

            <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6">
                <div>
                    <Button asChild variant="outline" size="sm">
                        <Link href={owner.catalog.index()}>
                            <ArrowLeft
                                aria-hidden="true"
                                className="mr-1.5 size-4"
                            />
                            Kembali ke Katalog Kue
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
                                <ShoppingBag
                                    aria-hidden="true"
                                    className="size-4 shrink-0 text-primary"
                                />
                                <span>
                                    Total Pesanan:{' '}
                                    <strong className="type-numeral font-semibold">
                                        {cake.orders_count} pesanan
                                    </strong>
                                </span>
                            </div>
                            <div className="flex items-center gap-2.5">
                                <DollarSign
                                    aria-hidden="true"
                                    className="size-4 shrink-0 text-primary"
                                />
                                <span>
                                    Omzet Lunas:{' '}
                                    <strong className="type-numeral font-semibold text-primary">
                                        {formatRupiah(cake.paid_revenue)}
                                    </strong>
                                </span>
                            </div>
                            <div className="flex items-center gap-2.5">
                                <Clock
                                    aria-hidden="true"
                                    className="size-4 shrink-0 text-primary"
                                />
                                <span>
                                    Produksi:{' '}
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
                                            ? 'Aktif'
                                            : 'Nonaktif'}
                                    </strong>
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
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
                                {cake.is_active ? 'Aktif' : 'Nonaktif'}
                            </Badge>
                        </div>

                        <h1 className="type-page-title mt-3">{cake.name}</h1>

                        <p className="type-numeral mt-2 text-2xl font-bold text-primary">
                            {formatRupiah(simulatedTotal)}
                        </p>
                        <p className="type-meta type-numeral text-muted-foreground">
                            Simulasi harga dari harga dasar{' '}
                            {formatRupiah(cake.base_price)} + opsi terpilih
                        </p>

                        {cake.description && (
                            <p className="mt-4 max-w-[65ch] text-sm leading-relaxed text-muted-foreground">
                                {cake.description}
                            </p>
                        )}

                        <div className="mt-6 space-y-5 border-t border-border pt-6">
                            {cake.sizes.length > 0 && (
                                <div className="space-y-2">
                                    <h2 className="text-sm font-semibold">
                                        Ukuran Tersedia
                                    </h2>
                                    <div className="flex flex-wrap gap-2">
                                        {cake.sizes.map((size) => (
                                            <Button
                                                key={size.id}
                                                type="button"
                                                size="sm"
                                                className="type-numeral"
                                                aria-pressed={
                                                    selectedSizeId === size.id
                                                }
                                                variant={
                                                    selectedSizeId === size.id
                                                        ? 'default'
                                                        : 'outline'
                                                }
                                                onClick={() =>
                                                    setSelectedSizeId(size.id)
                                                }
                                            >
                                                {size.name}
                                                {size.additional_price > 0 &&
                                                    ` (+${formatRupiah(size.additional_price)})`}
                                            </Button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {cake.flavors.length > 0 && (
                                <div className="space-y-2">
                                    <h2 className="text-sm font-semibold">
                                        Rasa Tersedia
                                    </h2>
                                    <div className="flex flex-wrap gap-2">
                                        {cake.flavors.map((flavor) => (
                                            <Button
                                                key={flavor.id}
                                                type="button"
                                                size="sm"
                                                className="type-numeral"
                                                aria-pressed={
                                                    selectedFlavorId ===
                                                    flavor.id
                                                }
                                                variant={
                                                    selectedFlavorId ===
                                                    flavor.id
                                                        ? 'default'
                                                        : 'outline'
                                                }
                                                onClick={() =>
                                                    setSelectedFlavorId(
                                                        flavor.id,
                                                    )
                                                }
                                            >
                                                {flavor.name}
                                                {flavor.additional_price > 0 &&
                                                    ` (+${formatRupiah(flavor.additional_price)})`}
                                            </Button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {cake.fillings.length > 0 && (
                                <div className="space-y-2">
                                    <h2 className="text-sm font-semibold">
                                        Isian Tersedia
                                    </h2>
                                    <div className="flex flex-wrap gap-2">
                                        {cake.fillings.map((filling) => (
                                            <Button
                                                key={filling.id}
                                                type="button"
                                                size="sm"
                                                className="type-numeral"
                                                aria-pressed={
                                                    selectedFillingId ===
                                                    filling.id
                                                }
                                                variant={
                                                    selectedFillingId ===
                                                    filling.id
                                                        ? 'default'
                                                        : 'outline'
                                                }
                                                onClick={() =>
                                                    setSelectedFillingId(
                                                        filling.id,
                                                    )
                                                }
                                            >
                                                {filling.name}
                                                {filling.additional_price > 0 &&
                                                    ` (+${formatRupiah(filling.additional_price)})`}
                                            </Button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {cake.decorations.length > 0 && (
                                <div className="space-y-3">
                                    <h2 className="text-sm font-semibold">
                                        Hiasan Tersedia (Opsional)
                                    </h2>
                                    {checkboxDecorations.length > 0 && (
                                        <div className="flex flex-wrap gap-3">
                                            {checkboxDecorations.map(
                                                (decoration) => (
                                                    <label
                                                        key={decoration.id}
                                                        className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted/40"
                                                    >
                                                        <Checkbox
                                                            checked={selectedCheckboxIds.includes(
                                                                decoration.id,
                                                            )}
                                                            onCheckedChange={(
                                                                next,
                                                            ) =>
                                                                setSelectedCheckboxIds(
                                                                    (prev) =>
                                                                        next
                                                                            ? [
                                                                                  ...prev,
                                                                                  decoration.id,
                                                                              ]
                                                                            : prev.filter(
                                                                                  (
                                                                                      id,
                                                                                  ) =>
                                                                                      id !==
                                                                                      decoration.id,
                                                                              ),
                                                                )
                                                            }
                                                        />
                                                        <span className="type-numeral">
                                                            {decoration.name}
                                                            {decoration.additional_price >
                                                                0 &&
                                                                ` (+${formatRupiah(decoration.additional_price)})`}
                                                        </span>
                                                    </label>
                                                ),
                                            )}
                                        </div>
                                    )}
                                    {optionDecorations.length > 0 && (
                                        <div className="flex flex-wrap gap-2">
                                            <Button
                                                type="button"
                                                size="sm"
                                                aria-pressed={
                                                    selectedCrownId === null
                                                }
                                                variant={
                                                    selectedCrownId === null
                                                        ? 'default'
                                                        : 'outline'
                                                }
                                                onClick={() =>
                                                    setSelectedCrownId(null)
                                                }
                                            >
                                                Tanpa Mahkota
                                            </Button>
                                            {optionDecorations.map(
                                                (decoration) => (
                                                    <Button
                                                        key={decoration.id}
                                                        type="button"
                                                        size="sm"
                                                        className="type-numeral"
                                                        aria-pressed={
                                                            selectedCrownId ===
                                                            decoration.id
                                                        }
                                                        variant={
                                                            selectedCrownId ===
                                                            decoration.id
                                                                ? 'default'
                                                                : 'outline'
                                                        }
                                                        onClick={() =>
                                                            setSelectedCrownId(
                                                                decoration.id,
                                                            )
                                                        }
                                                    >
                                                        {decoration.name}
                                                        {decoration.additional_price >
                                                            0 &&
                                                            ` (+${formatRupiah(decoration.additional_price)})`}
                                                    </Button>
                                                ),
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

OwnerCatalogShow.layout = {
    breadcrumbs: [
        { title: 'Dashboard Owner', href: owner.dashboard() },
        { title: 'Katalog Kue', href: owner.catalog.index() },
        { title: 'Detail Kue', href: owner.catalog.index() },
    ],
};
