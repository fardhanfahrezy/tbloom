import { Link, usePage } from '@inertiajs/react';
import { ChevronDown, Sparkles, User as UserIcon } from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { UserMenuContent } from '@/components/user-menu-content';
import { cn } from '@/lib/utils';
import { dashboard, home, login, register } from '@/routes';
import catalog from '@/routes/catalog';
import orders from '@/routes/orders';

export function PublicHeader() {
    const { auth } = usePage().props;
    const currentPath = usePage().url.split('?')[0] ?? '/';
    const isCustomer = auth.user?.role === 'customer';

    const isHomeActive = currentPath === '/';
    const isCatalogActive =
        currentPath.startsWith('/katalog') || currentPath.startsWith('/cakes');
    const isOrdersActive = currentPath.startsWith('/orders');

    return (
        <header className="border-b border-border bg-card">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
                <div className="flex items-center gap-6">
                    <Link
                        href={home()}
                        className="flex shrink-0 items-center"
                        aria-label="Beranda TBloom Cake"
                    >
                        <AppLogoIcon className="h-9 w-auto sm:h-11" />
                    </Link>

                    <nav
                        aria-label="Navigasi utama"
                        className="hidden items-center gap-5 text-sm font-medium sm:flex"
                    >
                        <Link
                            href={home()}
                            aria-current={isHomeActive ? 'page' : undefined}
                            className={cn(
                                'py-1 transition-colors hover:text-primary',
                                isHomeActive
                                    ? 'font-semibold text-primary underline decoration-2 underline-offset-8'
                                    : 'text-foreground/80',
                            )}
                        >
                            Beranda
                        </Link>
                        <Link
                            href={catalog.index()}
                            aria-current={isCatalogActive ? 'page' : undefined}
                            className={cn(
                                'py-1 transition-colors hover:text-primary',
                                isCatalogActive
                                    ? 'font-semibold text-primary underline decoration-2 underline-offset-8'
                                    : 'text-foreground/80',
                            )}
                        >
                            Katalog
                        </Link>
                        {isCustomer && (
                            <Link
                                href={orders.index()}
                                aria-current={
                                    isOrdersActive ? 'page' : undefined
                                }
                                className={cn(
                                    'py-1 transition-colors hover:text-primary',
                                    isOrdersActive
                                        ? 'font-semibold text-primary underline decoration-2 underline-offset-8'
                                        : 'text-foreground/80',
                                )}
                            >
                                Pesanan Saya
                            </Link>
                        )}
                    </nav>
                </div>

                <nav
                    aria-label="Aksi pengguna"
                    className="flex items-center gap-2 sm:gap-3"
                >
                    <Link
                        href={catalog.index()}
                        aria-current={isCatalogActive ? 'page' : undefined}
                        className={cn(
                            'inline-flex min-h-9 items-center rounded-md px-2.5 text-sm font-medium transition-colors hover:text-primary sm:hidden',
                            isCatalogActive
                                ? 'font-semibold text-primary'
                                : 'text-foreground/80',
                        )}
                    >
                        Katalog
                    </Link>

                    {auth.user ? (
                        isCustomer ? (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        size="sm"
                                        className="gap-1.5"
                                    >
                                        <UserIcon
                                            aria-hidden="true"
                                            className="size-4"
                                        />
                                        <span className="max-w-28 truncate">
                                            {auth.user.name}
                                        </span>
                                        <ChevronDown
                                            aria-hidden="true"
                                            className="size-3.5 opacity-70"
                                        />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                    align="end"
                                    className="w-56"
                                >
                                    <UserMenuContent user={auth.user} />
                                </DropdownMenuContent>
                            </DropdownMenu>
                        ) : (
                            <Button asChild size="sm">
                                <Link href={dashboard()}>Dashboard</Link>
                            </Button>
                        )
                    ) : (
                        <>
                            <Button asChild variant="ghost" size="sm">
                                <Link href={login()}>Masuk</Link>
                            </Button>
                            <Button asChild size="sm">
                                <Link href={register()}>Daftar</Link>
                            </Button>
                        </>
                    )}
                </nav>
            </div>
        </header>
    );
}

export function PublicFooter({ whatsappUrl }: { whatsappUrl?: string }) {
    const sharedWhatsappUrl = usePage().props.whatsappUrl;
    const resolvedWhatsappUrl = whatsappUrl ?? sharedWhatsappUrl;

    return (
        <footer className="mt-auto border-t border-border bg-card">
            <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
                <span className="flex items-center gap-1.5 font-medium text-foreground">
                    <Sparkles
                        aria-hidden="true"
                        className="size-4 text-primary"
                    />
                    TBloom Cake — Serving sweetness, creating memories.
                </span>
                <a
                    href={resolvedWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-primary underline-offset-4 hover:underline"
                >
                    Butuh desain di luar katalog? Chat WhatsApp
                </a>
            </div>
        </footer>
    );
}
