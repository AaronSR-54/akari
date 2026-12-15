import { describe, expect, it } from 'vitest';
import { currencyPresentation } from '@ui/currency';

describe('currencyPresentation', () => {
  it('pone el euro a la derecha en formato español', () => {
    expect(currencyPresentation('EUR')).toEqual({ symbol: '€', prefix: false });
  });

  it('pone el dólar a la izquierda en formato estadounidense', () => {
    expect(currencyPresentation('USD')).toEqual({ symbol: '$', prefix: true });
  });

  it('acepta el código en minúsculas y usa el locale de la divisa', () => {
    expect(currencyPresentation('gbp').prefix).toBe(true);
  });
});
