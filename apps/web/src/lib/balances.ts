import type { Money } from '@akari/domain';

/**
 * Los totales vacíos de una vista con datos cargados representan cero, no un
 * dato desconocido: la divisa principal da el formato y evita mostrar un guion.
 */
export function balanceOrZero(totals: Money[], currency: string): Money[] {
  return totals.length > 0 ? totals : [{ minor: 0, currency }];
}
