'use client';

import { SlidingTabs, type SegmentedOption } from '@akari/ui';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export type PagosView = 'programados' | 'planificacion';

const options: Array<SegmentedOption<PagosView>> = [
  { value: 'programados', label: 'Programados' },
  { value: 'planificacion', label: 'Planificación' },
];

const hrefFor = (view: PagosView) =>
  view === 'planificacion' ? '/pagos/planificacion' : '/pagos';

/** Cambia entre el listado de pagos y el plan de caja sin salir de Pagos. */
export function PagosTabs({ active, className }: { active: PagosView; className?: string }) {
  const router = useRouter();

  // Ambas vistas se precargan para que la píldora se deslice al instante.
  useEffect(() => {
    router.prefetch?.('/pagos');
    router.prefetch?.('/pagos/planificacion');
  }, [router]);

  return (
    <SlidingTabs
      ariaLabel="Vista de pagos"
      options={options}
      value={active}
      onChange={(value) => {
        if (value === active) return;
        router.push(hrefFor(value));
      }}
      className={className}
    />
  );
}
