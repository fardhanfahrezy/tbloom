import { Head, Link } from '@inertiajs/react';
import {
    ArrowUpRight,
    Cake,
    DollarSign,
    Eye,
    ShoppingBag,
    Users,
} from 'lucide-react';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatRupiah } from '@/lib/utils';
import owner from '@/routes/owner';

type VisitPoint = {
    date: string;
    visits: number;
};

type RevenuePoint = {
    month: string;
    revenue: number;
};

type TopCakeItem = {
    id: number;
    name: string;
    slug: string;
    category_name: string | null;
    orders_count: number;
    revenue: number;
};

type OrderStatusSummary = {
    awaiting: number;
    inProgress: number;
    completed: number;
    rejected: number;
};

type Props = {
    stats: {
        totalRevenue: number;
        currentMonthRevenue: number;
        previousMonthRevenue: number;
        totalCustomers: number;
        totalAdmins: number;
        activeAdmins: number;
        activeCakes: number;
        totalVisits: number;
        todayVisits: number;
        totalOrders: number;
    };
    recentVisits: VisitPoint[];
    monthlyRevenue: RevenuePoint[];
    topCakes: TopCakeItem[];
    orderStatusSummary: OrderStatusSummary;
};

const formatCompactRupiah = (value: number): string => {
    if (value >= 1_000_000) {
        return `Rp${(value / 1_000_000).toFixed(1)}jt`;
    }

    if (value >= 1_000) {
        return `Rp${Math.round(value / 1_000)}rb`;
    }

    return `Rp${value}`;
};

function formatMonthlyComparison(current: number, previous: number): string {
    if (previous === 0) {
        return current > 0
            ? `Bulan ini ${formatRupiah(current)} (bulan lalu Rp0)`
            : 'Belum ada pendapatan bulan ini';
    }

    const changePercent = Math.round(((current - previous) / previous) * 100);
    const prefix = changePercent > 0 ? '+' : '';

    return `Bulan ini ${formatRupiah(current)} (${prefix}${changePercent}% vs bln lalu)`;
}

