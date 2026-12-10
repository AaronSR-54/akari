'use client';

import Link from 'next/link';
import { IconChevronLeft } from '@akari/ui';
import type { BackTarget } from '../nav';

/**
 * Vuelta plana de una subpágina: 44 px, sin fondo ni borde en reposo y con el
 * mismo chevron que el resto de la app. Es un enlace, no un botón, para que un
 * enlace directo o una recarga vuelvan a la ruta padre conocida sin depender
 * del historial.
 */
export function BackLink({ target }: { target: BackTarget }) {
  return (
    <Link
      href={target.href}
      aria-label={target.ariaLabel}
      data-back-link
      className="inline-flex h-11 w-11 shrink-0 -ml-2.5 items-center justify-center rounded-full text-text-secondary transition-colors duration-fast hover:bg-surface-sunken hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface-canvas"
    >
      <IconChevronLeft size={24} />
    </Link>
  );
}
