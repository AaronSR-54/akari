'use client';

import { useParams } from 'next/navigation';
import { MovementDetailScreen } from '../../../../src/components/pages/movement-detail';

export default function MovementPage() {
  const params = useParams<{ id: string }>();
  return <MovementDetailScreen movementId={params.id} />;
}
