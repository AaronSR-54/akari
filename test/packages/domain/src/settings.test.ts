import { describe, expect, it } from 'vitest';
import { autoRegisterPaymentsEnabled, defaultSettings } from '@domain/types.js';

describe('autoRegisterPaymentsEnabled', () => {
  it('activa el registro automático cuando el ajuste no existe', () => {
    expect(autoRegisterPaymentsEnabled(undefined)).toBe(true);
    expect(autoRegisterPaymentsEnabled(null)).toBe(true);
    expect(autoRegisterPaymentsEnabled({})).toBe(true);
  });

  it('respeta el valor guardado en los ajustes', () => {
    expect(autoRegisterPaymentsEnabled({ autoRegisterPayments: true })).toBe(true);
    expect(autoRegisterPaymentsEnabled({ autoRegisterPayments: false })).toBe(false);
  });

  it('incluye el valor activo en los ajustes por defecto', () => {
    expect(defaultSettings.autoRegisterPayments).toBe(true);
  });
});
