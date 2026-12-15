import type { SegmentedOption } from '@akari/ui';

export type PagosView = 'programados' | 'planificacion';

export const pagosTabsOptions: Array<SegmentedOption<PagosView>> = [
  { value: 'programados', label: 'Programados' },
  { value: 'planificacion', label: 'Planificación' },
];

export function pagosHrefFor(view: PagosView): string {
  return view === 'planificacion' ? '/pagos/planificacion' : '/pagos';
}
