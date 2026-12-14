import { addMonths, endOfMonth, format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  addFrequency,
  frequencyLabel,
  installmentAmounts,
  installmentDueDate,
  installmentProgress,
  nextInstallment,
  type Account,
  type BankId,
  type Frequency,
  type InstallmentPlan,
  type Recurrence,
} from '@akari/domain';
import { parseDateOnly } from './format';

/** Meses de proyección de las recurrencias en la lista. */
export const RECURRENCE_HORIZON_MONTHS = 12;
export const MAX_OCCURRENCES = 400;

export type PaymentsFilter = 'all' | 'recurrences' | 'installments';
export type PaymentStatus = 'pending' | 'overdue' | 'paused' | 'completed' | 'finished';

export type PaymentEntry = {
  /** Identificador único de la fila: la entidad o una de sus ocurrencias. */
  occurrence: string;
  id: string;
  kind: 'recurrence' | 'installment';
  concept: string;
  category: string;
  accountName: string;
  /** Banco de la cuenta de origen, para el distintivo de la fila. */
  accountBankId?: BankId | null;
  amountMinor: number;
  currency: string;
  date: string;
  status: PaymentStatus;
  meta: string;
  /** Frecuencia cuando la entrada es una recurrencia. */
  frequency?: Frequency;
  /** Número y total de cuota cuando la entrada es una ocurrencia de un plan. */
  installmentNumber?: number;
  installmentTotal?: number;
  income: boolean;
};

export type CurrencyTotal = { currency: string; minor: number };

export type PaymentMonthGroup = {
  key: string;
  label: string;
  entries: PaymentEntry[];
  totals: CurrencyTotal[];
};

export type PaymentStatusGroups = {
  paused: PaymentEntry[];
  completed: PaymentEntry[];
  finished: PaymentEntry[];
};

export type PaymentEntryInput = {
  recurrences: Recurrence[];
  plans: InstallmentPlan[];
  accountNames: ReadonlyMap<string, string>;
  accountBanks: ReadonlyMap<string, BankId | null>;
  today: string;
};

export function selectActiveAccounts(accounts: Account[]): Account[] {
  return accounts.filter((account) => !account.archivedAt);
}

export function activeAccountIds(accounts: Account[]): Set<string> {
  return new Set(selectActiveAccounts(accounts).map((account) => account.id));
}

export function buildAccountNames(accounts: Account[]): Map<string, string> {
  return new Map(accounts.map((account) => [account.id, account.name]));
}

export function buildAccountBanks(accounts: Account[]): Map<string, BankId | null> {
  return new Map(accounts.map((account) => [account.id, account.bankId ?? null]));
}

export function selectVisibleRecurrences(
  recurrences: Recurrence[],
  activeIds: ReadonlySet<string>,
): Recurrence[] {
  return recurrences
    .filter((recurrence) => activeIds.has(recurrence.accountId))
    .sort((a, b) => {
      if (Boolean(a.paused) !== Boolean(b.paused)) return a.paused ? 1 : -1;
      return a.nextDate.localeCompare(b.nextDate);
    });
}

export function selectVisiblePlans(
  plans: InstallmentPlan[],
  activeIds: ReadonlySet<string>,
): InstallmentPlan[] {
  return plans
    .filter((plan) => activeIds.has(plan.accountId))
    .sort((a, b) => {
      const nextA = nextInstallment(a)?.dueDate ?? '9999-12-31';
      const nextB = nextInstallment(b)?.dueDate ?? '9999-12-31';
      return nextA.localeCompare(nextB);
    });
}

