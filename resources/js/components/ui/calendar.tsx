import { ChevronLeft, ChevronRight } from 'lucide-react';
import type * as React from 'react';
import { DayPicker } from 'react-day-picker';
import { id } from 'react-day-picker/locale';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

export function Calendar({
    className,
    classNames,
    showOutsideDays = true,
    ...props
}: CalendarProps) {
    return (
        <DayPicker
            locale={id}
            showOutsideDays={showOutsideDays}
            className={cn(
                'rounded-xl border border-border bg-card p-3',
                className,
            )}
            classNames={{
                months: 'relative flex flex-col gap-4 sm:flex-row',
                month: 'w-full space-y-4',
                month_caption:
                    'pointer-events-none relative flex h-9 items-center justify-center px-10',
                caption_label: 'text-sm font-semibold capitalize',
                nav: 'pointer-events-none absolute inset-x-0 top-0 z-20 flex h-9 items-center justify-between',
                button_previous: cn(
                    buttonVariants({ variant: 'outline', size: 'icon' }),
                    'pointer-events-auto size-8 bg-card p-0',
                ),
                button_next: cn(
                    buttonVariants({ variant: 'outline', size: 'icon' }),
                    'pointer-events-auto size-8 bg-card p-0',
                ),
                month_grid: 'w-full border-collapse',
                weekdays: 'grid grid-cols-7 gap-1',
                weekday:
                    'type-meta px-1 py-1.5 text-center font-medium text-muted-foreground',
                week: 'mt-1 grid grid-cols-7 gap-1',
                day: 'type-numeral relative p-0 text-center text-sm focus-within:relative focus-within:z-20',
                day_button: cn(
                    buttonVariants({ variant: 'ghost', size: 'icon' }),
                    'mx-auto size-9 w-full font-normal aria-selected:opacity-100',
                ),
                selected:
                    '[&>button]:bg-primary [&>button]:font-semibold [&>button]:text-primary-foreground [&>button]:hover:bg-primary [&>button]:hover:text-primary-foreground',
                today: '[&>button]:border [&>button]:border-primary/45 [&>button]:font-semibold',
                outside: 'text-muted-foreground/50 opacity-60',
                disabled:
                    'pointer-events-none text-muted-foreground/40 line-through opacity-45',
                hidden: 'invisible',
                ...classNames,
            }}
            components={{
                Chevron: ({ orientation, ...chevronProps }) =>
                    orientation === 'left' ? (
                        <ChevronLeft className="size-4" {...chevronProps} />
                    ) : (
                        <ChevronRight className="size-4" {...chevronProps} />
                    ),
            }}
            {...props}
        />
    );
}
