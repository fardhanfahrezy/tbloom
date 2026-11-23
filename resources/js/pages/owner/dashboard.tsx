import { Head, Link } from '@inertiajs/react';
import { Cake, DollarSign, Eye, Users } from 'lucide-react';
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

type Props = {
    stats: {
        totalRevenue: number;
        totalCustomers: number;
        totalAdmins: number;
        activeAdmins: number;
        activeCakes: number;
        totalVisits: number;
        todayVisits: number;
    };
    recentVisits: VisitPoint[];
    monthlyRevenue: RevenuePoint[];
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

export default function OwnerDashboard({
    stats,
    recentVisits,
    monthlyRevenue,
}: Props) {
    const hasRevenueData = monthlyRevenue.some((item) => item.revenue > 0);
    const hasVisitData = recentVisits.some((item) => item.visits > 0);

    return (
        <>
            <Head title="Dashboard Owner — TBloom Cake" />

            <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                        <h1 className="type-page-title">Dashboard Owner</h1>
                        <p className="max-w-[65ch] text-sm leading-relaxed text-muted-foreground">
                            Ringkasan statistik bisnis TBloom Cake dan akses
                            pengelolaan akun Admin.
                        </p>
                    </div>
                    <Button asChild>
                        <Link href={owner.admins.index()}>Kelola Admin</Link>
                    </Button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-border bg-card p-6">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                            <span>Total Pendapatan</span>
                            <DollarSign
                                aria-hidden="true"
                                className="size-4 text-primary"
                            />
                        </div>
                        <p className="mt-3 text-2xl font-bold tabular-nums">
                            {formatRupiah(stats.totalRevenue)}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Total akumulasi dari seluruh pesanan lunas
                        </p>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-6">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                            <span>Pengunjung Website</span>
                            <Eye
                                aria-hidden="true"
                                className="size-4 text-primary"
                            />
                        </div>
                        <p className="mt-3 text-3xl font-bold tabular-nums">
                            {stats.totalVisits}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            {stats.todayVisits} kunjungan hari ini
                        </p>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-6">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                            <span>Total Akun Customer</span>
                            <Users
                                aria-hidden="true"
                                className="size-4 text-primary"
                            />
                        </div>
                        <p className="mt-3 text-3xl font-bold tabular-nums">
                            {stats.totalCustomers}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            {stats.activeAdmins}/{stats.totalAdmins} admin aktif
                        </p>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-6">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                            <span>Kue Aktif di Katalog</span>
                            <Cake
                                aria-hidden="true"
                                className="size-4 text-primary"
                            />
                        </div>
                        <p className="mt-3 text-3xl font-bold tabular-nums">
                            {stats.activeCakes}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Dikelola oleh tim Admin
                        </p>
                    </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                    <section className="rounded-xl border border-border bg-card p-6">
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
                            <div className="mt-5 h-64 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart
                                        data={monthlyRevenue}
                                        margin={{
                                            top: 8,
                                            right: 8,
                                            left: 4,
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
                                            tickFormatter={(v: number) =>
                                                formatCompactRupiah(v)
                                            }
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
                                            maxBarSize={44}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </section>

                    <section className="rounded-xl border border-border bg-card p-6">
                        <div className="space-y-1">
                            <h2 className="type-card-title">
                                Tren Kunjungan 7 Hari Terakhir
                            </h2>
                            <p className="type-meta text-muted-foreground">
                                Jumlah kunjungan harian ke beranda &amp; katalog
                                publik TBloom Cake.
                            </p>
                        </div>

                        {!hasVisitData ? (
                            <p className="mt-6 text-sm text-muted-foreground">
                                Belum ada catatan kunjungan publik dalam 7 hari
                                terakhir.
                            </p>
                        ) : (
                            <div className="mt-5 h-64 w-full">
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