export default function OwnerDashboard({
    stats,
    recentVisits,
    monthlyRevenue,
    topCakes,
    orderStatusSummary,
}: Props) {
    const hasRevenueData = monthlyRevenue.some((item) => item.revenue > 0);
    const hasVisitData = recentVisits.some((item) => item.visits > 0);
    const totalStatusCount = Math.max(stats.totalOrders, 1);

    const statusRows = [
        {
            key: 'awaiting',
            label: 'Menunggu Konfirmasi / Bayar',
            count: orderStatusSummary.awaiting,
            barClass: 'bg-chart-3',
        },
        {
            key: 'inProgress',
            label: 'Sedang Diproses / Dikirim',
            count: orderStatusSummary.inProgress,
            barClass: 'bg-primary',
        },
        {
            key: 'completed',
            label: 'Selesai',
            count: orderStatusSummary.completed,
            barClass: 'bg-chart-2',
        },
        {
            key: 'rejected',
            label: 'Ditolak / Gagal',
            count: orderStatusSummary.rejected,
            barClass: 'bg-destructive',
        },
    ];

    return (
        <>
            <Head title="Dashboard Owner — TBloom Cake" />

            <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                        <h1 className="type-page-title">Dashboard Owner</h1>
                        <p className="max-w-[65ch] text-sm leading-relaxed text-muted-foreground">
                            Ringkasan performa bisnis, produk terlaris, dan
                            pengelolaan tim Admin TBloom Cake.
                        </p>
                    </div>
                    <Button asChild>
                        <Link href={owner.admins.index()}>Kelola Admin</Link>
                    </Button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                            <span>Total Pendapatan</span>
                            <DollarSign
                                aria-hidden="true"
                                className="size-4 text-primary"
                            />
                        </div>
                        <p className="type-numeral mt-3 text-2xl font-bold">
                            {formatRupiah(stats.totalRevenue)}
                        </p>
                        <p className="type-numeral mt-1 text-xs text-muted-foreground">
                            {formatMonthlyComparison(
                                stats.currentMonthRevenue,
                                stats.previousMonthRevenue,
                            )}
                        </p>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                            <span>Pengunjung Website</span>
                            <Eye
                                aria-hidden="true"
                                className="size-4 text-primary"
                            />
                        </div>
                        <p className="type-numeral mt-3 text-3xl font-bold">
                            {stats.totalVisits}
                        </p>
                        <p className="type-numeral mt-1 text-xs text-muted-foreground">
                            {stats.todayVisits} kunjungan hari ini
                        </p>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                            <span>Total Akun Customer</span>
                            <Users
                                aria-hidden="true"
                                className="size-4 text-primary"
                            />
                        </div>
                        <p className="type-numeral mt-3 text-3xl font-bold">
                            {stats.totalCustomers}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Pelanggan terdaftar di platform
                        </p>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                            <span>Kue Aktif di Katalog</span>
                            <Cake
                                aria-hidden="true"
                                className="size-4 text-primary"
                            />
                        </div>
                        <p className="type-numeral mt-3 text-3xl font-bold">
                            {stats.activeCakes}
                        </p>
                        <p className="type-numeral mt-1 text-xs text-muted-foreground">
                            {stats.activeAdmins}/{stats.totalAdmins} admin aktif
                            mengelola
                        </p>
                    </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                    <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
                        <div className="space-y-1">
                            <h2 className="type-card-title">
                                Tren Pendapatan 6 Bulan Terakhir
                            </h2>
                            <p className="type-meta text-muted-foreground">
                                Pendapatan bersih dari pesanan lunas atau
                                selesai (tidak termasuk biaya layanan Midtrans).
                            </p>
                        </div>

                        {!hasRevenueData ? (
                            <p className="mt-6 text-sm text-muted-foreground">
                                Belum ada catatan pendapatan dalam 6 bulan
                                terakhir.
                            </p>
                        ) : (
                            <div className="mt-4 h-64 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart
                                        data={monthlyRevenue}
                                        margin={{
                                            top: 8,
                                            right: 8,
                                            left: 0,
                                            bottom: 0,
                                        }}
                                    >
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            vertical={false}
                                            stroke="var(--border)"
                                        />
                                        <XAxis
                                            dataKey="month"
                                            tickLine={false}
                                            axisLine={false}
                                            tick={{
                                                fill: 'var(--muted-foreground)',
                                                fontSize: 12,
                                            }}
                                        />
                                        <YAxis
                                            tickLine={false}
                                            axisLine={false}
                                            width={64}
                                            tickFormatter={formatCompactRupiah}
                                            tick={{
                                                fill: 'var(--muted-foreground)',
                                                fontSize: 12,
                                            }}
                                        />
                                        <Tooltip
                                            cursor={{
                                                fill: 'var(--muted)',
                                                opacity: 0.45,
                                            }}
                                            contentStyle={{
                                                backgroundColor: 'var(--card)',
                                                borderColor: 'var(--border)',
                                                borderRadius: '0.5rem',
                                                color: 'var(--foreground)',
                                                fontSize: '0.875rem',
                                            }}
                                            formatter={(value) => [
                                                formatRupiah(
                                                    Number(value ?? 0),
                                                ),
                                                'Pendapatan',
                                            ]}
                                        />
                                        <Bar
                                            dataKey="revenue"
                                            fill="var(--chart-1)"
                                            radius={[6, 6, 0, 0]}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </section>

                    <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
                        <div className="space-y-1">
                            <h2 className="type-card-title">
                                Statistik Pengunjung Website
                            </h2>
                            <p className="type-meta text-muted-foreground">
                                Jumlah kunjungan halaman publik dalam 7 hari
                                terakhir.
                            </p>
                        </div>

                        {!hasVisitData ? (
                            <p className="mt-6 text-sm text-muted-foreground">
                                Belum ada catatan kunjungan dalam 7 hari
                                terakhir.
                            </p>
                        ) : (
                            <div className="mt-4 h-64 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart
                                        data={recentVisits}
                                        margin={{
                                            top: 8,
                                            right: 8,
                                            left: -16,
                                            bottom: 0,
                                        }}
                                    >
                                        <defs>
                                            <linearGradient
                                                id="tbloomVisitsFill"
                                                x1="0"
                                                y1="0"
                                                x2="0"
                                                y2="1"
                                            >
                                                <stop
                                                    offset="5%"
                                                    stopColor="var(--chart-2)"
                                                    stopOpacity={0.35}
                                                />
                                                <stop
                                                    offset="95%"
                                                    stopColor="var(--chart-2)"
                                                    stopOpacity={0.02}
                                                />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            vertical={false}
                                            stroke="var(--border)"
                                        />
                                        <XAxis
                                            dataKey="date"
                                            tickLine={false}
                                            axisLine={false}
                                            tick={{
                                                fill: 'var(--muted-foreground)',
                                                fontSize: 12,
                                            }}
                                        />
                                        <YAxis
                                            allowDecimals={false}
                                            tickLine={false}
                                            axisLine={false}
                                            tick={{
                                                fill: 'var(--muted-foreground)',
                                                fontSize: 12,
                                            }}
                                        />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: 'var(--card)',
                                                borderColor: 'var(--border)',
                                                borderRadius: '0.5rem',
                                                color: 'var(--foreground)',
                                                fontSize: '0.875rem',
                                            }}
                                            formatter={(value) => [
                                                `${Number(value ?? 0)} kunjungan`,
                                                'Pengunjung',
                                            ]}
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="visits"
                                            stroke="var(--chart-2)"
                                            strokeWidth={2}
                                            fill="url(#tbloomVisitsFill)"
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </section>
                </div>

                <div className="grid gap-6 lg:grid-cols-12">
                    <section
                        aria-labelledby="top-cakes-heading"
                        className="flex flex-col rounded-xl border border-border bg-card shadow-sm lg:col-span-7"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-6 py-4">
                            <h2
                                id="top-cakes-heading"
                                className="type-card-title"
                            >
                                Kue Paling Laris
                            </h2>
                            <Link
                                href={owner.catalog.index()}
                                className="text-xs font-medium text-primary underline-offset-4 hover:underline"
                            >
                                Lihat semua katalog
                            </Link>
                        </div>

                        {topCakes.length === 0 ? (
                            <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
                                <ShoppingBag
                                    aria-hidden="true"
                                    className="size-8 text-muted-foreground/70"
                                />
                                <p className="mt-3 text-sm font-medium text-foreground">
                                    Belum ada data pesanan kue yang tercatat
                                </p>
                                <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                                    Daftar produk dengan pesanan terbanyak akan
                                    muncul di sini setelah transaksi masuk.
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y divide-border">
                                {topCakes.map((item, index) => (
                                    <Link
                                        key={item.id}
                                        href={owner.catalog.show({
                                            cake: item.slug,
                                        })}
                                        className="group flex items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none"
                                    >
                                        <div className="flex min-w-0 items-center gap-3">
                                            <span className="type-numeral flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
                                                #{index + 1}
                                            </span>
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="truncate text-sm font-medium text-foreground group-hover:text-primary">
                                                        {item.name}
                                                    </span>
                                                    {item.category_name && (
                                                        <Badge variant="outline">
                                                            {item.category_name}
                                                        </Badge>
                                                    )}
                                                </div>
                                                <p className="type-numeral mt-0.5 text-xs text-muted-foreground">
                                                    {item.orders_count} pesanan
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-1.5">
                                            <span className="type-numeral text-sm font-semibold text-foreground">
                                                {formatRupiah(item.revenue)}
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
                        aria-labelledby="order-status-summary-heading"
                        className="flex flex-col rounded-xl border border-border bg-card shadow-sm lg:col-span-5"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-6 py-4">
                            <h2
                                id="order-status-summary-heading"
                                className="type-card-title"
                            >
                                Ringkasan Status Pesanan
                            </h2>
                            <span className="type-numeral text-xs font-medium text-muted-foreground">
                                {stats.totalOrders} total pesanan
                            </span>
                        </div>

                        <div className="space-y-4 p-6">
                            {statusRows.map((row) => {
                                const widthPercent =
                                    stats.totalOrders > 0
                                        ? Math.round(
                                              (row.count / totalStatusCount) *
                                                  100,
                                          )
                                        : 0;

                                return (
                                    <div key={row.key} className="space-y-1.5">
                                        <div className="flex items-center justify-between gap-2 text-sm">
                                            <span className="text-foreground">
                                                {row.label}
                                            </span>
                                            <span className="type-numeral font-semibold text-foreground">
                                                {row.count}
                                            </span>
                                        </div>
                                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                                            <div
                                                className={`h-full rounded-full transition-all ${row.barClass}`}
                                                style={{
                                                    width: `${widthPercent}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                </div>
            </div>
        </>
    );
}

OwnerDashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard Owner',
            href: owner.dashboard(),
        },
    ],
};
