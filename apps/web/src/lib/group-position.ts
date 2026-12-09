import type { MemberSettlementPosition } from '@akari/domain';

export type GroupPositionKind = 'owed' | 'owes' | 'settled' | 'others' | 'unresolved';

export type GroupPositionView = {
  kind: GroupPositionKind;
  label: string;
  amountMinor: number;
  /** Contexto breve para la cifra protagonista del detalle. */
  detail?: string;
};

/**
 * Traduce la posición pendiente de la persona a una etiqueta y un importe.
 * Sin perfil reconocido dentro del grupo se cae al pendiente total.
 */
export function groupPositionView({
  position,
  pendingTotalMinor,
}: {
  position: MemberSettlementPosition | null;
  pendingTotalMinor: number;
}): GroupPositionView {
  if (!position) {
    return pendingTotalMinor > 0
      ? {
          kind: 'unresolved',
          label: 'Pendiente de liquidar',
          amountMinor: pendingTotalMinor,
          detail: 'Tu perfil no coincide con ningún miembro',
        }
      : { kind: 'settled', label: 'Saldado', amountMinor: 0 };
  }
  if (position.netMinor > 0) {
    return {
      kind: 'owed',
      label: 'Te deben',
      amountMinor: position.netMinor,
      detail: 'Liquidación pendiente a tu favor',
    };
  }
  if (position.netMinor < 0) {
    return {
      kind: 'owes',
      label: 'Debes',
      amountMinor: -position.netMinor,
      detail: 'Liquidación pendiente de pago',
    };
  }
  if (pendingTotalMinor > 0) {
    return {
      kind: 'others',
      label: 'Pendiente entre otros',
      amountMinor: pendingTotalMinor,
      detail: 'No tienes transferencias pendientes',
    };
  }
  return { kind: 'settled', label: 'Saldado', amountMinor: 0, detail: 'Sin transferencias pendientes' };
}

export const groupPositionDotClass: Record<GroupPositionKind, string> = {
  owed: 'bg-status-positive',
  owes: 'bg-status-warning',
  settled: 'bg-status-positive',
  others: 'bg-status-info',
  unresolved: 'bg-status-warning',
};
