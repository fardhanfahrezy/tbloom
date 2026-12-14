import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    BellRing,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Clock,
    RefreshCw,
    RotateCcw,
    Search,
    Send,
    Settings2,
    XCircle,
} from 'lucide-react';
import { Fragment, useState } from 'react';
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
import { cn } from '@/lib/utils';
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

function statusBadgeClass(status: string): string {
    if (status === 'sent') {
        return 'border-transparent bg-sage-mist text-deep-sage';
    }

    if (status === 'failed') {
        return 'border-transparent bg-destructive/15 text-destructive';
    }

    if (status === 'skipped') {
        return 'border-border bg-muted/60 text-muted-foreground';
    }

    return 'border-transparent bg-blush-petal text-cocoa-plum';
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

function recipientTypeLabel(type: string): string {
    switch (type) {
        case 'admin':
            return 'Admin';
        case 'customer':
            return 'Pelanggan';
        case 'test':
            return 'Pengujian';
        default:
            return type;
    }
}

function providerDeliveryLabel(status: string): string {
    switch (status.toLowerCase()) {
        case 'sent':
            return 'Terkirim ke perangkat';
        case 'delivered':
            return 'Diterima';
        case 'read':
            return 'Dibaca';
        case 'failed':
            return 'Gagal dikirim';
        case 'expired':
            return 'Kedaluwarsa';
        case 'invalid':
            return 'Nomor tidak valid';
        default:
            return status;
    }
}

export default function AdminNotificationsIndex({
    setting,
    stats,
    eventOptions,
    logs,
    filters,
}: Props) {
    const [retryingOutboxId, setRetryingOutboxId] = useState<number | null>(
        null,
    );
    const [expandedLogIds, setExpandedLogIds] = useState<number[]>([]);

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

    const hasTokenConfigured = setting.has_token || setting.has_env_token;
    const hasActiveFilters = Boolean(
        filters.search ||
        filters.status ||
        filters.event ||
        filters.recipient_type,
    );

    const toggleExpandLog = (logId: number) => {
        setExpandedLogIds((prev) =>
            prev.includes(logId)
                ? prev.filter((id) => id !== logId)
                : [...prev, logId],
        );
    };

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
                if (settingsForm.data.admin_whatsapp_number.trim() !== '') {
                    testForm.setData(
                        'target_phone',
                        settingsForm.data.admin_whatsapp_number.trim(),
                    );
                }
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

    const handleResetFilters = () => {
        filterForm.setData({
            search: '',
            status: '',
            event: '',
            recipient_type: '',
        });
        router.get(
            admin.notifications.index.url(),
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
        if (retryingOutboxId !== null) {
            return;
        }

        router.post(
            admin.notifications.retry.url({ outbox: outboxId }),
            {},
            {
                preserveScroll: true,
                onStart: () => setRetryingOutboxId(outboxId),
                onFinish: () => setRetryingOutboxId(null),
            },
        );
    };

    return (
        <>
            <Head title="Notifikasi WhatsApp — Admin TBloom Cake" />

            <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                        <h1 className="type-page-title">Notifikasi WhatsApp</h1>
                        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                            Pantau pengiriman pesan pesanan otomatis ke
                            pelanggan dan admin, kirim ulang pesan yang gagal,
                            serta kelola pengaturan nomor penerima.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Badge
                            variant="outline"
                            className={cn(
                                'px-3 py-1 text-xs font-medium',
                                setting.is_enabled && hasTokenConfigured
                                    ? 'border-transparent bg-sage-mist text-deep-sage'
                                    : setting.is_enabled
                                      ? 'border-transparent bg-destructive/15 text-destructive'
                                      : 'border-border bg-muted/60 text-muted-foreground',
                            )}
                        >
                            {setting.is_enabled && hasTokenConfigured
                                ? 'Notifikasi Aktif'
                                : setting.is_enabled
                                  ? 'Aktif • Token Belum Terpasang'
                                  : 'Notifikasi Nonaktif'}
                        </Badge>
                    </div>
                </div>

                <FlashBanner />

                {setting.is_enabled && !hasTokenConfigured && (
                    <div
                        role="alert"
                        className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                    >
                        <AlertTriangle
                            aria-hidden="true"
                            className="mt-0.5 size-4 shrink-0"
                        />
                        <div>
                            <p className="font-medium">
                                Token Fonnte belum dikonfigurasi.
                            </p>
                            <p className="mt-0.5 text-xs text-destructive/90">
                                Pengiriman notifikasi otomatis tidak dapat
                                berjalan sebelum token Fonnte diisi di bagian
                                Pengaturan Teknis di bawah atau pada konfigurasi
                                server.
                            </p>
                        </div>
                    </div>
                )}

                <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                        <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                            <span>Terkirim</span>
                            <CheckCircle2
                                aria-hidden="true"
                                className="size-4 text-emerald-700 dark:text-sage-mist"
                            />
                        </div>
                        <p className="type-numeral mt-2 text-2xl font-bold text-foreground">
                            {stats.sent}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            Total pesan berhasil dikirim via Fonnte
                        </p>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                        <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                            <span>Dalam Antrean</span>
                            <Clock
                                aria-hidden="true"
                                className="size-4 text-primary"
                            />
                        </div>
                        <p className="type-numeral mt-2 text-2xl font-bold text-foreground">
                            {stats.pending}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            Menunggu giliran pengiriman otomatis
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            const nextStatus =
                                filters.status === 'failed' ? '' : 'failed';
                            filterForm.setData('status', nextStatus);
                            applyFilters({ status: nextStatus });
                        }}
                        className={cn(
                            'rounded-xl border bg-card p-4 text-left shadow-sm transition-colors hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                            filters.status === 'failed'
                                ? 'border-destructive ring-1 ring-destructive/40'
                                : 'border-border',
                        )}
                    >
                        <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                            <span>Gagal</span>
                            <XCircle
                                aria-hidden="true"
                                className="size-4 text-destructive"
                            />
                        </div>
                        <p className="type-numeral mt-2 text-2xl font-bold text-foreground">
                            {stats.failed}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            {filters.status === 'failed'
                                ? 'Filter aktif — klik untuk tampilkan semua'
                                : 'Klik untuk memfilter pesan yang gagal'}
                        </p>
                    </button>
                </div>

                <section
                    aria-labelledby="notification-logs-heading"
                    className="rounded-xl border border-border bg-card shadow-sm"
                >
                    <div className="space-y-4 border-b border-border p-5 sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2
                                    id="notification-logs-heading"
                                    className="type-card-title"
                                >
                                    Riwayat Notifikasi
                                </h2>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Catatan percobaan pengiriman WhatsApp,
                                    status terbaru, dan tindak lanjut pesan
                                    gagal.
                                </p>
                            </div>

                            {hasActiveFilters && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleResetFilters}
                                    className="h-9 text-xs"
                                >
                                    <RotateCcw
                                        aria-hidden="true"
                                        className="mr-1.5 size-3.5"
                                    />
                                    Reset Filter
                                </Button>
                            )}
                        </div>

                        <form
                            onSubmit={handleSearchSubmit}
                            className="grid gap-2.5 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center"
                        >
                            <div className="relative sm:col-span-2 lg:w-64">
                                <Search
                                    aria-hidden="true"
                                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                                />
                                <Input
                                    type="search"
                                    aria-label="Cari nomor WhatsApp atau nomor pesanan"
                                    placeholder="Cari nomor WA atau no. pesanan..."
                                    className="h-10 w-full pl-9"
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
                                className="h-10"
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
                                className="h-10"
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
                                className="h-10"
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
                                <option value="customer">Pelanggan</option>
                                <option value="test">Pengujian</option>
                            </NativeSelect>

                            <Button
                                type="submit"
                                variant="outline"
                                className="h-10"
                            >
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
                                Riwayat akan muncul otomatis saat ada pesanan
                                baru atau pesan uji dikirim.
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="divide-y divide-border md:hidden">
                                {logs.data.map((log) => {
                                    const isExpanded = expandedLogIds.includes(
                                        log.id,
                                    );
                                    const isRetrying =
                                        log.outbox_id !== null &&
                                        retryingOutboxId === log.outbox_id;

                                    return (
                                        <article
                                            key={log.id}
                                            className="space-y-3 p-4"
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <p className="text-sm font-medium text-foreground">
                                                        {log.event_label}
                                                    </p>
                                                    <p className="type-numeral text-xs text-muted-foreground">
                                                        {log.created_at} •{' '}
                                                        Percobaan #
                                                        {log.attempt_number}
                                                    </p>
                                                </div>
                                                <Badge
                                                    variant="outline"
                                                    className={statusBadgeClass(
                                                        log.status,
                                                    )}
                                                >
                                                    {statusLabel(log.status)}
                                                </Badge>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2 text-xs">
                                                <Badge variant="outline">
                                                    {recipientTypeLabel(
                                                        log.recipient_type,
                                                    )}
                                                </Badge>
                                                <span className="type-numeral font-medium text-foreground">
                                                    {log.recipient_phone}
                                                </span>
                                                {log.order_number && (
                                                    <Link
                                                        href={admin.orders.index.url(
                                                            {
                                                                query: {
                                                                    search: log.order_number,
                                                                },
                                                            },
                                                        )}
                                                        className="type-numeral font-medium text-primary underline-offset-4 hover:underline"
                                                    >
                                                        {log.order_number}
                                                    </Link>
                                                )}
                                            </div>

                                            <div className="space-y-1 text-xs">
                                                <p
                                                    className={cn(
                                                        'whitespace-pre-line text-foreground',
                                                        !isExpanded &&
                                                            'line-clamp-2',
                                                    )}
                                                >
                                                    {log.message}
                                                </p>
                                                {log.error_message && (
                                                    <p className="break-words text-destructive">
                                                        {log.error_message}
                                                    </p>
                                                )}
                                                {isExpanded && (
                                                    <div className="mt-2 space-y-1 rounded-lg bg-muted/40 p-2.5 text-[11px] text-muted-foreground">
                                                        {log.provider_delivery_status && (
                                                            <p>
                                                                Status kurir WA:{' '}
                                                                {providerDeliveryLabel(
                                                                    log.provider_delivery_status,
                                                                )}
                                                            </p>
                                                        )}
                                                        {log.http_status !==
                                                            null && (
                                                            <p className="type-numeral">
                                                                HTTP Status:{' '}
                                                                {
                                                                    log.http_status
                                                                }
                                                            </p>
                                                        )}
                                                        {log.provider_message_id && (
                                                            <p className="type-numeral break-all">
                                                                ID Pesan:{' '}
                                                                {
                                                                    log.provider_message_id
                                                                }
                                                            </p>
                                                        )}
                                                    </div>
                                                )}
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2 pt-1">
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        toggleExpandLog(log.id)
                                                    }
                                                    className="h-9 px-2.5 text-xs"
                                                >
                                                    {isExpanded ? (
                                                        <>
                                                            <ChevronUp
                                                                aria-hidden="true"
                                                                className="mr-1 size-3.5"
                                                            />
                                                            Ringkas
                                                        </>
                                                    ) : (
                                                        <>
                                                            <ChevronDown
                                                                aria-hidden="true"
                                                                className="mr-1 size-3.5"
                                                            />
                                                            Detail Pesan
                                                        </>
                                                    )}
                                                </Button>

                                                {log.can_retry &&
                                                    log.outbox_id !== null && (
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            disabled={
                                                                retryingOutboxId !==
                                                                null
                                                            }
                                                            aria-busy={
                                                                isRetrying
                                                            }
                                                            aria-label={`Kirim ulang notifikasi ${log.event_label} ke ${log.recipient_phone}`}
                                                            onClick={() =>
                                                                handleRetry(
                                                                    log.outbox_id!,
                                                                )
                                                            }
                                                            className="ml-auto h-9 text-xs"
                                                        >
                                                            <RefreshCw
                                                                aria-hidden="true"
                                                                className={cn(
                                                                    'mr-1.5 size-3.5',
                                                                    isRetrying &&
                                                                        'animate-spin',
                                                                )}
                                                            />
                                                            {isRetrying
                                                                ? 'Mengirim...'
                                                                : 'Kirim Ulang'}
                                                        </Button>
                                                    )}
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>

                            <div className="hidden overflow-x-auto md:block">
                                <table className="w-full text-left text-sm">
                                    <caption className="sr-only">
                                        Riwayat pengiriman notifikasi WhatsApp
                                    </caption>
                                    <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
                                        <tr>
                                            <th
                                                scope="col"
                                                className="px-4 py-3 font-medium"
                                            >
                                                Waktu
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3 font-medium"
                                            >
                                                Event &amp; Pesanan
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3 font-medium"
                                            >
                                                Penerima
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3 font-medium"
                                            >
                                                Status
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3 font-medium"
                                            >
                                                Isi Pesan &amp; Keterangan
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3 text-right font-medium"
                                            >
                                                Aksi
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {logs.data.map((log) => {
                                            const isExpanded =
                                                expandedLogIds.includes(log.id);
                                            const isRetrying =
                                                log.outbox_id !== null &&
                                                retryingOutboxId ===
                                                    log.outbox_id;

                                            return (
                                                <Fragment key={log.id}>
                                                    <tr className="align-top transition-colors hover:bg-muted/30">
                                                        <td className="type-numeral px-4 py-3 text-xs whitespace-nowrap text-muted-foreground">
                                                            {log.created_at}
                                                            <span className="mt-0.5 block">
                                                                Percobaan #
                                                                {
                                                                    log.attempt_number
                                                                }
                                                            </span>
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <p className="font-medium text-foreground">
                                                                {
                                                                    log.event_label
                                                                }
                                                            </p>
                                                            {log.order_number && (
                                                                <Link
                                                                    href={admin.orders.index.url(
                                                                        {
                                                                            query: {
                                                                                search: log.order_number,
                                                                            },
                                                                        },
                                                                    )}
                                                                    className="type-numeral mt-0.5 inline-block text-xs font-medium text-primary underline-offset-4 hover:underline"
                                                                >
                                                                    {
                                                                        log.order_number
                                                                    }
                                                                </Link>
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <Badge
                                                                variant="outline"
                                                                className="mb-1"
                                                            >
                                                                {recipientTypeLabel(
                                                                    log.recipient_type,
                                                                )}
                                                            </Badge>
                                                            <p className="type-numeral text-xs text-foreground">
                                                                {
                                                                    log.recipient_phone
                                                                }
                                                            </p>
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <Badge
                                                                variant="outline"
                                                                className={statusBadgeClass(
                                                                    log.status,
                                                                )}
                                                            >
                                                                {statusLabel(
                                                                    log.status,
                                                                )}
                                                            </Badge>
                                                            {log.provider_delivery_status && (
                                                                <p className="mt-1 text-xs text-muted-foreground">
                                                                    {providerDeliveryLabel(
                                                                        log.provider_delivery_status,
                                                                    )}
                                                                </p>
                                                            )}
                                                        </td>
                                                        <td className="max-w-sm px-4 py-3 text-xs text-muted-foreground">
                                                            <p
                                                                className={cn(
                                                                    'whitespace-pre-line text-foreground',
                                                                    !isExpanded &&
                                                                        'line-clamp-2',
                                                                )}
                                                            >
                                                                {log.message}
                                                            </p>
                                                            {log.error_message && (
                                                                <p className="mt-1 break-words text-destructive">
                                                                    {
                                                                        log.error_message
                                                                    }
                                                                </p>
                                                            )}
                                                            {isExpanded && (
                                                                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                                                                    {log.http_status !==
                                                                        null && (
                                                                        <span className="type-numeral">
                                                                            HTTP:{' '}
                                                                            {
                                                                                log.http_status
                                                                            }
                                                                        </span>
                                                                    )}
                                                                    {log.provider_message_id && (
                                                                        <span className="type-numeral break-all">
                                                                            ID
                                                                            Pesan:{' '}
                                                                            {
                                                                                log.provider_message_id
                                                                            }
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3 text-right whitespace-nowrap">
                                                            <div className="inline-flex items-center justify-end gap-1.5">
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="ghost"
                                                                    onClick={() =>
                                                                        toggleExpandLog(
                                                                            log.id,
                                                                        )
                                                                    }
                                                                    aria-expanded={
                                                                        isExpanded
                                                                    }
                                                                    className="h-9 px-2.5 text-xs"
                                                                >
                                                                    {isExpanded
                                                                        ? 'Ringkas'
                                                                        : 'Detail'}
                                                                </Button>

                                                                {log.can_retry &&
                                                                    log.outbox_id !==
                                                                        null && (
                                                                        <Button
                                                                            type="button"
                                                                            size="sm"
                                                                            variant="outline"
                                                                            disabled={
                                                                                retryingOutboxId !==
                                                                                null
                                                                            }
                                                                            aria-busy={
                                                                                isRetrying
                                                                            }
                                                                            aria-label={`Kirim ulang notifikasi ${log.event_label} ke ${log.recipient_phone}`}
                                                                            onClick={() =>
                                                                                handleRetry(
                                                                                    log.outbox_id!,
                                                                                )
                                                                            }
                                                                            className="h-9"
                                                                        >
                                                                            <RefreshCw
                                                                                aria-hidden="true"
                                                                                className={cn(
                                                                                    'mr-1.5 size-3.5',
                                                                                    isRetrying &&
                                                                                        'animate-spin',
                                                                                )}
                                                                            />
                                                                            {isRetrying
                                                                                ? 'Mengirim...'
                                                                                : 'Kirim Ulang'}
                                                                        </Button>
                                                                    )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                </Fragment>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}

                    <div className="border-t border-border px-5 py-4 sm:px-6">
                        <PaginationNav
                            links={logs.links}
                            from={logs.from}
                            to={logs.to}
                            total={logs.total}
                            lastPage={logs.last_page}
                            itemLabel="riwayat"
                        />
                    </div>
                </section>

                <div className="grid gap-6 lg:grid-cols-12">
                    <form
                        onSubmit={handleSaveSettings}
                        className="space-y-5 rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6 lg:col-span-7"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h2 className="type-card-title">
                                    Pengaturan Notifikasi
                                </h2>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Atur nomor WhatsApp admin dan jenis
                                    aktivitas pesanan yang mengirim notifikasi
                                    otomatis.
                                </p>
                            </div>
                            <Badge
                                variant="outline"
                                className={
                                    settingsForm.data.is_enabled
                                        ? 'border-transparent bg-sage-mist text-deep-sage'
                                        : 'border-border bg-muted/60 text-muted-foreground'
                                }
                            >
                                {settingsForm.data.is_enabled
                                    ? 'Aktif'
                                    : 'Nonaktif'}
                            </Badge>
                        </div>

                        <label
                            htmlFor="is_enabled"
                            className="flex cursor-pointer items-center gap-3 rounded-lg border border-border/80 bg-muted/40 px-4 py-3.5 transition-colors hover:bg-muted/60"
                        >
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
                            <span className="text-sm font-medium text-foreground">
                                Aktifkan pengiriman notifikasi WhatsApp otomatis
                            </span>
                        </label>
                        <InputError message={settingsForm.errors.is_enabled} />

                        <div className="space-y-2">
                            <Label htmlFor="admin_whatsapp_number">
                                Nomor WhatsApp Admin Penerima Notifikasi
                            </Label>
                            <Input
                                id="admin_whatsapp_number"
                                type="text"
                                inputMode="tel"
                                autoComplete="tel"
                                aria-invalid={Boolean(
                                    settingsForm.errors.admin_whatsapp_number,
                                )}
                                aria-describedby="admin_whatsapp_number_hint"
                                placeholder="Contoh: 081234567890 atau 6281234567890"
                                value={settingsForm.data.admin_whatsapp_number}
                                onChange={(e) =>
                                    settingsForm.setData(
                                        'admin_whatsapp_number',
                                        e.target.value,
                                    )
                                }
                            />
                            <p
                                id="admin_whatsapp_number_hint"
                                className="text-xs text-muted-foreground"
                            >
                                Format diawali 08 atau 628.
                                {setting.fallback_whatsapp_number &&
                                    !settingsForm.data
                                        .admin_whatsapp_number && (
                                        <>
                                            {' '}
                                            Jika kosong, sistem memakai nomor
                                            WhatsApp toko:{' '}
                                            <span className="type-numeral font-medium text-foreground">
                                                {
                                                    setting.fallback_whatsapp_number
                                                }
                                            </span>
                                            .
                                        </>
                                    )}
                            </p>
                            <InputError
                                message={
                                    settingsForm.errors.admin_whatsapp_number
                                }
                            />
                        </div>

                        <fieldset className="space-y-2.5">
                            <legend className="text-sm font-medium text-foreground">
                                Aktivitas Pesanan yang Aktif
                            </legend>
                            <div className="grid gap-2.5 sm:grid-cols-2">
                                {eventOptions.map((option) => {
                                    const checkboxId = `event_option_${option.value}`;

                                    return (
                                        <label
                                            key={option.value}
                                            htmlFor={checkboxId}
                                            className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border border-border/70 px-3 py-2.5 text-sm transition-colors hover:bg-muted/40"
                                        >
                                            <Checkbox
                                                id={checkboxId}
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
                                    );
                                })}
                            </div>
                            <InputError
                                message={settingsForm.errors.enabled_events}
                            />
                        </fieldset>

                        <details className="rounded-lg border border-border/80 bg-muted/25 px-4 py-3">
                            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-medium text-foreground">
                                <span className="inline-flex items-center gap-2">
                                    <Settings2
                                        aria-hidden="true"
                                        className="size-4 text-muted-foreground"
                                    />
                                    Pengaturan Teknis (Token Fonnte &amp;
                                    Webhook)
                                </span>
                                <span className="text-muted-foreground">
                                    {hasTokenConfigured
                                        ? 'Token terpasang'
                                        : 'Belum ada token'}
                                </span>
                            </summary>

                            <div className="mt-4 grid gap-4 border-t border-border/60 pt-4 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <Label htmlFor="fonnte_token">
                                        API Token Fonnte
                                    </Label>
                                    <Input
                                        id="fonnte_token"
                                        type="password"
                                        autoComplete="new-password"
                                        aria-invalid={Boolean(
                                            settingsForm.errors.fonnte_token,
                                        )}
                                        aria-describedby="fonnte_token_hint"
                                        placeholder={
                                            setting.has_token
                                                ? `Tersimpan (${setting.masked_token ?? '••••'})`
                                                : setting.has_env_token
                                                  ? 'Tersimpan di konfigurasi server'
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
                                    <p
                                        id="fonnte_token_hint"
                                        className="text-xs text-muted-foreground"
                                    >
                                        Biarkan kosong jika tidak ingin
                                        mengganti token saat ini.
                                    </p>
                                    <InputError
                                        message={
                                            settingsForm.errors.fonnte_token
                                        }
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="webhook_secret">
                                        Secret Key Webhook (Opsional)
                                    </Label>
                                    <Input
                                        id="webhook_secret"
                                        type="password"
                                        autoComplete="new-password"
                                        aria-invalid={Boolean(
                                            settingsForm.errors.webhook_secret,
                                        )}
                                        aria-describedby="webhook_secret_hint"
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
                                    <p
                                        id="webhook_secret_hint"
                                        className="text-xs text-muted-foreground"
                                    >
                                        Hanya perlu diisi jika Anda mengaktifkan
                                        callback status di dashboard Fonnte.
                                    </p>
                                    <InputError
                                        message={
                                            settingsForm.errors.webhook_secret
                                        }
                                    />
                                </div>
                            </div>
                        </details>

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
                        className="flex flex-col justify-between space-y-5 rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6 lg:col-span-5"
                    >
                        <div className="space-y-4">
                            <div>
                                <h2 className="type-card-title">
                                    Kirim Pesan Pengujian
                                </h2>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Pastikan koneksi perangkat WhatsApp di
                                    Fonnte aktif dan nomor tujuan menerima
                                    pesan.
                                </p>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="target_phone">
                                    Nomor WhatsApp Tujuan
                                </Label>
                                <Input
                                    id="target_phone"
                                    type="text"
                                    inputMode="tel"
                                    autoComplete="tel"
                                    aria-invalid={Boolean(
                                        testForm.errors.target_phone,
                                    )}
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
                                    aria-invalid={Boolean(
                                        testForm.errors.message,
                                    )}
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
