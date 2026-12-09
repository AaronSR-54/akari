'use client';

import type { ReactNode } from 'react';
import { PageTitle } from './page-title';
import { PageHeaderResponsive } from './page-header-responsive';
import { PagosTabs, type PagosView } from './pagos-tabs';

/** Cabecera compartida por las dos vistas de Pagos. */
export function PagosPageShell({
  active,
  children,
}: {
  active: PagosView;
  children: ReactNode;
}) {
  return (
    <div>
      <PageTitle title="Pagos" />
      <div className="flex flex-col">
        <div className="hidden md:block">
          <PageHeaderResponsive
            title="Pagos"
            titleAction={<PagosTabs active={active} />}
          />
        </div>
        <div className="mt-2 mb-1 flex items-center justify-between gap-3 md:hidden">
          <h1 className="text-ui-28-bold text-text-primary">Pagos</h1>
        </div>
        <div className="mb-4 md:hidden">
          <PagosTabs active={active} className="w-full" />
        </div>
        {children}
      </div>
    </div>
  );
}
