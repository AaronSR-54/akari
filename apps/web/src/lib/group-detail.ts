import {
  effectiveIncomeRecurrenceIds,
  incomeRecurrencesForAccount,
  memberIncomeMinor,
  monthlyIncomeOfRecurrence,
  parseAmountToMinor,
  type Frequency,
  type Group,
  type Member,
  type Recurrence,
  type Transfer,
} from '@akari/domain';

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

export type IncomeRecurrenceOption = {
  id: string;
  concept: string;
  frequency: Frequency;
  monthlyIncomeMinor: number;
};

export function incomeRecurrenceOptions(
  recurrences: Recurrence[],
  accountId: string | null | undefined,
  currency: string,
  month: string,
): IncomeRecurrenceOption[] {
  if (!accountId) return [];
  return incomeRecurrencesForAccount(recurrences, accountId, currency).map((recurrence) => ({
    id: recurrence.id,
    concept: recurrence.concept,
    frequency: recurrence.frequency,
    monthlyIncomeMinor: monthlyIncomeOfRecurrence(recurrence, month),
  }));
}

export function memberIncomeState(
  member: Member,
  recurrences: Recurrence[],
  currency: string,
  month: string,
): { mode: 'recurrences' | 'manual'; selectedRecurrenceIds: string[]; incomeMinor: number } {
  return {
    mode: member.accountId && member.incomeMode !== 'manual' ? 'recurrences' : 'manual',
    selectedRecurrenceIds: effectiveIncomeRecurrenceIds(member, recurrences, currency, month),
    incomeMinor: memberIncomeMinor(member, recurrences, currency, month),
  };
}

export type MemberIncomeDraft = {
  selectedRecurrenceIds: string[];
  manualIncome: string;
};

export function initialMemberIncomeDrafts(
  group: Group,
  recurrences: Recurrence[],
  month: string,
): Record<string, MemberIncomeDraft> {
  return Object.fromEntries(
    group.members.map((member) => {
      const state = memberIncomeState(member, recurrences, group.currency, month);
      return [
        member.id,
        {
          selectedRecurrenceIds: state.selectedRecurrenceIds,
          manualIncome:
            member.monthlyIncomeMinor != null
              ? formatMemberIncomeInput(member.monthlyIncomeMinor)
              : '',
        } satisfies MemberIncomeDraft,
      ];
    }),
  );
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
