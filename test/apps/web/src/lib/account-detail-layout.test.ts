import { describe, expect, it } from 'vitest';
import {
  computeChartHeight,
  computeHeroTop,
  computeRightMask,
  computeRightPad,
} from '@web/lib/account-detail-layout';

describe('layout del detalle de cuenta', () => {
  it('fija el saldo sin subirlo por encima de su posición natural', () => {
    expect(computeHeroTop(500, 120)).toBe(380);
    expect(computeHeroTop(80, 120)).toBe(0);
  });

  it('ajusta la gráfica entre el mínimo y el máximo', () => {
    expect(computeChartHeight({ available: 600, balanceHeight: 100, detailsHeight: 200 })).toBe(284);
    expect(computeChartHeight({ available: 300, balanceHeight: 100, detailsHeight: 200 })).toBe(128);
    expect(computeChartHeight({ available: 900, balanceHeight: 100, detailsHeight: 200 })).toBe(356);
  });

  it('solo genera máscara cuando el contenido termina antes del borde del scroll', () => {
    expect(computeRightMask({ scrollBottom: 800, rightTop: 100, height: 700 })).toBeNull();
    expect(computeRightMask({ scrollBottom: 500, rightTop: 100, height: 700 })).toBe(
      'linear-gradient(to bottom, var(--color-overlay-scrim) 380px, transparent 400px)',
    );
    expect(computeRightMask({ scrollBottom: 90, rightTop: 100, height: 700 })).toBe(
      'linear-gradient(to bottom, var(--color-overlay-scrim) -20px, transparent 0px)',
    );
  });

  it('calcula el relleno que iguala la columna derecha con la izquierda', () => {
    expect(computeRightPad({ contentHeight: 300, leftBottom: 500, visibleHeight: 800 })).toBe(0);
    expect(computeRightPad({ contentHeight: 700, leftBottom: 500, visibleHeight: 800 })).toBe(300);
    expect(computeRightPad({ contentHeight: 700, leftBottom: 850, visibleHeight: 800 })).toBe(0);
  });
});
