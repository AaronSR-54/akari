import { describe, expect, it } from 'vitest';
import {
  isNavItemActive,
  navItems,
  resolveAccountsHref,
  resolveNavHref,
  routeTitles,
} from './nav';

const cuentas = navItems.find((item) => item.label === 'Cuentas')!;
const resumen = navItems.find((item) => item.label === 'Resumen')!;

describe('destinos de la navegación principal', () => {
  it('incluye Cuentas antes de Grupos con su sección', () => {
    expect(navItems.map((item) => item.label)).toEqual([
      'Resumen',
      'Movimientos',
      'Cuentas',
      'Grupos',
      'Pagos',
    ]);
    expect(cuentas).toMatchObject({ href: '/cuentas', icon: 'wallet', section: '/cuentas' });
  });
});

describe('resolveAccountsHref', () => {
  it('usa la primera cuenta activa en el orden recibido', () => {
    expect(
      resolveAccountsHref([
        { id: 'acc-vieja', archivedAt: '2026-01-01' },
        { id: 'acc-activa', archivedAt: null },
        { id: 'acc-nueva', archivedAt: null },
      ]),
    ).toBe('/cuentas/acc-activa');
  });

  it('cae al resumen sin cuentas activas o sin datos cargados', () => {
    expect(resolveAccountsHref([{ id: 'acc-vieja', archivedAt: '2026-01-01' }])).toBe('/');
    expect(resolveAccountsHref([])).toBe('/');
    expect(resolveAccountsHref(undefined)).toBe('/');
  });
});

describe('resolveNavHref', () => {
  it('sustituye el enlace de cuentas por el de la primera cuenta', () => {
    expect(resolveNavHref(cuentas, '/cuentas/acc-1')).toBe('/cuentas/acc-1');
  });

  it('cae al resumen cuando no hay ninguna cuenta', () => {
    expect(resolveNavHref(cuentas, '/')).toBe('/');
  });

  it('deja intactos los destinos sin sección dinámica', () => {
    expect(resolveNavHref(resumen, '/cuentas/acc-1')).toBe('/');
  });
});

describe('isNavItemActive', () => {
  it('marca Cuentas en el detalle y la edición de una cuenta', () => {
    expect(isNavItemActive('/cuentas/acc-1', cuentas)).toBe(true);
    expect(isNavItemActive('/cuentas/acc-1/editar', cuentas)).toBe(true);
    expect(isNavItemActive('/cuentas', cuentas)).toBe(true);
  });

  it('no marca Cuentas fuera de su sección', () => {
    expect(isNavItemActive('/', cuentas)).toBe(false);
    expect(isNavItemActive('/cuentas-ajenas', cuentas)).toBe(false);
  });

  it('mantiene el marcado exacto del resto de destinos', () => {
    expect(isNavItemActive('/', resumen)).toBe(true);
    expect(isNavItemActive('/movimientos', resumen)).toBe(false);
  });
});

describe('títulos de ruta', () => {
  it('registra el planificador sin añadirlo a la navegación principal', () => {
    expect(routeTitles['/planificador']).toBe('Planificador');
    expect(navItems.some((item) => item.href === '/planificador')).toBe(false);
  });
});
