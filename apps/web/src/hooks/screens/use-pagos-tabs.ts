'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { pagosHrefFor, pagosTabsOptions, type PagosView } from '../../lib/pagos-tabs';

/** Cambia entre el listado de pagos y el plan de caja sin salir de Pagos. */
export function usePagosTabs(active: PagosView) {
  const router = useRouter();

  // Ambas vistas se precargan para que la píldora se deslice al instante.
  useEffect(() => {
    router.prefetch?.('/pagos');
    router.prefetch?.('/pagos/planificacion');
  }, [router]);

  const select = (value: PagosView) => {
    if (value === active) return;
    router.push(pagosHrefFor(value));
  };

  return { options: pagosTabsOptions, select };
}
