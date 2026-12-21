import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, ExternalLink, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { DeliveryMap } from '@/components/delivery-map';
import { FlashBanner } from '@/components/flash-banner';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { formatRupiah } from '@/lib/utils';
import admin from '@/routes/admin';

type StatusOption = {
    value: string;
    label: string;
};

type HistoryRow = {
    id: number;
    to_status_label: string;
    notes: string | null;
    changed_by: string;
    created_at: string;
};

type Props = {
    order: {
        id: number;
        order_number: string;
        order_date: string;
        required_date: string;
        delivery_time: string;
        fulfillment_method: string;
        fulfillment_label: string;
        delivery_address: string | null;
        delivery_latitude: number | null;
        delivery_longitude: number | null;
        delivery_distance_km: number | null;
        recipient_name: string;
        recipient_age: number | null;
        cake_message: string | null;
        special_notes: string | null;
        uploaded_image_url: string | null;
        payment_method: string;
        payment_method_label: string;
        payment_status: string;
        payment_status_label: string;
        order_status: string;
        order_status_label: string;
        base_price_snapshot: number;
        size_price_snapshot: number;
        flavor_price_snapshot: number;
        filling_price_snapshot: number;
        decoration_price_snapshot: number;
        delivery_fee: number;
        payment_fee: number;
        total_price: number;
        customer: {
            name: string;
            email: string;
            phone: string | null;
        };
        cake_name: string;
        size_name: string | null;
        flavor_name: string | null;
        filling_name: string | null;
        decorations: {
            id: number;
            name: string;
            price_snapshot: number;
        }[];
        payment_type: string | null;
        histories: HistoryRow[];
    };
    statusOptions: StatusOption[];
    storeLocation: {
        address: string;
        latitude: number;
        longitude: number;
    };
};