export function buildPaymentEntries({
  recurrences,
  plans,
  accountNames,
  accountBanks,
  today,
}: PaymentEntryInput): PaymentEntry[] {
  const accountName = (id: string) => accountNames.get(id) ?? '—';
  const accountBank = (id: string) => accountBanks.get(id) ?? null;

  const recurrenceEntries: PaymentEntry[] = recurrences.map((recurrence) => ({
    occurrence: recurrence.id,
    id: recurrence.id,
    kind: 'recurrence',
    concept: recurrence.concept,
    category: recurrence.category,
    accountName: accountName(recurrence.accountId),
    accountBankId: accountBank(recurrence.accountId),
    amountMinor: recurrence.amountMinor,
    currency: recurrence.currency,
    date: recurrence.nextDate,
    status: recurrence.paused ? 'paused' : recurrence.nextDate < today ? 'overdue' : 'pending',
    meta: `${frequencyLabel(recurrence.frequency)} · ${accountName(recurrence.accountId)}`,
    frequency: recurrence.frequency,
    income: recurrence.type === 'income',
  }));

  const planEntries: PaymentEntry[] = plans.map((plan) => {
    const next = nextInstallment(plan);
    const progress = installmentProgress(plan);
    return {
      occurrence: plan.id,
      id: plan.id,
      kind: 'installment',
      concept: plan.concept,
      category: plan.category ?? 'Otros',
      accountName: accountName(plan.accountId),
      accountBankId: accountBank(plan.accountId),
      amountMinor: next?.amountMinor ?? 0,
      currency: plan.currency,
      date: next?.dueDate ?? plan.firstDueDate,
      status: plan.finishedAt
        ? 'finished'
        : !next
          ? 'completed'
          : next.dueDate < today
            ? 'overdue'
            : 'pending',
      meta: plan.finishedAt
        ? `${progress.paid} de ${progress.total} cuotas · ${accountName(plan.accountId)}`
        : next
          ? `Cuota ${next.number} de ${plan.installments} · ${accountName(plan.accountId)}`
          : `${progress.total} cuotas registradas · ${accountName(plan.accountId)}`,
      installmentNumber: next?.number ?? progress.total,
      installmentTotal: progress.total,
      income: false,
    };
  });

  return [...recurrenceEntries, ...planEntries];
}

export function filterPaymentEntries(
  entries: PaymentEntry[],
  filter: PaymentsFilter,
  query = '',
): PaymentEntry[] {
  const normalized = query.trim().toLowerCase();
  return entries.filter((entry) => {
    if (filter === 'recurrences' && entry.kind !== 'recurrence') return false;
    if (filter === 'installments' && entry.kind !== 'installment') return false;
    if (normalized && !entry.concept.toLowerCase().includes(normalized)) return false;
    return true;
  });
}

/**
 * Cada cobro aparece en el mes en el que se paga: las cuotas de un plan se
 * repiten mes a mes y las recurrencias se proyectan doce meses completos.
 */
