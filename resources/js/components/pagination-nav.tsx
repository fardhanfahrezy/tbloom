import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

export type PaginatedData<T> = {
    data: T[];
    links: PaginationLink[];
    current_page: number;
    last_page: number;
    from: number | null;
    to: number | null;
    total: number;
};

type Props = {
    links: PaginationLink[];
    from: number | null;
    to: number | null;
    total: number;
    lastPage: number;
    itemLabel?: string;
};

export function PaginationNav({
    links,
    from,
    to,
    total,
    lastPage,
    itemLabel = 'data',
}: Props) {
    if (lastPage <= 1) {
        return null;
    }

    const previousLink = links[0];
    const nextLink = links[links.length - 1];
    const pageLinks = links.slice(1, -1);

    return (
        <nav
            aria-label="Navigasi halaman"
            className="flex flex-wrap items-center justify-between gap-3 pt-2"
        >
            <p className="type-meta type-numeral text-muted-foreground">
                Menampilkan {from ?? 0}–{to ?? 0} dari {total} {itemLabel}
            </p>

            <div className="flex flex-wrap items-center gap-1.5">
                {previousLink?.url ? (
                    <Button asChild variant="outline" size="sm">
                        <Link
                            href={previousLink.url}
                            preserveScroll
                            preserveState
                            aria-label="Halaman sebelumnya"
                        >
                            <ChevronLeft
                                aria-hidden="true"
                                className="size-4"
                            />
                            <span className="hidden sm:inline">Sebelumnya</span>
                        </Link>
                    </Button>
                ) : (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled
                        aria-label="Halaman sebelumnya"
                    >
                        <ChevronLeft aria-hidden="true" className="size-4" />
                        <span className="hidden sm:inline">Sebelumnya</span>
                    </Button>
                )}

                {pageLinks.map((link, index) => {
                    if (link.url === null) {
                        return (
                            <span
                                key={`ellipsis-${index}`}
                                className="px-2 text-sm text-muted-foreground"
                            >
                                ...
                            </span>
                        );
                    }

                    return (
                        <Button
                            key={`${link.label}-${index}`}
                            asChild
                            size="sm"
                            variant={link.active ? 'default' : 'outline'}
                            className="type-numeral min-w-9"
                        >
                            <Link
                                href={link.url}
                                preserveScroll
                                preserveState
                                aria-current={link.active ? 'page' : undefined}
                            >
                                {link.label}
                            </Link>
                        </Button>
                    );
                })}

                {nextLink?.url ? (
                    <Button asChild variant="outline" size="sm">
                        <Link
                            href={nextLink.url}
                            preserveScroll
                            preserveState
                            aria-label="Halaman berikutnya"
                        >
                            <span className="hidden sm:inline">Berikutnya</span>
                            <ChevronRight
                                aria-hidden="true"
                                className="size-4"
                            />
                        </Link>
                    </Button>
                ) : (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled
                        aria-label="Halaman berikutnya"
                    >
                        <span className="hidden sm:inline">Berikutnya</span>
                        <ChevronRight aria-hidden="true" className="size-4" />
                    </Button>
                )}
            </div>
        </nav>
    );
}
