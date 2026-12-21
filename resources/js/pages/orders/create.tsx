import { Head, Link, useForm } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    CakeSlice,
    Check,
    CheckCircle2,
    ChevronUp,
    CreditCard,
    LocateFixed,
    Lock,
    MapPin,
    Search,
    Truck,
    X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { CakeImage } from '@/components/cake-image-placeholder';

const DeliveryMap = lazy(() =>
    import('@/components/delivery-map').then((module) => ({
        default: module.DeliveryMap,
    })),
);
import InputError from '@/components/input-error';
import { PublicFooter, PublicHeader } from '@/components/public-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Drawer,
    DrawerClose,
    DrawerContent,
    DrawerDescription,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
    DrawerTrigger,
} from '@/components/ui/drawer';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn, formatRupiah } from '@/lib/utils';
import cakesRoutes from '@/routes/cakes';
import orders from '@/routes/orders';
import {
    type AddressCandidate,
    reverseShippingAddress,
    searchShippingAddresses,
} from '@/lib/shipping-lookup';

type OptionItem = {
    id: number;
    name: string;
    additional_price: number;
};

type DecorationItem = {
    id: number;
    name: string;
    slug: string;
    input_type: 'checkbox' | 'option';
    additional_price: number;
};

type TimeSlotItem = {
    id: number;
    label: string;
};

type Props = {
    cake: {
        id: number;
        name: string;
        slug: string;
        image_url: string | null;
        base_price: number;
        allow_image_upload: boolean;
        production_days: number;
        minimum_order_days: number;
        sizes: OptionItem[];
        flavors: OptionItem[];
        fillings: OptionItem[];
        decorations: DecorationItem[];
    };
    initialSelection: {
        size_id: number | null;
        flavor_id: number | null;
        filling_id: number | null;
        decoration_ids: number[];
    };
    timeSlots: TimeSlotItem[];
    earliestDate: string;
    earliestDateLabel?: string;
    unavailableDates?: string[];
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
    customer: {
        name: string;
        phone: string | null;
    };
};

type ShippingPreview = {
    success: boolean;
    within_range: boolean;
    distance_km: number;
    duration_minutes: number;
    delivery_fee: number;
    geometry: [number, number][];
    message: string | null;
};

type PreviewResponse = {
    pricing: {
        base_price: number;
        size_price: number;
        flavor_price: number;
        filling_price: number;
        decoration_price: number;
        subtotal: number;
        delivery_fee: number;
        payment_fee: number;
        total_price: number;
    };
    shipping: ShippingPreview | null;
    date: {
        valid: boolean;
        available: boolean;
        remaining_capacity: number;
        message: string | null;
    };
    earliest_date: string;
};

function readXsrfToken(): string {
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);

    return match ? decodeURIComponent(match[1]) : '';
}

const steps = [
    { id: 1, label: 'Detail Pesanan', icon: CakeSlice },
    { id: 2, label: 'Pengambilan / Pengiriman', icon: Truck },
    { id: 3, label: 'Pembayaran & Konfirmasi', icon: CreditCard },
] as const;

function parseLocalYmd(ymd: string): Date | undefined {
    const parts = ymd.split('-').map(Number);

    if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
        return undefined;
    }

    return new Date(parts[0], parts[1] - 1, parts[2]);
}

