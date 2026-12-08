import { parseAmountToMinor, type Transfer } from '@akari/domain';

const incomeFormatter = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: 'always',
} as unknown as Intl.NumberFormatOptions);

export function formatMemberIncomeInput(minor?: number | null): string {
  return minor ? incomeFormatter.format(minor / 100) : '';
}

export function parseMemberIncome(raw: string, currency: string): number | null {
  const value = raw.trim();
  return value ? parseAmountToMinor(value, currency) : null;
}

export function isInvalidMemberIncome(raw: string, minor: number | null): boolean {
  return Boolean(raw.trim()) && (minor === null || minor <= 0);
}

export function settledTransfersSorted(transfers: Transfer[]): Transfer[] {
  return [...transfers].sort((a, b) =>
    (b.settledAt ?? b.createdAt).localeCompare(a.settledAt ?? a.createdAt),
  );
}

/** Deja primero las transferencias que afectan a la persona que mira la pantalla. */
export function settlementForDisplay<T extends { fromMemberId: string; toMemberId: string }>(
  settlement: T[],
  memberId?: string | null,
): T[] {
  if (!memberId) return settlement;
  return [...settlement].sort((a, b) => {
    const aSelf = a.fromMemberId === memberId || a.toMemberId === memberId ? 0 : 1;
    const bSelf = b.fromMemberId === memberId || b.toMemberId === memberId ? 0 : 1;
    return aSelf - bSelf;
  });
}
