import useEmblaCarousel from 'embla-carousel-react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { CakeCard, type CakeCardItem } from '@/components/cake-card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Props = {
    cakes: CakeCardItem[];
};

export function CakeCarousel({ cakes }: Props) {
    const [emblaRef, emblaApi] = useEmblaCarousel({
        align: 'start',
        containScroll: 'trimSnaps',
    });
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [canScrollPrev, setCanScrollPrev] = useState(false);
    const [canScrollNext, setCanScrollNext] = useState(false);

    const syncControls = useCallback(() => {
        if (!emblaApi) {
            return;
        }

        setSelectedIndex(emblaApi.selectedScrollSnap());
        setCanScrollPrev(emblaApi.canScrollPrev());
        setCanScrollNext(emblaApi.canScrollNext());
    }, [emblaApi]);

    useEffect(() => {
        if (!emblaApi) {
            return;
        }

        syncControls();
        emblaApi.on('select', syncControls);
        emblaApi.on('reInit', syncControls);

        return () => {
            emblaApi.off('select', syncControls);
            emblaApi.off('reInit', syncControls);
        };
    }, [emblaApi, syncControls]);

    return (
        <div className="space-y-4">
            <div ref={emblaRef} className="overflow-hidden">
                <div className="-ml-4 flex" suppressHydrationWarning>
                    {cakes.map((cake) => (
                        <div
                            key={cake.id}
                            className="min-w-0 flex-[0_0_85%] pl-4 sm:flex-[0_0_52%]"
                        >
                            <CakeCard cake={cake} />
                        </div>
                    ))}
                </div>
            </div>

            {cakes.length > 1 && (
                <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-1.5">
                        {cakes.map((cake, index) => (
                            <button
                                key={cake.id}
                                type="button"
                                aria-label={`Lihat kue ${index + 1}`}
                                aria-current={
                                    selectedIndex === index ? 'true' : undefined
                                }
                                onClick={() => emblaApi?.scrollTo(index)}
                                className={cn(
                                    'h-2 rounded-full transition-all',
                                    selectedIndex === index
                                        ? 'w-5 bg-primary'
                                        : 'w-2 bg-border',
                                )}
                            />
                        ))}
                    </div>

                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="size-8"
                            disabled={!canScrollPrev}
                            onClick={() => emblaApi?.scrollPrev()}
                            aria-label="Kue sebelumnya"
                        >
                            <ChevronLeft
                                aria-hidden="true"
                                className="size-4"
                            />
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="size-8"
                            disabled={!canScrollNext}
                            onClick={() => emblaApi?.scrollNext()}
                            aria-label="Kue berikutnya"
                        >
                            <ChevronRight
                                aria-hidden="true"
                                className="size-4"
                            />
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}
