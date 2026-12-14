import { Head, router, useForm } from '@inertiajs/react';
import {
    BellRing,
    CheckCircle2,
    Clock,
    RefreshCw,
    Search,
    Send,
    XCircle,
} from 'lucide-react';
import { FlashBanner } from '@/components/flash-banner';
import InputError from '@/components/input-error';
import { type PaginatedData, PaginationNav } from '@/components/pagination-nav';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import admin from '@/routes/admin';

type NotificationLogRow = {
    id: number;
    outbox_id: number | null;
    can_retry: boolean;
    order_number: string | null;
    event_name: string;
    event_label: string;
    recipient_type: string;
    recipient_phone: string;
    message: string;
    status: string;
    provider_message_id: string | null;
    provider_delivery_status: string | null;
    attempt_number: number;
    http_status: number | null;
    error_message: string | null;
    created_at: string;
};

type EventOption = {
    value: string;
    label: string;
};

type Props = {
    setting: {
        is_enabled: boolean;
        admin_whatsapp_number: string;
        fallback_whatsapp_number: string;
        has_token: boolean;
        has_env_token: boolean;
        masked_token: string | null;
        has_webhook_secret: boolean;
        enabled_events: string[];
    };
    stats: {
        sent: number;
        pending: number;
        failed: number;
    };
    eventOptions: EventOption[];
    logs: PaginatedData<NotificationLogRow>;
    filters: {
        status: string;
        event: string;
        recipient_type: string;
        search: string;
    };
};

function statusBadgeVariant(
    status: string,
): 'default' | 'secondary' | 'destructive' | 'outline' {
    if (status === 'sent') {
        return 'default';
    }

    if (status === 'failed') {
        return 'destructive';
    }

    if (status === 'skipped') {
        return 'outline';
    }

    return 'secondary';
}

function statusLabel(status: string): string {
    switch (status) {
        case 'sent':
            return 'Terkirim';
        case 'failed':
            return 'Gagal';
        case 'skipped':
            return 'Dilewati';
        default:
            return 'Menunggu';
    }
}

