import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageLoader } from '../../../../src/components/page-loader';
import { PlannerScreen } from '../../../../src/components/pages/planner';

export const metadata: Metadata = { title: 'Pagos' };

export default function PlanificacionPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <PlannerScreen />
    </Suspense>
  );
}
