import type { ReactNode } from 'react';
import { cn } from '@akari/ui';

/** Fila plana de un bloque de detalle: etiqueta a la izquierda y valor a la derecha. */
export function DetailRow({
  label,
  value,
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  className?: string;
}) {
  return (
    <div
      data-detail-row
      className={cn(
        'flex items-baseline justify-between gap-4 border-b border-border-subtle py-2.5 last:border-b-0',
        className,
      )}
    >
      <span className="min-w-0 text-ui-11 text-text-secondary">{label}</span>
      <span className="min-w-0 text-right text-ui-12-strong text-text-primary">{value}</span>
    </div>
  );
}
