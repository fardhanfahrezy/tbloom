import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    CalendarClock,
    Clock,
    ImagePlus,
    MessageCircle,
} from 'lucide-react';
import { useState } from 'react';
import { CakeImage } from '@/components/cake-image-placeholder';
import { PublicFooter, PublicHeader } from '@/components/public-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { formatRupiah } from '@/lib/utils';
import cakesRoutes from '@/routes/cakes';
import catalog from '@/routes/catalog';

type CakeOptionItem = {
    id: number;
    name: string;
    additional_price: number;
};

type DecorationOptionItem = {
    id: number;
    name: string;
    slug: string;
    input_type: 'checkbox' | 'option';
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
        category: {
            id: number;
            name: string;
            slug: string;
        } | null;
        sizes: CakeOptionItem[];
        flavors: CakeOptionItem[];
        fillings: CakeOptionItem[];
        decorations: DecorationOptionItem[];
    };
    earliestDateLabel?: string;
    whatsappUrl: string;
};

export default function CakeShow({
    cake,
    earliestDateLabel,
    whatsappUrl,
}: Props) {
    const { auth } = usePage().props;
    const isStaff = auth.user?.role === 'admin' || auth.user?.role === 'owner';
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

    const estimatedTotal =
        cake.base_price +
        (selectedSize?.additional_price ?? 0) +
        (selectedFlavor?.additional_price ?? 0) +
        (selectedFilling?.additional_price ?? 0) +
        decorationTotal;

    return (
        <>
            <Head title={`${cake.name} — TBloom Cake`} />

            <div className="flex min-h-screen flex-col bg-background text-foreground">
                <PublicHeader />

                <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
                    <div className="mb-6">
                        <Button asChild variant="outline" size="sm">
                            <Link href={catalog.index()}>
                                <ArrowLeft className="mr-1.5 size-4" />
                                Kembali ke Katalog
                            </Link>
                        </Button>
                    </div>
                    <div className="grid gap-8 lg:grid-cols-2">
                        <div className="space-y-4">
                            <div className="aspect-[4/3] overflow-hidden rounded-xl border border-border bg-card">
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
                                        Estimasi pembuatan:{' '}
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
                                            {cake.minimum_order_days} hari
                                            sebelumnya
                                        </strong>
                                        {earliestDateLabel && (
                                            <span className="type-meta type-numeral block text-muted-foreground">
                                                Paling cepat {earliestDateLabel}
                                            </span>
                                        )}
                                    </span>
                                </div>
                                {cake.allow_image_upload && (
                                    <div className="flex items-center gap-2.5 sm:col-span-2">
                                        <ImagePlus
                                            aria-hidden="true"
                                            className="size-4 shrink-0 text-primary"
                                        />
                                        <span>
                                            Bisa unggah foto contoh desain saat
                                            memesan.
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
                            {cake.category && (
                                <Badge variant="secondary">
                                    {cake.category.name}
                                </Badge>
                            )}

                            <h1 className="type-page-title mt-3">
                                {cake.name}
                            </h1>

                            <p className="type-numeral mt-2 text-2xl font-bold tracking-[-0.02em] text-primary">
                                {formatRupiah(estimatedTotal)}
                            </p>
                            <p className="type-meta type-numeral mt-0.5 text-muted-foreground">
                                Harga dasar {formatRupiah(cake.base_price)},
                                otomatis bertambah sesuai pilihan di bawah.
                            </p>

                            {cake.description && (
                                <p className="mt-4 max-w-[65ch] text-sm leading-[1.65] text-muted-foreground">
                                    {cake.description}
                                </p>
                            )}

                            <div className="mt-6 space-y-5 border-t border-border pt-6">
                                {cake.sizes.length > 0 && (
                                    <div className="space-y-2">
                                        <h2 className="text-sm font-semibold">
                                            Pilih Ukuran / Paket
                                        </h2>
                                        <div className="flex flex-wrap gap-2">
                                            {cake.sizes.map((size) => (
                                                <Button
                                                    key={size.id}
                                                    type="button"
                                                    size="sm"
                                                    className="type-numeral"
                                                    aria-pressed={
                                                        selectedSizeId ===
                                                        size.id
                                                    }
                                                    variant={
                                                        selectedSizeId ===
                                                        size.id
                                                            ? 'default'
                                                            : 'outline'
                                                    }
                                                    onClick={() =>
                                                        setSelectedSizeId(
                                                            size.id,
                                                        )
                                                    }
                                                >
                                                    {size.name}
                                                    {size.additional_price >
                                                        0 &&
                                                        ` (+${formatRupiah(size.additional_price)})`}
                                                </Button>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {cake.flavors.length > 0 && (
                                    <div className="space-y-2">
                                        <h2 className="text-sm font-semibold">
                                            Pilih Rasa Kue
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
                                                    {flavor.additional_price >
                                                        0 &&
                                                        ` (+${formatRupiah(flavor.additional_price)})`}
                                                </Button>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {cake.fillings.length > 0 && (
                                    <div className="space-y-2">
                                        <h2 className="text-sm font-semibold">
                                            Pilih Isian Kue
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
                                                    {filling.additional_price >
                                                        0 &&
                                                        ` (+${formatRupiah(filling.additional_price)})`}
                                                </Button>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {cake.decorations.length > 0 && (
                                    <div className="space-y-3">
                                        <h2 className="text-sm font-semibold">
                                            Hiasan Kue (Opsional)
                                        </h2>
                                        {checkboxDecorations.length > 0 && (
                                            <div className="flex flex-wrap gap-3">
                                                {checkboxDecorations.map(
                                                    (decoration) => {
                                                        const checked =
                                                            selectedCheckboxIds.includes(
                                                                decoration.id,
                                                            );

                                                        return (
                                                            <label
                                                                key={
                                                                    decoration.id
                                                                }
                                                                className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted/40"
                                                            >
                                                                <Checkbox
                                                                    checked={
                                                                        checked
                                                                    }
                                                                    onCheckedChange={(
                                                                        next,
                                                                    ) =>
                                                                        setSelectedCheckboxIds(
                                                                            (
                                                                                prev,
                                                                            ) =>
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
                                                                    {
                                                                        decoration.name
                                                                    }
                                                                    {decoration.additional_price >
                                                                        0 &&
                                                                        ` (+${formatRupiah(decoration.additional_price)})`}
                                                                </span>
                                                            </label>
                                                        );
                                                    },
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

                            <div className="mt-8 space-y-3 border-t border-border pt-6">
                                {isStaff ? (
                                    <Button
                                        type="button"
                                        size="lg"
                                        className="w-full"
                                        disabled
                                    >
                                        Gunakan Akun Customer untuk Memesan
                                    </Button>
                                ) : (
                                    <Button
                                        asChild
                                        size="lg"
                                        className="w-full"
                                    >
                                        <Link
                                            href={cakesRoutes.order(
                                                { cake: cake.slug },
                                                {
                                                    query: {
                                                        ...(selectedSizeId
                                                            ? {
                                                                  size_id:
                                                                      selectedSizeId,
                                                              }
                                                            : {}),
                                                        ...(selectedFlavorId
                                                            ? {
                                                                  flavor_id:
                                                                      selectedFlavorId,
                                                              }
                                                            : {}),
                                                        ...(selectedFillingId
                                                            ? {
                                                                  filling_id:
                                                                      selectedFillingId,
                                                              }
                                                            : {}),
                                                        ...(selectedDecorationIds.length >
                                                        0
                                                            ? {
                                                                  decoration_ids:
                                                                      selectedDecorationIds,
                                                              }
                                                            : {}),
                                                    },
                                                },
                                            )}
                                        >
                                            Pesan Kue Ini
                                        </Link>
                                    </Button>
                                )}
                                <Button
                                    asChild
                                    variant="secondary"
                                    size="lg"
                                    className="w-full"
                                >
                                    <a
                                        href={whatsappUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        <MessageCircle
                                            aria-hidden="true"
                                            className="mr-2 size-4"
                                        />
                                        Konsultasi / Pesan Custom via WhatsApp
                                    </a>
                                </Button>
                                <p className="type-meta text-center text-muted-foreground">
                                    Ingin campur rasa dalam 1 box (mix-flavor)
                                    atau desain khusus di luar katalog? Klik
                                    tombol WhatsApp di atas.
                                </p>
                                {!auth.user && (
                                    <p className="type-meta text-center text-muted-foreground">
                                        Anda akan diminta masuk atau mendaftar
                                        dengan verifikasi WhatsApp sebelum
                                        mengirim pesanan.
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                </main>

                <PublicFooter whatsappUrl={whatsappUrl} />
            </div>
        </>
    );
}