export function buildPaymentSchedule({
  recurrences,
  plans,
  accountNames,
  accountBanks,
  today,
  filter,
}: PaymentEntryInput & { filter: PaymentsFilter }): PaymentEntry[] {
  const list: PaymentEntry[] = [];
  const horizon = format(
    endOfMonth(addMonths(parseDateOnly(today), RECURRENCE_HORIZON_MONTHS)),
    'yyyy-MM-dd',
  );

  if (filter !== 'installments') {
    for (const recurrence of recurrences) {
      if (recurrence.paused) continue;
      const accountName = accountNames.get(recurrence.accountId) ?? '—';
      const accountBankId = accountBanks.get(recurrence.accountId) ?? null;
      const meta = `${frequencyLabel(recurrence.frequency)} · ${accountName}`;
      let cursor = recurrence.nextDate;
      for (let index = 0; index < MAX_OCCURRENCES && cursor <= horizon; index += 1) {
        if (recurrence.endDate && cursor > recurrence.endDate) break;
        list.push({
          occurrence: `${recurrence.id}-${cursor}`,
          id: recurrence.id,
          kind: 'recurrence',
          concept: recurrence.concept,
          category: recurrence.category,
          accountName,
          accountBankId,
          amountMinor: recurrence.amountMinor,
          currency: recurrence.currency,
          date: cursor,
          status: cursor < today ? 'overdue' : 'pending',
          meta,
          frequency: recurrence.frequency,
          income: recurrence.type === 'income',
        });
        cursor = addFrequency(cursor, recurrence.frequency);
      }
    }
  }

  if (filter !== 'recurrences') {
    for (const plan of plans) {
      if (plan.finishedAt) continue;
      const accountName = accountNames.get(plan.accountId) ?? '—';
      const accountBankId = accountBanks.get(plan.accountId) ?? null;
      const amounts = installmentAmounts(plan);
      amounts.forEach((amount, position) => {
        if (position < plan.paidInstallments) return;
        const date = installmentDueDate(plan, position);
        if (date > horizon) return;
        list.push({
          occurrence: `${plan.id}-${position + 1}`,
          id: plan.id,
          kind: 'installment',
          concept: plan.concept,
          category: plan.category ?? 'Otros',
          accountName,
          accountBankId,
          amountMinor: amount,
          currency: plan.currency,
          date,
          status: date < today ? 'overdue' : 'pending',
          meta: `Cuota ${position + 1} de ${plan.installments} · ${accountName}`,
          installmentNumber: position + 1,
          installmentTotal: plan.installments,
          income: false,
        });
      });
    }
  }

  return list;
}

export function paymentGroupLabel(date: string): string {
  const label = format(parseDateOnly(date), "MMMM 'de' yyyy", { locale: es });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function groupPaymentsByMonth(entries: PaymentEntry[]): PaymentMonthGroup[] {
  const map = new Map<string, PaymentEntry[]>();
  for (const entry of entries) {
    const key = entry.date.slice(0, 7);
    const group = map.get(key);
    if (group) group.push(entry);
    else map.set(key, [entry]);
  }

  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, items]) => {
      const sorted = [...items].sort(
        (a, b) => a.date.localeCompare(b.date) || a.concept.localeCompare(b.concept),
      );
      const totals = new Map<string, number>();
      for (const item of sorted) {
        if (item.income) continue;
        totals.set(item.currency, (totals.get(item.currency) ?? 0) + item.amountMinor);
      }
      return {
        key,
        label: paymentGroupLabel(sorted[0]?.date ?? `${key}-01`),
        entries: sorted,
        totals: [...totals.entries()].map(([currency, minor]) => ({ currency, minor })),
      };
    });
}

export function monthlyEquivalent(amountMinor: number, frequency: Recurrence['frequency']): number {
  if (frequency === 'weekly') return Math.round((amountMinor * 52) / 12);
  if (frequency === 'yearly') return Math.round(amountMinor / 12);
  return amountMinor;
}

export function calculateMonthlyCommitment(
  entries: PaymentEntry[],
  recurrences: Recurrence[],
): CurrencyTotal[] {
  const byId = new Map(recurrences.map((recurrence) => [recurrence.id, recurrence]));
  const monthly = new Map<string, number>();

  for (const entry of entries) {
    if (entry.status === 'paused' || entry.status === 'completed' || entry.status === 'finished') {
      continue;
    }
    if (entry.income) continue;
    const amount =
      entry.kind === 'recurrence'
        ? monthlyEquivalent(entry.amountMinor, byId.get(entry.id)?.frequency ?? 'monthly')
        : entry.amountMinor;
    monthly.set(entry.currency, (monthly.get(entry.currency) ?? 0) + amount);
  }

  return [...monthly.entries()].map(([currency, minor]) => ({ currency, minor }));
}

export function splitPaymentStatuses(entries: PaymentEntry[]): PaymentStatusGroups {
  return {
    paused: entries.filter((entry) => entry.status === 'paused'),
    completed: entries.filter((entry) => entry.status === 'completed'),
    finished: entries.filter((entry) => entry.status === 'finished'),
  };
}
