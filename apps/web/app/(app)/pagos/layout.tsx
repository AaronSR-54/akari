import type { ReactNode } from 'react';
import { PagosLayout } from '../../../src/components/pagos-layout';

export default function PagosSectionLayout({ children }: { children: ReactNode }) {
  return <PagosLayout>{children}</PagosLayout>;
}
