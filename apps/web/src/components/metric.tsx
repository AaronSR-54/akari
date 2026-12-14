import type { ReactNode } from 'react';

/** Cifra destacada de un detalle: etiqueta pequeña y valor numérico grande. */
export function Metric({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-xl bg-surface-sunken p-3">
      <span className="text-ui-10 text-text-secondary">{label}</span>
      <span className="truncate font-tabular text-ui-20-bold text-text-primary">{value}</span>
    </div>
  );
}
