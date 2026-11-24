import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    CalendarClock,
    Eye,
    MapPin,
    Search,
    SlidersHorizontal,
    X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { DeliveryMap } from '@/components/delivery-map';
import { FlashBanner } from '@/components/flash-banner';
import InputError from '@/components/input-error';
import { type PaginatedData, PaginationNav } from '@/components/pagination-nav';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    DataTable,
    type DataTableColumnDef,
    SortableHeader,
} from '@/components/ui/data-table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { formatRupiah } from '@/lib/utils';
import admin from '@/routes/admin';
import ordersShipping from '@/routes/orders/shipping';

type OrderRow = {
    id: number;
    order_number: string;
    customer_name: string;
    customer_phone: string | null;
    cake_name: string;
    required_date: string;
    delivery_time: string;
    fulfillment_method: string;
    fulfillment_label: string;
    payment_method_label: string;
    payment_status: string;
    payment_status_label: string;
    order_status: string;
    order_status_label: string;
    total_price: number;
    created_at: string;
};

type StatusOption = {
    value: string;
    label: string;
};

type Props = {
    orders: PaginatedData<OrderRow>;
    selectedStatus: string;
    filters?: {
        status: string;
        search: string;
        date: string;
    };
    statusOptions: StatusOption[];
    feeConfig: {
        type: string;
        value: number;
    };
    storeLocation: {
        address: string;
        latitude: number;
        longitude: number;
    };
    shippingConfig: {
        base_fee: number;
        base_distance_km: number;
        rate_per_km: number;
        max_distance_km: number;
    };
};

