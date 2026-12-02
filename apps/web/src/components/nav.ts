import type { IconName } from '@akari/ui';

export type NavItem = {
  href: string;
  label: string;
  icon: IconName;
  /** Rutas que marcan este destino como activo aunque no cuelguen de su href. */
  sections?: string[];
};

export const navItems: NavItem[] = [
  { href: '/', label: 'Resumen', icon: 'home', sections: ['/cuentas'] },
  { href: '/movimientos', label: 'Movimientos', icon: 'arrows' },
  { href: '/grupos', label: 'Grupos', icon: 'users' },
  { href: '/pagos', label: 'Pagos', icon: 'clock' },
];

export function isActivePath(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Marca el destino activo: por su propio href o por una ruta heredada, como
 * `/cuentas/{id}` y su edición bajo Resumen.
 */
export function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (item.sections?.some((section) => isActivePath(pathname, section))) return true;
  return isActivePath(pathname, item.href);
}

export const routeTitles: Record<string, string> = {
  '/': 'Resumen',
  '/movimientos': 'Movimientos',
  '/grupos': 'Grupos',
  '/pagos': 'Pagos',
  '/ajustes': 'Ajustes',
  '/preguntas': 'Preguntas rápidas',
};
