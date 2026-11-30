import type { Metadata } from 'next';
import { PaymentsScreen } from '../../../src/components/pages/payments';

export const metadata: Metadata = { title: 'Pagos' };

export default function PaymentsPage() {
  return <PaymentsScreen />;
}
