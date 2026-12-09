import { describe, expect, it } from 'vitest';
import { easeInOutSmooth, wheelDelta } from '@web/lib/carousel';

describe('carousel', () => {
  it('mantiene la curva suave acotada entre 0 y 1', () => {
    expect(easeInOutSmooth(0)).toBe(0);
    expect(easeInOutSmooth(0.5)).toBe(0.5);
    expect(easeInOutSmooth(1)).toBe(1);
    expect(easeInOutSmooth(0.25)).toBeCloseTo(0.15625);
  });

  it('normaliza el delta horizontal de rueda por píxeles, líneas y páginas', () => {
    expect(wheelDelta({ deltaMode: 0, deltaX: 12 })).toBe(12);
    expect(wheelDelta({ deltaMode: 1, deltaX: 3 })).toBe(48);
    expect(wheelDelta({ deltaMode: 2, deltaX: 1 })).toBe(400);
  });
});