function formatLocalYmd(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

export default function OrderCreate({
    cake,
    initialSelection,
    timeSlots,
    earliestDate,
    earliestDateLabel,
    unavailableDates = [],
    feeConfig,
    storeLocation,
    shippingConfig,
    customer,
}: Props) {
    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [stepError, setStepError] = useState<string | null>(null);
    const [previewRetryKey, setPreviewRetryKey] = useState(0);
    const [addressQuery, setAddressQuery] = useState('');
    const [addressSuggestions, setAddressSuggestions] = useState<
        AddressCandidate[]
    >([]);
    const [searchingAddress, setSearchingAddress] = useState(false);
    const [locatingGps, setLocatingGps] = useState(false);
    const [addressSearchError, setAddressSearchError] = useState<string | null>(
        null,
    );

    const earliestDateObj = useMemo(
        () => parseLocalYmd(earliestDate),
        [earliestDate],
    );
    const disabledCalendarDates = useMemo(() => {
        const disabledList: ({ before: Date } | Date)[] = [];

        if (earliestDateObj) {
            disabledList.push({ before: earliestDateObj });
        }

        for (const dateString of unavailableDates) {
            const parsed = parseLocalYmd(dateString);
            if (parsed) {
                disabledList.push(parsed);
            }
        }

        return disabledList;
    }, [earliestDateObj, unavailableDates]);

    const form = useForm<{
        cake_id: number;
        size_id: number | null;
        flavor_id: number | null;
        filling_id: number | null;
        decoration_ids: number[];
        required_date: string;
        recipient_name: string;
        recipient_age: string;
        cake_message: string;
        special_notes: string;
        uploaded_image: File | null;
        fulfillment_method: 'pickup' | 'delivery';
        delivery_address: string;
        delivery_latitude: number | null;
        delivery_longitude: number | null;
        delivery_time: string;
        payment_method: 'cash' | 'midtrans';
    }>({
        cake_id: cake.id,
        size_id: initialSelection.size_id,
        flavor_id: initialSelection.flavor_id,
        filling_id: initialSelection.filling_id,
        decoration_ids: initialSelection.decoration_ids ?? [],
        required_date: earliestDate,
        recipient_name: '',
        recipient_age: '',
        cake_message: '',
        special_notes: '',
        uploaded_image: null,
        fulfillment_method: 'pickup',
        delivery_address: '',
        delivery_latitude: null,
        delivery_longitude: null,
        delivery_time: timeSlots[0]?.label ?? '',
        payment_method: 'cash',
    });

    const [preview, setPreview] = useState<PreviewResponse | null>(null);
    const [loadingPreview, setLoadingPreview] = useState(false);
    const [previewError, setPreviewError] = useState<string | null>(null);
    const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);

    useEffect(() => {
        if (!form.data.uploaded_image) {
            setImagePreviewUrl(null);

            return;
        }

        const objectUrl = URL.createObjectURL(form.data.uploaded_image);
        setImagePreviewUrl(objectUrl);

        return () => URL.revokeObjectURL(objectUrl);
    }, [form.data.uploaded_image]);

    useEffect(() => {
        const controller = new AbortController();
        setLoadingPreview(true);
        setPreviewError(null);

        fetch(orders.preview().url, {
            method: 'POST',
            signal: controller.signal,
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-XSRF-TOKEN': readXsrfToken(),
            },
            body: JSON.stringify({
                cake_id: cake.id,
                required_date: form.data.required_date,
                size_id: form.data.size_id,
                flavor_id: form.data.flavor_id,
                filling_id: form.data.filling_id,
                decoration_ids: form.data.decoration_ids,
                fulfillment_method: form.data.fulfillment_method,
                delivery_latitude: form.data.delivery_latitude,
                delivery_longitude: form.data.delivery_longitude,
                payment_method: form.data.payment_method,
            }),
        })
            .then((res) => {
                if (!res.ok) {
                    throw new Error('Preview request failed');
                }

                return res.json() as Promise<PreviewResponse>;
            })
            .then((data) => {
                setPreview(data);
            })
            .catch((err: unknown) => {
                if (err instanceof DOMException && err.name === 'AbortError') {
                    return;
                }

                setPreviewError(
                    'Gagal memeriksa kapasitas & rincian harga. Periksa koneksi Anda.',
                );
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoadingPreview(false);
                }
            });

        return () => controller.abort();
    }, [
        cake.id,
        form.data.required_date,
        form.data.size_id,
        form.data.flavor_id,
        form.data.filling_id,
        form.data.decoration_ids,
        form.data.fulfillment_method,
        form.data.delivery_latitude,
        form.data.delivery_longitude,
        form.data.payment_method,
        previewRetryKey,
    ]);

    const selectedSize = cake.sizes.find((s) => s.id === form.data.size_id);
    const selectedFlavor = cake.flavors.find(
        (f) => f.id === form.data.flavor_id,
    );
    const selectedFilling = cake.fillings.find(
        (fl) => fl.id === form.data.filling_id,
    );
    const checkboxDecorations = cake.decorations.filter(
        (d) => d.input_type === 'checkbox',
    );
    const optionDecorations = cake.decorations.filter(
        (d) => d.input_type === 'option',
    );
    const selectedDecorations = cake.decorations.filter((d) =>
        form.data.decoration_ids.includes(d.id),
    );
    const selectedCrownId =
        optionDecorations.find((d) => form.data.decoration_ids.includes(d.id))
            ?.id ?? null;
    const selectedDecorationsPrice = selectedDecorations.reduce(
        (sum, d) => sum + d.additional_price,
        0,
    );

    const toggleCheckboxDecoration = (id: number, checked: boolean) => {
        const next = checked
            ? Array.from(new Set([...form.data.decoration_ids, id]))
            : form.data.decoration_ids.filter((item) => item !== id);

        form.setData('decoration_ids', next);
    };

    const selectCrownDecoration = (crownId: number | null) => {
        const crownIds = optionDecorations.map((d) => d.id);
        const withoutCrowns = form.data.decoration_ids.filter(
            (id) => !crownIds.includes(id),
        );

        form.setData(
            'decoration_ids',
            crownId !== null ? [...withoutCrowns, crownId] : withoutCrowns,
        );
    };

    const fallbackSubtotal =
        cake.base_price +
        (selectedSize?.additional_price ?? 0) +
        (selectedFlavor?.additional_price ?? 0) +
        (selectedFilling?.additional_price ?? 0) +
        selectedDecorationsPrice;

    const pricing = preview?.pricing ?? {
        base_price: cake.base_price,
        size_price: selectedSize?.additional_price ?? 0,
        flavor_price: selectedFlavor?.additional_price ?? 0,
        filling_price: selectedFilling?.additional_price ?? 0,
        decoration_price: selectedDecorationsPrice,
        subtotal: fallbackSubtotal,
        delivery_fee: 0,
        payment_fee: 0,
        total_price: fallbackSubtotal,
    };

    const handleSearchAddress = async () => {
        const trimmed = addressQuery.trim();
        if (trimmed.length < 3) {
            setAddressSearchError(
                'Ketik minimal 3 huruf untuk mencari alamat.',
            );

            return;
        }

        setSearchingAddress(true);
        setAddressSearchError(null);

        try {
            const results = await searchShippingAddresses(trimmed);
            setAddressSuggestions(results);

            if (results.length === 0) {
                setAddressSearchError(
                    'Alamat tidak ditemukan. Coba tambah nama kecamatan/kota atau geser pin di peta.',
                );
            }
        } catch {
            setAddressSearchError(
                'Gagal mencari alamat. Anda tetap dapat memilih titik langsung di peta.',
            );
        } finally {
            setSearchingAddress(false);
        }
    };

    const handleSelectSuggestion = (candidate: AddressCandidate) => {
        form.setData((prev) => ({
            ...prev,
            delivery_address: candidate.display_name,
            delivery_latitude: candidate.latitude,
            delivery_longitude: candidate.longitude,
        }));
        setAddressSuggestions([]);
        setAddressSearchError(null);
    };

    const handleMapSelectLocation = async (
        latitude: number,
        longitude: number,
    ) => {
        form.setData((prev) => ({
            ...prev,
            delivery_latitude: latitude,
            delivery_longitude: longitude,
        }));

        try {
            const address = await reverseShippingAddress(latitude, longitude);
            if (address) {
                form.setData('delivery_address', address);
            }
        } catch {
            // Keep manual address input if reverse geocode fails.
        }
    };

    const handleUseCurrentLocation = () => {
        if (!navigator.geolocation) {
            setAddressSearchError(
                'Browser Anda tidak mendukung deteksi lokasi GPS. Pilih titik langsung di peta.',
            );

            return;
        }

        setLocatingGps(true);
        setAddressSearchError(null);

        navigator.geolocation.getCurrentPosition(
            (position) => {
                setLocatingGps(false);
                void handleMapSelectLocation(
                    Number(position.coords.latitude.toFixed(7)),
                    Number(position.coords.longitude.toFixed(7)),
                );
            },
            () => {
                setLocatingGps(false);
                setAddressSearchError(
                    'Gagal mengakses lokasi GPS. Pastikan izin lokasi aktif atau klik titik di peta.',
                );
            },
            { enableHighAccuracy: true, timeout: 10000 },
        );
    };

    const handleNextFromStep1 = () => {
        setStepError(null);

        if (!form.data.required_date) {
            setStepError('Pilih tanggal kue dibutuhkan terlebih dahulu.');

            return;
        }

        if (loadingPreview) {
            setStepError(
                'Sedang memeriksa ketersediaan tanggal. Tunggu sebentar sebelum melanjutkan.',
            );

            return;
        }

        if (previewError || !preview) {
            setStepError(
                'Gagal memastikan ketersediaan tanggal. Tekan Coba Lagi pada kolom tanggal.',
            );

            return;
        }

        if (!preview.date.available) {
            setStepError(
                preview.date.message ??
                    'Tanggal yang dipilih belum memenuhi syarat atau kapasitas penuh.',
            );

            return;
        }

        if (!form.data.recipient_name.trim()) {
            setStepError('Nama penerima wajib diisi.');

            return;
        }

        if (
            form.data.recipient_age !== '' &&
            (Number(form.data.recipient_age) < 1 ||
                Number(form.data.recipient_age) > 150)
        ) {
            setStepError('Umur penerima harus antara 1 sampai 150 tahun.');

            return;
        }

        setStep(2);
    };

    const handleNextFromStep2 = () => {
        setStepError(null);

        if (
            form.data.fulfillment_method === 'delivery' &&
            !form.data.delivery_address.trim()
        ) {
            setStepError(
                'Alamat pengiriman wajib diisi untuk metode pengiriman.',
            );

            return;
        }

        if (form.data.fulfillment_method === 'delivery') {
            if (
                form.data.delivery_latitude === null ||
                form.data.delivery_longitude === null
            ) {
                setStepError(
                    'Pilih alamat dari hasil pencarian atau klik titik tujuan di peta agar ongkos kirim dapat dihitung.',
                );

                return;
            }

            if (loadingPreview) {
                setStepError(
                    'Sedang menghitung jarak & ongkos kirim. Tunggu sebentar.',
                );

                return;
            }

            if (
                !preview?.shipping?.success ||
                !preview?.shipping?.within_range
            ) {
                setStepError(
                    preview?.shipping?.message ??
                        'Ongkos kirim belum dapat dihitung. Coba geser pin ke jalan terdekat.',
                );

                return;
            }
        }

        if (!form.data.delivery_time) {
            setStepError('Pilih slot jam penerimaan terlebih dahulu.');

            return;
        }

        setStep(3);
    };

    const handleFulfillmentChange = (method: 'pickup' | 'delivery') => {
        form.setData((prev) => ({
            ...prev,
            fulfillment_method: method,
            payment_method:
                method === 'delivery' && prev.payment_method === 'cash'
                    ? 'midtrans'
                    : prev.payment_method,
        }));
    };

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        setStepError(null);

        form.post(orders.store().url, {
            forceFormData: true,
            onError: (errors) => {
                const step1Keys = [
                    'required_date',
                    'size_id',
                    'flavor_id',
                    'filling_id',
                    'decoration_ids',
                    'recipient_name',
                    'recipient_age',
                    'cake_message',
                    'uploaded_image',
                    'special_notes',
                ];
                const step2Keys = [
                    'fulfillment_method',
                    'delivery_address',
                    'delivery_time',
                ];

                if (step1Keys.some((key) => key in errors)) {
                    setStep(1);
                    setStepError(
                        'Beberapa detail pesanan di Tahap 1 perlu diperbaiki.',
                    );

                    return;
                }

                if (step2Keys.some((key) => key in errors)) {
                    setStep(2);
                    setStepError(
                        'Detail pengambilan atau pengiriman di Tahap 2 perlu diperbaiki.',
                    );

                    return;
                }

                setStepError(
                    'Periksa kembali metode pembayaran dan detail pesanan Anda.',
                );
            },
        });
    };

    return (
        <>
            <Head title={`Pesan ${cake.name} — TBloom Cake`} />

            <div className="flex min-h-screen flex-col bg-background text-foreground">
                <PublicHeader />

                <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                        <Button asChild variant="outline" size="sm">
                            <Link href={cakesRoutes.show({ cake: cake.slug })}>
                                <ArrowLeft className="mr-1.5 size-4" />
                                Kembali ke Detail Kue
                            </Link>
                        </Button>

                        <span className="type-meta type-numeral text-muted-foreground">
                            Pemesan: <strong>{customer.name}</strong> (
                            {customer.phone ?? 'WhatsApp Terverifikasi'})
                        </span>
                    </div>

                    <h1 className="type-page-title mb-5">
                        Pesan Kue: {cake.name}
                    </h1>

                    <nav
                        aria-label="Tahapan pemesanan"
                        className="mx-auto mb-8 max-w-2xl"
                    >
                        <ol className="grid w-full grid-cols-3">
                            {steps.map((item, index) => {
                                const active = step === item.id;
                                const done = step > item.id;
                                const isLast = index === steps.length - 1;
                                const StepIcon = item.icon;

                                return (
                                    <li
                                        key={item.id}
                                        aria-current={
                                            active ? 'step' : undefined
                                        }
                                        className={cn(
                                            'relative flex flex-col items-center text-center',
                                            !isLast &&
                                                "after:absolute after:top-5 after:left-[calc(50%+1.75rem)] after:h-1 after:w-[calc(100%-3.5rem)] after:rounded-full after:border-b-4 after:content-[''] lg:after:top-6 lg:after:left-[calc(50%+2.25rem)] lg:after:w-[calc(100%-4.5rem)]",
                                            !isLast &&
                                                (done
                                                    ? 'after:border-primary'
                                                    : 'after:border-border'),
                                        )}
                                    >
                                        {done ? (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setStepError(null);
                                                    setStep(item.id);
                                                }}
                                                title={`Kembali ke ${item.label}`}
                                                className="relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:size-12"
                                            >
                                                <Check
                                                    aria-hidden="true"
                                                    className="size-5"
                                                />
                                            </button>
                                        ) : (
                                            <span
                                                className={cn(
                                                    'relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full transition-colors lg:size-12',
                                                    active
                                                        ? 'bg-primary text-primary-foreground ring-4 ring-primary/20'
                                                        : 'bg-muted text-muted-foreground',
                                                )}
                                            >
                                                <StepIcon
                                                    aria-hidden="true"
                                                    className="size-5"
                                                />
                                            </span>
                                        )}

                                        <div className="mt-2.5 px-1">
                                            <p className="type-meta type-numeral text-muted-foreground">
                                                Tahap {item.id}
                                            </p>
                                            <p
                                                className={cn(
                                                    'text-xs leading-snug font-semibold sm:text-sm',
                                                    active || done
                                                        ? 'text-foreground'
                                                        : 'text-muted-foreground',
                                                )}
                                            >
                                                {item.label}
                                            </p>
                                        </div>
                                    </li>
                                );
                            })}
                        </ol>
                    </nav>

                    <div className="mb-5 lg:hidden">
                        <Drawer>
                            <DrawerTrigger asChild>
                                <button
                                    type="button"
                                    className="flex w-full items-center justify-between gap-4 rounded-xl border border-border bg-card px-4 py-3 text-left transition-colors hover:border-primary/45"
                                >
                                    <div className="min-w-0">
                                        <p className="type-meta truncate text-muted-foreground">
                                            {cake.name}
                                        </p>
                                        <p className="type-meta inline-flex items-center gap-1 text-muted-foreground">
                                            <span>
                                                {loadingPreview
                                                    ? 'Menghitung total...'
                                                    : 'Estimasi Total • Ketuk rincian'}
                                            </span>
                                            <ChevronUp
                                                aria-hidden="true"
                                                className="size-3.5"
                                            />
                                        </p>
                                    </div>
                                    <span className="type-numeral text-lg font-bold text-primary">
                                        {formatRupiah(pricing.total_price)}
                                    </span>
                                </button>
                            </DrawerTrigger>
                            <DrawerContent>
                                <DrawerHeader>
                                    <DrawerTitle>
                                        Ringkasan Harga — {cake.name}
                                    </DrawerTitle>
                                    <DrawerDescription>
                                        Rincian estimasi biaya berdasarkan opsi
                                        yang Anda pilih.
                                    </DrawerDescription>
                                </DrawerHeader>
                                <div className="space-y-2.5 px-5 py-3 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">
                                            Harga Dasar
                                        </span>
                                        <span className="font-medium tabular-nums">
                                            {formatRupiah(pricing.base_price)}
                                        </span>
                                    </div>
                                    {pricing.size_price > 0 && (
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">
                                                Tambahan Ukuran / Paket
                                            </span>
                                            <span className="font-medium tabular-nums">
                                                {formatRupiah(
                                                    pricing.size_price,
                                                )}
                                            </span>
                                        </div>
                                    )}
                                    {pricing.flavor_price > 0 && (
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">
                                                Tambahan Rasa
                                            </span>
                                            <span className="font-medium tabular-nums">
                                                {formatRupiah(
                                                    pricing.flavor_price,
                                                )}
                                            </span>
                                        </div>
                                    )}
                                    {pricing.filling_price > 0 && (
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">
                                                Tambahan Isian
                                            </span>
                                            <span className="font-medium tabular-nums">
                                                {formatRupiah(
                                                    pricing.filling_price,
                                                )}
                                            </span>
                                        </div>
                                    )}
                                    {pricing.decoration_price > 0 && (
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">
                                                Tambahan Hiasan
                                            </span>
                                            <span className="font-medium tabular-nums">
                                                {formatRupiah(
                                                    pricing.decoration_price,
                                                )}
                                            </span>
                                        </div>
                                    )}
                                    {form.data.fulfillment_method ===
                                        'delivery' && (
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">
                                                Ongkos Kirim
                                                {preview?.shipping?.success
                                                    ? ` (${preview.shipping.distance_km} km)`
                                                    : ''}
                                            </span>
                                            <span className="font-medium tabular-nums">
                                                {formatRupiah(
                                                    pricing.delivery_fee,
                                                )}
                                            </span>
                                        </div>
                                    )}
                                    {form.data.payment_method ===
                                        'midtrans' && (
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">
                                                Biaya Layanan Pembayaran Online
                                            </span>
                                            <span className="font-medium tabular-nums">
                                                {formatRupiah(
                                                    pricing.payment_fee,
                                                )}
                                            </span>
                                        </div>
                                    )}
                                    <div className="flex items-baseline justify-between border-t border-border pt-3">
                                        <span className="font-semibold">
                                            Total Pembayaran
                                        </span>
                                        <span className="text-xl font-bold text-primary tabular-nums">
                                            {formatRupiah(pricing.total_price)}
                                        </span>
                                    </div>
                                </div>
                                <DrawerFooter>
                                    <DrawerClose asChild>
                                        <Button
                                            type="button"
                                            variant="secondary"
                                        >
                                            Tutup Ringkasan
                                        </Button>
                                    </DrawerClose>
                                </DrawerFooter>
                            </DrawerContent>
                        </Drawer>
                    </div>

                    <div className="grid gap-8 lg:grid-cols-3">
                        <form
                            onSubmit={handleSubmit}
                            className="space-y-6 rounded-xl border border-border bg-card p-6 sm:p-8 lg:col-span-2"
                        >
                            {stepError && (
                                <div
                                    role="alert"
                                    className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                                >
                                    <AlertCircle className="mt-0.5 size-4 shrink-0" />
                                    <span>{stepError}</span>
                                </div>
                            )}

                            <AnimatePresence mode="wait">
                                {step === 1 && (
                                    <motion.div
                                        key="step-1"
                                        initial={{ opacity: 0, y: 8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -6 }}
                                        transition={{ duration: 0.16 }}
                                        className="space-y-6"
                                    >
                                        <div className="space-y-1">
                                            <h2 className="type-section-title">
                                                Tahap 1: Detail Pesanan
                                            </h2>
                                            <p className="type-numeral text-sm leading-relaxed text-muted-foreground">
                                                Pilih tanggal acara (pesan
                                                minimal{' '}
                                                {cake.minimum_order_days} hari
                                                sebelumnya
                                                {earliestDateLabel
                                                    ? `, paling cepat ${earliestDateLabel}`
                                                    : ''}
                                                ) dan sesuaikan detail kue Anda.
                                            </p>
                                        </div>

                                        <div className="grid gap-6 md:grid-cols-[auto_1fr] md:items-start">
                                            <div className="w-fit space-y-2">
                                                <Label htmlFor="required_date">
                                                    Tanggal Kue Dibutuhkan
                                                </Label>
                                                <Calendar
                                                    mode="single"
                                                    selected={parseLocalYmd(
                                                        form.data.required_date,
                                                    )}
                                                    defaultMonth={
                                                        parseLocalYmd(
                                                            form.data
                                                                .required_date,
                                                        ) ?? earliestDateObj
                                                    }
                                                    disabled={
                                                        disabledCalendarDates
                                                    }
                                                    onSelect={(selected) => {
                                                        if (selected) {
                                                            form.setData(
                                                                'required_date',
                                                                formatLocalYmd(
                                                                    selected,
                                                                ),
                                                            );
                                                        }
                                                    }}
                                                    className="w-fit"
                                                />
                                                <input
                                                    id="required_date"
                                                    type="hidden"
                                                    value={
                                                        form.data.required_date
                                                    }
                                                />
                                                <div className="min-h-5 w-0 min-w-full space-y-1">
                                                    <InputError
                                                        id="required_date-error"
                                                        message={
                                                            form.errors
                                                                .required_date
                                                        }
                                                    />
                                                    {loadingPreview && (
                                                        <p className="type-meta text-muted-foreground">
                                                            Memeriksa
                                                            ketersediaan...
                                                        </p>
                                                    )}
                                                    {!loadingPreview &&
                                                        previewError && (
                                                            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-destructive">
                                                                <span className="flex items-center gap-1.5">
                                                                    <AlertCircle
                                                                        aria-hidden="true"
                                                                        className="size-3.5 shrink-0"
                                                                    />
                                                                    <span>
                                                                        {
                                                                            previewError
                                                                        }
                                                                    </span>
                                                                </span>
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="outline"
                                                                    onClick={() =>
                                                                        setPreviewRetryKey(
                                                                            (
                                                                                prev,
                                                                            ) =>
                                                                                prev +
                                                                                1,
                                                                        )
                                                                    }
                                                                >
                                                                    Coba Lagi
                                                                </Button>
                                                            </div>
                                                        )}
                                                    {!loadingPreview &&
                                                        !previewError &&
                                                        preview?.date
                                                            .message && (
                                                            <p
                                                                className={cn(
                                                                    'flex items-center gap-1.5 text-xs font-medium',
                                                                    preview.date
                                                                        .available
                                                                        ? 'text-primary'
                                                                        : 'text-destructive',
                                                                )}
                                                            >
                                                                {preview.date
                                                                    .available ? (
                                                                    <CheckCircle2
                                                                        aria-hidden="true"
                                                                        className="size-3.5 shrink-0"
                                                                    />
                                                                ) : (
                                                                    <AlertCircle
                                                                        aria-hidden="true"
                                                                        className="size-3.5 shrink-0"
                                                                    />
                                                                )}
                                                                <span>
                                                                    {
                                                                        preview
                                                                            .date
                                                                            .message
                                                                    }
                                                                </span>
                                                            </p>
                                                        )}
                                                </div>
                                            </div>

                                            <div className="space-y-5">
                                                {cake.sizes.length > 0 && (
                                                    <div className="space-y-2">
                                                        <Label>
                                                            Ukuran / Paket
                                                        </Label>
                                                        <div className="flex flex-wrap gap-2">
                                                            {cake.sizes.map(
                                                                (size) => (
                                                                    <Button
                                                                        key={
                                                                            size.id
                                                                        }
                                                                        type="button"
                                                                        size="sm"
                                                                        className="type-numeral"
                                                                        variant={
                                                                            form
                                                                                .data
                                                                                .size_id ===
                                                                            size.id
                                                                                ? 'default'
                                                                                : 'outline'
                                                                        }
                                                                        onClick={() =>
                                                                            form.setData(
                                                                                'size_id',
                                                                                size.id,
                                                                            )
                                                                        }
                                                                    >
                                                                        {
                                                                            size.name
                                                                        }
                                                                        {size.additional_price >
                                                                            0 &&
                                                                            ` (+${formatRupiah(size.additional_price)})`}
                                                                    </Button>
                                                                ),
                                                            )}
                                                        </div>
                                                        <InputError
                                                            message={
                                                                form.errors
                                                                    .size_id
                                                            }
                                                        />
                                                    </div>
                                                )}

                                                {cake.flavors.length > 0 && (
                                                    <div className="space-y-2">
                                                        <Label>Rasa Kue</Label>
                                                        <div className="flex flex-wrap gap-2">
                                                            {cake.flavors.map(
                                                                (flavor) => (
                                                                    <Button
                                                                        key={
                                                                            flavor.id
                                                                        }
                                                                        type="button"
                                                                        size="sm"
                                                                        className="type-numeral"
                                                                        variant={
                                                                            form
                                                                                .data
                                                                                .flavor_id ===
                                                                            flavor.id
                                                                                ? 'default'
                                                                                : 'outline'
                                                                        }
                                                                        onClick={() =>
                                                                            form.setData(
                                                                                'flavor_id',
                                                                                flavor.id,
                                                                            )
                                                                        }
                                                                    >
                                                                        {
                                                                            flavor.name
                                                                        }
                                                                        {flavor.additional_price >
                                                                            0 &&
                                                                            ` (+${formatRupiah(flavor.additional_price)})`}
                                                                    </Button>
                                                                ),
                                                            )}
                                                        </div>
                                                        <InputError
                                                            message={
                                                                form.errors
                                                                    .flavor_id
                                                            }
                                                        />
                                                    </div>
                                                )}

                                                {cake.fillings.length > 0 && (
                                                    <div className="space-y-2">
                                                        <Label>Isian Kue</Label>
                                                        <div className="flex flex-wrap gap-2">
                                                            {cake.fillings.map(
                                                                (filling) => (
                                                                    <Button
                                                                        key={
                                                                            filling.id
                                                                        }
                                                                        type="button"
                                                                        size="sm"
                                                                        className="type-numeral"
                                                                        variant={
                                                                            form
                                                                                .data
                                                                                .filling_id ===
                                                                            filling.id
                                                                                ? 'default'
                                                                                : 'outline'
                                                                        }
                                                                        onClick={() =>
                                                                            form.setData(
                                                                                'filling_id',
                                                                                filling.id,
                                                                            )
                                                                        }
                                                                    >
                                                                        {
                                                                            filling.name
                                                                        }
                                                                        {filling.additional_price >
                                                                            0 &&
                                                                            ` (+${formatRupiah(filling.additional_price)})`}
                                                                    </Button>
                                                                ),
                                                            )}
                                                        </div>
                                                        <InputError
                                                            message={
                                                                form.errors
                                                                    .filling_id
                                                            }
                                                        />
                                                    </div>
                                                )}

                                                {cake.decorations.length >
                                                    0 && (
                                                    <div className="space-y-3">
                                                        <Label>
                                                            Hiasan Kue
                                                            (Opsional)
                                                        </Label>
                                                        {checkboxDecorations.length >
                                                            0 && (
                                                            <div className="flex flex-wrap gap-3">
                                                                {checkboxDecorations.map(
                                                                    (
                                                                        decoration,
                                                                    ) => (
                                                                        <label
                                                                            key={
                                                                                decoration.id
                                                                            }
                                                                            className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted/40"
                                                                        >
                                                                            <Checkbox
                                                                                checked={form.data.decoration_ids.includes(
                                                                                    decoration.id,
                                                                                )}
                                                                                onCheckedChange={(
                                                                                    next,
                                                                                ) =>
                                                                                    toggleCheckboxDecoration(
                                                                                        decoration.id,
                                                                                        Boolean(
                                                                                            next,
                                                                                        ),
                                                                                    )
                                                                                }
                                                                            />
                                                                            <span className="type-numeral">
                                                                                {
                                                                                    decoration.name
                                                                                }
                                                                                {decoration.additional_price >
                                                                                    0 &&
                                                                                    ` (+${formatRupiah(decoration.additional_price)})`}
                                                                            </span>
                                                                        </label>
                                                                    ),
                                                                )}
                                                            </div>
                                                        )}
                                                        {optionDecorations.length >
                                                            0 && (
                                                            <div className="flex flex-wrap gap-2">
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant={
                                                                        selectedCrownId ===
                                                                        null
                                                                            ? 'default'
                                                                            : 'outline'
                                                                    }
                                                                    onClick={() =>
                                                                        selectCrownDecoration(
                                                                            null,
                                                                        )
                                                                    }
                                                                >
                                                                    Tanpa
                                                                    Mahkota
                                                                </Button>
                                                                {optionDecorations.map(
                                                                    (
                                                                        decoration,
                                                                    ) => (
                                                                        <Button
                                                                            key={
                                                                                decoration.id
                                                                            }
                                                                            type="button"
                                                                            size="sm"
                                                                            className="type-numeral"
                                                                            variant={
                                                                                selectedCrownId ===
                                                                                decoration.id
                                                                                    ? 'default'
                                                                                    : 'outline'
                                                                            }
                                                                            onClick={() =>
                                                                                selectCrownDecoration(
                                                                                    decoration.id,
                                                                                )
                                                                            }
                                                                        >
                                                                            {
                                                                                decoration.name
                                                                            }
                                                                            {decoration.additional_price >
                                                                                0 &&
                                                                                ` (+${formatRupiah(decoration.additional_price)})`}
                                                                        </Button>
                                                                    ),
                                                                )}
                                                            </div>
                                                        )}
                                                        <InputError
                                                            message={
                                                                form.errors
                                                                    .decoration_ids
                                                            }
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="grid gap-4 sm:grid-cols-2">
                                            <div className="space-y-2">
                                                <Label htmlFor="recipient_name">
                                                    Nama Penerima
                                                </Label>
                                                <Input
                                                    id="recipient_name"
                                                    aria-invalid={Boolean(
                                                        form.errors
                                                            .recipient_name,
                                                    )}
                                                    aria-describedby={
                                                        form.errors
                                                            .recipient_name
                                                            ? 'recipient_name-error'
                                                            : undefined
                                                    }
                                                    value={
                                                        form.data.recipient_name
                                                    }
                                                    onChange={(e) =>
                                                        form.setData(
                                                            'recipient_name',
                                                            e.target.value,
                                                        )
                                                    }
                                                    placeholder="Contoh: Nadira Putri"
                                                />
                                                <InputError
                                                    id="recipient_name-error"
                                                    message={
                                                        form.errors
                                                            .recipient_name
                                                    }
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="recipient_age">
                                                    Umur Penerima (Opsional)
                                                </Label>
                                                <Input
                                                    id="recipient_age"
                                                    type="number"
                                                    min={1}
                                                    max={150}
                                                    aria-invalid={Boolean(
                                                        form.errors
                                                            .recipient_age,
                                                    )}
                                                    aria-describedby={
                                                        form.errors
                                                            .recipient_age
                                                            ? 'recipient_age-error'
                                                            : undefined
                                                    }
                                                    value={
                                                        form.data.recipient_age
                                                    }
                                                    onChange={(e) =>
                                                        form.setData(
                                                            'recipient_age',
                                                            e.target.value,
                                                        )
                                                    }
                                                    placeholder="Kosongkan jika bukan acara ulang tahun"
                                                />
                                                <InputError
                                                    id="recipient_age-error"
                                                    message={
                                                        form.errors
                                                            .recipient_age
                                                    }
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <Label htmlFor="cake_message">
                                                Tulisan di Kue / Kartu Ucapan
                                                (Opsional)
                                            </Label>
                                            <Input
                                                id="cake_message"
                                                value={form.data.cake_message}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'cake_message',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Contoh: Happy 23rd Birthday Nadira! (kosongkan jika tidak perlu)"
                                            />
                                            <InputError
                                                message={
                                                    form.errors.cake_message
                                                }
                                            />
                                        </div>

                                        {cake.allow_image_upload && (
                                            <div className="space-y-2">
                                                <Label htmlFor="uploaded_image">
                                                    Foto Contoh Desain
                                                    (Opsional)
                                                </Label>
                                                <Input
                                                    id="uploaded_image"
                                                    type="file"
                                                    accept="image/jpeg,image/png,image/webp"
                                                    onChange={(e) =>
                                                        form.setData(
                                                            'uploaded_image',
                                                            e.target
                                                                .files?.[0] ??
                                                                null,
                                                        )
                                                    }
                                                />
                                                <p className="text-xs text-muted-foreground">
                                                    Format JPG, PNG, atau WebP
                                                    dengan ukuran maksimal 2 MB.
                                                </p>
                                                {imagePreviewUrl && (
                                                    <div className="flex items-center gap-3 rounded-lg bg-muted/50 p-2.5">
                                                        <img
                                                            src={
                                                                imagePreviewUrl
                                                            }
                                                            alt="Pratinjau foto referensi"
                                                            className="size-14 rounded-md object-cover"
                                                        />
                                                        <div className="min-w-0 flex-1">
                                                            <p className="truncate text-xs font-medium">
                                                                {
                                                                    form.data
                                                                        .uploaded_image
                                                                        ?.name
                                                                }
                                                            </p>
                                                            <p className="text-xs text-muted-foreground">
                                                                Siap diunggah
                                                                bersama pesanan
                                                            </p>
                                                        </div>
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="sm"
                                                            aria-label="Hapus foto referensi"
                                                            onClick={() =>
                                                                form.setData(
                                                                    'uploaded_image',
                                                                    null,
                                                                )
                                                            }
                                                        >
                                                            <X className="size-4" />
                                                        </Button>
                                                    </div>
                                                )}
                                                <InputError
                                                    message={
                                                        form.errors
                                                            .uploaded_image
                                                    }
                                                />
                                            </div>
                                        )}

                                        <div className="space-y-2">
                                            <Label htmlFor="special_notes">
                                                Catatan Khusus (Opsional)
                                            </Label>
                                            <Textarea
                                                id="special_notes"
                                                rows={3}
                                                value={form.data.special_notes}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'special_notes',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Tuliskan permintaan warna pita/tulisan, lilin, atau catatan lain (persetujuan di tangan penjual)."
                                            />
                                            <InputError
                                                message={
                                                    form.errors.special_notes
                                                }
                                            />
                                        </div>

                                        <div className="flex justify-end pt-2">
                                            <Button
                                                type="button"
                                                size="lg"
                                                onClick={handleNextFromStep1}
                                            >
                                                Selanjutnya
                                            </Button>
                                        </div>
                                    </motion.div>
                                )}

                                {step === 2 && (
                                    <motion.div
                                        key="step-2"
                                        initial={{ opacity: 0, y: 8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -6 }}
                                        transition={{ duration: 0.16 }}
                                        className="space-y-6"
                                    >
                                        <div className="space-y-1">
                                            <h2 className="type-section-title">
                                                Tahap 2: Pengambilan /
                                                Pengiriman
                                            </h2>
                                            <p className="text-sm leading-relaxed text-muted-foreground">
                                                Pilih cara mengambil atau
                                                menerima kue dan jamnya pada
                                                tanggal{' '}
                                                <strong className="type-numeral">
                                                    {form.data.required_date}
                                                </strong>
                                                .
                                            </p>
                                        </div>

                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <button
                                                type="button"
                                                aria-pressed={
                                                    form.data
                                                        .fulfillment_method ===
                                                    'pickup'
                                                }
                                                onClick={() =>
                                                    handleFulfillmentChange(
                                                        'pickup',
                                                    )
                                                }
                                                className={cn(
                                                    'rounded-xl border p-4 text-left transition-colors',
                                                    form.data
                                                        .fulfillment_method ===
                                                        'pickup'
                                                        ? 'border-primary bg-secondary'
                                                        : 'border-border hover:bg-muted/50',
                                                )}
                                            >
                                                <p className="font-semibold">
                                                    Ambil Sendiri di Toko
                                                </p>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    Ambil langsung di toko
                                                    TBloom sesuai jam pilihan
                                                    Anda (bisa bayar tunai di
                                                    toko atau bayar online).
                                                    Alamat toko dikirim setelah
                                                    pesanan dibuat.
                                                </p>
                                            </button>

                                            <button
                                                type="button"
                                                aria-pressed={
                                                    form.data
                                                        .fulfillment_method ===
                                                    'delivery'
                                                }
                                                onClick={() =>
                                                    handleFulfillmentChange(
                                                        'delivery',
                                                    )
                                                }
                                                className={cn(
                                                    'rounded-xl border p-4 text-left transition-colors',
                                                    form.data
                                                        .fulfillment_method ===
                                                        'delivery'
                                                        ? 'border-primary bg-secondary'
                                                        : 'border-border hover:bg-muted/50',
                                                )}
                                            >
                                                <p className="font-semibold">
                                                    Diantar ke Alamat
                                                </p>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    Kue diantar ke alamat Anda
                                                    (pembayaran wajib secara
                                                    online).
                                                </p>
                                            </button>
                                        </div>

                                        {form.data.fulfillment_method ===
                                            'delivery' && (
                                            <div className="space-y-4 rounded-xl border border-border bg-muted/25 p-4">
                                                <div className="space-y-2">
                                                    <Label htmlFor="address_search">
                                                        Cari Alamat Pengiriman
                                                    </Label>
                                                    <div className="flex gap-2">
                                                        <Input
                                                            id="address_search"
                                                            value={addressQuery}
                                                            onChange={(e) =>
                                                                setAddressQuery(
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            onKeyDown={(e) => {
                                                                if (
                                                                    e.key ===
                                                                    'Enter'
                                                                ) {
                                                                    e.preventDefault();
                                                                    void handleSearchAddress();
                                                                }
                                                            }}
                                                            placeholder="Contoh: Jl. Sudirman, Indramayu"
                                                        />
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            disabled={
                                                                searchingAddress
                                                            }
                                                            onClick={() =>
                                                                void handleSearchAddress()
                                                            }
                                                        >
                                                            <Search
                                                                aria-hidden="true"
                                                                className="mr-1.5 size-4"
                                                            />
                                                            {searchingAddress
                                                                ? 'Mencari...'
                                                                : 'Cari'}
                                                        </Button>
                                                    </div>
                                                    {addressSearchError && (
                                                        <p className="text-xs text-destructive">
                                                            {addressSearchError}
                                                        </p>
                                                    )}
                                                    {addressSuggestions.length >
                                                        0 && (
                                                        <ul className="divide-y divide-border rounded-lg border border-border bg-card text-xs shadow-sm">
                                                            {addressSuggestions.map(
                                                                (
                                                                    candidate,
                                                                    idx,
                                                                ) => (
                                                                    <li
                                                                        key={`${candidate.latitude}-${candidate.longitude}-${idx}`}
                                                                    >
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                handleSelectSuggestion(
                                                                                    candidate,
                                                                                )
                                                                            }
                                                                            className="flex w-full items-start gap-2 px-3 py-2.5 text-left transition-colors hover:bg-muted/60"
                                                                        >
                                                                            <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" />
                                                                            <span>
                                                                                {
                                                                                    candidate.display_name
                                                                                }
                                                                            </span>
                                                                        </button>
                                                                    </li>
                                                                ),
                                                            )}
                                                        </ul>
                                                    )}
                                                </div>

                                                <div className="space-y-1.5">
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <div>
                                                            <Label>
                                                                Titik Lokasi di
                                                                Peta
                                                            </Label>
                                                            <p className="type-meta text-muted-foreground">
                                                                Klik peta atau
                                                                geser pin Tujuan
                                                            </p>
                                                        </div>
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="sm"
                                                            disabled={
                                                                locatingGps
                                                            }
                                                            onClick={
                                                                handleUseCurrentLocation
                                                            }
                                                        >
                                                            <LocateFixed
                                                                aria-hidden="true"
                                                                className="mr-1.5 size-3.5"
                                                            />
                                                            {locatingGps
                                                                ? 'Mencari Lokasi...'
                                                                : 'Gunakan Lokasi Saat Ini'}
                                                        </Button>
                                                    </div>
                                                    <Suspense
                                                        fallback={
                                                            <div className="h-[280px] w-full animate-pulse rounded-lg border border-border bg-muted" />
                                                        }
                                                    >
                                                        <DeliveryMap
                                                            storeLocation={
                                                                storeLocation
                                                            }
                                                            destination={
                                                                form.data
                                                                    .delivery_latitude !==
                                                                    null &&
                                                                form.data
                                                                    .delivery_longitude !==
                                                                    null
                                                                    ? {
                                                                          latitude:
                                                                              form
                                                                                  .data
                                                                                  .delivery_latitude,
                                                                          longitude:
                                                                              form
                                                                                  .data
                                                                                  .delivery_longitude,
                                                                      }
                                                                    : null
                                                            }
                                                            routeGeometry={
                                                                preview
                                                                    ?.shipping
                                                                    ?.geometry ??
                                                                []
                                                            }
                                                            onSelectLocation={(
                                                                lat,
                                                                lng,
                                                            ) =>
                                                                void handleMapSelectLocation(
                                                                    lat,
                                                                    lng,
                                                                )
                                                            }
                                                        />
                                                    </Suspense>
                                                </div>

                                                {form.data.delivery_latitude !==
                                                    null &&
                                                    form.data
                                                        .delivery_longitude !==
                                                        null && (
                                                        <div className="rounded-lg border border-border bg-card px-3.5 py-2.5 text-xs">
                                                            {loadingPreview ? (
                                                                <p className="text-muted-foreground">
                                                                    Menghitung
                                                                    jarak &amp;
                                                                    ongkos
                                                                    kirim...
                                                                </p>
                                                            ) : preview
                                                                  ?.shipping
                                                                  ?.success &&
                                                              preview.shipping
                                                                  .within_range ? (
                                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                                    <span className="type-numeral text-muted-foreground">
                                                                        Jarak
                                                                        rute:{' '}
                                                                        <strong className="text-foreground">
                                                                            {
                                                                                preview
                                                                                    .shipping
                                                                                    .distance_km
                                                                            }{' '}
                                                                            km
                                                                        </strong>{' '}
                                                                        (~
                                                                        {
                                                                            preview
                                                                                .shipping
                                                                                .duration_minutes
                                                                        }{' '}
                                                                        menit)
                                                                    </span>
                                                                    <span className="type-numeral font-semibold text-primary">
                                                                        Ongkir:{' '}
                                                                        {formatRupiah(
                                                                            preview
                                                                                .shipping
                                                                                .delivery_fee,
                                                                        )}
                                                                    </span>
                                                                </div>
                                                            ) : (
                                                                <p className="text-destructive">
                                                                    {preview
                                                                        ?.shipping
                                                                        ?.message ??
                                                                        'Gagal menghitung rute pengiriman. Geser pin ke jalan terdekat.'}
                                                                </p>
                                                            )}
                                                            <p className="type-meta mt-1 text-muted-foreground">
                                                                Tarif dasar{' '}
                                                                {formatRupiah(
                                                                    shippingConfig.base_fee,
                                                                )}{' '}
                                                                (s.d.{' '}
                                                                {
                                                                    shippingConfig.base_distance_km
                                                                }{' '}
                                                                km) +{' '}
                                                                {formatRupiah(
                                                                    shippingConfig.rate_per_km,
                                                                )}
                                                                /km berikutnya.
                                                            </p>
                                                        </div>
                                                    )}

                                                <div className="space-y-2">
                                                    <Label htmlFor="delivery_address">
                                                        Detail Alamat Pengiriman
                                                    </Label>
                                                    <Textarea
                                                        id="delivery_address"
                                                        rows={2}
                                                        value={
                                                            form.data
                                                                .delivery_address
                                                        }
                                                        onChange={(e) =>
                                                            form.setData(
                                                                'delivery_address',
                                                                e.target.value,
                                                            )
                                                        }
                                                        placeholder="Lengkapi nomor rumah, blok, atau patokan..."
                                                    />
                                                    <InputError
                                                        message={
                                                            form.errors
                                                                .delivery_address
                                                        }
                                                    />
                                                </div>
                                            </div>
                                        )}

                                        <div className="space-y-2">
                                            <Label>
                                                Pilih Jam Pengambilan /
                                                Pengiriman
                                            </Label>
                                            <div className="flex flex-wrap gap-2">
                                                {timeSlots.map((slot) => (
                                                    <Button
                                                        key={slot.id}
                                                        type="button"
                                                        size="sm"
                                                        className="type-numeral"
                                                        variant={
                                                            form.data
                                                                .delivery_time ===
                                                            slot.label
                                                                ? 'default'
                                                                : 'outline'
                                                        }
                                                        onClick={() =>
                                                            form.setData(
                                                                'delivery_time',
                                                                slot.label,
                                                            )
                                                        }
                                                    >
                                                        {slot.label}
                                                    </Button>
                                                ))}
                                            </div>
                                            <InputError
                                                message={
                                                    form.errors.delivery_time
                                                }
                                            />
                                        </div>

                                        <div className="flex justify-between pt-2">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="lg"
                                                onClick={() => {
                                                    setStepError(null);
                                                    setStep(1);
                                                }}
                                            >
                                                Kembali
                                            </Button>
                                            <Button
                                                type="button"
                                                size="lg"
                                                onClick={handleNextFromStep2}
                                            >
                                                Selanjutnya
                                            </Button>
                                        </div>
                                    </motion.div>
                                )}

                                {step === 3 && (
                                    <motion.div
                                        key="step-3"
                                        initial={{ opacity: 0, y: 8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -6 }}
                                        transition={{ duration: 0.16 }}
                                        className="space-y-6"
                                    >
                                        <div className="space-y-1">
                                            <h2 className="type-section-title">
                                                Tahap 3: Pembayaran &amp;
                                                Konfirmasi
                                            </h2>
                                            <p className="text-sm leading-relaxed text-muted-foreground">
                                                Pilih metode pembayaran dan
                                                periksa kembali seluruh detail
                                                pesanan Anda.
                                            </p>
                                        </div>

                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <button
                                                type="button"
                                                aria-pressed={
                                                    form.data.payment_method ===
                                                    'cash'
                                                }
                                                disabled={
                                                    form.data
                                                        .fulfillment_method ===
                                                    'delivery'
                                                }
                                                onClick={() =>
                                                    form.setData(
                                                        'payment_method',
                                                        'cash',
                                                    )
                                                }
                                                className={cn(
                                                    'rounded-xl border p-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                                                    form.data.payment_method ===
                                                        'cash'
                                                        ? 'border-primary bg-secondary'
                                                        : 'border-border hover:bg-muted/50',
                                                )}
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <p className="font-semibold">
                                                        Bayar Tunai di Toko
                                                    </p>
                                                    {form.data
                                                        .fulfillment_method ===
                                                        'delivery' && (
                                                        <Lock className="size-4 text-muted-foreground" />
                                                    )}
                                                </div>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    {form.data
                                                        .fulfillment_method ===
                                                    'delivery'
                                                        ? 'Tidak tersedia untuk pengiriman ke alamat (tidak menerima bayar di tempat).'
                                                        : 'Bayar langsung di toko saat mengambil kue, tanpa biaya tambahan.'}
                                                </p>
                                            </button>

                                            <button
                                                type="button"
                                                aria-pressed={
                                                    form.data.payment_method ===
                                                    'midtrans'
                                                }
                                                onClick={() =>
                                                    form.setData(
                                                        'payment_method',
                                                        'midtrans',
                                                    )
                                                }
                                                className={cn(
                                                    'rounded-xl border p-4 text-left transition-colors',
                                                    form.data.payment_method ===
                                                        'midtrans'
                                                        ? 'border-primary bg-secondary'
                                                        : 'border-border hover:bg-muted/50',
                                                )}
                                            >
                                                <p className="font-semibold">
                                                    Bayar Online (QRIS /
                                                    Transfer / E-Wallet)
                                                </p>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    Bayar praktis lewat QRIS,
                                                    transfer bank, atau dompet
                                                    digital. Biaya layanan
                                                    {feeConfig.type ===
                                                    'percent'
                                                        ? ` ${feeConfig.value}%`
                                                        : ` ${formatRupiah(feeConfig.value)}`}{' '}
                                                    ditanggung pembeli.
                                                </p>
                                            </button>
                                        </div>
                                        <InputError
                                            message={form.errors.payment_method}
                                        />

                                        <div className="space-y-3 rounded-lg bg-muted/50 p-4 text-sm">
                                            <h3 className="type-card-title">
                                                Ringkasan Detail Pesanan
                                            </h3>
                                            <dl className="grid gap-3 sm:grid-cols-2">
                                                <div className="space-y-0.5">
                                                    <dt className="type-meta text-muted-foreground">
                                                        Penerima
                                                    </dt>
                                                    <dd className="type-numeral font-medium">
                                                        {
                                                            form.data
                                                                .recipient_name
                                                        }
                                                        {form.data.recipient_age
                                                            ? ` (${form.data.recipient_age} tahun)`
                                                            : ''}
                                                    </dd>
                                                </div>
                                                <div className="space-y-0.5">
                                                    <dt className="type-meta text-muted-foreground">
                                                        Tulisan di Kue
                                                    </dt>
                                                    <dd className="font-medium">
                                                        {form.data.cake_message.trim() ? (
                                                            <>
                                                                &ldquo;
                                                                {
                                                                    form.data
                                                                        .cake_message
                                                                }
                                                                &rdquo;
                                                            </>
                                                        ) : (
                                                            '-'
                                                        )}
                                                    </dd>
                                                </div>
                                                <div className="space-y-0.5">
                                                    <dt className="type-meta text-muted-foreground">
                                                        Tanggal &amp; Jam
                                                    </dt>
                                                    <dd className="type-numeral font-medium">
                                                        {
                                                            form.data
                                                                .required_date
                                                        }{' '}
                                                        •{' '}
                                                        {
                                                            form.data
                                                                .delivery_time
                                                        }
                                                    </dd>
                                                </div>
                                                <div className="space-y-0.5">
                                                    <dt className="type-meta text-muted-foreground">
                                                        Metode Penerimaan
                                                    </dt>
                                                    <dd className="font-medium">
                                                        {form.data
                                                            .fulfillment_method ===
                                                        'delivery'
                                                            ? `Diantar (${form.data.delivery_address})`
                                                            : 'Ambil Sendiri di Toko'}
                                                    </dd>
                                                </div>
                                            </dl>
                                        </div>

                                        <div className="flex justify-between pt-2">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="lg"
                                                onClick={() => {
                                                    setStepError(null);
                                                    setStep(2);
                                                }}
                                            >
                                                Kembali
                                            </Button>
                                            <Button
                                                type="submit"
                                                size="lg"
                                                disabled={form.processing}
                                            >
                                                {form.processing
                                                    ? 'Memproses Pesanan...'
                                                    : 'Konfirmasi Pesanan'}
                                            </Button>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </form>

                        <aside className="h-fit space-y-5 rounded-xl border border-border bg-card p-6 lg:sticky lg:top-6">
                            <div className="flex items-center gap-4">
                                <div className="size-16 shrink-0 overflow-hidden rounded-lg border border-border">
                                    <CakeImage
                                        name={cake.name}
                                        imageUrl={cake.image_url}
                                    />
                                </div>
                                <div className="min-w-0">
                                    <h2 className="truncate font-semibold">
                                        {cake.name}
                                    </h2>
                                    <Badge variant="secondary" className="mt-1">
                                        Min. {cake.minimum_order_days} hari
                                        sblmnya
                                    </Badge>
                                </div>
                            </div>

                            <div className="space-y-2 border-t border-border pt-4 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">
                                        Harga Dasar
                                    </span>
                                    <span className="font-medium tabular-nums">
                                        {formatRupiah(pricing.base_price)}
                                    </span>
                                </div>
                                {selectedSize && (
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">
                                            Ukuran / Paket ({selectedSize.name})
                                        </span>
                                        <span className="font-medium tabular-nums">
                                            {formatRupiah(pricing.size_price)}
                                        </span>
                                    </div>
                                )}
                                {selectedFlavor && (
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">
                                            Rasa ({selectedFlavor.name})
                                        </span>
                                        <span className="font-medium tabular-nums">
                                            {formatRupiah(pricing.flavor_price)}
                                        </span>
                                    </div>
                                )}
                                {selectedFilling && (
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">
                                            Isian ({selectedFilling.name})
                                        </span>
                                        <span className="font-medium tabular-nums">
                                            {formatRupiah(
                                                pricing.filling_price,
                                            )}
                                        </span>
                                    </div>
                                )}
                                {selectedDecorations.length > 0 && (
                                    <div className="flex justify-between gap-2">
                                        <span className="text-muted-foreground">
                                            Hiasan (
                                            {selectedDecorations
                                                .map((d) => d.name)
                                                .join(', ')}
                                            )
                                        </span>
                                        <span className="font-medium tabular-nums">
                                            {formatRupiah(
                                                pricing.decoration_price,
                                            )}
                                        </span>
                                    </div>
                                )}
                                {form.data.fulfillment_method ===
                                    'delivery' && (
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">
                                            Ongkos Kirim
                                            {preview?.shipping?.success
                                                ? ` (${preview.shipping.distance_km} km)`
                                                : ''}
                                        </span>
                                        <span className="font-medium tabular-nums">
                                            {formatRupiah(pricing.delivery_fee)}
                                        </span>
                                    </div>
                                )}
                                {form.data.payment_method === 'midtrans' && (
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">
                                            Biaya Layanan Pembayaran Online
                                        </span>
                                        <span className="font-medium tabular-nums">
                                            {formatRupiah(pricing.payment_fee)}
                                        </span>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-baseline justify-between border-t border-border pt-4">
                                <div>
                                    <span className="font-semibold">
                                        Total Pembayaran
                                    </span>
                                    {loadingPreview && (
                                        <span className="type-meta block text-muted-foreground">
                                            Memperbarui hitungan...
                                        </span>
                                    )}
                                </div>
                                <span className="text-xl font-bold text-primary tabular-nums">
                                    {formatRupiah(pricing.total_price)}
                                </span>
                            </div>
                        </aside>
                    </div>
                </main>

                <PublicFooter />
            </div>
        </>
    );
}
