import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { FlashBanner } from '@/components/flash-banner';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import admin from '@/routes/admin';

type OptionItem = {
    id: number;
    name: string;
    default_price: number;
    is_active: boolean;
    input_type?: 'checkbox' | 'option';
};

type OptionType = 'sizes' | 'flavors' | 'fillings' | 'decorations';

type Props = {
    sizes: OptionItem[];
    flavors: OptionItem[];
    fillings: OptionItem[];
    decorations: OptionItem[];
};

const TAB_CONFIG: {
    type: OptionType;
    label: string;
    heading: string;
    description: string;
    placeholder: string;
    addButtonLabel: string;
}[] = [
    {
        type: 'sizes',
        label: 'Ukuran',
        heading: 'Master Ukuran Kue',
        description:
            'Tambahkan ukuran baru dan atur harga default tambahan yang berlaku untuk semua desain kue.',
        placeholder: 'Contoh: Medium 20cm',
        addButtonLabel: 'Tambah Ukuran',
    },
    {
        type: 'flavors',
        label: 'Rasa',
        heading: 'Master Rasa (Flavors)',
        description:
            'Kelola pilihan rasa kue beserta harga tambahan default-nya.',
        placeholder: 'Contoh: Red Velvet',
        addButtonLabel: 'Tambah Rasa',
    },
    {
        type: 'fillings',
        label: 'Isian',
        heading: 'Master Isian (Fillings)',
        description:
            'Kelola pilihan isian kue beserta harga tambahan default-nya.',
        placeholder: 'Contoh: Strawberry Compote',
        addButtonLabel: 'Tambah Isian',
    },
    {
        type: 'decorations',
        label: 'Hiasan',
        heading: 'Master Hiasan (Statis)',
        description:
            'Daftar hiasan bersifat tetap (tidak dapat ditambah atau dihapus). Atur harga default dan status aktif setiap item.',
        placeholder: '',
        addButtonLabel: '',
    },
];

const formatRupiah = (amount: number): string =>
    `Rp ${new Intl.NumberFormat('id-ID').format(amount)}`;

