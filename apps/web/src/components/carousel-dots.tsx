'use client';

import { cn } from '@akari/ui';

export function CarouselDots({
  count,
  index,
  onSelect,
  label,
  className,
}: {
  count: number;
  index: number;
  onSelect: (index: number) => void;
  label: string;
  className?: string;
}) {
  if (count <= 1) return null;

  return (
    <div
      role="group"
      aria-label={label}
      className={cn('flex items-center justify-center gap-1.5', className)}
    >
      {Array.from({ length: count }, (_, dot) => (
        <button
          key={dot}
          type="button"
          aria-label={`Ir a ${dot + 1} de ${count}`}
          aria-current={dot === index ? 'true' : undefined}
          onClick={() => onSelect(dot)}
          className={cn(
            'h-1.5 rounded-full transition-all duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface-default',
            dot === index
              ? 'w-5 bg-text-primary'
              : 'w-1.5 bg-border-strong hover:bg-text-secondary',
          )}
        />
      ))}
    </div>
  );
}
