import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    CakeSlice,
    CalendarCheck2,
    MessageCircle,
    Wallet,
} from 'lucide-react';
import { CakeCard } from '@/components/cake-card';
import type { CakeCardItem } from '@/components/cake-card';
import { PublicFooter, PublicHeader } from '@/components/public-layout';
import { Button } from '@/components/ui/button';
import { formatRupiah } from '@/lib/utils';
import cakesRoutes from '@/routes/cakes';
import catalog from '@/routes/catalog';

type Props = {
    featuredCakes: CakeCardItem[];
    whatsappUrl: string;
};

const orderSteps = [
    {
        step: '01',
        icon: CakeSlice,
        title: 'Pilih & Personalisasi Kue',
        description:
            'Tentukan model dasar kue dari katalog, lalu atur ukuran, rasa sponge, isian lezat, dan tulisan ucapan personal.',
    },
    {
        step: '02',
        icon: CalendarCheck2,
        title: 'Tentukan Jadwal & Pengambilan',
        description:
            'Pilih tanggal kebutuhan sesuai estimasi minimum produksi kue, serta tentukan metode pickup di toko atau delivery.',
    },
    {
        step: '03',
        icon: Wallet,
        title: 'Konfirmasi & Pembayaran',
        description:
            'Selesaikan pembayaran dengan praktis melalui Cash saat pengambilan di toko, atau online via QRIS/Midtrans.',
    },
];

export default function Welcome({ featuredCakes, whatsappUrl }: Props) {
    const heroCake =
        featuredCakes.find((cake) => Boolean(cake.image_url)) ??
        featuredCakes[0] ??
        null;

    return (
        <>
            <Head title="TBloom Cake — Catalog-Based Custom Cake" />

            <div className="min-h-screen bg-background text-foreground">
                <PublicHeader />

                <section
                    aria-label="Sorotan TBloom Cake"
                    className="relative isolate w-full overflow-hidden border-b border-border bg-gradient-to-br from-[var(--coffee-bean)] via-[var(--dark-coffee)] to-[var(--espresso)]"
                >
                    {heroCake?.image_url && (
                        <>
                            <img
                                src={heroCake.image_url}
                                alt={heroCake.name}
                                fetchPriority="high"
                                decoding="async"
                                className="absolute inset-0 size-full object-cover object-center"
                            />
                            <div
                                aria-hidden="true"
                                className="absolute inset-0 bg-gradient-to-t from-[var(--coffee-bean)]/95 via-[var(--coffee-bean)]/72 to-[var(--coffee-bean)]/25 sm:bg-gradient-to-r sm:from-[var(--coffee-bean)]/92 sm:via-[var(--coffee-bean)]/68 sm:to-[var(--coffee-bean)]/20"
                            />
                        </>
                    )}

                    <div className="relative z-10 mx-auto flex min-h-[500px] max-w-7xl flex-col justify-end px-4 pt-32 pb-10 sm:min-h-[540px] sm:justify-center sm:px-6 sm:py-16 lg:min-h-[580px] lg:px-8 lg:py-20">
                        <div className="max-w-2xl">
                            <h1 className="type-display text-[var(--soft-blush)]">
                                More than just dessert, it’s an experience{' '}
                                <span aria-hidden="true">✨</span>
                            </h1>

                            <p className="mt-3 text-lg leading-snug font-medium text-[var(--khaki-beige)] italic sm:text-xl">
                                Serving sweetness, creating memories, perfect
                                for every special occasion{' '}
                                <span aria-hidden="true">🤍</span>
                            </p>

                            <p className="type-lead mt-5 text-[var(--soft-blush)]/90">
                                TBloom Cake menghadirkan kue custom berbasis
                                katalog dengan rasa seimbang dan dekorasi
                                artisanal. Pilih desain favorit Anda dari
                                katalog, atau konsultasikan konsep khusus
                                langsung bersama kami.
                            </p>

                            <div className="mt-8 flex flex-wrap items-center gap-3">
                                <Button
                                    asChild
                                    size="lg"
                                    className="bg-[var(--soft-blush)] text-[var(--coffee-bean)] hover:bg-[var(--soft-blush)]/90"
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
                                    className="border-[var(--soft-blush)]/45 bg-transparent text-[var(--soft-blush)] hover:bg-[var(--soft-blush)]/12 hover:text-[var(--soft-blush)]"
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

                        {heroCake && (
                            <div className="mt-8 border-t border-[var(--soft-blush)]/20 pt-4 lg:absolute lg:right-8 lg:bottom-8 lg:mt-0 lg:border-t-0 lg:pt-0 lg:text-right">
                                <Link
                                    href={cakesRoutes.show({
                                        cake: heroCake.slug,
                                    })}
                                    className="group inline-flex flex-col gap-0.5 text-left transition-opacity hover:opacity-90 lg:items-end lg:text-right"
                                >
                                    <span className="text-sm font-semibold text-[var(--soft-blush)] underline-offset-4 group-hover:underline">
                                        {heroCake.name}
                                    </span>
                                    <span className="type-meta type-numeral inline-flex items-center gap-1.5 text-[var(--khaki-beige)]">
                                        Mulai{' '}
                                        {formatRupiah(heroCake.base_price)} ·
                                        Min. H-{heroCake.minimum_order_days}
                                        <ArrowRight
                                            aria-hidden="true"
                                            className="size-3.5 transition-transform group-hover:translate-x-0.5"
                                        />
                                    </span>
                                </Link>
                            </div>
                        )}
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
                                    Beberapa desain terfavorit yang siap Anda
                                    personalisasi sesuai momen spesial.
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
                            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                                {featuredCakes.map((cake) => (
                                    <CakeCard key={cake.id} cake={cake} />
                                ))}
                            </div>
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
