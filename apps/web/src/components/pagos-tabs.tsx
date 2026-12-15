'use client';

import { SlidingTabs } from '@akari/ui';
import { usePagosTabs } from '../hooks/screens/use-pagos-tabs';
import type { PagosView } from '../lib/pagos-tabs';

export type { PagosView };

/** Cambia entre el listado de pagos y el plan de caja sin salir de Pagos. */
export function PagosTabs({ active, className }: { active: PagosView; className?: string }) {
  const { options, select } = usePagosTabs(active);

  return (
    <SlidingTabs
      ariaLabel="Vista de pagos"
      options={options}
      value={active}
      onChange={select}
      className={className}
    />
  );
}