export default function AdminNotificationsIndex({
    setting,
    stats,
    eventOptions,
    logs,
    filters,
}: Props) {
    const settingsForm = useForm({
        is_enabled: setting.is_enabled,
        admin_whatsapp_number: setting.admin_whatsapp_number,
        fonnte_token: '',
        webhook_secret: '',
        enabled_events: setting.enabled_events,
    });

    const testForm = useForm({
        target_phone:
            setting.admin_whatsapp_number || setting.fallback_whatsapp_number,
        message: '',
    });

    const filterForm = useForm({
        search: filters.search,
        status: filters.status,
        event: filters.event,
        recipient_type: filters.recipient_type,
    });

    const handleToggleEvent = (eventValue: string, checked: boolean) => {
        const current = settingsForm.data.enabled_events;
        const next = checked
            ? Array.from(new Set([...current, eventValue]))
            : current.filter((item) => item !== eventValue);

        settingsForm.setData('enabled_events', next);
    };

    const handleSaveSettings = (event: React.FormEvent) => {
        event.preventDefault();
        settingsForm.put(admin.notifications.settings.update.url(), {
            preserveScroll: true,
            onSuccess: () => {
                settingsForm.setData('fonnte_token', '');
                settingsForm.setData('webhook_secret', '');
            },
        });
    };

    const handleSendTest = (event: React.FormEvent) => {
        event.preventDefault();
        testForm.post(admin.notifications.test.url(), {
            preserveScroll: true,
        });
    };

    const applyFilters = (next: Partial<typeof filterForm.data>) => {
        const merged = {
            ...filterForm.data,
            ...next,
        };

        router.get(
            admin.notifications.index.url({
                query: {
                    search: merged.search || undefined,
                    status: merged.status || undefined,
                    event: merged.event || undefined,
                    recipient_type: merged.recipient_type || undefined,
                },
            }),
            {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const handleSearchSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        applyFilters({});
    };

    const handleRetry = (outboxId: number) => {
        router.post(
            admin.notifications.retry.url({ outbox: outboxId }),
            {},
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title="Notifikasi WhatsApp — Admin TBloom Cake" />

            <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6">
                <div className="space-y-1">
                    <h1 className="type-page-title">Notifikasi WhatsApp</h1>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                        Kelola integrasi Fonnte API, nomor WhatsApp penerima
                        admin, pesan pengujian, dan riwayat pengiriman otomatis.
                    </p>
                </div>

                <FlashBanner />

                <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                            <span>Terkirim</span>
                            <CheckCircle2
                                aria-hidden="true"
                                className="size-4 text-primary"
                            />
                        </div>
                        <p className="type-numeral mt-3 text-3xl font-bold">
                            {stats.sent}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Total outbox berhasil dikirim via Fonnte
                        </p>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                            <span>Dalam Antrean</span>
                            <Clock
                                aria-hidden="true"
                                className="size-4 text-primary"
                            />
                        </div>
                        <p className="type-numeral mt-3 text-3xl font-bold">
                            {stats.pending}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Menunggu diproses Laravel Queue worker
                        </p>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                            <span>Gagal</span>
                            <XCircle
                                aria-hidden="true"
                                className="size-4 text-destructive"
                            />
                        </div>
                        <p className="type-numeral mt-3 text-3xl font-bold">
                            {stats.failed}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Dapat dikirim ulang dari daftar riwayat
                        </p>
                    </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-12">
                    <form
                        onSubmit={handleSaveSettings}
                        className="space-y-5 rounded-xl border border-border bg-card p-6 shadow-sm lg:col-span-7"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h2 className="type-card-title">
                                    Pengaturan Integrasi Fonnte
                                </h2>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    API token dienkripsi di database dan tidak
                                    pernah ditampilkan kembali.
                                </p>
                            </div>
                            <Badge
                                variant={
                                    settingsForm.data.is_enabled
                                        ? 'default'
                                        : 'secondary'
                                }
                            >
                                {settingsForm.data.is_enabled
                                    ? 'Aktif'
                                    : 'Nonaktif'}
                            </Badge>
                        </div>

                        <div className="flex items-center gap-3 rounded-lg border border-border/80 bg-muted/40 px-4 py-3">
                            <Checkbox
                                id="is_enabled"
                                checked={settingsForm.data.is_enabled}
                                onCheckedChange={(checked) =>
                                    settingsForm.setData(
                                        'is_enabled',
                                        Boolean(checked),
                                    )
                                }
                            />
                            <Label
                                htmlFor="is_enabled"
                                className="cursor-pointer text-sm font-medium"
                            >
                                Aktifkan pengiriman notifikasi WhatsApp otomatis
                            </Label>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="admin_whatsapp_number">
                                Nomor WhatsApp Admin Penerima Notifikasi
                            </Label>
                            <Input
                                id="admin_whatsapp_number"
                                type="text"
                                placeholder="Contoh: 081234567890 atau 6281234567890"
                                value={settingsForm.data.admin_whatsapp_number}
                                onChange={(e) =>
                                    settingsForm.setData(
                                        'admin_whatsapp_number',
                                        e.target.value,
                                    )
                                }
                            />
                            {setting.fallback_whatsapp_number &&
                                !settingsForm.data.admin_whatsapp_number && (
                                    <p className="text-xs text-muted-foreground">
                                        Saat kosong, sistem otomatis memakai
                                        fallback nomor toko:{' '}
                                        <span className="type-numeral font-medium">
                                            {setting.fallback_whatsapp_number}
                                        </span>
                                        .
                                    </p>
                                )}
                            <InputError
                                message={
                                    settingsForm.errors.admin_whatsapp_number
                                }
                            />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="fonnte_token">
                                    API Token Fonnte
                                </Label>
                                <Input
                                    id="fonnte_token"
                                    type="password"
                                    autoComplete="new-password"
                                    placeholder={
                                        setting.has_token
                                            ? `Tersimpan (${setting.masked_token ?? '••••'})`
                                            : setting.has_env_token
                                              ? 'Menggunakan token .env'
                                              : 'Masukkan token Fonnte'
                                    }
                                    value={settingsForm.data.fonnte_token}
                                    onChange={(e) =>
                                        settingsForm.setData(
                                            'fonnte_token',
                                            e.target.value,
                                        )
                                    }
                                />
                                <p className="text-xs text-muted-foreground">
                                    Kosongkan bila tidak ingin mengganti token
                                    saat ini.
                                </p>
                                <InputError
                                    message={settingsForm.errors.fonnte_token}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="webhook_secret">
                                    Secret Key Webhook Fonnte (Opsional)
                                </Label>
                                <Input
                                    id="webhook_secret"
                                    type="password"
                                    autoComplete="new-password"
                                    placeholder={
                                        setting.has_webhook_secret
                                            ? 'Secret webhook tersimpan'
                                            : 'Masukkan secret webhook'
                                    }
                                    value={settingsForm.data.webhook_secret}
                                    onChange={(e) =>
                                        settingsForm.setData(
                                            'webhook_secret',
                                            e.target.value,
                                        )
                                    }
                                />
                                <p className="text-xs text-muted-foreground">
                                    Untuk memverifikasi callback{' '}
                                    <code>/api/webhooks/fonnte/status</code>.
                                </p>
                                <InputError
                                    message={settingsForm.errors.webhook_secret}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label>Event Bisnis yang Aktif</Label>
                            <div className="grid gap-2.5 sm:grid-cols-2">
                                {eventOptions.map((option) => (
                                    <label
                                        key={option.value}
                                        className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border/70 px-3 py-2 text-sm transition-colors hover:bg-muted/40"
                                    >
                                        <Checkbox
                                            checked={settingsForm.data.enabled_events.includes(
                                                option.value,
                                            )}
                                            onCheckedChange={(checked) =>
                                                handleToggleEvent(
                                                    option.value,
                                                    Boolean(checked),
                                                )
                                            }
                                        />
                                        <span>{option.label}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div className="flex justify-end">
                            <Button
                                type="submit"
                                disabled={settingsForm.processing}
                            >
                                <BellRing
                                    aria-hidden="true"
                                    className="mr-2 size-4"
                                />
                                {settingsForm.processing
                                    ? 'Menyimpan...'
                                    : 'Simpan Pengaturan'}
                            </Button>
                        </div>
                    </form>

                    <form
                        onSubmit={handleSendTest}
                        className="flex flex-col justify-between space-y-5 rounded-xl border border-border bg-card p-6 shadow-sm lg:col-span-5"
                    >
                        <div className="space-y-4">
                            <div>
                                <h2 className="type-card-title">
                                    Kirim Pesan Pengujian
                                </h2>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Uji koneksi token Fonnte dan validasi format
                                    nomor tujuan secara langsung.
                                </p>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="target_phone">
                                    Nomor WhatsApp Tujuan
                                </Label>
                                <Input
                                    id="target_phone"
                                    type="text"
                                    placeholder="081234567890"
                                    value={testForm.data.target_phone}
                                    onChange={(e) =>
                                        testForm.setData(
                                            'target_phone',
                                            e.target.value,
                                        )
                                    }
                                />
                                <InputError
                                    message={testForm.errors.target_phone}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="test_message">
                                    Isi Pesan (Opsional)
                                </Label>
                                <Textarea
                                    id="test_message"
                                    rows={4}
                                    placeholder="Kosongkan untuk memakai pesan pengujian standar TBloom Cake."
                                    value={testForm.data.message}
                                    onChange={(e) =>
                                        testForm.setData(
                                            'message',
                                            e.target.value,
                                        )
                                    }
                                />
                                <InputError message={testForm.errors.message} />
                            </div>
                        </div>

                        <Button
                            type="submit"
                            variant="secondary"
                            disabled={testForm.processing}
                            className="w-full"
                        >
                            <Send aria-hidden="true" className="mr-2 size-4" />
                            {testForm.processing
                                ? 'Mengirim...'
                                : 'Kirim Pesan Pengujian'}
                        </Button>
                    </form>
                </div>

                <section
                    aria-labelledby="notification-logs-heading"
                    className="rounded-xl border border-border bg-card shadow-sm"
                >
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border p-6">
                        <div>
                            <h2
                                id="notification-logs-heading"
                                className="type-card-title"
                            >
                                Riwayat Notifikasi
                            </h2>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Catatan seluruh percobaan pengiriman WhatsApp,
                                status callback, dan pesan kesalahan.
                            </p>
                        </div>

                        <form
                            onSubmit={handleSearchSubmit}
                            className="flex flex-wrap items-center gap-2"
                        >
                            <div className="relative">
                                <Search
                                    aria-hidden="true"
                                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                                />
                                <Input
                                    type="search"
                                    placeholder="Cari nomor atau no. pesanan..."
                                    className="w-56 pl-9"
                                    value={filterForm.data.search}
                                    onChange={(e) =>
                                        filterForm.setData(
                                            'search',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>

                            <NativeSelect
                                aria-label="Filter status notifikasi"
                                value={filterForm.data.status}
                                onChange={(e) => {
                                    filterForm.setData(
                                        'status',
                                        e.target.value,
                                    );
                                    applyFilters({ status: e.target.value });
                                }}
                            >
                                <option value="">Semua Status</option>
                                <option value="sent">Terkirim</option>
                                <option value="failed">Gagal</option>
                                <option value="skipped">Dilewati</option>
                            </NativeSelect>

                            <NativeSelect
                                aria-label="Filter event notifikasi"
                                value={filterForm.data.event}
                                onChange={(e) => {
                                    filterForm.setData('event', e.target.value);
                                    applyFilters({ event: e.target.value });
                                }}
                            >
                                <option value="">Semua Event</option>
                                {eventOptions.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                                <option value="TestMessage">
                                    Pesan Pengujian
                                </option>
                            </NativeSelect>

                            <NativeSelect
                                aria-label="Filter tipe penerima"
                                value={filterForm.data.recipient_type}
                                onChange={(e) => {
                                    filterForm.setData(
                                        'recipient_type',
                                        e.target.value,
                                    );
                                    applyFilters({
                                        recipient_type: e.target.value,
                                    });
                                }}
                            >
                                <option value="">Semua Penerima</option>
                                <option value="admin">Admin</option>
                                <option value="customer">Customer</option>
                                <option value="test">Pengujian</option>
                            </NativeSelect>

                            <Button type="submit" variant="outline" size="sm">
                                Cari
                            </Button>
                        </form>
                    </div>

                    {logs.data.length === 0 ? (
                        <div className="px-6 py-12 text-center">
                            <p className="text-sm font-medium text-foreground">
                                Belum ada riwayat notifikasi yang cocok.
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Log pengiriman akan muncul otomatis saat event
                                pesanan terjadi atau pesan uji dikirim.
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
                                    <tr>
                                        <th className="px-4 py-3 font-medium">
                                            Waktu
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            Event &amp; Pesanan
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            Penerima
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            Status
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            Keterangan
                                        </th>
                                        <th className="px-4 py-3 text-right font-medium">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {logs.data.map((log) => (
                                        <tr
                                            key={log.id}
                                            className="align-top transition-colors hover:bg-muted/30"
                                        >
                                            <td className="type-numeral px-4 py-3 text-xs whitespace-nowrap text-muted-foreground">
                                                {log.created_at}
                                                <span className="mt-0.5 block">
                                                    Percobaan #
                                                    {log.attempt_number}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <p className="font-medium text-foreground">
                                                    {log.event_label}
                                                </p>
                                                {log.order_number && (
                                                    <p className="type-numeral text-xs text-muted-foreground">
                                                        {log.order_number}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge
                                                    variant="outline"
                                                    className="mb-1 capitalize"
                                                >
                                                    {log.recipient_type}
                                                </Badge>
                                                <p className="type-numeral text-xs text-foreground">
                                                    {log.recipient_phone}
                                                </p>
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge
                                                    variant={statusBadgeVariant(
                                                        log.status,
                                                    )}
                                                >
                                                    {statusLabel(log.status)}
                                                </Badge>
                                                {log.provider_delivery_status && (
                                                    <p className="mt-1 text-xs text-muted-foreground">
                                                        Callback:{' '}
                                                        {
                                                            log.provider_delivery_status
                                                        }
                                                    </p>
                                                )}
                                            </td>
                                            <td className="max-w-xs px-4 py-3 text-xs text-muted-foreground">
                                                <p className="line-clamp-2 text-foreground">
                                                    {log.message}
                                                </p>
                                                {log.error_message && (
                                                    <p className="mt-1 text-destructive">
                                                        {log.error_message}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                {log.can_retry &&
                                                    log.outbox_id !== null && (
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() =>
                                                                handleRetry(
                                                                    log.outbox_id!,
                                                                )
                                                            }
                                                        >
                                                            <RefreshCw
                                                                aria-hidden="true"
                                                                className="mr-1.5 size-3.5"
                                                            />
                                                            Kirim Ulang
                                                        </Button>
                                                    )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    <div className="border-t border-border px-6 py-4">
                        <PaginationNav
                            links={logs.links}
                            from={logs.from}
                            to={logs.to}
                            total={logs.total}
                            lastPage={logs.last_page}
                            itemLabel="log"
                        />
                    </div>
                </section>
            </div>
        </>
    );
}

AdminNotificationsIndex.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard Admin',
            href: admin.dashboard(),
        },
        {
            title: 'Notifikasi WhatsApp',
            href: admin.notifications.index(),
        },
    ],
};
