'use client';

import Link from 'next/link';
import { IconChevronLeft, cn } from '@akari/ui';
import type { BackTarget } from '../../lib/nav';

/**
 * Vuelta de una subpágina: 44 px, sin fondo ni borde en reposo y con el mismo
 * chevron que el resto de la app. Al desplazar la página se recoge en una
 * burbuja con el mismo tratamiento que la píldora de acciones del móvil. Es un
 * enlace, no un botón, para que un enlace directo o una recarga vuelvan a la
 * ruta padre conocida sin depender del historial.
 */
export function BackLink({ target, bubbled = false }: { target: BackTarget; bubbled?: boolean }) {
  return (
    <Link
      href={target.href}
      aria-label={target.ariaLabel}
      data-back-link
      data-back-link-bubbled={bubbled ? 'true' : undefined}
      className={cn(
        'inline-flex h-12 w-12 shrink-0 -ml-2.5 items-center justify-center rounded-full text-text-secondary transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface-canvas',
        bubbled
          ? 'bg-surface-raised/90 elevation-2 backdrop-blur-sm hover:bg-surface-raised hover:text-text-primary'
          : 'hover:bg-surface-sunken hover:text-text-primary',
      )}
    >
      <IconChevronLeft size={24} />
    </Link>
  );
}
