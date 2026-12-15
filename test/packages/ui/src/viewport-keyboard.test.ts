import { describe, expect, it } from 'vitest';
import { KEYBOARD_MIN_INSET, viewportKeyboardMetrics } from '@ui/viewport-keyboard';

describe('viewportKeyboardMetrics', () => {
  it('marca el teclado abierto cuando la ventana visible se reduce por encima del umbral', () => {
    expect(
      viewportKeyboardMetrics({
        height: 500.4,
        innerHeight: 800,
        offsetTop: 12.6,
      }),
    ).toEqual({ open: true, height: 500, offsetTop: 13 });
  });

  it('deja el teclado cerrado cuando la diferencia no supera el umbral', () => {
    expect(
      viewportKeyboardMetrics({
        height: 800 - KEYBOARD_MIN_INSET,
        innerHeight: 800,
        offsetTop: 0,
      }),
    ).toEqual({ open: false, height: 0, offsetTop: 0 });
  });

  it('normaliza offsets negativos a cero', () => {
    expect(
      viewportKeyboardMetrics({
        height: 400,
        innerHeight: 800,
        offsetTop: -30,
      }),
    ).toEqual({ open: true, height: 400, offsetTop: 0 });
  });
});
