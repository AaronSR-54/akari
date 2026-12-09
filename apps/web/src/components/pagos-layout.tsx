'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { PagosPageShell } from './pagos-page-shell';
import type { PagosView } from './pagos-tabs';

/**
 * Marco persistente de Pagos. Al cambiar de pestaña, la cabecera y el selector
 * no se remontan: la píldora se desliza y el contenido entra desde el lado de
 * la vista destino, como un arrastre, en lugar de una recarga de ruta.
 */
export function PagosLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const active: PagosView = pathname?.endsWith('/planificacion')
    ? 'planificacion'
    : 'programados';

  return (
    <PagosPageShell active={active}>
      <div
        key={pathname}
        data-pagos-view={active}
        className={
          active === 'planificacion'
            ? 'pagos-view-next overflow-x-clip'
            : 'pagos-view-prev overflow-x-clip'
        }
      >
        {children}
      </div>
    </PagosPageShell>
  );
}
