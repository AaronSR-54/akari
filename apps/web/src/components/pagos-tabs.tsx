'use client';

import { SlidingTabs, type SegmentedOption } from '@akari/ui';
import { useRouter } from 'next/navigation';

export type PagosView = 'programados' | 'planificacion';

const options: Array<SegmentedOption<PagosView>> = [
  { value: 'programados', label: 'Programados' },
  { value: 'planificacion', label: 'Planificación' },
];

/** Cambia entre el listado de pagos y el plan de caja sin salir de Pagos. */
export function PagosTabs({ active, className }: { active: PagosView; className?: string }) {
  const router = useRouter();

  return (
    <SlidingTabs
      ariaLabel="Vista de pagos"
      options={options}
      value={active}
      onChange={(value) =>
        router.push(value === 'planificacion' ? '/pagos/planificacion' : '/pagos')
      }
      className={className}
    />
  );
}
