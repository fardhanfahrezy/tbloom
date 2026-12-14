import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    CakeSlice,
    CalendarCheck2,
    MessageCircle,
    Pause,
    Play,
    Wallet,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CakeCard } from '@/components/cake-card';
import type { CakeCardItem } from '@/components/cake-card';
import { CakeCarousel } from '@/components/cake-carousel';
import { PublicFooter, PublicHeader } from '@/components/public-layout';
import { Button } from '@/components/ui/button';
import catalog from '@/routes/catalog';

type Props = {
    featuredCakes: CakeCardItem[];
    whatsappUrl: string;
};

const orderSteps = [
    {
        step: '01',
        icon: CakeSlice,
        title: 'Pilih & Sesuaikan Kue',
        description:
            'Pilih desain kue dari katalog, lalu tentukan ukuran, rasa bolu, isian, dan tulisan ucapan sesuai keinginan Anda.',
    },
    {
        step: '02',
        icon: CalendarCheck2,
        title: 'Atur Tanggal & Pengambilan',
        description:
            'Pilih tanggal acara Anda, lalu tentukan mau diambil sendiri di toko atau diantar ke alamat.',
    },
    {
        step: '03',
        icon: Wallet,
        title: 'Konfirmasi & Pembayaran',
        description:
            'Bayar tunai langsung saat ambil di toko, atau bayar online dengan QRIS, transfer, dan e-wallet.',
    },
];

