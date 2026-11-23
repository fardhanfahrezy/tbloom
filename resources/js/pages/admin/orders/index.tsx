import { Head, Link, router, useForm } from '@inertiajs/react';
import { CalendarClock, Eye, Search, SlidersHorizontal, X } from 'lucide-react';
import { useMemo, useState } from 'react';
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
};

export default function AdminOrdersIndex({
    orders,
    selectedStatus,
    filters = { status: selectedStatus, search: '', date: '' },
    statusOptions,
    feeConfig,
}: Props) {
    const [showFeeSettings, setShowFeeSettings] = useState(false);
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

                <FlashBanner />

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
