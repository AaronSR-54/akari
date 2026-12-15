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
  '/pagos/planificacion': 'Pagos',
  '/ajustes': 'Ajustes',
};

export type BackTarget = {
  href: string;
  ariaLabel: string;
};

const movementDetail = /^\/movimientos\/([^/]+)$/;
const accountEdit = /^\/cuentas\/([^/]+)\/editar$/;
const accountDetail = /^\/cuentas\/([^/]+)$/;
const groupDetail = /^\/grupos\/([^/]+)$/;
const installmentDetail = /^\/cuotas\/([^/]+)$/;
const recurrenceDetail = /^\/recurrentes\/([^/]+)$/;

/**
 * Ruta padre conocida de una subpágina. La vuelta no depende del historial:
 * un enlace directo o una recarga siempre llevan a la sección a la que
 * pertenece la pantalla. Las páginas principales y las que ya tienen un
 * selector de vistas propio, como `/pagos/planificacion`, no devuelven nada.
 */
export function backTargetFor(pathname: string): BackTarget | null {
  if (movementDetail.test(pathname)) {
    return { href: '/movimientos', ariaLabel: 'Volver a Movimientos' };
  }
  if (accountEdit.test(pathname)) {
    return { href: pathname.replace(/\/editar$/, ''), ariaLabel: 'Volver a la cuenta' };
  }
  if (accountDetail.test(pathname)) {
    return { href: '/', ariaLabel: 'Volver al resumen' };
  }
  if (groupDetail.test(pathname)) {
    return { href: '/grupos', ariaLabel: 'Volver a Grupos' };
  }
  if (installmentDetail.test(pathname) || recurrenceDetail.test(pathname)) {
    return { href: '/pagos', ariaLabel: 'Volver a Pagos' };
  }
  return null;
}