export default function Welcome({ featuredCakes, whatsappUrl }: Props) {
    const heroCake =
        featuredCakes.find((cake) => Boolean(cake.image_url)) ??
        featuredCakes[0] ??
        null;

    const videoRef = useRef<HTMLVideoElement | null>(null);
    const [shouldReduceData, setShouldReduceData] = useState(false);
    const [isVideoPlaying, setIsVideoPlaying] = useState(true);

    useEffect(() => {
        const reducedMotion =
            window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ??
            false;
        const connection = (
            navigator as Navigator & { connection?: { saveData?: boolean } }
        ).connection;
        const saveData = Boolean(connection?.saveData);
        const reduce = reducedMotion || saveData;

        setShouldReduceData(reduce);

        const video = videoRef.current;
        if (!video) {
            return;
        }

        if (reduce) {
            video.pause();
            setIsVideoPlaying(false);
        } else {
            video
                .play()
                .then(() => setIsVideoPlaying(true))
                .catch(() => setIsVideoPlaying(false));
        }
    }, []);

    const handleToggleVideo = () => {
        const video = videoRef.current;
        if (!video) {
            return;
        }

        if (video.paused) {
            video
                .play()
                .then(() => setIsVideoPlaying(true))
                .catch(() => setIsVideoPlaying(false));
        } else {
            video.pause();
            setIsVideoPlaying(false);
        }
    };

    return (
        <>
            <Head title="TBloom Cake — Kue Custom Pilihan">
                <link
                    rel="preload"
                    as="image"
                    href="/assets/welcome/hero-poster.webp"
                />
            </Head>

            <div className="min-h-screen bg-background text-foreground">
                <PublicHeader />

                <section
                    aria-labelledby="hero-heading"
                    className="relative isolate w-full overflow-hidden border-b border-border bg-gradient-to-br from-[var(--coffee-bean)] via-[var(--dark-coffee)] to-[var(--espresso)]"
                >
                    <video
                        ref={videoRef}
                        loop
                        muted
                        playsInline
                        preload="none"
                        data-reduce-data={shouldReduceData ? 'true' : 'false'}
                        poster="/assets/welcome/hero-poster.webp"
                        onPlay={() => setIsVideoPlaying(true)}
                        onPause={() => setIsVideoPlaying(false)}
                        className="absolute inset-0 size-full object-cover object-center"
                    >
                        <source
                            src="/assets/welcome/hero-video.mp4"
                            type="video/mp4"
                        />
                        <img
                            src={
                                heroCake?.image_url ??
                                '/assets/welcome/hero-poster.webp'
                            }
                            alt={
                                heroCake?.name ??
                                'Koleksi kue pilihan TBloom Cake'
                            }
                            fetchPriority="high"
                            decoding="async"
                            className="absolute inset-0 size-full object-cover object-center"
                        />
                    </video>

                    <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-[var(--coffee-bean)]/60"
                    />

                    <div className="relative z-10 mx-auto flex min-h-[600px] max-w-7xl flex-col items-center justify-center px-4 py-20 text-center sm:px-6 lg:min-h-[680px] lg:px-8 lg:py-28">
                        <div className="max-w-3xl">
                            <h1
                                id="hero-heading"
                                className="type-display text-[var(--soft-blush)]"
                            >
                                More than just dessert, it’s an experience
                            </h1>

                            <p className="mt-4 text-lg leading-snug font-medium text-[var(--khaki-beige)] italic sm:text-xl">
                                Serving sweetness, creating memories — perfect
                                for every special occasion
                            </p>

                            <div className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
                                <Button
                                    asChild
                                    size="lg"
                                    className="rounded-md bg-[var(--soft-blush)] text-[var(--coffee-bean)] hover:bg-[var(--soft-blush)]/90"
                                >
                                    <Link href={catalog.index()}>
                                        Jelajahi Katalog Lengkap
                                        <ArrowRight
                                            aria-hidden="true"
                                            className="ml-2 size-4"
                                        />
                                    </Link>
                                </Button>
                                <Button
                                    asChild
                                    variant="outline"
                                    size="lg"
                                    className="rounded-md border-[var(--soft-blush)]/50 bg-[var(--coffee-bean)]/45 text-[var(--soft-blush)] hover:border-[var(--soft-blush)] hover:bg-[var(--soft-blush)]/15 hover:text-[var(--soft-blush)]"
                                >
                                    <a
                                        href={whatsappUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        <MessageCircle
                                            aria-hidden="true"
                                            className="mr-2 size-4"
                                        />
                                        Pesan Kue Custom via WhatsApp
                                    </a>
                                </Button>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleToggleVideo}
                            aria-pressed={!isVideoPlaying}
                            aria-label={
                                isVideoPlaying
                                    ? 'Jeda video latar belakang'
                                    : 'Putar video latar belakang'
                            }
                            className="mt-6 inline-flex size-11 items-center justify-center rounded-full border border-[var(--soft-blush)]/45 bg-[var(--coffee-bean)]/65 text-[var(--soft-blush)] transition-colors hover:border-[var(--soft-blush)] hover:bg-[var(--coffee-bean)]/85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--soft-blush)] lg:absolute lg:right-8 lg:bottom-8 lg:mt-0"
                        >
                            {isVideoPlaying ? (
                                <Pause aria-hidden="true" className="size-4" />
                            ) : (
                                <Play aria-hidden="true" className="size-4" />
                            )}
                        </button>
                    </div>
                </section>

                <main className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 lg:space-y-20 lg:px-8 lg:py-16">
                    <section className="space-y-8">
                        <div className="flex flex-wrap items-end justify-between gap-4">
                            <div className="space-y-2">
                                <h2 className="type-section-title text-foreground">
                                    Pilihan Kue TBloom
                                </h2>
                                <p className="max-w-[54ch] text-base leading-relaxed text-pretty text-muted-foreground">
                                    Beberapa desain kue favorit yang bisa Anda
                                    sesuaikan untuk momen spesial.
                                </p>
                            </div>

                            <Button asChild variant="outline" size="sm">
                                <Link href={catalog.index()}>
                                    Lihat Semua di Katalog
                                    <ArrowRight className="ml-1.5 size-4" />
                                </Link>
                            </Button>
                        </div>

                        {featuredCakes.length === 0 ? (
                            <div className="rounded-xl border border-border bg-card p-10 text-center">
                                <p className="text-base font-semibold text-foreground">
                                    Katalog kue sedang disiapkan.
                                </p>
                                <p className="mx-auto mt-1.5 max-w-[48ch] text-base leading-relaxed text-muted-foreground">
                                    Hubungi kami langsung via WhatsApp untuk
                                    memesan kue custom sesuai keinginan Anda.
                                </p>
                                <Button asChild className="mt-5">
                                    <a
                                        href={whatsappUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        <MessageCircle className="mr-2 size-4" />
                                        Chat WhatsApp TBloom
                                    </a>
                                </Button>
                            </div>
                        ) : (
                            <>
                                <div className="md:hidden">
                                    <CakeCarousel cakes={featuredCakes} />
                                </div>
                                <div className="hidden gap-6 md:grid md:grid-cols-2 lg:grid-cols-4">
                                    {featuredCakes.map((cake) => (
                                        <CakeCard key={cake.id} cake={cake} />
                                    ))}
                                </div>
                            </>
                        )}
                    </section>

                    <section className="space-y-8 border-t border-border/70 pt-10 lg:pt-12">
                        <div className="space-y-2">
                            <h2 className="type-section-title text-foreground">
                                Cara Memesan di TBloom Cake
                            </h2>
                            <p className="max-w-[54ch] text-base leading-relaxed text-pretty text-muted-foreground">
                                Proses pemesanan 3 tahap yang ringkas dan
                                terjadwal agar kue Anda selesai tepat waktu.
                            </p>
                        </div>

                        <ol className="grid gap-8 md:grid-cols-3 lg:gap-10">
                            {orderSteps.map((step) => (
                                <li
                                    key={step.step}
                                    className="border-t border-border pt-5"
                                >
                                    <div className="flex items-center justify-between gap-3">
                                        <span
                                            aria-hidden="true"
                                            className="type-numeral text-3xl leading-none font-bold tracking-[-0.03em] text-primary/45"
                                        >
                                            {step.step}
                                        </span>
                                        <step.icon
                                            aria-hidden="true"
                                            className="size-5 text-primary"
                                        />
                                    </div>
                                    <h3 className="type-card-title mt-4 text-foreground">
                                        {step.title}
                                    </h3>
                                    <p className="mt-2 max-w-[36ch] text-base leading-relaxed text-pretty text-muted-foreground">
                                        {step.description}
                                    </p>
                                </li>
                            ))}
                        </ol>
                    </section>

                    <section className="rounded-xl border border-border bg-card p-6 sm:p-10">
                        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                            <div className="space-y-2">
                                <h2 className="type-section-title text-foreground">
                                    Punya Konsep Desain di Luar Katalog?
                                </h2>
                                <p className="max-w-[56ch] text-base leading-relaxed text-pretty text-muted-foreground">
                                    Kirim foto referensi atau diskusikan konsep
                                    acara Anda. Tim dekorator TBloom Cake siap
                                    membantu mewujudkan kue impian Anda secara
                                    personal melalui WhatsApp.
                                </p>
                            </div>
                            <Button asChild size="lg" className="shrink-0">
                                <a
                                    href={whatsappUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    <MessageCircle className="mr-2 size-4" />
                                    Konsultasi WhatsApp
                                </a>
                            </Button>
                        </div>
                    </section>
                </main>

                <PublicFooter whatsappUrl={whatsappUrl} />
            </div>
        </>
    );
}
