export default function Heading({
    title,
    description,
    variant = 'default',
}: {
    title: string;
    description?: string;
    variant?: 'default' | 'small';
}) {
    return (
        <header
            className={variant === 'small' ? 'space-y-1' : 'mb-8 space-y-1.5'}
        >
            <h2
                className={
                    variant === 'small'
                        ? 'type-card-title'
                        : 'type-section-title'
                }
            >
                {title}
            </h2>
            {description && (
                <p className="max-w-[60ch] text-sm leading-relaxed text-muted-foreground">
                    {description}
                </p>
            )}
        </header>
    );
}
