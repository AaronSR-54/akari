import { describe, expect, it } from 'vitest';
import { currencyOptions, frequencyOptions } from '@web/lib/options';

describe('opciones de formularios', () => {
  it('etiqueta las divisas con nombre y código', () => {
    expect(currencyOptions).toContainEqual({ value: 'EUR', label: 'Euro (EUR)' });
  });

  it('ofrece las frecuencias en orden', () => {
    expect(frequencyOptions.map((option) => option.value)).toEqual([
      'monthly',
      'weekly',
      'yearly',
    ]);
  });
});
