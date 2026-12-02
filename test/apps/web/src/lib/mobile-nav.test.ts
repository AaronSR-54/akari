import { describe, expect, it } from 'vitest';
import { mobileNavGeometry } from '@web/lib/mobile-nav';

describe('geometría de la barra móvil', () => {
  it('coloca la píldora en cada destino', () => {
    const first = mobileNavGeometry(0, false);
    expect(first.left).toBe('0.5rem');
    expect(first.indicatorLeft).toBe('0.5rem');
    expect(first.width).toBe('calc((100% - 5.5rem) / 3)');
    expect(first.hidden).toBe(false);

    expect(mobileNavGeometry(1, false).left).toBe('calc(0.5rem + (100% - 5.5rem) / 6)');
    expect(mobileNavGeometry(2, false).left).toBe(
      'calc(0.5rem + (100% - 5.5rem) / 2 + 4.5rem)',
    );
    expect(mobileNavGeometry(3, false).left).toBe(
      'calc(calc(0.5rem + (100% - 5.5rem) / 2 + 4.5rem) + (100% - 5.5rem) / 6)',
    );
  });

  it('oculta la píldora sin destino activo o al añadir un movimiento', () => {
    const none = mobileNavGeometry(-1, false);
    expect(none.hidden).toBe(true);
    expect(none.indicatorLeft).toBe('0.5rem');
    expect(none.indicatorWidth).toBe('calc((100% - 5.5rem) / 3)');

    expect(mobileNavGeometry(0, true).hidden).toBe(true);
  });
});
