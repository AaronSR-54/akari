import type {
  Group,
  GroupExpense,
  GroupShare,
  Member,
  Recurrence,
  RecurrenceRate,
  Transfer,
} from './types.js';
import { ValidationError } from './errors.js';

export type PercentageShare = { memberId: string; percentage: number };
export type IncomeShare = { memberId: string; incomeMinor: number };

function distributeShares(
  totalMinor: number,
  raw: Array<{ memberId: string; exact: number }>,
): GroupShare[] {
  const result = raw.map((entry) => ({
    memberId: entry.memberId,
    amountMinor: Math.floor(entry.exact),
  }));
  let remainder = totalMinor - result.reduce((sum, entry) => sum + entry.amountMinor, 0);
  const order = raw
    .map((entry, index) => ({ index, fraction: entry.exact - Math.floor(entry.exact) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (const entry of order) {
    if (remainder <= 0) break;
    result[entry.index]!.amountMinor += 1;
    remainder -= 1;
  }
  return result;
}

export function splitEqual(totalMinor: number, memberIds: string[]): GroupShare[] {
  if (memberIds.length === 0) throw new ValidationError('El gasto necesita al menos un participante');
  const base = Math.floor(totalMinor / memberIds.length);
  let remainder = totalMinor - base * memberIds.length;
  return memberIds.map((memberId) => {
    const extra = remainder > 0 ? 1 : 0;
    remainder -= extra;
    return { memberId, amountMinor: base + extra };
  });
}

export function splitByPercentage(totalMinor: number, shares: PercentageShare[]): GroupShare[] {
  const totalPercentage = shares.reduce((sum, share) => sum + share.percentage, 0);
  if (Math.abs(totalPercentage - 100) > 0.001) {
    throw new ValidationError('Los porcentajes deben sumar 100 %');
  }

  return distributeShares(
    totalMinor,
    shares.map((share) => ({
      memberId: share.memberId,
      exact: (totalMinor * share.percentage) / 100,
    })),
  );
}

export function splitByIncome(totalMinor: number, shares: IncomeShare[]): GroupShare[] {
  if (shares.length === 0) throw new ValidationError('El gasto necesita al menos un participante');
  const totalIncome = shares.reduce((sum, share) => sum + Math.max(0, share.incomeMinor), 0);
  if (totalIncome <= 0) {
    throw new ValidationError(
      'Indica el ingreso mensual de los participantes para repartir según ingresos',
    );
  }

  return distributeShares(
    totalMinor,
    shares.map((share) => ({
      memberId: share.memberId,
      exact: (totalMinor * Math.max(0, share.incomeMinor)) / totalIncome,
    })),
  );
}

export function splitByFixed(totalMinor: number, amounts: GroupShare[]): GroupShare[] {
  const sum = amounts.reduce((total, share) => total + share.amountMinor, 0);
  if (sum !== totalMinor) {
    throw new ValidationError(
      `Las cantidades suman ${sum} y el gasto es ${totalMinor}; revisa el reparto`,
    );
  }
  return amounts.map((share) => ({ ...share }));
}

export function incomeRecurrencesForAccount(
  recurrences: Recurrence[],
  accountId: string,
  currency: string,
): Recurrence[] {
  return recurrences.filter(
    (recurrence) =>
      recurrence.accountId === accountId &&
      recurrence.type === 'income' &&
      recurrence.currency === currency,
  );
}

export function recurrenceRateForMonth(
  recurrence: Recurrence,
  month: string,
): RecurrenceRate | null {
  if (recurrence.endDate && recurrence.endDate.slice(0, 7) < month) return null;
  const history = recurrence.rateHistory;
  if (!history || history.length === 0) {
    return {
      effectiveMonth: '',
      amountMinor: recurrence.amountMinor,
      frequency: recurrence.frequency,
    };
  }
  let chosen: RecurrenceRate | null = null;
  for (const rate of history) {
    if (rate.effectiveMonth <= month && (!chosen || rate.effectiveMonth > chosen.effectiveMonth)) {
      chosen = rate;
    }
  }
  return chosen;
}

export function monthlyIncomeOfRecurrence(recurrence: Recurrence, month: string): number {
  const rate = recurrenceRateForMonth(recurrence, month);
  if (!rate) return 0;
  const monthly =
    rate.frequency === 'weekly'
      ? (rate.amountMinor * 52) / 12
      : rate.frequency === 'yearly'
        ? rate.amountMinor / 12
        : rate.amountMinor;
  return Math.round(monthly);
}

export function monthlyIncomeFromRecurrences(
  recurrences: Recurrence[],
  accountId: string,
  currency: string,
  month: string,
  recurrenceIds?: string[],
): number {
  const candidates = incomeRecurrencesForAccount(recurrences, accountId, currency);
  if (recurrenceIds === undefined) {
    let best = 0;
    for (const recurrence of candidates) {
      best = Math.max(best, monthlyIncomeOfRecurrence(recurrence, month));
    }
    return best;
  }
  const selected = new Set(recurrenceIds);
  let total = 0;
  for (const recurrence of candidates) {
    if (!selected.has(recurrence.id)) continue;
    total += monthlyIncomeOfRecurrence(recurrence, month);
  }
  return total;
}

export function effectiveIncomeRecurrenceIds(
  member: Member,
  recurrences: Recurrence[],
  currency: string,
  month: string,
): string[] {
  if (!member.accountId) return [];
  if (member.incomeRecurrenceIds !== undefined) return [...member.incomeRecurrenceIds];
  let bestId: string | null = null;
  let best = 0;
  for (const recurrence of incomeRecurrencesForAccount(recurrences, member.accountId, currency)) {
    const monthly = monthlyIncomeOfRecurrence(recurrence, month);
    if (monthly > best) {
      best = monthly;
      bestId = recurrence.id;
    }
  }
  return bestId ? [bestId] : [];
}

export function memberIncomeMinor(
  member: Member,
  recurrences: Recurrence[],
  currency: string,
  month: string,
): number {
  if (member.accountId && member.incomeMode !== 'manual') {
    return monthlyIncomeFromRecurrences(
      recurrences,
      member.accountId,
      currency,
      month,
      member.incomeMode === 'recurrences' ? member.incomeRecurrenceIds : undefined,
    );
  }
  return member.monthlyIncomeMinor ?? 0;
}

export function memberIncomesForMonth(
  group: Group,
  recurrences: Recurrence[],
  month: string,
): Record<string, number> {
  return Object.fromEntries(
    group.members.map((member) => [
      member.id,
      memberIncomeMinor(member, recurrences, group.currency, month),
    ]),
  );
}

export function convertMinor(amountMinor: number, rate: number): number {
  if (!Number.isFinite(rate) || rate <= 0) {
    throw new ValidationError('El tipo de cambio debe ser mayor que cero');
  }
  return Math.round(amountMinor * rate);
}

export function expenseShareTotal(expense: GroupExpense): number {
  return expense.shares.reduce((sum, share) => sum + share.amountMinor, 0);
}

export function netBalances(
  group: Group,
  expenses: GroupExpense[],
  settledTransfers: Transfer[],
): Map<string, number> {
  const net = new Map<string, number>();
  for (const member of group.members) net.set(member.id, 0);

  for (const expense of expenses) {
    const payer = net.get(expense.payerMemberId);
    if (payer === undefined) continue;
    net.set(expense.payerMemberId, payer + expense.amountMinor);
    for (const share of expense.shares) {
      const current = net.get(share.memberId);
      if (current === undefined) continue;
      net.set(share.memberId, current - share.amountMinor);
    }
  }

  for (const transfer of settledTransfers) {
    if (transfer.status !== 'settled') continue;
    const from = net.get(transfer.fromMemberId);
    const to = net.get(transfer.toMemberId);
    if (from === undefined || to === undefined) continue;
    net.set(transfer.fromMemberId, from + transfer.amountMinor);
    net.set(transfer.toMemberId, to - transfer.amountMinor);
  }

  return net;
}

export type SettlementTransfer = {
  fromMemberId: string;
  toMemberId: string;
  amountMinor: number;
};

export function minimizeTransfers(net: Map<string, number>): SettlementTransfer[] {
  const debtors = [...net.entries()]
    .filter(([, amount]) => amount < 0)
    .map(([memberId, amount]) => ({ memberId, amount: -amount }))
    .sort((a, b) => b.amount - a.amount);
  const creditors = [...net.entries()]
    .filter(([, amount]) => amount > 0)
    .map(([memberId, amount]) => ({ memberId, amount }))
    .sort((a, b) => b.amount - a.amount);

  const transfers: SettlementTransfer[] = [];
  let debtorIndex = 0;
  let creditorIndex = 0;

  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex]!;
    const creditor = creditors[creditorIndex]!;
    const amount = Math.min(debtor.amount, creditor.amount);
    if (amount > 0) {
      transfers.push({
        fromMemberId: debtor.memberId,
        toMemberId: creditor.memberId,
        amountMinor: amount,
      });
    }
    debtor.amount -= amount;
    creditor.amount -= amount;
    if (debtor.amount === 0) debtorIndex += 1;
    if (creditor.amount === 0) creditorIndex += 1;
  }

  return transfers;
}

export function computeSettlement(
  group: Group,
  expenses: GroupExpense[],
  transfers: Transfer[],
): SettlementTransfer[] {
  return minimizeTransfers(netBalances(group, expenses, transfers));
}

export function totalPendingForGroup(
  group: Group,
  expenses: GroupExpense[],
  transfers: Transfer[],
): number {
  return computeSettlement(group, expenses, transfers)
    .reduce((sum, transfer) => sum + transfer.amountMinor, 0);
}

export function memberName(group: Group, memberId: string): string {
  return group.members.find((member) => member.id === memberId)?.name ?? 'Miembro';
}

/** Busca a la persona por el nombre visible del perfil, sin distinguir mayúsculas. */
export function findMemberByName(group: Group, name: string): Member | undefined {
  const target = name.trim().toLocaleLowerCase('es');
  if (!target) return undefined;
  return group.members.find(
    (member) => member.name.trim().toLocaleLowerCase('es') === target,
  );
}

/**
 * Persona del perfil local dentro del grupo. Prioriza el vínculo explícito y
 * cae al nombre para los grupos creados antes de existir esa marca.
 */
export function resolveCurrentMember(group: Group, name: string): Member | undefined {
  return group.members.find((member) => member.isSelf) ?? findMemberByName(group, name);
}

export type MemberSettlementPosition = {
  /** Lo que otras personas deben pagarte. */
  incomingMinor: number;
  /** Lo que debes pagar a otras personas. */
  outgoingMinor: number;
  /** Saldo a tu favor (positivo) o en contra (negativo). */
  netMinor: number;
};

/** Posición pendiente de una persona dentro de la liquidación mínima del grupo. */
export function memberSettlementPosition(
  settlement: SettlementTransfer[],
  memberId: string | null | undefined,
): MemberSettlementPosition {
  if (!memberId) return { incomingMinor: 0, outgoingMinor: 0, netMinor: 0 };
  let incomingMinor = 0;
  let outgoingMinor = 0;
  for (const transfer of settlement) {
    if (transfer.toMemberId === memberId) incomingMinor += transfer.amountMinor;
    if (transfer.fromMemberId === memberId) outgoingMinor += transfer.amountMinor;
  }
  return { incomingMinor, outgoingMinor, netMinor: incomingMinor - outgoingMinor };
}

export function roleAllowsRoleChange(member: Member | undefined): boolean {
  return member?.role === 'admin';
}

export function groupMemberBalances(
  group: Group,
  expenses: GroupExpense[],
  transfers: Transfer[],
): Map<string, number> {
  return netBalances(group, expenses, transfers);
}
