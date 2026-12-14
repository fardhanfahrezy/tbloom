import { Head, Link } from '@inertiajs/react';
import {
    ArrowUpRight,
    Cake,
    CalendarClock,
    CheckCircle2,
    ClipboardList,
    FolderTree,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatRupiah } from '@/lib/utils';
import admin from '@/routes/admin';

type ActionableOrder = {
    id: number;
    order_number: string;
    customer_name: string;
    cake_name: string;
    required_date: string;
    delivery_time: string;
    fulfillment_label: string;
    order_status: string;
    order_status_label: string;
    total_price: number;
};

type ScheduleItem = {
    id: number;
    order_number: string;
    customer_name: string;
    cake_name: string;
    schedule_day: 'today' | 'tomorrow';
    required_date: string;
    delivery_time: string;
    fulfillment_method: string;
    fulfillment_label: string;
    order_status: string;
    order_status_label: string;
};

type Props = {
    stats: {
        activeCakes: number;
        totalCakes: number;
        activeCategories: number;
        activeTimeSlots: number;
        pendingOrders: number;
        totalOrders: number;
        todayMaxCapacity: number;
        todayUsedCapacity: number;
        todayRemainingCapacity: number;
        todayIsClosed: boolean;
    };
    actionableOrders: ActionableOrder[];
    upcomingSchedule: ScheduleItem[];
    scheduleDates: {
        todayLabel: string;
        tomorrowLabel: string;
    };
};

function statusBadgeVariant(
    status: string,
): 'default' | 'secondary' | 'destructive' | 'outline' {
    if (status === 'payment_confirmed' || status === 'ready_or_shipping') {
        return 'default';
    }

    if (status === 'pending' || status === 'awaiting_payment') {
        return 'secondary';
    }

    if (status === 'rejected') {
        return 'destructive';
    }

    return 'outline';
}

