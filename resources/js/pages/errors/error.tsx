import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Home, Store } from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { Button } from '@/components/ui/button';
import { home } from '@/routes';
import catalog from '@/routes/catalog';

type Props = {
    status: number;
};

const ERROR_COPY: Record<
    number,
    { title: string; heading: string; description: string }
> = {
    403: {
        title: 'Akses Dibatasi',
        heading: 'Anda tidak memiliki izin untuk halaman ini',
        description:
            'Halaman ini khusus untuk peran pengguna tertentu. Silakan kembali ke beranda atau jelajahi katalog kue TBloom Cake.',
    },
    404: {
        title: 'Halaman Tidak Ditemukan',
        heading: 'Halaman atau kue yang dicari tidak ditemukan',
        description:
            'Tautan mungkin sudah berubah atau produk kue sedang tidak aktif di katalog kami. Anda dapat melihat koleksi kue tersedia di katalog.',
    },
    500: {
        title: 'Terjadi Gangguan Sistem',
        heading: 'Maaf, terjadi kendala di sisi server kami',
        description:
            'Tim TBloom Cake telah menerima laporan gangguan ini. Silakan muat ulang beberapa saat lagi atau kembali ke beranda.',
    },
    503: {
        title: 'Layanan Sedang Pemeliharaan',
        heading: 'TBloom Cake sedang dalam pemeliharaan singkat',
        description:
            'Kami sedang melakukan pembaruan untuk meningkatkan kenyamanan pemesanan Anda. Silakan coba kembali beberapa menit lagi.',
    },
};

export default function ErrorPage({ status }: Props) {
    const copy = ERROR_COPY[status] ?? {
        title: `Kesalahan ${status}`,
        heading: 'Terjadi kendala saat memuat halaman',
        description:
            'Silakan kembali ke beranda atau jelajahi katalog kue TBloom Cake.',
    };

    return (
        <>
            <Head title={`${status} — ${copy.title} | TBloom Cake`} />

            <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-16 text-foreground sm:px-6">
                <main className="w-full max-w-lg rounded-xl border border-border bg-card p-8 text-center sm:p-10">
                    <Link
                        href={home()}
                        aria-label="Beranda TBloom Cake"
                        className="mx-auto inline-flex items-center justify-center"
                    >
                        <AppLogoIcon className="h-10 w-auto" />
                    </Link>

                    <p className="type-numeral mt-8 text-5xl leading-none font-bold tracking-[-0.03em] text-primary sm:text-6xl">
                        {status}
                    </p>

                    <h1 className="type-section-title mt-4 text-foreground">
                        {copy.heading}
                    </h1>

                    <p className="mx-auto mt-3 max-w-[44ch] text-base leading-relaxed text-pretty text-muted-foreground">
                        {copy.description}
                    </p>

                    <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                        <Button asChild size="lg">
                            <Link href={home()}>
                                <Home
                                    aria-hidden="true"
                                    className="mr-2 size-4"
                                />
                                Kembali ke Beranda
                            </Link>
                        </Button>
                        <Button asChild variant="outline" size="lg">
                            <Link href={catalog.index()}>
                                <Store
                                    aria-hidden="true"
                                    className="mr-2 size-4"
                                />
                                Lihat Katalog Kue
                            </Link>
                        </Button>
                    </div>

                    <div className="mt-6">
                        <button
                            type="button"
                            onClick={() => window.history.back()}
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
                        >
                            <ArrowLeft aria-hidden="true" className="size-4" />
                            Kembali ke halaman sebelumnya
                        </button>
                    </div>
                </main>
            </div>
        </>
    );
}