export default function AdminOrderShow({
    order,
    statusOptions,
    storeLocation,
}: Props) {
    const [confirmRejectOpen, setConfirmRejectOpen] = useState(false);

    const form = useForm({
        order_status: order.order_status,
        mark_paid: order.payment_status === 'paid',
        notes: '',
    });

    const submitStatus = () => {
        form.patch(admin.orders.status({ order: order.order_number }).url, {
            preserveScroll: true,
            onSuccess: () => {
                form.reset('notes');
                setConfirmRejectOpen(false);
            },
        });
    };

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();

        if (
            form.data.order_status === 'rejected' &&
            order.order_status !== 'rejected'
        ) {
            setConfirmRejectOpen(true);

            return;
        }

        submitStatus();
    };

    return (
        <>
            <Head title={`Detail Pesanan ${order.order_number} — Admin`} />

            <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <Button asChild variant="outline" size="sm">
                            <Link href={admin.orders.index()}>
                                <ArrowLeft className="mr-1.5 size-4" />
                                Kembali
                            </Link>
                        </Button>
                        <div className="space-y-0.5">
                            <h1 className="type-page-title type-numeral">
                                {order.order_number}
                            </h1>
                            <p className="type-meta type-numeral text-muted-foreground">
                                Masuk pada {order.order_date}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <span className="font-medium text-foreground">
                                Status Pesanan:
                            </span>
                            <Badge variant="secondary">
                                {order.order_status_label}
                            </Badge>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <span className="font-medium text-foreground">
                                Status Pembayaran:
                            </span>
                            <Badge
                                variant={
                                    order.payment_status === 'paid'
                                        ? 'default'
                                        : 'outline'
                                }
                            >
                                {order.payment_status_label}
                            </Badge>
                        </div>
                    </div>
                </div>

                <FlashBanner />

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-6 lg:col-span-2">
                        <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
                            <h2 className="type-card-title">
                                Data Pelanggan &amp; Personalisasi Kue
                            </h2>
                            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                                <div className="space-y-1">
                                    <dt className="type-meta text-muted-foreground">
                                        Pemesan
                                    </dt>
                                    <dd className="font-medium">
                                        {order.customer.name}
                                    </dd>
                                </div>
                                <div className="space-y-1">
                                    <dt className="type-meta text-muted-foreground">
                                        Kontak WhatsApp / Email
                                    </dt>
                                    <dd className="type-numeral font-medium">
                                        {order.customer.phone ?? '-'} •{' '}
                                        {order.customer.email}
                                    </dd>
                                </div>
                                <div className="space-y-1">
                                    <dt className="type-meta text-muted-foreground">
                                        Produk Kue
                                    </dt>
                                    <dd className="font-medium">
                                        {order.cake_name}
                                    </dd>
                                </div>
                                <div className="space-y-1">
                                    <dt className="type-meta text-muted-foreground">
                                        Opsi Pilihan
                                    </dt>
                                    <dd className="font-medium">
                                        {[
                                            order.size_name,
                                            order.flavor_name,
                                            order.filling_name,
                                        ]
                                            .filter(Boolean)
                                            .join(' • ') || '-'}
                                        {order.decorations.length > 0 && (
                                            <span className="mt-0.5 block text-xs text-muted-foreground">
                                                Hiasan:{' '}
                                                {order.decorations
                                                    .map((d) => d.name)
                                                    .join(', ')}
                                            </span>
                                        )}
                                    </dd>
                                </div>
                                <div className="space-y-1">
                                    <dt className="type-meta text-muted-foreground">
                                        Penerima
                                    </dt>
                                    <dd className="type-numeral font-medium">
                                        {order.recipient_name}
                                        {order.recipient_age
                                            ? ` (${order.recipient_age} tahun)`
                                            : ''}
                                    </dd>
                                </div>
                                <div className="space-y-1">
                                    <dt className="type-meta text-muted-foreground">
                                        Tulisan di Kue
                                    </dt>
                                    <dd className="font-medium">
                                        {order.cake_message
                                            ? `“${order.cake_message}”`
                                            : '-'}
                                    </dd>
                                </div>
                                <div className="space-y-1">
                                    <dt className="type-meta text-muted-foreground">
                                        Tanggal &amp; Jam Dibutuhkan
                                    </dt>
                                    <dd className="type-numeral font-medium">
                                        {order.required_date} •{' '}
                                        {order.delivery_time}
                                    </dd>
                                </div>
                                <div className="space-y-1">
                                    <dt className="type-meta text-muted-foreground">
                                        Metode Penerimaan
                                    </dt>
                                    <dd className="font-medium">
                                        {order.fulfillment_label}
                                    </dd>
                                </div>
                                {order.delivery_address && (
                                    <div className="space-y-2 sm:col-span-2">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <dt className="type-meta text-muted-foreground">
                                                Alamat Pengiriman
                                                {order.delivery_distance_km !==
                                                null
                                                    ? ` (${order.delivery_distance_km} km)`
                                                    : ''}
                                            </dt>
                                            {order.delivery_latitude !== null &&
                                                order.delivery_longitude !==
                                                    null && (
                                                    <Button
                                                        asChild
                                                        size="sm"
                                                        variant="outline"
                                                    >
                                                        <a
                                                            href={`https://www.google.com/maps?q=${order.delivery_latitude},${order.delivery_longitude}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                        >
                                                            <ExternalLink
                                                                aria-hidden="true"
                                                                className="mr-1.5 size-3.5"
                                                            />
                                                            Buka di Google Maps
                                                        </a>
                                                    </Button>
                                                )}
                                        </div>
                                        <dd className="max-w-[65ch] leading-relaxed font-medium">
                                            {order.delivery_address}
                                        </dd>
                                        {order.delivery_latitude !== null &&
                                            order.delivery_longitude !==
                                                null && (
                                                <DeliveryMap
                                                    storeLocation={
                                                        storeLocation
                                                    }
                                                    destination={{
                                                        latitude:
                                                            order.delivery_latitude,
                                                        longitude:
                                                            order.delivery_longitude,
                                                    }}
                                                    interactive={false}
                                                    className="mt-2 h-56 sm:h-64"
                                                />
                                            )}
                                    </div>
                                )}
                                {order.special_notes && (
                                    <div className="space-y-1 sm:col-span-2">
                                        <dt className="type-meta text-muted-foreground">
                                            Catatan Khusus Pelanggan
                                        </dt>
                                        <dd className="max-w-[65ch] leading-relaxed font-medium">
                                            {order.special_notes}
                                        </dd>
                                    </div>
                                )}
                            </dl>

                            {order.uploaded_image_url && (
                                <div className="mt-5 border-t border-border pt-5">
                                    <p className="mb-2 text-xs font-medium text-muted-foreground">
                                        Foto Referensi dari Pelanggan
                                    </p>
                                    <img
                                        src={order.uploaded_image_url}
                                        alt="Foto referensi pelanggan"
                                        className="max-h-64 rounded-lg border border-border object-contain"
                                    />
                                </div>
                            )}
                        </section>

                        <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
                            <h2 className="type-card-title">
                                Riwayat Perubahan Status
                            </h2>
                            <div className="mt-4 divide-y divide-border border-t border-border">
                                {order.histories.map((history) => (
                                    <div
                                        key={history.id}
                                        className="flex flex-wrap items-start justify-between gap-2 py-3 text-sm"
                                    >
                                        <div>
                                            <p className="font-semibold">
                                                {history.to_status_label}
                                            </p>
                                            <p className="type-meta mt-0.5 text-muted-foreground">
                                                {history.changed_by}
                                                {history.notes
                                                    ? ` — ${history.notes}`
                                                    : ''}
                                            </p>
                                        </div>
                                        <span className="type-meta type-numeral text-muted-foreground">
                                            {history.created_at}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </div>

                    <div className="space-y-6">
                        <form
                            onSubmit={handleSubmit}
                            className="space-y-4 rounded-xl border border-border bg-card p-6 shadow-sm"
                        >
                            <h2 className="type-card-title">
                                Perbarui Status Pesanan
                            </h2>

                            <div className="space-y-2">
                                <Label htmlFor="order_status">
                                    Status Pesanan
                                </Label>
                                <NativeSelect
                                    id="order_status"
                                    value={form.data.order_status}
                                    onChange={(e) =>
                                        form.setData(
                                            'order_status',
                                            e.target.value,
                                        )
                                    }
                                >
                                    {statusOptions.map((option) => (
                                        <option
                                            key={option.value}
                                            value={option.value}
                                        >
                                            {option.label}
                                        </option>
                                    ))}
                                </NativeSelect>
                                <InputError
                                    message={form.errors.order_status}
                                />
                                {form.data.order_status === 'rejected' && (
                                    <p className="text-xs text-destructive">
                                        Menandai ditolak akan mengembalikan 1
                                        kapasitas produksi harian pada{' '}
                                        {order.required_date}.
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1">
                                <label className="flex items-center gap-2 text-sm">
                                    <Checkbox
                                        checked={form.data.mark_paid}
                                        onCheckedChange={(checked) =>
                                            form.setData(
                                                'mark_paid',
                                                Boolean(checked),
                                            )
                                        }
                                    />
                                    <span>Tandai Pembayaran Lunas</span>
                                </label>
                                {order.payment_method === 'midtrans' && (
                                    <p className="type-meta text-muted-foreground">
                                        Pembayaran Midtrans diperbarui otomatis
                                        saat pembayaran terkonfirmasi; centang
                                        hanya jika perlu konfirmasi manual.
                                    </p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="notes">
                                    Catatan Riwayat (Opsional)
                                </Label>
                                <Textarea
                                    id="notes"
                                    rows={3}
                                    value={form.data.notes}
                                    onChange={(e) =>
                                        form.setData('notes', e.target.value)
                                    }
                                    placeholder="Catatan internal atau keterangan untuk pelanggan..."
                                />
                                <InputError message={form.errors.notes} />
                            </div>

                            <Button
                                type="submit"
                                className="w-full"
                                disabled={form.processing}
                            >
                                Simpan Status
                            </Button>
                        </form>

                        <section className="space-y-3 rounded-xl border border-border bg-card p-6 text-sm shadow-sm">
                            <h2 className="type-card-title">
                                Rincian Pembayaran
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                {order.payment_method_label}
                                {order.payment_type
                                    ? ` (${order.payment_type})`
                                    : ''}
                            </p>
                            <div className="space-y-1.5 border-t border-border pt-3">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">
                                        Harga Dasar
                                    </span>
                                    <span className="tabular-nums">
                                        {formatRupiah(
                                            order.base_price_snapshot,
                                        )}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">
                                        Tambahan Opsi
                                    </span>
                                    <span className="tabular-nums">
                                        {formatRupiah(
                                            order.size_price_snapshot +
                                                order.flavor_price_snapshot +
                                                order.filling_price_snapshot +
                                                order.decoration_price_snapshot,
                                        )}
                                    </span>
                                </div>
                                {order.delivery_fee > 0 && (
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">
                                            Ongkos Kirim
                                            {order.delivery_distance_km !== null
                                                ? ` (${order.delivery_distance_km} km)`
                                                : ''}
                                        </span>
                                        <span className="tabular-nums">
                                            {formatRupiah(order.delivery_fee)}
                                        </span>
                                    </div>
                                )}
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">
                                        Fee Midtrans
                                    </span>
                                    <span className="tabular-nums">
                                        {formatRupiah(order.payment_fee)}
                                    </span>
                                </div>
                            </div>
                            <div className="flex justify-between border-t border-border pt-3 font-bold">
                                <span>Total</span>
                                <span className="text-primary tabular-nums">
                                    {formatRupiah(order.total_price)}
                                </span>
                            </div>

                            {order.payment_method === 'midtrans' &&
                                order.payment_status !== 'paid' && (
                                    <div className="border-t border-border pt-3">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="w-full"
                                            onClick={() =>
                                                router.post(
                                                    admin.orders.syncPayment({
                                                        order: order.order_number,
                                                    }),
                                                    {},
                                                    { preserveScroll: true },
                                                )
                                            }
                                        >
                                            <RefreshCw
                                                aria-hidden="true"
                                                className="mr-1.5 size-3.5"
                                            />
                                            Cek Status Midtrans
                                        </Button>
                                    </div>
                                )}
                        </section>
                    </div>
                </div>
            </div>

            <ConfirmDialog
                open={confirmRejectOpen}
                onOpenChange={(open) => {
                    if (!open && !form.processing) {
                        setConfirmRejectOpen(false);
                    }
                }}
                title="Tolak Pesanan Ini?"
                description={`Menolak pesanan ${order.order_number} akan mengembalikan 1 slot kapasitas produksi harian untuk tanggal ${order.required_date}.`}
                confirmLabel="Ya, Tolak Pesanan"
                processing={form.processing}
                onConfirm={submitStatus}
            />
        </>
    );
}

AdminOrderShow.layout = {
    breadcrumbs: [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Kelola Pesanan', href: admin.orders.index() },
        { title: 'Detail Pesanan', href: admin.orders.index() },
    ],
};