export default function AdminDashboard({
    stats,
    actionableOrders,
    upcomingSchedule,
    scheduleDates,
}: Props) {
    const todaySchedule = upcomingSchedule.filter(
        (item) => item.schedule_day === 'today',
    );
    const tomorrowSchedule = upcomingSchedule.filter(
        (item) => item.schedule_day === 'tomorrow',
    );

    return (
        <>
            <Head title="Dashboard Admin — TBloom Cake" />

            <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                        <h1 className="type-page-title">Dashboard Admin</h1>
                        <p className="text-sm leading-relaxed text-muted-foreground">
                            Pantau pesanan masuk, kapasitas produksi, dan jadwal
                            kue hari ini serta besok.
                        </p>
                    </div>
                    <Button asChild>
                        <Link href={admin.cakes.create()}>Tambah Kue Baru</Link>
                    </Button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                            <span>Pesanan Perlu Diproses</span>
                            <ClipboardList className="size-4 text-primary" />
                        </div>
                        <p className="type-numeral mt-3 text-3xl font-bold">
                            {stats.pendingOrders}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Dari total {stats.totalOrders} pesanan masuk
                        </p>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                            <span>Sisa Kapasitas Hari Ini</span>
                            <CalendarClock className="size-4 text-primary" />
                        </div>
                        <div className="mt-3 flex items-baseline gap-2">
                            <p className="type-numeral text-3xl font-bold">
                                {stats.todayRemainingCapacity}
                            </p>
                            {stats.todayIsClosed && (
                                <Badge variant="destructive">Tutup</Badge>
                            )}
                            {!stats.todayIsClosed &&
                                stats.todayRemainingCapacity === 0 && (
                                    <Badge variant="destructive">Penuh</Badge>
                                )}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Terpakai {stats.todayUsedCapacity} dari{' '}
                            {stats.todayMaxCapacity} kue
                        </p>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                            <span>Kue Aktif</span>
                            <Cake className="size-4 text-primary" />
                        </div>
                        <p className="type-numeral mt-3 text-3xl font-bold">
                            {stats.activeCakes}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Dari total {stats.totalCakes} produk katalog
                        </p>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                            <span>Kategori Aktif</span>
                            <FolderTree className="size-4 text-primary" />
                        </div>
                        <p className="type-numeral mt-3 text-3xl font-bold">
                            {stats.activeCategories}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Kategori yang tampil di publik
                        </p>
                    </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-12">
                    <section
                        aria-labelledby="actionable-orders-heading"
                        className="flex flex-col rounded-xl border border-border bg-card shadow-sm lg:col-span-7"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-6 py-4">
                            <div className="flex items-center gap-2.5">
                                <h2
                                    id="actionable-orders-heading"
                                    className="type-card-title"
                                >
                                    Pesanan Menunggu Tindakan
                                </h2>
                                {stats.pendingOrders > 0 && (
                                    <Badge variant="secondary">
                                        {stats.pendingOrders}
                                    </Badge>
                                )}
                            </div>
                            <Link
                                href={admin.orders.index()}
                                className="text-xs font-medium text-primary underline-offset-4 hover:underline"
                            >
                                Lihat semua pesanan
                            </Link>
                        </div>

                        {actionableOrders.length === 0 ? (
                            <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
                                <CheckCircle2
                                    aria-hidden="true"
                                    className="size-8 text-muted-foreground/70"
                                />
                                <p className="mt-3 text-sm font-medium text-foreground">
                                    Belum ada pesanan yang menunggu konfirmasi
                                </p>
                                <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                                    Pesanan baru atau yang menunggu pengecekan
                                    pembayaran akan otomatis muncul di sini.
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y divide-border">
                                {actionableOrders.map((order) => (
                                    <Link
                                        key={order.id}
                                        href={admin.orders.show({
                                            order: order.order_number,
                                        })}
                                        className="group flex items-start justify-between gap-4 px-6 py-4 transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none"
                                    >
                                        <div className="min-w-0 space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="type-numeral text-sm font-semibold text-foreground group-hover:text-primary">
                                                    {order.order_number}
                                                </span>
                                                <Badge
                                                    variant={statusBadgeVariant(
                                                        order.order_status,
                                                    )}
                                                >
                                                    {order.order_status_label}
                                                </Badge>
                                            </div>
                                            <p className="truncate text-sm text-foreground">
                                                {order.cake_name}{' '}
                                                <span className="text-muted-foreground">
                                                    · {order.customer_name}
                                                </span>
                                            </p>
                                            <p className="type-numeral text-xs text-muted-foreground">
                                                {order.required_date} •{' '}
                                                {order.delivery_time} •{' '}
                                                {order.fulfillment_label}
                                            </p>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
                                            <span className="type-numeral text-sm font-semibold text-foreground">
                                                {formatRupiah(
                                                    order.total_price,
                                                )}
                                            </span>
                                            <ArrowUpRight
                                                aria-hidden="true"
                                                className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                                            />
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </section>

                    <section
                        aria-labelledby="upcoming-schedule-heading"
                        className="flex flex-col rounded-xl border border-border bg-card shadow-sm lg:col-span-5"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-6 py-4">
                            <h2
                                id="upcoming-schedule-heading"
                                className="type-card-title"
                            >
                                Jadwal Hari Ini &amp; Besok
                            </h2>
                            <Link
                                href={admin.capacities.index()}
                                className="text-xs font-medium text-primary underline-offset-4 hover:underline"
                            >
                                Atur kapasitas
                            </Link>
                        </div>

                        <div className="divide-y divide-border">
                            <div className="p-6">
                                <div className="flex items-center justify-between gap-2">
                                    <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                        Hari Ini · {scheduleDates.todayLabel}
                                    </h3>
                                    <span className="type-numeral text-xs text-muted-foreground">
                                        {todaySchedule.length} pesanan
                                    </span>
                                </div>

                                {todaySchedule.length === 0 ? (
                                    <p className="mt-3 text-sm text-muted-foreground">
                                        Tidak ada jadwal kue untuk hari ini.
                                    </p>
                                ) : (
                                    <ul className="mt-3 space-y-2.5">
                                        {todaySchedule.map((item) => (
                                            <li key={item.id}>
                                                <Link
                                                    href={admin.orders.show({
                                                        order: item.order_number,
                                                    })}
                                                    className="flex items-center justify-between gap-3 rounded-lg border border-border/70 px-3.5 py-2.5 transition-colors hover:border-primary/40 hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                                >
                                                    <div className="min-w-0">
                                                        <p className="truncate text-sm font-medium text-foreground">
                                                            {item.cake_name}
                                                        </p>
                                                        <p className="type-numeral truncate text-xs text-muted-foreground">
                                                            {item.delivery_time}{' '}
                                                            •{' '}
                                                            {item.customer_name}{' '}
                                                            •{' '}
                                                            {
                                                                item.fulfillment_label
                                                            }
                                                        </p>
                                                    </div>
                                                    <Badge
                                                        variant={statusBadgeVariant(
                                                            item.order_status,
                                                        )}
                                                    >
                                                        {
                                                            item.order_status_label
                                                        }
                                                    </Badge>
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>

                            <div className="p-6">
                                <div className="flex items-center justify-between gap-2">
                                    <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                        Besok · {scheduleDates.tomorrowLabel}
                                    </h3>
                                    <span className="type-numeral text-xs text-muted-foreground">
                                        {tomorrowSchedule.length} pesanan
                                    </span>
                                </div>

                                {tomorrowSchedule.length === 0 ? (
                                    <p className="mt-3 text-sm text-muted-foreground">
                                        Tidak ada jadwal kue untuk besok.
                                    </p>
                                ) : (
                                    <ul className="mt-3 space-y-2.5">
                                        {tomorrowSchedule.map((item) => (
                                            <li key={item.id}>
                                                <Link
                                                    href={admin.orders.show({
                                                        order: item.order_number,
                                                    })}
                                                    className="flex items-center justify-between gap-3 rounded-lg border border-border/70 px-3.5 py-2.5 transition-colors hover:border-primary/40 hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                                >
                                                    <div className="min-w-0">
                                                        <p className="truncate text-sm font-medium text-foreground">
                                                            {item.cake_name}
                                                        </p>
                                                        <p className="type-numeral truncate text-xs text-muted-foreground">
                                                            {item.delivery_time}{' '}
                                                            •{' '}
                                                            {item.customer_name}{' '}
                                                            •{' '}
                                                            {
                                                                item.fulfillment_label
                                                            }
                                                        </p>
                                                    </div>
                                                    <Badge
                                                        variant={statusBadgeVariant(
                                                            item.order_status,
                                                        )}
                                                    >
                                                        {
                                                            item.order_status_label
                                                        }
                                                    </Badge>
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </>
    );
}

AdminDashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard Admin',
            href: admin.dashboard(),
        },
    ],
};