export default function AdminOptionsIndex({
    sizes,
    flavors,
    fillings,
    decorations,
}: Props) {
    const [activeTab, setActiveTab] = useState<OptionType>('sizes');
    const [deleteTarget, setDeleteTarget] = useState<OptionItem | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);

    const itemsByType: Record<OptionType, OptionItem[]> = {
        sizes,
        flavors,
        fillings,
        decorations,
    };

    const isStatic = activeTab === 'decorations';

    const currentConfig =
        TAB_CONFIG.find((tab) => tab.type === activeTab) ?? TAB_CONFIG[0];
    const items = itemsByType[activeTab];

    const addForm = useForm({
        name: '',
        default_price: '0',
    });

    const editForm = useForm({
        name: '',
        default_price: '0',
    });

    const handleTabChange = (nextTab: OptionType) => {
        setActiveTab(nextTab);
        setEditingId(null);
        addForm.clearErrors();
    };

    const handleAdd = (event: React.FormEvent) => {
        event.preventDefault();
        addForm.transform((data) => ({
            name: data.name,
            default_price: Math.max(0, Number(data.default_price) || 0),
        }));
        addForm.post(admin.options.store({ type: activeTab }).url, {
            preserveScroll: true,
            onSuccess: () => addForm.reset(),
        });
    };

    const startEditing = (item: OptionItem) => {
        setEditingId(item.id);
        editForm.setData({
            name: item.name,
            default_price: String(item.default_price),
        });
        editForm.clearErrors();
    };

    const handleSaveEdit = (event: React.FormEvent, item: OptionItem) => {
        event.preventDefault();
        editForm.transform((data) =>
            isStatic
                ? {
                      default_price: Math.max(
                          0,
                          Number(data.default_price) || 0,
                      ),
                      is_active: item.is_active,
                  }
                : {
                      name: data.name,
                      default_price: Math.max(
                          0,
                          Number(data.default_price) || 0,
                      ),
                      is_active: item.is_active,
                  },
        );
        editForm.patch(
            admin.options.update({ type: activeTab, id: item.id }).url,
            {
                preserveScroll: true,
                onSuccess: () => setEditingId(null),
            },
        );
    };

    const toggleActive = (item: OptionItem) => {
        router.patch(
            admin.options.update({ type: activeTab, id: item.id }).url,
            isStatic
                ? {
                      default_price: item.default_price,
                      is_active: !item.is_active,
                  }
                : {
                      name: item.name,
                      default_price: item.default_price,
                      is_active: !item.is_active,
                  },
            { preserveScroll: true },
        );
    };

    const confirmDelete = () => {
        if (!deleteTarget) {
            return;
        }

        setDeleting(true);
        router.delete(
            admin.options.destroy({ type: activeTab, id: deleteTarget.id }).url,
            {
                preserveScroll: true,
                onFinish: () => {
                    setDeleting(false);
                    setDeleteTarget(null);
                },
            },
        );
    };

    return (
        <>
            <Head title="Opsi Kue — Admin TBloom Cake" />

            <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6">
                <div className="space-y-1">
                    <h1 className="type-page-title">Opsi Kue</h1>
                    <p className="max-w-[65ch] text-sm leading-relaxed text-muted-foreground">
                        Kelola daftar Ukuran, Rasa (Flavor), Isian (Filling),
                        dan Hiasan beserta harga default-nya. Harga pada kue
                        otomatis mengikuti daftar ini kecuali di-override per
                        kue.
                    </p>
                </div>

                <FlashBanner />

                <div
                    role="tablist"
                    aria-label="Kategori opsi kue"
                    className="inline-flex w-fit flex-wrap gap-1.5 rounded-xl border border-border bg-card p-1.5 shadow-sm"
                >
                    {TAB_CONFIG.map((tab) => {
                        const isSelected = tab.type === activeTab;
                        const count = itemsByType[tab.type].length;

                        return (
                            <button
                                key={tab.type}
                                type="button"
                                role="tab"
                                aria-selected={isSelected}
                                onClick={() => handleTabChange(tab.type)}
                                className={cn(
                                    'rounded-lg px-4 py-2 text-sm font-medium transition-colors',
                                    isSelected
                                        ? 'bg-primary text-primary-foreground shadow-xs'
                                        : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                                )}
                            >
                                {tab.label} ({count})
                            </button>
                        );
                    })}
                </div>

                <section className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
                    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
                        <div className="space-y-1">
                            <h2 className="type-card-title">
                                {currentConfig.heading}
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                {currentConfig.description}
                            </p>
                        </div>

                        {!isStatic ? (
                            <form
                                onSubmit={handleAdd}
                                className="flex w-full flex-wrap items-end gap-3 lg:w-auto"
                            >
                                <div className="min-w-[200px] flex-1 space-y-1.5">
                                    <Label
                                        htmlFor="new-option-name"
                                        className="text-xs text-muted-foreground"
                                    >
                                        Nama {currentConfig.label}
                                    </Label>
                                    <Input
                                        id="new-option-name"
                                        value={addForm.data.name}
                                        onChange={(e) =>
                                            addForm.setData(
                                                'name',
                                                e.target.value,
                                            )
                                        }
                                        placeholder={currentConfig.placeholder}
                                        className="h-10"
                                    />
                                    <InputError message={addForm.errors.name} />
                                </div>

                                <div className="w-40 space-y-1.5">
                                    <Label
                                        htmlFor="new-option-price"
                                        className="text-xs text-muted-foreground"
                                    >
                                        Harga Default
                                    </Label>
                                    <div className="relative">
                                        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs text-muted-foreground">
                                            +Rp
                                        </span>
                                        <Input
                                            id="new-option-price"
                                            type="number"
                                            min={0}
                                            step={1000}
                                            value={addForm.data.default_price}
                                            onChange={(e) =>
                                                addForm.setData(
                                                    'default_price',
                                                    e.target.value,
                                                )
                                            }
                                            className="h-10 pl-10 tabular-nums"
                                        />
                                    </div>
                                    <InputError
                                        message={addForm.errors.default_price}
                                    />
                                </div>

                                <Button
                                    type="submit"
                                    disabled={addForm.processing}
                                    className="h-10"
                                >
                                    {currentConfig.addButtonLabel}
                                </Button>
                            </form>
                        ) : (
                            <Badge variant="outline" className="shrink-0">
                                Daftar Tetap (Statis)
                            </Badge>
                        )}
                    </div>

                    {items.length === 0 ? (
                        <div className="py-10 text-center">
                            <p className="text-sm font-medium text-foreground">
                                Belum ada data{' '}
                                {currentConfig.label.toLowerCase()}.
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Tambahkan opsi pertama menggunakan form di atas.
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="divide-y divide-border md:hidden">
                                {items.map((item) =>
                                    editingId === item.id ? (
                                        <form
                                            key={item.id}
                                            onSubmit={(e) =>
                                                handleSaveEdit(e, item)
                                            }
                                            className="space-y-3 py-4"
                                        >
                                            <div className="space-y-1.5">
                                                <Label
                                                    htmlFor={`mobile-name-${item.id}`}
                                                    className="text-xs"
                                                >
                                                    Nama
                                                </Label>
                                                {isStatic ? (
                                                    <p className="text-sm font-medium text-foreground">
                                                        {item.name}
                                                    </p>
                                                ) : (
                                                    <>
                                                        <Input
                                                            id={`mobile-name-${item.id}`}
                                                            value={
                                                                editForm.data
                                                                    .name
                                                            }
                                                            onChange={(e) =>
                                                                editForm.setData(
                                                                    'name',
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                        />
                                                        <InputError
                                                            message={
                                                                editForm.errors
                                                                    .name
                                                            }
                                                        />
                                                    </>
                                                )}
                                            </div>
                                            <div className="space-y-1.5">
                                                <Label
                                                    htmlFor={`mobile-price-${item.id}`}
                                                    className="text-xs"
                                                >
                                                    Harga Default (+Rp)
                                                </Label>
                                                <Input
                                                    id={`mobile-price-${item.id}`}
                                                    type="number"
                                                    min={0}
                                                    step={1000}
                                                    value={
                                                        editForm.data
                                                            .default_price
                                                    }
                                                    onChange={(e) =>
                                                        editForm.setData(
                                                            'default_price',
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="tabular-nums"
                                                />
                                                <InputError
                                                    message={
                                                        editForm.errors
                                                            .default_price
                                                    }
                                                />
                                            </div>
                                            <div className="flex justify-end gap-2">
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="ghost"
                                                    onClick={() =>
                                                        setEditingId(null)
                                                    }
                                                >
                                                    Batal
                                                </Button>
                                                <Button
                                                    type="submit"
                                                    size="sm"
                                                    disabled={
                                                        editForm.processing
                                                    }
                                                >
                                                    Simpan
                                                </Button>
                                            </div>
                                        </form>
                                    ) : (
                                        <div
                                            key={item.id}
                                            className="space-y-3 py-4"
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <p className="font-medium text-foreground">
                                                            {item.name}
                                                        </p>
                                                        {item.input_type && (
                                                            <Badge
                                                                variant="secondary"
                                                                className="text-[11px]"
                                                            >
                                                                {item.input_type ===
                                                                'checkbox'
                                                                    ? 'Checkbox'
                                                                    : 'Option'}
                                                            </Badge>
                                                        )}
                                                    </div>
                                                    <p className="type-numeral mt-0.5 text-xs text-muted-foreground">
                                                        {item.default_price > 0
                                                            ? `+${formatRupiah(item.default_price)}`
                                                            : 'Rp 0 (Termasuk)'}
                                                    </p>
                                                </div>
                                                <Badge
                                                    variant="outline"
                                                    className={
                                                        item.is_active
                                                            ? 'border-transparent bg-sage-mist text-deep-sage'
                                                            : 'border-border bg-muted/60 text-muted-foreground'
                                                    }
                                                >
                                                    {item.is_active
                                                        ? 'Aktif'
                                                        : 'Nonaktif'}
                                                </Badge>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                        startEditing(item)
                                                    }
                                                >
                                                    Ubah
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                        toggleActive(item)
                                                    }
                                                >
                                                    {item.is_active
                                                        ? 'Nonaktifkan'
                                                        : 'Aktifkan'}
                                                </Button>
                                                {!isStatic && (
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="ghost"
                                                        aria-label={`Hapus ${item.name}`}
                                                        onClick={() =>
                                                            setDeleteTarget(
                                                                item,
                                                            )
                                                        }
                                                    >
                                                        <Trash2
                                                            aria-hidden="true"
                                                            className="size-4 text-destructive"
                                                        />
                                                    </Button>
                                                )}
                                            </div>
                                        </div>
                                    ),
                                )}
                            </div>

                            <div className="hidden overflow-x-auto md:block">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b border-border text-xs text-muted-foreground">
                                        <tr>
                                            <th
                                                scope="col"
                                                className="py-3 pr-4 font-medium"
                                            >
                                                Nama Opsi
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3 font-medium"
                                            >
                                                Harga Default
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3 font-medium"
                                            >
                                                Status
                                            </th>
                                            <th
                                                scope="col"
                                                className="py-3 pl-4 text-right font-medium"
                                            >
                                                Aksi
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {items.map((item) =>
                                            editingId === item.id ? (
                                                <tr key={item.id}>
                                                    <td
                                                        colSpan={4}
                                                        className="py-3"
                                                    >
                                                        <form
                                                            onSubmit={(e) =>
                                                                handleSaveEdit(
                                                                    e,
                                                                    item,
                                                                )
                                                            }
                                                            className="flex flex-wrap items-end gap-3"
                                                        >
                                                            <div className="min-w-[200px] flex-1 space-y-1">
                                                                <Label
                                                                    htmlFor={`edit-name-${item.id}`}
                                                                    className="text-xs"
                                                                >
                                                                    Nama Opsi
                                                                </Label>
                                                                {isStatic ? (
                                                                    <p className="flex h-9 items-center text-sm font-medium text-foreground">
                                                                        {
                                                                            item.name
                                                                        }
                                                                    </p>
                                                                ) : (
                                                                    <>
                                                                        <Input
                                                                            id={`edit-name-${item.id}`}
                                                                            value={
                                                                                editForm
                                                                                    .data
                                                                                    .name
                                                                            }
                                                                            onChange={(
                                                                                e,
                                                                            ) =>
                                                                                editForm.setData(
                                                                                    'name',
                                                                                    e
                                                                                        .target
                                                                                        .value,
                                                                                )
                                                                            }
                                                                            className="h-9"
                                                                        />
                                                                        <InputError
                                                                            message={
                                                                                editForm
                                                                                    .errors
                                                                                    .name
                                                                            }
                                                                        />
                                                                    </>
                                                                )}
                                                            </div>
                                                            <div className="w-40 space-y-1">
                                                                <Label
                                                                    htmlFor={`edit-price-${item.id}`}
                                                                    className="text-xs"
                                                                >
                                                                    Harga
                                                                    Default
                                                                </Label>
                                                                <div className="relative">
                                                                    <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-xs text-muted-foreground">
                                                                        +Rp
                                                                    </span>
                                                                    <Input
                                                                        id={`edit-price-${item.id}`}
                                                                        type="number"
                                                                        min={0}
                                                                        step={
                                                                            1000
                                                                        }
                                                                        value={
                                                                            editForm
                                                                                .data
                                                                                .default_price
                                                                        }
                                                                        onChange={(
                                                                            e,
                                                                        ) =>
                                                                            editForm.setData(
                                                                                'default_price',
                                                                                e
                                                                                    .target
                                                                                    .value,
                                                                            )
                                                                        }
                                                                        className="h-9 pl-9 tabular-nums"
                                                                    />
                                                                </div>
                                                                <InputError
                                                                    message={
                                                                        editForm
                                                                            .errors
                                                                            .default_price
                                                                    }
                                                                />
                                                            </div>
                                                            <div className="flex items-center gap-2">
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="ghost"
                                                                    onClick={() =>
                                                                        setEditingId(
                                                                            null,
                                                                        )
                                                                    }
                                                                >
                                                                    Batal
                                                                </Button>
                                                                <Button
                                                                    type="submit"
                                                                    size="sm"
                                                                    disabled={
                                                                        editForm.processing
                                                                    }
                                                                >
                                                                    Simpan
                                                                </Button>
                                                            </div>
                                                        </form>
                                                    </td>
                                                </tr>
                                            ) : (
                                                <tr
                                                    key={item.id}
                                                    className="transition-colors hover:bg-muted/30"
                                                >
                                                    <td className="py-3.5 pr-4 font-medium text-foreground">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span>
                                                                {item.name}
                                                            </span>
                                                            {item.input_type && (
                                                                <Badge
                                                                    variant="secondary"
                                                                    className="text-[11px]"
                                                                >
                                                                    {item.input_type ===
                                                                    'checkbox'
                                                                        ? 'Checkbox'
                                                                        : 'Option'}
                                                                </Badge>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="type-numeral px-4 py-3.5 text-muted-foreground">
                                                        {item.default_price > 0
                                                            ? `+${formatRupiah(item.default_price)}`
                                                            : 'Rp 0 (Termasuk)'}
                                                    </td>
                                                    <td className="px-4 py-3.5">
                                                        <Badge
                                                            variant="outline"
                                                            className={
                                                                item.is_active
                                                                    ? 'border-transparent bg-sage-mist text-deep-sage'
                                                                    : 'border-border bg-muted/60 text-muted-foreground'
                                                            }
                                                        >
                                                            {item.is_active
                                                                ? 'Aktif'
                                                                : 'Nonaktif'}
                                                        </Badge>
                                                    </td>
                                                    <td className="py-3.5 pl-4 text-right">
                                                        <div className="inline-flex items-center gap-1.5">
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() =>
                                                                    startEditing(
                                                                        item,
                                                                    )
                                                                }
                                                            >
                                                                <Pencil
                                                                    aria-hidden="true"
                                                                    className="mr-1.5 size-3.5"
                                                                />
                                                                Ubah
                                                            </Button>
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() =>
                                                                    toggleActive(
                                                                        item,
                                                                    )
                                                                }
                                                            >
                                                                {item.is_active
                                                                    ? 'Nonaktifkan'
                                                                    : 'Aktifkan'}
                                                            </Button>
                                                            {!isStatic && (
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="ghost"
                                                                    aria-label={`Hapus ${item.name}`}
                                                                    onClick={() =>
                                                                        setDeleteTarget(
                                                                            item,
                                                                        )
                                                                    }
                                                                >
                                                                    <Trash2
                                                                        aria-hidden="true"
                                                                        className="size-4 text-destructive"
                                                                    />
                                                                </Button>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            ),
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </section>
            </div>

            <ConfirmDialog
                open={deleteTarget !== null}
                onOpenChange={(open) => {
                    if (!open && !deleting) {
                        setDeleteTarget(null);
                    }
                }}
                title={`Hapus Opsi ${currentConfig.label}?`}
                description={
                    deleteTarget
                        ? `Opsi "${deleteTarget.name}" akan dihapus permanen dari daftar master.`
                        : ''
                }
                confirmLabel="Hapus Opsi"
                processing={deleting}
                onConfirm={confirmDelete}
            />
        </>
    );
}

AdminOptionsIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Opsi Kue', href: admin.options.index() },
    ],
};