export default function AdminOrdersIndex({
    orders,
    selectedStatus,
    filters = { status: selectedStatus, search: '', date: '' },
    statusOptions,
    feeConfig,
    storeLocation,
    shippingConfig,
}: Props) {
    const [showFeeSettings, setShowFeeSettings] = useState(false);
    const [showShippingSettings, setShowShippingSettings] = useState(false);
    const [storeSearchQuery, setStoreSearchQuery] = useState('');
    const [searchingStore, setSearchingStore] = useState(false);
    const [storeCandidates, setStoreCandidates] = useState<
        { display_name: string; latitude: number; longitude: number }[]
    >([]);
    const [searchQuery, setSearchQuery] = useState(filters.search);
    const [filterDate, setFilterDate] = useState(filters.date);

    const columns = useMemo<DataTableColumnDef<OrderRow>[]>(
        () => [
            {
                accessorKey: 'order_number',
                header: ({ column }) => (
                    <SortableHeader
                        label="No. Pesanan"
                        onClick={() =>
                            column.toggleSorting(column.getIsSorted() === 'asc')
                        }
                    />
                ),
                cell: ({ row }) => (
                    <span className="type-numeral text-xs font-semibold text-foreground">
                        {row.original.order_number}
                    </span>
                ),
            },
            {
                accessorKey: 'cake_name',
                header: ({ column }) => (
                    <SortableHeader
                        label="Kue & Pemesan"
                        onClick={() =>
                            column.toggleSorting(column.getIsSorted() === 'asc')
                        }
                    />
                ),
                cell: ({ row }) => (
                    <div>
                        <p className="font-semibold text-foreground">
                            {row.original.cake_name}
                        </p>
                        <p className="type-meta type-numeral text-muted-foreground">
                            {row.original.customer_name}
                            {row.original.customer_phone
                                ? ` • ${row.original.customer_phone}`
                                : ''}
                        </p>
                    </div>
                ),
            },
            {
                accessorKey: 'required_date',
                header: ({ column }) => (
                    <SortableHeader
                        label="Jadwal"
                        onClick={() =>
                            column.toggleSorting(column.getIsSorted() === 'asc')
                        }
                    />
                ),
                cell: ({ row }) => (
                    <div className="type-meta type-numeral text-muted-foreground">
                        <p className="font-medium text-foreground">
                            {row.original.required_date}
                        </p>
                        <p>
                            {row.original.delivery_time} •{' '}
                            {row.original.fulfillment_label}
                        </p>
                    </div>
                ),
            },
            {
                id: 'status',
                header: 'Status',
                cell: ({ row }) => (
                    <div className="flex flex-wrap gap-1.5">
                        <Badge variant="secondary">
                            Pesanan: {row.original.order_status_label}
                        </Badge>
                        <Badge
                            variant={
                                row.original.payment_status === 'paid'
                                    ? 'default'
                                    : 'outline'
                            }
                        >
                            Bayar: {row.original.payment_status_label}
                        </Badge>
                    </div>
                ),
            },
            {
                accessorKey: 'total_price',
                header: ({ column }) => (
                    <SortableHeader
                        label="Total"
                        onClick={() =>
                            column.toggleSorting(column.getIsSorted() === 'asc')
                        }
                    />
                ),
                cell: ({ row }) => (
                    <span className="font-bold text-primary tabular-nums">
                        {formatRupiah(row.original.total_price)}
                    </span>
                ),
            },
            {
                id: 'actions',
                header: () => <span className="sr-only">Aksi</span>,
                cell: ({ row }) => (
                    <div className="text-right">
                        <Button asChild size="sm" variant="outline">
                            <Link
                                href={admin.orders.show({
                                    order: row.original.order_number,
                                })}
                            >
                                <Eye
                                    aria-hidden="true"
                                    className="mr-1.5 size-3.5"
                                />
                                Detail
                            </Link>
                        </Button>
                    </div>
                ),
            },
        ],
        [],
    );

    const feeForm = useForm({
        midtrans_fee_type: feeConfig.type,
        midtrans_fee_value: feeConfig.value,
    });

    const shippingForm = useForm({
        store_address: storeLocation.address,
        store_latitude: storeLocation.latitude,
        store_longitude: storeLocation.longitude,
        shipping_base_fee: shippingConfig.base_fee,
        shipping_base_distance_km: shippingConfig.base_distance_km,
        shipping_rate_per_km: shippingConfig.rate_per_km,
        shipping_max_distance_km: shippingConfig.max_distance_km,
    });

    const applyFilters = (
        status: string,
        searchValue: string,
        dateValue: string,
    ) => {
        router.get(
            admin.orders.index(),
            {
                ...(status ? { status } : {}),
                ...(searchValue.trim() ? { search: searchValue.trim() } : {}),
                ...(dateValue ? { date: dateValue } : {}),
            },
            {
                preserveState: true,
                preserveScroll: true,
            },
        );
    };

    const savePaymentFee = (event: React.FormEvent) => {
        event.preventDefault();
        feeForm.patch(admin.orders.paymentFee().url, {
            preserveScroll: true,
            onSuccess: () => setShowFeeSettings(false),
        });
    };

    const saveShippingSettings = (event: React.FormEvent) => {
        event.preventDefault();
        shippingForm.patch(admin.orders.shippingSettings().url, {
            preserveScroll: true,
            onSuccess: () => setShowShippingSettings(false),
        });
    };

    const searchStoreAddress = async () => {
        const trimmed = storeSearchQuery.trim();
        if (trimmed.length < 3) {
            return;
        }

        setSearchingStore(true);
        try {
            const url = new URL(
                ordersShipping.search().url,
                window.location.origin,
            );
            url.searchParams.set('q', trimmed);
            const res = await fetch(url.toString(), {
                headers: { Accept: 'application/json' },
            });
            if (res.ok) {
                const data = (await res.json()) as {
                    results: {
                        display_name: string;
                        latitude: number;
                        longitude: number;
                    }[];
                };
                setStoreCandidates(data.results);
            }
        } finally {
            setSearchingStore(false);
        }
    };

    const handleStoreMapPick = async (latitude: number, longitude: number) => {
        shippingForm.setData((prev) => ({
            ...prev,
            store_latitude: latitude,
            store_longitude: longitude,
        }));

        try {
            const url = new URL(
                ordersShipping.reverse().url,
                window.location.origin,
            );
            url.searchParams.set('latitude', String(latitude));
            url.searchParams.set('longitude', String(longitude));
            const res = await fetch(url.toString(), {
                headers: { Accept: 'application/json' },
            });
            if (res.ok) {
                const data = (await res.json()) as { address: string | null };
                if (data.address) {
                    shippingForm.setData('store_address', data.address);
                }
            }
        } catch {
            // Keep existing store_address if reverse geocode fails.
        }
    };

    const currentFeeSummary =
        feeConfig.type === 'percent'
            ? `${feeConfig.value}%`
            : formatRupiah(feeConfig.value);

    const hasActiveFilters =
        selectedStatus !== '' || filters.search !== '' || filters.date !== '';

    return (
        <>
            <Head title="Kelola Pesanan — Admin TBloom Cake" />

            <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                        <h1 className="type-page-title">Kelola Pesanan</h1>
                        <p className="max-w-[65ch] text-sm leading-relaxed text-muted-foreground">
                            Pantau pesanan pelanggan, periksa foto referensi
                            serta catatan khusus, dan perbarui status produksi.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-expanded={showShippingSettings}
                            onClick={() =>
                                setShowShippingSettings((prev) => !prev)
                            }
                        >
                            <MapPin
                                aria-hidden="true"
                                className="mr-1.5 size-4"
                            />
                            <span className="type-numeral">
                                Tarif Ongkir (
                                {formatRupiah(shippingConfig.rate_per_km)}/km)
                            </span>
                        </Button>

                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-expanded={showFeeSettings}
                            onClick={() => setShowFeeSettings((prev) => !prev)}
                        >
                            <SlidersHorizontal
                                aria-hidden="true"
                                className="mr-1.5 size-4"
                            />
                            <span className="type-numeral">
                                Biaya Midtrans ({currentFeeSummary})
                            </span>
                        </Button>
                    </div>
                </div>

                <FlashBanner />

                {showShippingSettings && (
                    <form
                        onSubmit={saveShippingSettings}
                        className="rounded-xl border border-border bg-card p-6 shadow-sm"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <h2 className="type-card-title">
                                    Pengaturan Lokasi Toko &amp; Tarif Ongkos
                                    Kirim
                                </h2>
                                <p className="type-meta mt-1 max-w-[65ch] text-muted-foreground">
                                    Titik asal toko dan rumus tarif otomatis
                                    berbasis rute OpenStreetMap + OSRM. Isi 0
                                    pada batas jarak untuk tanpa batas.
                                </p>
                            </div>
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                aria-label="Tutup pengaturan ongkos kirim"
                                onClick={() => setShowShippingSettings(false)}
                            >
                                <X aria-hidden="true" className="size-4" />
                            </Button>
                        </div>

                        <div className="mt-4 space-y-3 rounded-lg border border-border bg-muted/20 p-4">
                            <div className="space-y-2">
                                <Label htmlFor="store_address_search">
                                    Cari &amp; Pin Lokasi Toko di Peta
                                </Label>
                                <div className="flex gap-2">
                                    <Input
                                        id="store_address_search"
                                        value={storeSearchQuery}
                                        onChange={(e) =>
                                            setStoreSearchQuery(e.target.value)
                                        }
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                void searchStoreAddress();
                                            }
                                        }}
                                        placeholder="Cari alamat toko (mis. Jl. Mayor Sastraatmaja No.2, Indramayu)"
                                    />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        disabled={searchingStore}
                                        onClick={() =>
                                            void searchStoreAddress()
                                        }
                                    >
                                        <Search
                                            aria-hidden="true"
                                            className="mr-1.5 size-4"
                                        />
                                        {searchingStore ? 'Mencari...' : 'Cari'}
                                    </Button>
                                </div>
                                {storeCandidates.length > 0 && (
                                    <ul className="divide-y divide-border rounded-lg border border-border bg-card text-xs">
                                        {storeCandidates.map((item, idx) => (
                                            <li key={`${item.latitude}-${idx}`}>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        shippingForm.setData(
                                                            (prev) => ({
                                                                ...prev,
                                                                store_address:
                                                                    item.display_name,
                                                                store_latitude:
                                                                    item.latitude,
                                                                store_longitude:
                                                                    item.longitude,
                                                            }),
                                                        );
                                                        setStoreCandidates([]);
                                                    }}
                                                    className="flex w-full items-start gap-2 px-3 py-2 text-left hover:bg-muted/60"
                                                >
                                                    <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" />
                                                    <span>
                                                        {item.display_name}
                                                    </span>
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                            <DeliveryMap
                                storeLocation={{
                                    address: shippingForm.data.store_address,
                                    latitude: shippingForm.data.store_latitude,
                                    longitude:
                                        shippingForm.data.store_longitude,
                                }}
                                destination={null}
                                onSelectLocation={(lat, lng) =>
                                    void handleStoreMapPick(lat, lng)
                                }
                                className="h-56 sm:h-64"
                            />
                            <p className="type-meta text-muted-foreground">
                                Klik pada peta untuk memindahkan titik toko
                                secara langsung.
                            </p>
                        </div>

                        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <div className="space-y-2 sm:col-span-2">
                                <Label htmlFor="store_address">
                                    Alamat Lengkap Toko
                                </Label>
                                <Input
                                    id="store_address"
                                    value={shippingForm.data.store_address}
                                    onChange={(e) =>
                                        shippingForm.setData(
                                            'store_address',
                                            e.target.value,
                                        )
                                    }
                                />
                                <InputError
                                    message={shippingForm.errors.store_address}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="store_latitude">
                                    Latitude Toko
                                </Label>
                                <Input
                                    id="store_latitude"
                                    type="number"
                                    step="0.0000001"
                                    value={shippingForm.data.store_latitude}
                                    onChange={(e) =>
                                        shippingForm.setData(
                                            'store_latitude',
                                            Number(e.target.value),
                                        )
                                    }
                                />
                                <InputError
                                    message={shippingForm.errors.store_latitude}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="store_longitude">
                                    Longitude Toko
                                </Label>
                                <Input
                                    id="store_longitude"
                                    type="number"
                                    step="0.0000001"
                                    value={shippingForm.data.store_longitude}
                                    onChange={(e) =>
                                        shippingForm.setData(
                                            'store_longitude',
                                            Number(e.target.value),
                                        )
                                    }
                                />
                                <InputError
                                    message={
                                        shippingForm.errors.store_longitude
                                    }
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="shipping_base_fee">
                                    Tarif Dasar (Rp)
                                </Label>
                                <Input
                                    id="shipping_base_fee"
                                    type="number"
                                    min={0}
                                    step={500}
                                    value={shippingForm.data.shipping_base_fee}
                                    onChange={(e) =>
                                        shippingForm.setData(
                                            'shipping_base_fee',
                                            Number(e.target.value),
                                        )
                                    }
                                />
                                <InputError
                                    message={
                                        shippingForm.errors.shipping_base_fee
                                    }
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="shipping_base_distance_km">
                                    Jarak Tarif Dasar (km)
                                </Label>
                                <Input
                                    id="shipping_base_distance_km"
                                    type="number"
                                    min={0}
                                    step="0.5"
                                    value={
                                        shippingForm.data
                                            .shipping_base_distance_km
                                    }
                                    onChange={(e) =>
                                        shippingForm.setData(
                                            'shipping_base_distance_km',
                                            Number(e.target.value),
                                        )
                                    }
                                />
                                <InputError
                                    message={
                                        shippingForm.errors
                                            .shipping_base_distance_km
                                    }
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="shipping_rate_per_km">
                                    Tarif Tambahan / km (Rp)
                                </Label>
                                <Input
                                    id="shipping_rate_per_km"
                                    type="number"
                                    min={0}
                                    step={500}
                                    value={
                                        shippingForm.data.shipping_rate_per_km
                                    }
                                    onChange={(e) =>
                                        shippingForm.setData(
                                            'shipping_rate_per_km',
                                            Number(e.target.value),
                                        )
                                    }
                                />
                                <InputError
                                    message={
                                        shippingForm.errors.shipping_rate_per_km
                                    }
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="shipping_max_distance_km">
                                    Batas Jarak Maks. (km, 0 = bebas)
                                </Label>
                                <Input
                                    id="shipping_max_distance_km"
                                    type="number"
                                    min={0}
                                    step={1}
                                    value={
                                        shippingForm.data
                                            .shipping_max_distance_km
                                    }
                                    onChange={(e) =>
                                        shippingForm.setData(
                                            'shipping_max_distance_km',
                                            Number(e.target.value),
                                        )
                                    }
                                />
                                <InputError
                                    message={
                                        shippingForm.errors
                                            .shipping_max_distance_km
                                    }
                                />
                            </div>
                        </div>

                        <div className="mt-4 flex justify-end">
                            <Button
                                type="submit"
                                disabled={shippingForm.processing}
                            >
                                {shippingForm.processing
                                    ? 'Menyimpan...'
                                    : 'Simpan Pengaturan Ongkir'}
                            </Button>
                        </div>
                    </form>
                )}

                {showFeeSettings && (
                    <form
                        onSubmit={savePaymentFee}
                        className="rounded-xl border border-border bg-card p-6 shadow-sm"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <h2 className="type-card-title">
                                    Pengaturan Biaya Layanan Midtrans
                                </h2>
                                <p className="type-meta mt-1 max-w-[65ch] text-muted-foreground">
                                    Biaya layanan ini otomatis ditambahkan pada
                                    total pembayaran Customer saat memilih
                                    Midtrans di Tahap 3.
                                </p>
                            </div>
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                aria-label="Tutup pengaturan biaya layanan"
                                onClick={() => setShowFeeSettings(false)}
                            >
                                <X aria-hidden="true" className="size-4" />
                            </Button>
                        </div>

                        <div className="mt-4 grid gap-4 sm:grid-cols-3 sm:items-end">
                            <div className="space-y-2">
                                <Label htmlFor="midtrans_fee_type">
                                    Tipe Biaya
                                </Label>
                                <NativeSelect
                                    id="midtrans_fee_type"
                                    value={feeForm.data.midtrans_fee_type}
                                    onChange={(e) =>
                                        feeForm.setData(
                                            'midtrans_fee_type',
                                            e.target.value,
                                        )
                                    }
                                >
                                    <option value="fixed">
                                        Nominal Tetap (Rp)
                                    </option>
                                    <option value="percent">
                                        Persentase (%)
                                    </option>
                                </NativeSelect>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="midtrans_fee_value">
                                    {feeForm.data.midtrans_fee_type ===
                                    'percent'
                                        ? 'Persentase (%)'
                                        : 'Nominal Biaya (Rupiah)'}
                                </Label>
                                <Input
                                    id="midtrans_fee_value"
                                    type="number"
                                    min={0}
                                    step={
                                        feeForm.data.midtrans_fee_type ===
                                        'percent'
                                            ? '0.5'
                                            : '500'
                                    }
                                    value={feeForm.data.midtrans_fee_value}
                                    onChange={(e) =>
                                        feeForm.setData(
                                            'midtrans_fee_value',
                                            Number(e.target.value),
                                        )
                                    }
                                />
                                <InputError
                                    message={feeForm.errors.midtrans_fee_value}
                                />
                            </div>

                            <Button type="submit" disabled={feeForm.processing}>
                                {feeForm.processing
                                    ? 'Menyimpan...'
                                    : 'Simpan Biaya Layanan'}
                            </Button>
                        </div>
                    </form>
                )}

                <div className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-sm">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                applyFilters(
                                    selectedStatus,
                                    searchQuery,
                                    filterDate,
                                );
                            }}
                            className="flex flex-1 gap-2 lg:max-w-md"
                        >
                            <div className="relative flex-1">
                                <Search
                                    aria-hidden="true"
                                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                                />
                                <Input
                                    type="search"
                                    aria-label="Cari nomor pesanan, nama pemesan, atau kue"
                                    value={searchQuery}
                                    onChange={(e) =>
                                        setSearchQuery(e.target.value)
                                    }
                                    placeholder="Cari no. order, nama, WA, atau kue..."
                                    className={
                                        searchQuery !== ''
                                            ? 'pr-9 pl-9'
                                            : 'pl-9'
                                    }
                                />
                                {searchQuery !== '' && (
                                    <button
                                        type="button"
                                        aria-label="Hapus pencarian"
                                        onClick={() => {
                                            setSearchQuery('');
                                            applyFilters(
                                                selectedStatus,
                                                '',
                                                filterDate,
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

                        <div className="flex flex-wrap items-center gap-2">
                            <div className="w-44">
                                <Input
                                    type="date"
                                    aria-label="Filter tanggal dibutuhkan"
                                    value={filterDate}
                                    onChange={(e) => {
                                        const nextDate = e.target.value;
                                        setFilterDate(nextDate);
                                        applyFilters(
                                            selectedStatus,
                                            searchQuery,
                                            nextDate,
                                        );
                                    }}
                                />
                            </div>
                            <div className="w-52">
                                <NativeSelect
                                    aria-label="Filter status pesanan"
                                    value={selectedStatus}
                                    onChange={(e) =>
                                        applyFilters(
                                            e.target.value,
                                            searchQuery,
                                            filterDate,
                                        )
                                    }
                                >
                                    <option value="">Semua Status</option>
                                    {statusOptions.map((option) => (
                                        <option
                                            key={option.value}
                                            value={option.value}
                                        >
                                            {option.label}
                                        </option>
                                    ))}
                                </NativeSelect>
                            </div>
                            {hasActiveFilters && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                        setSearchQuery('');
                                        setFilterDate('');
                                        applyFilters('', '', '');
                                    }}
                                >
                                    Reset
                                </Button>
                            )}
                        </div>
                    </div>
                </div>

                <div className="hidden md:block">
                    <DataTable
                        columns={columns}
                        data={orders.data}
                        emptyMessage="Belum ada pesanan yang sesuai filter saat ini."
                    />
                </div>

                <div className="overflow-hidden rounded-xl border border-border bg-card md:hidden">
                    <div className="divide-y divide-border">
                        {orders.data.length === 0 ? (
                            <p className="p-8 text-center text-sm text-muted-foreground">
                                Belum ada pesanan yang sesuai filter saat ini.
                            </p>
                        ) : (
                            orders.data.map((order) => (
                                <div
                                    key={order.id}
                                    className="flex flex-wrap items-center justify-between gap-4 p-4 sm:px-6"
                                >
                                    <div className="space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="type-numeral text-xs font-semibold text-muted-foreground">
                                                {order.order_number}
                                            </span>
                                            <Badge variant="secondary">
                                                Pesanan:{' '}
                                                {order.order_status_label}
                                            </Badge>
                                            <Badge
                                                variant={
                                                    order.payment_status ===
                                                    'paid'
                                                        ? 'default'
                                                        : 'outline'
                                                }
                                            >
                                                Bayar:{' '}
                                                {order.payment_status_label}
                                            </Badge>
                                        </div>
                                        <p className="type-card-title">
                                            {order.cake_name} —{' '}
                                            {order.customer_name}
                                        </p>
                                        <p className="type-meta type-numeral flex flex-wrap items-center gap-1.5 text-muted-foreground">
                                            <CalendarClock
                                                aria-hidden="true"
                                                className="size-3.5"
                                            />
                                            Dibutuhkan {order.required_date} •{' '}
                                            {order.delivery_time} •{' '}
                                            {order.fulfillment_label}
                                            {order.customer_phone
                                                ? ` • WA: ${order.customer_phone}`
                                                : ''}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <span className="text-base font-bold text-primary tabular-nums">
                                            {formatRupiah(order.total_price)}
                                        </span>
                                        <Button
                                            asChild
                                            size="sm"
                                            variant="outline"
                                        >
                                            <Link
                                                href={admin.orders.show({
                                                    order: order.order_number,
                                                })}
                                            >
                                                <Eye
                                                    aria-hidden="true"
                                                    className="mr-1.5 size-3.5"
                                                />
                                                Detail
                                            </Link>
                                        </Button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <PaginationNav
                    links={orders.links}
                    from={orders.from}
                    to={orders.to}
                    total={orders.total}
                    lastPage={orders.last_page}
                    itemLabel="pesanan"
                />
            </div>
        </>
    );
}

AdminOrdersIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Kelola Pesanan', href: admin.orders.index() },
    ],
};
