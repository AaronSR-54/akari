import type { Account } from '@akari/domain';
import type { IconName } from '@akari/ui';

export type NavItem = { href: string; label: string; icon: IconName; section?: string };

export const navItems: NavItem[] = [
  { href: '/', label: 'Resumen', icon: 'home' },
  { href: '/movimientos', label: 'Movimientos', icon: 'arrows' },
  { href: '/cuentas', label: 'Cuentas', icon: 'wallet', section: '/cuentas' },
  { href: '/grupos', label: 'Grupos', icon: 'users' },
  { href: '/pagos', label: 'Pagos', icon: 'clock' },
];

export function isActivePath(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Sustituye el enlace de un destino con sección dinámica (Cuentas) por el
 * resuelto en el shell; el resto de destinos conservan su href.
 */
export function resolveNavHref(item: NavItem, accountsHref: string): string {
  return item.section === '/cuentas' ? accountsHref : item.href;
}

/** Marca el destino activo por sección, para cubrir `/cuentas/{id}` y su edición. */
export function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (item.section) return pathname === item.section || pathname.startsWith(`${item.section}/`);
  return isActivePath(pathname, item.href);
}

/** Enlace del destino Cuentas: primera cuenta activa o el resumen si no hay ninguna. */
export function resolveAccountsHref(
  accounts: Pick<Account, 'id' | 'archivedAt'>[] | undefined,
): string {
  const first = accounts?.find((account) => !account.archivedAt);
  return first ? `/cuentas/${first.id}` : '/';
}

export const routeTitles: Record<string, string> = {
  '/': 'Resumen',
  '/movimientos': 'Movimientos',
  '/grupos': 'Grupos',
  '/pagos': 'Pagos',
  '/planificador': 'Planificador',
  '/ajustes': 'Ajustes',
  '/preguntas': 'Preguntas rápidas',
};
