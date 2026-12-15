import { describe, expect, it } from 'vitest';
import { viewportSyncValues } from '@web/lib/viewport-sync';

describe('viewportSyncValues', () => {
  it('calcula el hueco del teclado y lo marca abierto por encima del umbral', () => {
    expect(
      viewportSyncValues({ height: 500.4, innerHeight: 800, offsetTop: 12.6 }),
    ).toEqual({
      height: 500,
      offsetTop: 13,
      keyboardInset: 287,
      keyboardOpen: true,
    });
  });

  it('deja el hueco a cero cuando no hay teclado', () => {
    expect(viewportSyncValues({ height: 800, innerHeight: 800, offsetTop: 0 })).toEqual({
      height: 800,
      offsetTop: 0,
      keyboardInset: 0,
      keyboardOpen: false,
    });
  });

  it('normaliza offsets negativos y alturas mayores que la ventana', () => {
    expect(viewportSyncValues({ height: 900, innerHeight: 800, offsetTop: -20 })).toEqual({
      height: 900,
      offsetTop: 0,
      keyboardInset: 0,
      keyboardOpen: false,
    });
  });
});
