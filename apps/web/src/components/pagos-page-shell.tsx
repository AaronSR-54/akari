'use client';

import { cn } from '@akari/ui';
import type { ReactNode } from 'react';
import { useSettings } from '../hooks';
import { PageTitle } from './page-title';
import { PageHeaderResponsive } from './page-header-responsive';
import { PagosTabs, type PagosView } from './pagos-tabs';

/**
 * Cabecera compartida por las dos vistas de Pagos. El selector de vistas vive
 * centrado en la cabecera de escritorio (a partir de `xl`, donde no choca con
 * la búsqueda) y bajo el título en móvil y en pantallas menores y en el shell
 * de cabecera.
 */
export function PagosPageShell({
  active,
  children,
}: {
  active: PagosView;
  children: ReactNode;
}) {
  const settings = useSettings();
  const headerShell = settings?.shellMode === 'header';

  return (
    <div>
      <PageTitle title="Pagos" />
      <div className="flex flex-col">
        <div className="hidden md:block">
          <PageHeaderResponsive
            title="Pagos"
            titleCenter={
              headerShell ? undefined : <PagosTabs active={active} className="w-80" />
            }
          />
        </div>
        <div className="mt-2 mb-1 md:hidden">
          <h1 className="text-ui-28-bold text-text-primary">Pagos</h1>
        </div>
        <div
          className={cn(
            'mb-4 mt-3 flex justify-center',
            headerShell ? undefined : 'xl:hidden',
          )}
        >
          <PagosTabs active={active} className="w-full max-w-xs sm:max-w-sm" />
        </div>
        {children}
      </div>
    </div>
  );
}
