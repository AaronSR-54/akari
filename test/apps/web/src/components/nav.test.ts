import { describe, expect, it } from 'vitest';
import { isNavItemActive, navItems } from '@web/components/nav';

const resumen = navItems.find((item) => item.label === 'Resumen')!;
const movimientos = navItems.find((item) => item.label === 'Movimientos')!;

describe('destinos de la navegación principal', () => {
  it('ofrece cuatro destinos sin Cuentas', () => {
    expect(navItems.map((item) => item.label)).toEqual([
      'Resumen',
      'Movimientos',
      'Grupos',
      'Pagos',
    ]);
    expect(navItems.map((item) => item.href)).toEqual([
      '/',
      '/movimientos',
      '/grupos',
      '/pagos',
    ]);
    expect(navItems.some((item) => item.label === 'Cuentas')).toBe(false);
  });
});

describe('isNavItemActive', () => {
  it('marca Resumen en el detalle y la edición de una cuenta', () => {
    expect(isNavItemActive('/cuentas/acc-1', resumen)).toBe(true);
    expect(isNavItemActive('/cuentas/acc-1/editar', resumen)).toBe(true);
    expect(isNavItemActive('/cuentas', resumen)).toBe(true);
  });

  it('no hereda la sección de cuentas fuera de ella', () => {
    expect(isNavItemActive('/cuentas-ajenas', resumen)).toBe(false);
    expect(isNavItemActive('/movimientos', resumen)).toBe(false);
  });

  it('mantiene el marcado exacto del resto de destinos', () => {
    expect(isNavItemActive('/', resumen)).toBe(true);
    expect(isNavItemActive('/movimientos', movimientos)).toBe(true);
    expect(isNavItemActive('/movimientos/nuevo', movimientos)).toBe(true);
    expect(isNavItemActive('/pagos', movimientos)).toBe(false);
  });

  it('no marca ningún destino en las rutas que no pertenecen a la navegación', () => {
    for (const item of navItems) {
      expect(isNavItemActive('/ajustes', item)).toBe(false);
      expect(isNavItemActive('/preguntas', item)).toBe(false);
    }
  });
});
