import { describe, expect, it } from 'vitest';
import { pagosHrefFor, pagosTabsOptions } from '@web/lib/pagos-tabs';

describe('pagos tabs helpers', () => {
  it('define las dos vistas de Pagos', () => {
    expect(pagosTabsOptions.map((option) => option.value)).toEqual([
      'programados',
      'planificacion',
    ]);
  });

  it('asigna la ruta de cada vista', () => {
    expect(pagosHrefFor('programados')).toBe('/pagos');
    expect(pagosHrefFor('planificacion')).toBe('/pagos/planificacion');
  });
});
