'use client';

import { useParams } from 'next/navigation';
import { RecurrenceDetailScreen } from '../../../../src/components/pages/recurrence-detail';

export default function RecurrencePage() {
  const params = useParams<{ id: string }>();
  return <RecurrenceDetailScreen recurrenceId={params.id} />;
}
