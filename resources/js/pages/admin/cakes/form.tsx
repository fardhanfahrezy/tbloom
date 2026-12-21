import { Head, Link, useForm } from '@inertiajs/react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import admin from '@/routes/admin';

type MasterOption = {
    id: number;
    name: string;
    default_price?: number;
    is_active: boolean;
};

type SelectedOption = {
    id: number;
    additional_price: number | null;
};

type CakeData = {
    id: number;
    category_id: number;
    name: string;
    description: string;
    image_url: string | null;
    base_price: number;
    allow_image_upload: boolean;
    production_days: number;
    minimum_order_days: number;
    is_active: boolean;
    sizes: SelectedOption[];
    flavors: SelectedOption[];
    fillings: SelectedOption[];
    decorations: SelectedOption[];
};

type Props = {
    cake: CakeData | null;
    categories: MasterOption[];
    availableSizes: MasterOption[];
    availableFlavors: MasterOption[];
    availableFillings: MasterOption[];
    availableDecorations: MasterOption[];
};

const formatRupiah = (amount: number): string =>
    `Rp ${new Intl.NumberFormat('id-ID').format(amount)}`;

function OptionPivotChecklist({
    title,
    available,
    selected,
    onChange,
}: {
    title: string;
    available: MasterOption[];
    selected: SelectedOption[];
    onChange: (next: SelectedOption[]) => void;
}) {
    const toggleOption = (id: number, checked: boolean) => {
        if (checked) {
            onChange([...selected, { id, additional_price: null }]);
        } else {
            onChange(selected.filter((item) => item.id !== id));
        }
    };

    const updatePrice = (id: number, rawValue: string) => {
        const nextPrice =
            rawValue.trim() === '' ? null : Math.max(0, Number(rawValue) || 0);

        onChange(
            selected.map((item) =>
                item.id === id
                    ? { ...item, additional_price: nextPrice }
                    : item,
            ),
        );
    };

    return (
        <div className="space-y-3 rounded-lg bg-muted/40 p-4">
            <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">{title}</h3>
                <span className="text-[11px] text-muted-foreground">
                    Kosong = ikut harga Opsi Kue
                </span>
            </div>
            {available.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                    Belum ada data {title.toLowerCase()}. Tambahkan di menu Opsi
                    Kue.
                </p>
            ) : (
                <div className="space-y-2.5">
                    {available.map((option) => {
                        const current = selected.find(
                            (item) => item.id === option.id,
                        );
                        const isChecked = Boolean(current);
                        const defaultPrice = option.default_price ?? 0;
                        const isOverridden =
                            current !== undefined &&
                            current.additional_price !== null;

                        return (
                            <div
                                key={option.id}
                                className="flex flex-wrap items-center justify-between gap-3"
                            >
                                <label className="flex items-center gap-2 text-sm">
                                    <Checkbox
                                        checked={isChecked}
                                        onCheckedChange={(checked) =>
                                            toggleOption(
                                                option.id,
                                                Boolean(checked),
                                            )
                                        }
                                    />
                                    <span>{option.name}</span>
                                    <span className="text-xs text-muted-foreground">
                                        (+{formatRupiah(defaultPrice)})
                                    </span>
                                </label>

                                {isChecked && (
                                    <div className="flex items-center gap-1.5">
                                        <span className="text-xs text-muted-foreground">
                                            +Rp
                                        </span>
                                        <Input
                                            type="number"
                                            min={0}
                                            step={1000}
                                            placeholder={String(defaultPrice)}
                                            value={
                                                current?.additional_price ?? ''
                                            }
                                            onChange={(e) =>
                                                updatePrice(
                                                    option.id,
                                                    e.target.value,
                                                )
                                            }
                                            className="h-8 w-28 text-right text-sm tabular-nums"
                                        />
                                        {isOverridden && (
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="ghost"
                                                onClick={() =>
                                                    updatePrice(option.id, '')
                                                }
                                                className="h-8 px-2 text-xs text-muted-foreground"
                                            >
                                                Default
                                            </Button>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export default function AdminCakeForm({
    cake,
    categories,
    availableSizes,
    availableFlavors,
    availableFillings,
    availableDecorations,
}: Props) {
    const isEditing = cake !== null;

    const form = useForm<{
        _method?: 'patch';
        category_id: string;
        name: string;
        description: string;
        image: File | null;
        base_price: number;
        allow_image_upload: boolean;
        production_days: number;
        minimum_order_days: number;
        is_active: boolean;
        sizes: SelectedOption[];
        flavors: SelectedOption[];
        fillings: SelectedOption[];
        decorations: SelectedOption[];
    }>({
        _method: isEditing ? 'patch' : undefined,
        category_id: cake
            ? String(cake.category_id)
            : String(categories[0]?.id ?? ''),
        name: cake?.name ?? '',
        description: cake?.description ?? '',
        image: null,
        base_price: cake?.base_price ?? 150000,
        allow_image_upload: cake?.allow_image_upload ?? false,
        production_days: cake?.production_days ?? 2,
        minimum_order_days: cake?.minimum_order_days ?? 2,
        is_active: cake?.is_active ?? true,
        sizes: cake?.sizes ?? [],
        flavors: cake?.flavors ?? [],
        fillings: cake?.fillings ?? [],
        decorations: cake?.decorations ?? [],
    });

    const minSelectedOptionPrice = (
        available: MasterOption[],
        selected: SelectedOption[],
    ): number => {
        if (selected.length === 0) {
            return 0;
        }

        return Math.min(
            ...selected.map((item) => {
                const master = available.find((opt) => opt.id === item.id);

                return item.additional_price ?? master?.default_price ?? 0;
            }),
        );
    };

    const estimatedStartingPrice =
        (Number(form.data.base_price) || 0) +
        minSelectedOptionPrice(availableSizes, form.data.sizes) +
        minSelectedOptionPrice(availableFlavors, form.data.flavors) +
        minSelectedOptionPrice(availableFillings, form.data.fillings);

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();

        const targetUrl = isEditing
            ? admin.cakes.update({ cake: cake.id }).url
            : admin.cakes.store().url;

        form.post(targetUrl, {
            forceFormData: true,
        });
    };

    return (
        <>
            <Head
                title={
                    isEditing
                        ? `Ubah ${cake.name} — Admin TBloom Cake`
                        : 'Tambah Kue — Admin TBloom Cake'
                }
            />

            <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6">
                <div className="flex items-center justify-between gap-4">
                    <div className="space-y-1">
                        <h1 className="type-page-title">
                            {isEditing
                                ? `Ubah Kue: ${cake.name}`
                                : 'Tambah Kue'}
                        </h1>
                        <p className="max-w-[65ch] text-sm leading-relaxed text-muted-foreground">
                            Lengkapi informasi produk, foto, dan variasi opsi
                            beserta tambahan harganya.
                        </p>
                    </div>
                    <Button asChild variant="outline">
                        <Link href={admin.cakes.index()}>Kembali</Link>
                    </Button>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="space-y-8 rounded-xl border border-border bg-card p-6 shadow-sm"
                >
                    <section className="space-y-5">
                        <div className="space-y-1">
                            <h2 className="type-card-title">
                                1. Identitas &amp; Harga Desain
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                Tentukan nama, kategori, dan harga dasar desain
                                sebelum penambahan opsi ukuran, rasa, maupun
                                isian.
                            </p>
                        </div>

                        <div className="grid gap-5 md:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="name">Nama Kue</Label>
                                <Input
                                    id="name"
                                    value={form.data.name}
                                    onChange={(e) =>
                                        form.setData('name', e.target.value)
                                    }
                                    placeholder="Contoh: Vintage Heart Lambeth Cake"
                                />
                                <InputError message={form.errors.name} />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="category_id">Kategori</Label>
                                <NativeSelect
                                    id="category_id"
                                    value={form.data.category_id}
                                    onChange={(e) =>
                                        form.setData(
                                            'category_id',
                                            e.target.value,
                                        )
                                    }
                                >
                                    {categories.map((category) => (
                                        <option
                                            key={category.id}
                                            value={category.id}
                                        >
                                            {category.name}
                                        </option>
                                    ))}
                                </NativeSelect>
                                <InputError message={form.errors.category_id} />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="base_price">
                                    Harga Dasar Desain (Rupiah)
                                </Label>
                                <Input
                                    id="base_price"
                                    type="number"
                                    min={0}
                                    step={1000}
                                    value={form.data.base_price}
                                    onChange={(e) =>
                                        form.setData(
                                            'base_price',
                                            Number(e.target.value),
                                        )
                                    }
                                />
                                <InputError message={form.errors.base_price} />
                            </div>

                            <div className="flex flex-col justify-center rounded-lg bg-muted/40 px-4 py-3">
                                <span className="text-xs font-medium text-muted-foreground">
                                    Estimasi Harga Mulai di Katalog
                                </span>
                                <span className="type-numeral mt-0.5 text-lg font-bold text-primary">
                                    {formatRupiah(estimatedStartingPrice)}
                                </span>
                                <span className="mt-0.5 text-[11px] text-muted-foreground">
                                    Harga dasar desain + ukuran, rasa, dan isian
                                    termurah yang dipilih.
                                </span>
                            </div>
                        </div>
                    </section>

                    <section className="space-y-5 border-t border-border pt-6">
                        <div className="space-y-1">
                            <h2 className="type-card-title">
                                2. Jadwal, Deskripsi &amp; Foto
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                Atur estimasi pengerjaan, batas pemesanan, foto
                                produk, dan visibilitas di katalog publik.
                            </p>
                        </div>

                        <div className="grid gap-5 md:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="production_days">
                                    Estimasi Produksi (Hari)
                                </Label>
                                <Input
                                    id="production_days"
                                    type="number"
                                    min={1}
                                    value={form.data.production_days}
                                    onChange={(e) =>
                                        form.setData(
                                            'production_days',
                                            Number(e.target.value),
                                        )
                                    }
                                />
                                <InputError
                                    message={form.errors.production_days}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="minimum_order_days">
                                    Min. Order (H-n)
                                </Label>
                                <Input
                                    id="minimum_order_days"
                                    type="number"
                                    min={1}
                                    value={form.data.minimum_order_days}
                                    onChange={(e) =>
                                        form.setData(
                                            'minimum_order_days',
                                            Number(e.target.value),
                                        )
                                    }
                                />
                                <InputError
                                    message={form.errors.minimum_order_days}
                                />
                            </div>

                            <div className="space-y-2 md:col-span-2">
                                <Label htmlFor="description">
                                    Deskripsi Kue
                                </Label>
                                <Textarea
                                    id="description"
                                    rows={3}
                                    value={form.data.description}
                                    onChange={(e) =>
                                        form.setData(
                                            'description',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Jelaskan karakter kue, dekorasi, dan kecocokan acara..."
                                />
                                <InputError message={form.errors.description} />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="image">
                                    Foto Produk (Opsional)
                                </Label>
                                <Input
                                    id="image"
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) =>
                                        form.setData(
                                            'image',
                                            e.target.files?.[0] ?? null,
                                        )
                                    }
                                />
                                <InputError message={form.errors.image} />
                                {cake?.image_url && (
                                    <div className="mt-2 flex items-center gap-3 rounded-lg bg-muted/40 p-2.5">
                                        <img
                                            src={cake.image_url}
                                            alt={`Foto saat ini untuk ${cake.name}`}
                                            className="size-16 rounded-md border border-border object-cover"
                                        />
                                        <p className="text-xs text-muted-foreground">
                                            Foto saat ini tersimpan. Unggah foto
                                            baru jika ingin mengganti.
                                        </p>
                                    </div>
                                )}
                            </div>

                            <div className="flex flex-col justify-center gap-3 pt-2">
                                <label className="flex items-center gap-2 text-sm">
                                    <Checkbox
                                        checked={form.data.allow_image_upload}
                                        onCheckedChange={(checked) =>
                                            form.setData(
                                                'allow_image_upload',
                                                Boolean(checked),
                                            )
                                        }
                                    />
                                    <span>
                                        Izinkan pelanggan mengunggah foto
                                        referensi
                                    </span>
                                </label>

                                <label className="flex items-center gap-2 text-sm">
                                    <Checkbox
                                        checked={form.data.is_active}
                                        onCheckedChange={(checked) =>
                                            form.setData(
                                                'is_active',
                                                Boolean(checked),
                                            )
                                        }
                                    />
                                    <span>Tampilkan kue di katalog publik</span>
                                </label>
                            </div>
                        </div>
                    </section>

                    <section className="space-y-4 border-t border-border pt-6">
                        <div className="space-y-1">
                            <h2 className="type-card-title">
                                3. Variasi Opsi &amp; Override Harga
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                Pilih ukuran, rasa, isian, dan hiasan yang
                                tersedia untuk kue ini. Kosongkan kolom harga
                                jika mengikuti harga default dari menu Opsi Kue.
                            </p>
                        </div>

                        <div className="grid gap-4 lg:grid-cols-2">
                            <OptionPivotChecklist
                                title="Ukuran (Sizes)"
                                available={availableSizes}
                                selected={form.data.sizes}
                                onChange={(next) => form.setData('sizes', next)}
                            />
                            <OptionPivotChecklist
                                title="Rasa (Flavors)"
                                available={availableFlavors}
                                selected={form.data.flavors}
                                onChange={(next) =>
                                    form.setData('flavors', next)
                                }
                            />
                            <OptionPivotChecklist
                                title="Isian (Fillings)"
                                available={availableFillings}
                                selected={form.data.fillings}
                                onChange={(next) =>
                                    form.setData('fillings', next)
                                }
                            />
                            <OptionPivotChecklist
                                title="Hiasan (Decorations)"
                                available={availableDecorations}
                                selected={form.data.decorations}
                                onChange={(next) =>
                                    form.setData('decorations', next)
                                }
                            />
                        </div>
                    </section>

                    <div className="flex justify-end gap-3 border-t border-border pt-5">
                        <Button asChild variant="outline">
                            <Link href={admin.cakes.index()}>Batal</Link>
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {isEditing ? 'Simpan Perubahan' : 'Simpan Kue'}
                        </Button>
                    </div>
                </form>
            </div>
        </>
    );
}

AdminCakeForm.layout = {
    breadcrumbs: [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Katalog Kue', href: admin.cakes.index() },
        { title: 'Form Kue', href: admin.cakes.index() },
    ],
};
