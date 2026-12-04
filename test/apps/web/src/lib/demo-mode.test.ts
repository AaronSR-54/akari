import { describe, expect, it } from 'vitest';
import { resolveDemoMode } from '@web/lib/demo-mode';

describe('resolveDemoMode', () => {
  it('prefiere la elección guardada al valor del entorno', () => {
    expect(resolveDemoMode({ isDevelopment: true, envFlag: '1', stored: '0' })).toBe(false);
    expect(resolveDemoMode({ isDevelopment: true, envFlag: undefined, stored: '1' })).toBe(true);
  });

  it('usa el valor del entorno cuando no hay elección guardada', () => {
    expect(resolveDemoMode({ isDevelopment: true, envFlag: '1', stored: null })).toBe(true);
    expect(resolveDemoMode({ isDevelopment: true, envFlag: undefined, stored: null })).toBe(false);
  });

  it('--no-demo y producción ganan siempre', () => {
    expect(resolveDemoMode({ isDevelopment: true, envFlag: '0', stored: '1' })).toBe(false);
    expect(resolveDemoMode({ isDevelopment: false, envFlag: '1', stored: '1' })).toBe(false);
  });
});
