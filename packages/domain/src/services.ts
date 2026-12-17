import {
  endOfMonth,
  format,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
  startOfYear,
  subMonths,
} from 'date-fns';
import {
  accountBalanceAdjustments,
  aggregateBalances,
  calculateAccountBalance,
  currentMonthMovements,
  dailyTotals,
  monthExpenseEstimate,
  projectMonthEnd,
  upcomingPayments,
} from './accounts.js';
import { isBankId, normalizeBankId } from './banks.js';
import { cleanBankConcept } from './category-inference.js';
import { isContactCode, normalizeContactCode } from './contacts.js';
import type { CsvImportSummary, CsvNormalizedRow } from './csv.js';
import { movementDuplicateKey } from './csv.js';
import { NotFoundError, ValidationError } from './errors.js';
import {
  addFrequency,
  businessDateKey,
  businessMonthKey,
  countInstallmentsBefore,
  firstOccurrenceOnOrAfter,
  installmentAmounts,
  installmentDueDate,
  installmentDueDateFor,
  installmentStatus,
  nextInstallment,
  nextOccurrenceAfter,
  resolveInstallmentPlanInput,
} from './recurrence.js';
import {
  computeSettlement,
  convertMinor,
  memberIncomesForMonth,
  memberName,
  splitByFixed,
  splitByIncome,
  splitByPercentage,
  splitEqual,
  totalPendingForGroup,
} from './group.js';
import type { Repositories } from './ports.js';
import type {
  Account,
  AccountInput,
  BudgetPeriod,
  Category,
  CategoryBudget,
  CategoryBudgetState,
  CategoryBudgetStatus,
  CategoryColor,
  CategoryTotals,
  Contact,
  ContactSource,
  CsvImportLink,
  CsvImportProfile,
  Frequency,
  Group,
  GroupExpense,
  GroupExpenseInput,
  InstallmentPlan,
  Member,
  MemberRole,
  Movement,
  MovementInput,
  MovementType,
  PeriodRange,
  PlannedMovement,
  Recurrence,
  Settings,
  StatsPeriod,
  Transfer,
} from './types.js';
import { categoryColorKeys } from './types.js';

export function createId(prefix = 'id'): string {
  const cryptoObject = globalThis.crypto;
  if (cryptoObject && typeof cryptoObject.randomUUID === 'function') {
    return `${prefix}_${cryptoObject.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Identificador estable de un pago: la misma ocurrencia de una recurrencia o
 * cuota siempre produce el mismo movimiento, venga del proceso automático o
 * de un registro manual. Evita duplicados al reintentar o al sincronizar.
 */
export function paymentMovementId(
  kind: 'recurrence' | 'installment',
  entityId: string,
  occurrence: string | number,
): string {
  return `mov_${kind}_${entityId}_${occurrence}`;
}

/** Movimiento real creado al marcar una partida prevista. */
export function plannedMovementMoveId(plannedId: string): string {
  return `mov_planned_${plannedId}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

export type ProfilePreferencesInput = {
  displayName?: string;
  primaryCurrency?: string;
  primaryIncomeDay?: number | null;
};

export async function updateProfilePreferences(
  repositories: Repositories,
  input: ProfilePreferencesInput,
): Promise<Settings> {
  const patch: ProfilePreferencesInput = {};

  if (input.displayName !== undefined) {
    const displayName = input.displayName.trim();
    if (!displayName) {
      throw new ValidationError('El nombre del perfil es obligatorio', 'displayName');
    }
    if (displayName.length > 40) {
      throw new ValidationError(
        'El nombre del perfil no puede superar 40 caracteres',
        'displayName',
      );
    }
    patch.displayName = displayName;
  }

  if (input.primaryCurrency !== undefined) {
    const primaryCurrency = input.primaryCurrency.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(primaryCurrency)) {
      throw new ValidationError(
        'La divisa debe ser un código ISO de tres letras',
        'primaryCurrency',
      );
    }
    patch.primaryCurrency = primaryCurrency;
  }

  if (input.primaryIncomeDay !== undefined) {
    if (input.primaryIncomeDay === null) {
      patch.primaryIncomeDay = null;
    } else {
      const day = input.primaryIncomeDay;
      if (!Number.isInteger(day) || day < 1 || day > 31) {
        throw new ValidationError('El día de ingreso debe estar entre 1 y 31', 'primaryIncomeDay');
      }
      patch.primaryIncomeDay = day;
    }
  }

  return repositories.settings.update(patch);
}

export async function updateProfileName(
  repositories: Repositories,
  value: string,
): Promise<Settings> {
  return updateProfilePreferences(repositories, { displayName: value });
}

const MAX_CSV_IMPORT_PROFILES = 20;
const CSV_DATE_FORMATS = ['DD/MM/YYYY', 'DD-MM-YYYY', 'DD.MM.YYYY', 'YYYY-MM-DD', 'YYYY/MM/DD'];

function validateCsvMapping(mapping: CsvImportProfile['mapping']): void {
  const index = (value: number | null, field: string) => {
    if (value !== null && (!Number.isInteger(value) || value < 0)) {
      throw new ValidationError('La columna del mapeo no es válida', field);
    }
  };
  if (!Number.isInteger(mapping.columns.date) || mapping.columns.date < 0) {
    throw new ValidationError('La columna de fecha es obligatoria', 'date');
  }
  if (!Number.isInteger(mapping.columns.concept) || mapping.columns.concept < 0) {
    throw new ValidationError('La columna de concepto es obligatoria', 'concept');
  }
  if (!Number.isInteger(mapping.columns.amount) || mapping.columns.amount < 0) {
    throw new ValidationError('La columna de importe es obligatoria', 'amount');
  }
  index(mapping.columns.type, 'type');
  index(mapping.columns.category, 'category');
  index(mapping.columns.currency, 'currency');
  if (![',', ';', '\t'].includes(mapping.delimiter)) {
    throw new ValidationError('El separador no es válido', 'delimiter');
  }
  if (!CSV_DATE_FORMATS.includes(mapping.dateFormat)) {
    throw new ValidationError('El formato de fecha no es válido', 'dateFormat');
  }
  if (!['locale', 'plain'].includes(mapping.amountFormat)) {
    throw new ValidationError('El formato de importe no es válido', 'amountFormat');
  }
}

export type CsvImportProfileInput = Omit<CsvImportProfile, 'updatedAt'>;

export async function saveCsvImportProfile(
  repositories: Repositories,
  input: CsvImportProfileInput,
): Promise<Settings> {
  const id = input.id.trim();
  if (!id) throw new ValidationError('El identificador del mapeo es obligatorio', 'id');
  const label = input.label.trim();
  if (!label) throw new ValidationError('El nombre del mapeo es obligatorio', 'label');
  if (label.length > 60) {
    throw new ValidationError('El nombre del mapeo no puede superar 60 caracteres', 'label');
  }
  validateCsvMapping(input.mapping);

  const settings = await repositories.settings.get();
  const profiles = settings.csvImportProfiles ?? [];
  const exists = profiles.some((profile) => profile.id === id);
  if (!exists && profiles.length >= MAX_CSV_IMPORT_PROFILES) {
    throw new ValidationError(
      `Puedes guardar como máximo ${MAX_CSV_IMPORT_PROFILES} mapeos`,
      'csvImportProfiles',
    );
  }

  const profile: CsvImportProfile = {
    id,
    label,
    bankId: input.bankId,
    mapping: input.mapping,
    updatedAt: nowIso(),
  };
  const next = exists
    ? profiles.map((item) => (item.id === id ? profile : item))
    : [...profiles, profile];

  return repositories.settings.update({ csvImportProfiles: next });
}

export async function deleteCsvImportProfile(
  repositories: Repositories,
  id: string,
): Promise<Settings> {
  const settings = await repositories.settings.get();
  const profiles = settings.csvImportProfiles ?? [];
  return repositories.settings.update({
    csvImportProfiles: profiles.filter((profile) => profile.id !== id),
  });
}

const MAX_CSV_IMPORT_LINKS = 200;

function csvImportLinkConceptKey(concept: string): string {
  const cleaned = cleanBankConcept(concept);
  if (cleaned) return cleaned;
  return concept
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export type CsvImportLinkInput = {
  accountId: string;
  /** Uno de los dos destinos: un movimiento ya registrado o una recurrencia. */
  movementId?: string;
  recurrenceId?: string;
  /** Concepto del banco que se está asociando. */
  concept: string;
  amountMinor: number;
  type: MovementType;
  currency: string;
};

/**
 * Guarda en ajustes el vínculo entre un patrón del extracto y un movimiento
 * existente o una recurrencia. Las próximas importaciones de la misma cuenta y
 * patrón reconocerán la fila sin volver a preguntar.
 */
export async function saveCsvImportLink(
  repositories: Repositories,
  input: CsvImportLinkInput,
): Promise<Settings> {
  const account = await repositories.accounts.get(input.accountId);
  if (!account) throw new ValidationError('La cuenta seleccionada no existe', 'accountId');
  const hasMovement = Boolean(input.movementId);
  const hasRecurrence = Boolean(input.recurrenceId);
  if (hasMovement === hasRecurrence) {
    throw new ValidationError('Elige un movimiento o una recurrencia, pero no ambos', 'movementId');
  }

  let movement: Movement | undefined;
  if (input.movementId) {
    movement = await repositories.movements.get(input.movementId);
    if (!movement || movement.accountId !== account.id) {
      throw new ValidationError('El movimiento seleccionado no existe en la cuenta', 'movementId');
    }
  }

  let recurrence: Recurrence | undefined;
  if (input.recurrenceId) {
    recurrence = await repositories.recurrences.get(input.recurrenceId);
    if (!recurrence || recurrence.accountId !== account.id) {
      throw new ValidationError(
        'La recurrencia seleccionada no existe en la cuenta',
        'recurrenceId',
      );
    }
    if (recurrence.type !== input.type) {
      throw new ValidationError('La recurrencia no coincide con el tipo de la fila', 'type');
    }
  }

  const concept = input.concept.trim();
  if (!concept) throw new ValidationError('El concepto es obligatorio', 'concept');
  if (!Number.isInteger(input.amountMinor) || input.amountMinor <= 0) {
    throw new ValidationError('El importe debe ser mayor que cero', 'amountMinor');
  }
  if (input.type !== 'expense' && input.type !== 'income') {
    throw new ValidationError('El tipo de movimiento no es válido', 'type');
  }
  const currency = input.currency.toUpperCase();
  if (currency !== account.currency.toUpperCase()) {
    throw new ValidationError('La divisa no coincide con la cuenta', 'currency');
  }

  const conceptKey = csvImportLinkConceptKey(concept);
  const id = `link:${account.id}:${input.type}:${input.amountMinor}:${currency}:${conceptKey}`;
  const link: CsvImportLink = {
    id,
    accountId: account.id,
    ...(movement ? { movementId: movement.id } : {}),
    ...(recurrence ? { recurrenceId: recurrence.id } : {}),
    concept,
    conceptKey,
    amountMinor: input.amountMinor,
    type: input.type,
    currency,
    createdAt: nowIso(),
  };

  const settings = await repositories.settings.get();
  const links = settings.csvImportLinks ?? [];
  // Un patrón solo puede apuntar a un destino: al cambiar de movimiento a
  // recurrencia (o al revés) se sustituye el vínculo anterior.
  const samePattern = (item: CsvImportLink) =>
    item.accountId === account.id &&
    item.type === input.type &&
    item.currency.toUpperCase() === currency &&
    item.conceptKey === conceptKey;
  const remaining = links.filter((item) => !samePattern(item) || item.id === id);
  const exists = remaining.some((item) => item.id === id);
  const next = exists
    ? remaining.map((item) => (item.id === id ? link : item))
    : [...remaining, link];
  const trimmed = next.length > MAX_CSV_IMPORT_LINKS ? next.slice(-MAX_CSV_IMPORT_LINKS) : next;
  return repositories.settings.update({ csvImportLinks: trimmed });
}

export async function deleteCsvImportLink(
  repositories: Repositories,
  id: string,
): Promise<Settings> {
  const settings = await repositories.settings.get();
  const links = settings.csvImportLinks ?? [];
  return repositories.settings.update({
    csvImportLinks: links.filter((link) => link.id !== id),
  });
}

function validateDate(value: string): void {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(parseISO(value).getTime())) {
    throw new ValidationError('La fecha no es válida', 'date');
  }
}

function validateCurrency(currency: string): void {
  if (!/^[A-Z]{3}$/.test(currency.toUpperCase())) {
    throw new ValidationError('La divisa debe ser un código ISO de tres letras', 'currency');
  }
}

function validateFrequency(frequency: Frequency): void {
  if (!['weekly', 'monthly', 'yearly'].includes(frequency)) {
    throw new ValidationError('La frecuencia no es válida', 'frequency');
  }
}

function validateAccountInput(input: AccountInput): void {
  if (!input.name.trim())
    throw new ValidationError('El nombre de la cuenta es obligatorio', 'name');
  validateCurrency(input.currency);
  if (!Number.isInteger(input.initialBalanceMinor) || input.initialBalanceMinor <= 0) {
    throw new ValidationError('El saldo inicial debe ser mayor que cero', 'initialBalanceMinor');
  }
  if (input.taeBps != null && (input.taeBps < 0 || input.taeBps > 10000)) {
    throw new ValidationError('La TAE debe estar entre 0 y 100 %', 'taeBps');
  }
  if (input.bankId != null && !isBankId(input.bankId)) {
    throw new ValidationError('El banco seleccionado no está en el catálogo', 'bankId');
  }
}

export async function createAccount(
  repositories: Repositories,
  input: AccountInput,
): Promise<Account> {
  validateAccountInput(input);
  const timestamp = nowIso();
  const account: Account = {
    id: createId('acc'),
    name: input.name.trim(),
    type: input.type,
    currency: input.currency.toUpperCase(),
    initialBalanceMinor: input.initialBalanceMinor,
    taeBps: input.type === 'deposit' ? (input.taeBps ?? null) : null,
    bankId: input.bankId ?? null,
    includeInTotal: input.includeInTotal ?? true,
    members: input.members,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await repositories.accounts.put(account);
  return account;
}

export async function updateAccount(
  repositories: Repositories,
  accountId: string,
  input: Partial<AccountInput>,
  options: { today?: Date } = {},
): Promise<Account> {
  const existing = await repositories.accounts.get(accountId);
  if (!existing) throw new NotFoundError('La cuenta no existe');
  const merged: AccountInput = {
    name: input.name ?? existing.name,
    type: input.type ?? existing.type,
    currency: input.currency ?? existing.currency,
    initialBalanceMinor: existing.initialBalanceMinor,
    taeBps: input.taeBps !== undefined ? input.taeBps : existing.taeBps,
    bankId:
      input.bankId !== undefined
        ? input.bankId
        : existing.bankId
          ? normalizeBankId(existing.bankId)
          : null,
    includeInTotal: input.includeInTotal ?? existing.includeInTotal,
    members: input.members ?? existing.members,
  };
  validateAccountInput(merged);

  let balanceAnchors = existing.balanceAnchors ?? [];
  if (input.initialBalanceMinor !== undefined) {
    if (!Number.isInteger(input.initialBalanceMinor)) {
      throw new ValidationError('El saldo actual debe ser un número entero', 'initialBalanceMinor');
    }
    const today = options.today ?? new Date();
    const movements = await repositories.movements.listByAccount(accountId);
    const currentBalanceMinor = calculateAccountBalance(
      existing,
      movements,
      format(today, 'yyyy-MM-dd'),
    ).minor;
    if (input.initialBalanceMinor !== currentBalanceMinor) {
      balanceAnchors = [
        ...balanceAnchors,
        {
          date: format(today, 'yyyy-MM-dd'),
          at: nowIso(),
          amountMinor: input.initialBalanceMinor,
        },
      ];
    }
  }

  const account: Account = {
    ...existing,
    ...merged,
    name: merged.name.trim(),
    currency: merged.currency.toUpperCase(),
    taeBps: merged.type === 'deposit' ? (merged.taeBps ?? null) : null,
    updatedAt: nowIso(),
  };
  if (balanceAnchors.length > 0) account.balanceAnchors = balanceAnchors;
  await repositories.accounts.put(account);
  return account;
}

export async function deleteAccount(repositories: Repositories, accountId: string): Promise<void> {
  const account = await repositories.accounts.get(accountId);
  if (!account) throw new NotFoundError('La cuenta no existe');
  const movements = await repositories.movements.listByAccount(accountId);
  if (movements.length > 0) {
    throw new ValidationError(
      'Esta cuenta tiene movimientos. Elimínalos o archívala antes de borrarla.',
    );
  }
  await repositories.accounts.delete(accountId);
}

function validateMovementValues(input: {
  account: Account;
  amountMinor: number;
  concept: string;
  date: string;
  memberId?: string | null;
}): void {
  if (!Number.isInteger(input.amountMinor) || input.amountMinor <= 0) {
    throw new ValidationError('El importe debe ser mayor que cero', 'amountMinor');
  }
  if (!input.concept.trim()) throw new ValidationError('El concepto es obligatorio', 'concept');
  validateDate(input.date);
  if (input.memberId && !input.account.members?.some((member) => member.id === input.memberId)) {
    throw new ValidationError('El miembro no pertenece a la cuenta', 'memberId');
  }
}

export async function recordMovement(
  repositories: Repositories,
  input: MovementInput,
  options: { today?: Date } = {},
): Promise<Movement> {
  const work = async (): Promise<Movement> => {
    const account = await repositories.accounts.get(input.accountId);
    if (!account) throw new ValidationError('La cuenta seleccionada no existe', 'accountId');
    validateMovementValues({
      account,
      amountMinor: input.amountMinor,
      concept: input.concept,
      date: input.date,
      memberId: input.memberId,
    });
    const now = options.today ?? new Date();
    const timestamp = now.toISOString();

    let recurrenceId: string | undefined;
    if (input.repeat) {
      const createdKey = format(now, 'yyyy-MM-dd');
      // Una repetición creada hoy empieza en la próxima ocurrencia desde hoy:
      // los periodos anteriores al alta no se convierten en movimientos.
      const nextDate = firstOccurrenceOnOrAfter(
        addFrequency(input.date, input.repeat.frequency),
        input.repeat.frequency,
        createdKey,
      );
      const endDate = input.repeat.endDate ?? null;
      if (!endDate || nextDate <= endDate) {
        const recurrence = {
          id: createId('rec'),
          accountId: account.id,
          type: input.type,
          amountMinor: input.amountMinor,
          currency: account.currency,
          concept: input.concept.trim(),
          category: input.category,
          frequency: input.repeat.frequency,
          nextDate,
          endDate,
          createdAt: timestamp,
        };
        await repositories.recurrences.put(recurrence);
        recurrenceId = recurrence.id;
      }
    }

    const movement: Movement = {
      id: createId('mov'),
      accountId: account.id,
      type: input.type,
      amountMinor: input.amountMinor,
      currency: account.currency,
      date: input.date,
      concept: input.concept.trim(),
      category: input.category,
      note: input.note,
      memberId: input.memberId ?? null,
      recurrenceId,
      createdAt: nowIso(),
    };
    await repositories.movements.put(movement);
    return movement;
  };

  return repositories.transaction ? repositories.transaction(work) : work();
}

export type CsvImportRow = CsvNormalizedRow & {
  /** La persona confirmó importar una fila marcada como duplicada. */
  allowDuplicate?: boolean;
  /** La persona decidió omitir una fila marcada como duplicada. */
  skip?: boolean;
  /** Recurrencia a la que pertenece el pago, si se ha asociado. */
  recurrenceId?: string | null;
};

export type ImportMovementsInput = {
  accountId: string;
  rows: CsvImportRow[];
};

/**
 * Crea movimientos a partir de filas CSV ya normalizadas. Omite los duplicados
 * exactos y rechaza las filas que no pasan la validación de movimiento.
 */
export async function importMovements(
  repositories: Repositories,
  input: ImportMovementsInput,
): Promise<CsvImportSummary> {
  const work = async (): Promise<CsvImportSummary> => {
    const account = await repositories.accounts.get(input.accountId);
    if (!account) throw new ValidationError('La cuenta seleccionada no existe', 'accountId');

    const existing = await repositories.movements.listByAccount(account.id);
    const recurrences = (await repositories.recurrences.list()).filter(
      (recurrence) => recurrence.accountId === account.id,
    );
    const recurrenceById = new Map(recurrences.map((recurrence) => [recurrence.id, recurrence]));
    const linkedRecurrenceDates = new Map<string, string>();
    const seen = new Set(existing.map((movement) => movementDuplicateKey(movement)));
    const timestamp = nowIso();
    let imported = 0;
    let skipped = 0;
    let rejected = 0;

    for (const row of input.rows) {
      if (row.error || !row.date || row.amountMinor === null || !row.type) {
        rejected += 1;
        continue;
      }
      if (row.currency.toUpperCase() !== account.currency.toUpperCase()) {
        rejected += 1;
        continue;
      }
      try {
        validateMovementValues({
          account,
          amountMinor: row.amountMinor,
          concept: row.concept,
          date: row.date,
        });
      } catch {
        rejected += 1;
        continue;
      }

      if (row.skip) {
        skipped += 1;
        continue;
      }

      const recurrence = row.recurrenceId ? recurrenceById.get(row.recurrenceId) : undefined;
      if (
        row.recurrenceId &&
        (!recurrence ||
          recurrence.type !== row.type ||
          recurrence.currency.toUpperCase() !== account.currency.toUpperCase())
      ) {
        rejected += 1;
        continue;
      }

      const key = movementDuplicateKey({
        date: row.date,
        type: row.type,
        amountMinor: row.amountMinor,
        concept: row.concept,
      });
      if (seen.has(key) && !row.allowDuplicate) {
        skipped += 1;
        continue;
      }
      seen.add(key);

      await repositories.movements.put({
        id: createId('mov'),
        accountId: account.id,
        type: row.type,
        amountMinor: row.amountMinor,
        currency: account.currency,
        date: row.date,
        concept: row.concept.trim(),
        category: row.category || 'Otros',
        memberId: null,
        ...(recurrence ? { recurrenceId: recurrence.id } : {}),
        createdAt: timestamp,
      });
      if (recurrence) {
        const current = linkedRecurrenceDates.get(recurrence.id);
        if (!current || row.date > current) linkedRecurrenceDates.set(recurrence.id, row.date);
      }
      imported += 1;
    }

    for (const [recurrenceId, latestDate] of linkedRecurrenceDates) {
      const recurrence = recurrenceById.get(recurrenceId);
      if (!recurrence) continue;
      const nextDate = nextOccurrenceAfter(
        recurrence.nextDate,
        recurrence.frequency,
        parseISO(latestDate),
      );
      if (nextDate === recurrence.nextDate) continue;
      if (recurrence.endDate && nextDate > recurrence.endDate) {
        await repositories.recurrences.delete(recurrence.id);
      } else {
        await repositories.recurrences.put({ ...recurrence, nextDate });
      }
    }

    return { imported, skipped, rejected };
  };

  return repositories.transaction ? repositories.transaction(work) : work();
}

export async function updateMovement(
  repositories: Repositories,
  movementId: string,
  input: Partial<MovementInput>,
): Promise<Movement> {
  const existing = await repositories.movements.get(movementId);
  if (!existing) throw new NotFoundError('El movimiento no existe');
  const accountId = input.accountId ?? existing.accountId;
  const account = await repositories.accounts.get(accountId);
  if (!account) throw new ValidationError('La cuenta seleccionada no existe', 'accountId');
  const amount = input.amountMinor ?? existing.amountMinor;
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new ValidationError('El importe debe ser mayor que cero', 'amountMinor');
  }
  const date = input.date ?? existing.date;
  validateDate(date);
  const concept = (input.concept ?? existing.concept).trim();
  if (!concept) throw new ValidationError('El concepto es obligatorio', 'concept');
  const memberId = input.memberId !== undefined ? input.memberId : existing.memberId;
  if (memberId && !account.members?.some((member) => member.id === memberId)) {
    throw new ValidationError('El miembro no pertenece a la cuenta', 'memberId');
  }

  const movement: Movement = {
    ...existing,
    accountId,
    type: input.type ?? existing.type,
    amountMinor: amount,
    currency: account.currency,
    date,
    concept,
    category: input.category ?? existing.category,
    note: input.note ?? existing.note,
    memberId: memberId ?? null,
  };
  await repositories.movements.put(movement);
  return movement;
}

export async function deleteMovement(
  repositories: Repositories,
  movementId: string,
): Promise<void> {
  await repositories.movements.delete(movementId);
}
export type PlannedMovementInput = {
  accountId: string;
  type: MovementType;
  amountMinor: number;
  date: string;
  concept: string;
  category: string;
  note?: string;
};

function normalizePlannedMovementInput(
  account: Account,
  input: PlannedMovementInput,
): Pick<
  PlannedMovement,
  'accountId' | 'type' | 'amountMinor' | 'currency' | 'date' | 'concept' | 'category' | 'note'
> {
  if (!Number.isInteger(input.amountMinor) || input.amountMinor <= 0) {
    throw new ValidationError('El importe debe ser mayor que cero', 'amountMinor');
  }
  const concept = input.concept.trim();
  if (!concept) throw new ValidationError('El concepto es obligatorio', 'concept');
  const category = input.category.trim();
  if (!category) throw new ValidationError('La categoría es obligatoria', 'category');
  validateDate(input.date);
  const note = input.note?.trim();
  return {
    accountId: account.id,
    type: input.type,
    amountMinor: input.amountMinor,
    currency: account.currency,
    date: input.date,
    concept,
    category,
    note: note ? note : undefined,
  };
}

export async function createPlannedMovement(
  repositories: Repositories,
  input: PlannedMovementInput,
): Promise<PlannedMovement> {
  const account = await repositories.accounts.get(input.accountId);
  if (!account) throw new ValidationError('La cuenta seleccionada no existe', 'accountId');
  const planned: PlannedMovement = {
    id: createId('pln'),
    ...normalizePlannedMovementInput(account, input),
    createdAt: nowIso(),
  };
  await repositories.plannedMovements.put(planned);
  return planned;
}

export async function updatePlannedMovement(
  repositories: Repositories,
  plannedId: string,
  input: PlannedMovementInput,
): Promise<PlannedMovement> {
  const existing = await repositories.plannedMovements.get(plannedId);
  if (!existing) throw new NotFoundError('La partida prevista no existe');
  const account = await repositories.accounts.get(input.accountId);
  if (!account) throw new ValidationError('La cuenta seleccionada no existe', 'accountId');
  const updated: PlannedMovement = {
    ...existing,
    ...normalizePlannedMovementInput(account, input),
  };
  await repositories.plannedMovements.put(updated);
  return updated;
}

export async function deletePlannedMovement(
  repositories: Repositories,
  plannedId: string,
): Promise<void> {
  const existing = await repositories.plannedMovements.get(plannedId);
  if (!existing) throw new NotFoundError('La partida prevista no existe');
  const movement = await repositories.movements.get(plannedMovementMoveId(plannedId));
  if (movement) {
    throw new ValidationError('Desmarca la partida antes de eliminarla', 'id');
  }
  await repositories.plannedMovements.delete(plannedId);
}

/**
 * Marca una partida y crea su movimiento real con la fecha del marcado. Es
 * idempotente: si el movimiento ya existe, lo devuelve sin duplicarlo.
 */
export async function settlePlannedMovement(
  repositories: Repositories,
  plannedId: string,
  options: { date?: string; currentMemberName?: string } = {},
): Promise<Movement> {
  const planned = await repositories.plannedMovements.get(plannedId);
  if (!planned) throw new NotFoundError('La partida prevista no existe');
  const account = await repositories.accounts.get(planned.accountId);
  if (!account) throw new ValidationError('La cuenta de la partida no existe', 'accountId');
  const movementId = plannedMovementMoveId(planned.id);
  const existing = await repositories.movements.get(movementId);
  if (existing) return existing;

  const date = options.date ?? format(new Date(), 'yyyy-MM-dd');
  validateDate(date);
  const memberId =
    options.currentMemberName == null
      ? null
      : (account.members?.find((member) => member.name === options.currentMemberName)?.id ?? null);
  const movement: Movement = {
    id: movementId,
    accountId: account.id,
    type: planned.type,
    amountMinor: planned.amountMinor,
    currency: planned.currency,
    date,
    concept: planned.concept,
    category: planned.category,
    note: planned.note,
    memberId,
    createdAt: nowIso(),
  };
  await repositories.movements.put(movement);
  return movement;
}

/** Desmarca una partida eliminando el movimiento vinculado, si existe. */
export async function unsettlePlannedMovement(
  repositories: Repositories,
  plannedId: string,
): Promise<void> {
  const planned = await repositories.plannedMovements.get(plannedId);
  if (!planned) throw new NotFoundError('La partida prevista no existe');
  await repositories.movements.delete(plannedMovementMoveId(planned.id));
}


export type InstallmentPlanInput = {
  accountId: string;
  concept: string;
  category?: string | null;
  totalMinor?: number | null;
  installments?: number | null;
  endDate?: string | null;
  installmentAmountMinor?: number | null;
  downPaymentMinor?: number | null;
  finalPaymentMinor?: number | null;
  principalMinor?: number | null;
  firstDueDate: string;
  frequency: Frequency;
  paidInstallments?: number | null;
};

function normalizePrincipal(
  principalMinor: number | null | undefined,
  totalMinor: number,
): number | null {
  if (principalMinor == null) return null;
  if (!Number.isInteger(principalMinor) || principalMinor <= 0) {
    throw new ValidationError('El capital debe ser mayor que cero', 'principalMinor');
  }
  if (principalMinor > totalMinor) {
    throw new ValidationError(
      'El capital no puede superar el importe total',
      'principalMinor',
    );
  }
  return principalMinor;
}

export async function createInstallmentPlan(
  repositories: Repositories,
  input: InstallmentPlanInput,
  options: { today?: Date } = {},
): Promise<InstallmentPlan> {
  const account = await repositories.accounts.get(input.accountId);
  if (!account) throw new ValidationError('La cuenta seleccionada no existe', 'accountId');
  if (!input.concept.trim()) {
    throw new ValidationError('El concepto es obligatorio', 'concept');
  }
  validateDate(input.firstDueDate);
  validateFrequency(input.frequency);
  const resolved = resolveInstallmentPlanInput(input);
  const principalMinor = normalizePrincipal(input.principalMinor, resolved.totalMinor);
  const cadenceLastDueDate = installmentDueDateFor(
    input.firstDueDate,
    input.frequency,
    resolved.installments - 1,
  );
  const lastDueDate =
    resolved.lastDueDate !== cadenceLastDueDate ? resolved.lastDueDate : undefined;
  const paidInstallments = input.paidInstallments ?? 0;
  if (
    !Number.isInteger(paidInstallments) ||
    paidInstallments < 0 ||
    paidInstallments >= resolved.installments
  ) {
    throw new ValidationError(
      'Las cuotas ya pagadas deben ser menores que el total de cuotas',
      'paidInstallments',
    );
  }

  const now = options.today ?? new Date();
  const timestamp = now.toISOString();
  const plan: InstallmentPlan = {
    id: createId('plan'),
    accountId: account.id,
    concept: input.concept.trim(),
    category: (input.category ?? '').trim() || 'Otros',
    totalMinor: resolved.totalMinor,
    currency: account.currency,
    installments: resolved.installments,
    paidInstallments,
    firstDueDate: input.firstDueDate,
    frequency: input.frequency,
    ...(resolved.downPaymentMinor != null
      ? { downPaymentMinor: resolved.downPaymentMinor }
      : {}),
    ...(resolved.finalPaymentMinor != null
      ? { finalPaymentMinor: resolved.finalPaymentMinor }
      : {}),
    ...(principalMinor != null ? { principalMinor } : {}),
    ...(lastDueDate ? { lastDueDate } : {}),
    createdAt: timestamp,
  };
  // Las cuotas vencidas antes del alta ya estaban pagadas: se cuentan sin
  // crear movimientos para no restarlas otra vez del saldo.
  const minimumPaid = countInstallmentsBefore(plan, format(now, 'yyyy-MM-dd'));
  const saved: InstallmentPlan =
    minimumPaid > paidInstallments
      ? { ...plan, paidInstallments: minimumPaid }
      : plan;
  await repositories.installments.put(saved);
  return saved;
}

export type RecurrenceInput = {
  accountId: string;
  type: MovementType;
  amountMinor: number;
  concept: string;
  category: string;
  frequency: Frequency;
  nextDate: string;
  endDate?: string | null;
};

export type RecurrenceEditInput = Omit<RecurrenceInput, 'accountId'>;

function normalizeRecurrenceInput(input: RecurrenceEditInput): {
  type: MovementType;
  amountMinor: number;
  concept: string;
  category: string;
  frequency: Frequency;
  nextDate: string;
  endDate: string | null;
} {
  if (input.type !== 'expense' && input.type !== 'income') {
    throw new ValidationError('El tipo de movimiento no es válido', 'type');
  }
  if (!Number.isInteger(input.amountMinor) || input.amountMinor <= 0) {
    throw new ValidationError('El importe debe ser mayor que cero', 'amountMinor');
  }
  if (!input.concept.trim()) {
    throw new ValidationError('El concepto es obligatorio', 'concept');
  }
  if (!input.category.trim()) {
    throw new ValidationError('La categoría es obligatoria', 'category');
  }
  validateDate(input.nextDate);
  validateFrequency(input.frequency);
  const endDate = input.endDate?.trim() ? input.endDate : null;
  if (endDate) {
    validateDate(endDate);
    if (endDate < input.nextDate) {
      throw new ValidationError(
        'La fecha de fin no puede ser anterior a la próxima fecha',
        'endDate',
      );
    }
  }
  return {
    type: input.type,
    amountMinor: input.amountMinor,
    concept: input.concept.trim(),
    category: input.category,
    frequency: input.frequency,
    nextDate: input.nextDate,
    endDate,
  };
}

export async function createRecurrence(
  repositories: Repositories,
  input: RecurrenceInput,
  options: { today?: Date } = {},
): Promise<Recurrence> {
  const account = await repositories.accounts.get(input.accountId);
  if (!account) throw new ValidationError('La cuenta seleccionada no existe', 'accountId');
  const normalized = normalizeRecurrenceInput(input);
  const now = options.today ?? new Date();
  const timestamp = now.toISOString();
  const nextDate = firstOccurrenceOnOrAfter(
    normalized.nextDate,
    normalized.frequency,
    format(now, 'yyyy-MM-dd'),
  );
  if (normalized.endDate && nextDate > normalized.endDate) {
    throw new ValidationError(
      'La recurrencia no tiene ocurrencias desde su fecha de alta',
      'nextDate',
    );
  }

  const recurrence: Recurrence = {
    id: createId('rec'),
    accountId: account.id,
    ...normalized,
    nextDate,
    rateHistory: [
      {
        effectiveMonth: nextDate.slice(0, 7),
        amountMinor: normalized.amountMinor,
        frequency: normalized.frequency,
      },
    ],
    currency: account.currency,
    createdAt: timestamp,
  };
  await repositories.recurrences.put(recurrence);
  return recurrence;
}

export async function updateRecurrence(
  repositories: Repositories,
  recurrenceId: string,
  input: RecurrenceEditInput,
  options: { today?: Date } = {},
): Promise<Recurrence> {
  const existing = await repositories.recurrences.get(recurrenceId);
  if (!existing) throw new NotFoundError('La recurrencia no existe');
  const account = await repositories.accounts.get(existing.accountId);
  if (!account) {
    throw new ValidationError('La cuenta de la recurrencia no existe', 'accountId');
  }
  const normalized = normalizeRecurrenceInput(input);
  const nextDate = firstOccurrenceOnOrAfter(
    normalized.nextDate,
    normalized.frequency,
    businessDateKey(existing.createdAt),
  );
  if (normalized.endDate && nextDate > normalized.endDate) {
    throw new ValidationError(
      'La recurrencia no tiene ocurrencias desde su fecha de alta',
      'nextDate',
    );
  }
  const updated: Recurrence = {
    ...existing,
    ...normalized,
    nextDate,
    currency: account.currency,
  };
  if (
    normalized.amountMinor !== existing.amountMinor ||
    normalized.frequency !== existing.frequency
  ) {
    const changedMonth = format(options.today ?? new Date(), 'yyyy-MM');
    const baseHistory =
      existing.rateHistory && existing.rateHistory.length > 0
        ? existing.rateHistory
        : [
            {
              effectiveMonth: businessMonthKey(existing.createdAt),
              amountMinor: existing.amountMinor,
              frequency: existing.frequency,
            },
          ];
    const nextHistory = [...baseHistory];
    const entry = {
      effectiveMonth: changedMonth,
      amountMinor: normalized.amountMinor,
      frequency: normalized.frequency,
    };
    const existingIndex = nextHistory.findIndex(
      (rate) => rate.effectiveMonth === changedMonth,
    );
    if (existingIndex >= 0) nextHistory[existingIndex] = entry;
    else nextHistory.push(entry);
    nextHistory.sort((a, b) => a.effectiveMonth.localeCompare(b.effectiveMonth));
    updated.rateHistory = nextHistory;
  }
  await repositories.recurrences.put(updated);
  return updated;
}

export async function setRecurrencePaused(
  repositories: Repositories,
  recurrenceId: string,
  paused: boolean,
  today = new Date(),
): Promise<Recurrence> {
  const recurrence = await repositories.recurrences.get(recurrenceId);
  if (!recurrence) throw new NotFoundError('La recurrencia no existe');
  const todayKey = format(today, 'yyyy-MM-dd');
  let nextDate = recurrence.nextDate;
  if (!paused && nextDate < todayKey) {
    nextDate = nextOccurrenceAfter(nextDate, recurrence.frequency, startOfDay(today));
  }
  const updated: Recurrence = { ...recurrence, paused, nextDate };
  await repositories.recurrences.put(updated);
  return updated;
}

export async function deleteRecurrence(
  repositories: Repositories,
  recurrenceId: string,
): Promise<void> {
  const recurrence = await repositories.recurrences.get(recurrenceId);
  if (!recurrence) throw new NotFoundError('La recurrencia no existe');
  await repositories.recurrences.delete(recurrenceId);
}

export type InstallmentPlanEditInput = {
  accountId: string;
  concept: string;
  category?: string | null;
  totalMinor?: number | null;
  installments?: number | null;
  installmentAmountMinor?: number | null;
  endDate?: string | null;
  firstDueDate: string;
  frequency: Frequency;
  downPaymentMinor?: number | null;
  finalPaymentMinor?: number | null;
  principalMinor?: number | null;
};

export async function updateInstallmentPlan(
  repositories: Repositories,
  planId: string,
  input: InstallmentPlanEditInput,
): Promise<InstallmentPlan> {
  const plan = await repositories.installments.get(planId);
  if (!plan) throw new NotFoundError('El plan de plazos no existe');
  const account = await repositories.accounts.get(input.accountId);
  if (!account) throw new ValidationError('La cuenta seleccionada no existe', 'accountId');
  const concept = input.concept.trim();
  if (!concept) throw new ValidationError('El concepto es obligatorio', 'concept');
  validateDate(input.firstDueDate);
  validateFrequency(input.frequency);
  const resolved = resolveInstallmentPlanInput({
    firstDueDate: input.firstDueDate,
    frequency: input.frequency,
    totalMinor: input.totalMinor ?? null,
    installments: input.installments ?? null,
    installmentAmountMinor: input.installmentAmountMinor ?? null,
    endDate: input.endDate ?? null,
    downPaymentMinor: input.downPaymentMinor ?? null,
    finalPaymentMinor: input.finalPaymentMinor ?? null,
  });
  if (resolved.installments < plan.paidInstallments) {
    throw new ValidationError(
      'Las cuotas no pueden ser menos que las ya pagadas',
      'installments',
    );
  }
  const principalMinor = normalizePrincipal(input.principalMinor, resolved.totalMinor);
  const cadenceLastDueDate = installmentDueDateFor(
    input.firstDueDate,
    input.frequency,
    resolved.installments - 1,
  );
  const lastDueDate =
    resolved.lastDueDate !== cadenceLastDueDate ? resolved.lastDueDate : undefined;
  const updated: InstallmentPlan = {
    ...plan,
    accountId: account.id,
    concept,
    category: (input.category ?? plan.category ?? '').trim() || 'Otros',
    totalMinor: resolved.totalMinor,
    currency: account.currency,
    installments: resolved.installments,
    firstDueDate: input.firstDueDate,
    frequency: input.frequency,
  };
  if (resolved.downPaymentMinor != null) {
    updated.downPaymentMinor = resolved.downPaymentMinor;
  } else {
    delete updated.downPaymentMinor;
  }
  if (resolved.finalPaymentMinor != null) {
    updated.finalPaymentMinor = resolved.finalPaymentMinor;
  } else {
    delete updated.finalPaymentMinor;
  }
  if (principalMinor != null) {
    updated.principalMinor = principalMinor;
  } else {
    delete updated.principalMinor;
  }
  if (lastDueDate) {
    updated.lastDueDate = lastDueDate;
  } else {
    delete updated.lastDueDate;
  }
  await repositories.installments.put(updated);
  return updated;
}

export async function updateInstallmentPlanFirstDueDate(
  repositories: Repositories,
  planId: string,
  firstDueDate: string,
): Promise<InstallmentPlan> {
  const plan = await repositories.installments.get(planId);
  if (!plan) throw new NotFoundError('El plan de plazos no existe');
  validateDate(firstDueDate);
  const updated: InstallmentPlan = { ...plan, firstDueDate };
  await repositories.installments.put(updated);
  return updated;
}

export async function finishInstallmentPlan(
  repositories: Repositories,
  planId: string,
  finishedAt = format(new Date(), 'yyyy-MM-dd'),
): Promise<InstallmentPlan> {
  const plan = await repositories.installments.get(planId);
  if (!plan) throw new NotFoundError('El plan de plazos no existe');
  validateDate(finishedAt);
  if (plan.finishedAt) return plan;
  const updated: InstallmentPlan = { ...plan, finishedAt };
  await repositories.installments.put(updated);
  return updated;
}

export async function reopenInstallmentPlan(
  repositories: Repositories,
  planId: string,
): Promise<InstallmentPlan> {
  const plan = await repositories.installments.get(planId);
  if (!plan) throw new NotFoundError('El plan de plazos no existe');
  if (!plan.finishedAt) return plan;
  const updated: InstallmentPlan = { ...plan };
  delete updated.finishedAt;
  await repositories.installments.put(updated);
  return updated;
}

export async function deleteInstallmentPlan(
  repositories: Repositories,
  planId: string,
): Promise<void> {
  const plan = await repositories.installments.get(planId);
  if (!plan) throw new NotFoundError('El plan de plazos no existe');
  await repositories.installments.delete(planId);
}

export async function registerInstallment(
  repositories: Repositories,
  planId: string,
  input: { date?: string } = {},
): Promise<Movement> {
  const work = async (): Promise<Movement> => {
    const plan = await repositories.installments.get(planId);
    if (!plan) throw new NotFoundError('El plan de plazos no existe');
    if (plan.finishedAt) throw new ValidationError('El plan de plazos está finalizado');
    const next = nextInstallment(plan);
    if (!next) throw new ValidationError('El plan de plazos ya está completado');
    if (input.date) validateDate(input.date);
    const movement: Movement = {
      id: paymentMovementId('installment', plan.id, next.number),
      accountId: plan.accountId,
      type: 'expense',
      amountMinor: next.amountMinor,
      currency: plan.currency,
      date: input.date ?? next.dueDate,
      concept: `${plan.concept} · cuota ${next.number}/${plan.installments}`,
      category: plan.category ?? 'Plazos',
      installmentPlanId: plan.id,
      createdAt: nowIso(),
    };
    await repositories.movements.put(movement);
    await repositories.installments.put({
      ...plan,
      paidInstallments: plan.paidInstallments + 1,
    });
    return movement;
  };
  return repositories.transaction ? repositories.transaction(work) : work();
}

async function advanceRecurrenceAfterPayment(
  repositories: Repositories,
  recurrence: Recurrence,
): Promise<void> {
  const nextDate = addFrequency(recurrence.nextDate, recurrence.frequency);
  if (recurrence.endDate && nextDate > recurrence.endDate) {
    await repositories.recurrences.delete(recurrence.id);
  } else {
    await repositories.recurrences.put({ ...recurrence, nextDate });
  }
}

export async function payRecurrence(
  repositories: Repositories,
  recurrenceId: string,
  input: { date: string; memberId?: string | null; currentMemberName?: string },
): Promise<Movement> {
  const work = async (): Promise<Movement> => {
    const recurrence = await repositories.recurrences.get(recurrenceId);
    if (!recurrence) throw new NotFoundError('La recurrencia no existe');
    const account = await repositories.accounts.get(recurrence.accountId);
    if (!account) throw new ValidationError('La cuenta de la recurrencia no existe', 'accountId');
    validateDate(input.date);
    const memberId =
      input.memberId ??
      account.members?.find((member) => member.name === input.currentMemberName)?.id ??
      null;
    if (memberId && !account.members?.some((member) => member.id === memberId)) {
      throw new ValidationError('El miembro no pertenece a la cuenta', 'memberId');
    }

    // Idempotencia: un segundo pago de la misma recurrencia y fecha devuelve el
    // movimiento ya creado y no vuelve a avanzar `nextDate`.
    const alreadyPaid = (await repositories.movements.listByAccount(account.id)).find(
      (movement) => movement.recurrenceId === recurrence.id && movement.date === input.date,
    );
    if (alreadyPaid) {
      if (recurrence.nextDate <= input.date) {
        await advanceRecurrenceAfterPayment(repositories, recurrence);
      }
      return alreadyPaid;
    }

    const movement: Movement = {
      // El id codifica la ocurrencia prevista, no la fecha real del pago, para
      // que la planificación conserve la ocurrencia en su mes si se paga antes.
      id: paymentMovementId('recurrence', recurrence.id, recurrence.nextDate),
      accountId: account.id,
      type: recurrence.type,
      amountMinor: recurrence.amountMinor,
      currency: recurrence.currency,
      date: input.date,
      concept: recurrence.concept,
      category: recurrence.category,
      memberId,
      recurrenceId: recurrence.id,
      createdAt: nowIso(),
    };
    await repositories.movements.put(movement);
    await advanceRecurrenceAfterPayment(repositories, recurrence);
    return movement;
  };
  return repositories.transaction ? repositories.transaction(work) : work();
}

/** Tope de ocurrencias por recurrencia y ejecución; el resto se recupera después. */
const MAX_AUTO_RECURRENCE_OCCURRENCES = 500;

/**
 * Materializa los pagos periódicos y las cuotas cuya fecha ya llegó.
 * Recupera los atrasos con su fecha real, avanza las entidades y no toca
 * recurrencias pausadas, planes finalizados o completados ni cuentas archivadas.
 */
export async function registerDuePayments(
  repositories: Repositories,
  options: { today?: Date } = {},
): Promise<Movement[]> {
  const todayKey = format(options.today ?? new Date(), 'yyyy-MM-dd');

  const work = async (): Promise<Movement[]> => {
    // Secuencial a propósito: la transacción de los repositorios cifrados
    // mantiene un único waitFor activo cada vez.
    const accounts = await repositories.accounts.list();
    const recurrences = await repositories.recurrences.list();
    const plans = await repositories.installments.list();
    const activeAccounts = new Set(
      accounts.filter((account) => !account.archivedAt).map((account) => account.id),
    );
    const created: Movement[] = [];

    for (const recurrence of recurrences) {
      if (recurrence.paused || !activeAccounts.has(recurrence.accountId)) continue;
      if (recurrence.endDate && recurrence.nextDate > recurrence.endDate) {
        await repositories.recurrences.delete(recurrence.id);
        continue;
      }
      const createdKey = businessDateKey(recurrence.createdAt);
      // Las ocurrencias anteriores al alta no se convierten en movimientos:
      // se saltan y la próxima fecha avanza sin tocar el saldo.
      let nextDate = firstOccurrenceOnOrAfter(
        recurrence.nextDate,
        recurrence.frequency,
        createdKey,
      );
      let occurrences = 0;
      while (nextDate <= todayKey && occurrences < MAX_AUTO_RECURRENCE_OCCURRENCES) {
        if (recurrence.endDate && nextDate > recurrence.endDate) break;
        if (nextDate < createdKey) {
          nextDate = addFrequency(nextDate, recurrence.frequency);
          occurrences += 1;
          continue;
        }
        const movement: Movement = {
          id: paymentMovementId('recurrence', recurrence.id, nextDate),
          accountId: recurrence.accountId,
          type: recurrence.type,
          amountMinor: recurrence.amountMinor,
          currency: recurrence.currency,
          date: nextDate,
          concept: recurrence.concept,
          category: recurrence.category,
          memberId: null,
          recurrenceId: recurrence.id,
          createdAt: nowIso(),
        };
        await repositories.movements.put(movement);
        created.push(movement);
        occurrences += 1;
        nextDate = addFrequency(nextDate, recurrence.frequency);
      }
      if (nextDate === recurrence.nextDate) continue;
      if (recurrence.endDate && nextDate > recurrence.endDate) {
        await repositories.recurrences.delete(recurrence.id);
      } else {
        await repositories.recurrences.put({ ...recurrence, nextDate });
      }
    }

    for (const plan of plans) {
      if (plan.finishedAt || !activeAccounts.has(plan.accountId)) continue;
      if (plan.paidInstallments >= plan.installments) continue;
      const amounts = installmentAmounts(plan);
      const createdKey = businessDateKey(plan.createdAt);
      let paid = plan.paidInstallments;
      while (paid < plan.installments) {
        const dueDate = installmentDueDate(plan, paid);
        // Las cuotas vencidas antes del alta ya estaban pagadas: avanzan el
        // progreso sin crear un movimiento que vuelva a restar del saldo.
        if (dueDate < createdKey) {
          paid += 1;
          continue;
        }
        if (dueDate > todayKey) break;
        const number = paid + 1;
        const movement: Movement = {
          id: paymentMovementId('installment', plan.id, number),
          accountId: plan.accountId,
          type: 'expense',
          amountMinor: amounts[paid] ?? 0,
          currency: plan.currency,
          date: dueDate,
          concept: `${plan.concept} · cuota ${number}/${plan.installments}`,
          category: 'Plazos',
          installmentPlanId: plan.id,
          createdAt: nowIso(),
        };
        await repositories.movements.put(movement);
        created.push(movement);
        paid += 1;
      }
      if (paid !== plan.paidInstallments) {
        await repositories.installments.put({ ...plan, paidInstallments: paid });
      }
    }

    return created;
  };

  return repositories.transaction ? repositories.transaction(work) : work();
}

async function validateIncomeRecurrenceIds(
  repositories: Repositories,
  accountId: string,
  recurrenceIds: string[],
): Promise<string[]> {
  const unique = [...new Set(recurrenceIds)].sort();
  if (unique.length === 0) return unique;
  const recurrences = await repositories.recurrences.list();
  for (const id of unique) {
    const recurrence = recurrences.find((candidate) => candidate.id === id);
    if (!recurrence) {
      throw new ValidationError('La recurrencia de ingreso no existe', 'incomeRecurrenceIds');
    }
    if (recurrence.accountId !== accountId || recurrence.type !== 'income') {
      throw new ValidationError(
        'La recurrencia no es un ingreso de la cuenta vinculada',
        'incomeRecurrenceIds',
      );
    }
  }
  return unique;
}

async function resolveMemberIncomeFields(
  repositories: Repositories,
  input: {
    accountId?: string | null;
    incomeMode?: Member['incomeMode'];
    incomeRecurrenceIds?: string[] | null;
    monthlyIncomeMinor?: number | null;
  },
): Promise<Pick<Member, 'incomeMode' | 'incomeRecurrenceIds' | 'monthlyIncomeMinor'>> {
  const income = input.monthlyIncomeMinor ?? null;
  if (income !== null && (!Number.isFinite(income) || income < 0)) {
    throw new ValidationError('El ingreso mensual no puede ser negativo', 'monthlyIncomeMinor');
  }
  if (!input.accountId) {
    return income && income > 0 ? { monthlyIncomeMinor: Math.round(income) } : {};
  }
  if (input.incomeMode === 'manual') {
    return {
      incomeMode: 'manual',
      ...(income && income > 0 ? { monthlyIncomeMinor: Math.round(income) } : {}),
    };
  }
  if (input.incomeMode === 'recurrences') {
    const rawIds = input.incomeRecurrenceIds;
    const recurrenceIds =
      rawIds === undefined || rawIds === null
        ? undefined
        : await validateIncomeRecurrenceIds(repositories, input.accountId, rawIds);
    return {
      incomeMode: 'recurrences',
      ...(recurrenceIds !== undefined ? { incomeRecurrenceIds: recurrenceIds } : {}),
    };
  }
  return {};
}

export async function createGroup(
  repositories: Repositories,
  input: {
    name: string;
    currency: string;
    members: Array<
      Pick<Member, 'name'> & {
        id?: string;
        role?: MemberRole;
        isSelf?: boolean;
        accountId?: string | null;
        incomeMode?: Member['incomeMode'];
        incomeRecurrenceIds?: string[] | null;
        monthlyIncomeMinor?: number | null;
      }
    >;
    settlementAccountId?: string | null;
  },
): Promise<Group> {
  if (!input.name.trim()) throw new ValidationError('El nombre del grupo es obligatorio', 'name');
  validateCurrency(input.currency);
  const named = input.members.filter((member) => member.name.trim());
  const accountIds = named
    .map((member) => member.accountId)
    .filter((accountId): accountId is string => Boolean(accountId));
  if (new Set(accountIds).size !== accountIds.length) {
    throw new ValidationError(
      'Cada cuenta de la app solo puede vincularse a un miembro',
      'members',
    );
  }
  for (const accountId of accountIds) {
    const account = await repositories.accounts.get(accountId);
    if (!account) {
      throw new ValidationError('La cuenta vinculada no existe', 'members');
    }
  }
  const members: Member[] = [];
  for (const member of named) {
    const incomeFields = await resolveMemberIncomeFields(repositories, member);
    members.push({
      id: member.id ?? createId('mem'),
      name: member.name.trim(),
      role: member.role ?? 'editor',
      ...(member.isSelf ? { isSelf: true } : {}),
      ...(member.accountId ? { accountId: member.accountId } : {}),
      ...incomeFields,
    });
  }
  if (members.length < 2) {
    throw new ValidationError('Un grupo necesita al menos dos miembros', 'members');
  }
  if (members.filter((member) => member.isSelf).length > 1) {
    throw new ValidationError(
      'Solo una persona del grupo puede ser la del perfil',
      'members',
    );
  }
  if (!members.some((member) => member.isSelf)) {
    members[0]!.isSelf = true;
  }
  if (!members.some((member) => member.role === 'admin')) {
    members[0]!.role = 'admin';
  }
  const timestamp = nowIso();
  const group: Group = {
    id: createId('grp'),
    name: input.name.trim(),
    currency: input.currency.toUpperCase(),
    members,
    settlementAccountId: input.settlementAccountId ?? null,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await repositories.groups.put(group);
  return group;
}

export async function updateGroupRole(
  repositories: Repositories,
  groupId: string,
  memberId: string,
  role: MemberRole,
  actorId?: string,
): Promise<Group> {
  const group = await repositories.groups.get(groupId);
  if (!group) throw new NotFoundError('El grupo no existe');
  const actors = actorId
    ? [group.members.find((member) => member.id === actorId)]
    : group.members.filter((member) => member.role === 'admin').slice(0, 1);
  if (!actors.some((actor) => actor?.role === 'admin')) {
    throw new ValidationError('Solo una persona administradora puede cambiar roles');
  }
  if (!group.members.some((member) => member.id === memberId)) {
    throw new NotFoundError('El miembro no existe');
  }
  if (
    role !== 'admin' &&
    group.members.filter((member) => member.role === 'admin').length === 1 &&
    group.members.find((member) => member.id === memberId)?.role === 'admin'
  ) {
    throw new ValidationError('El grupo necesita al menos una persona administradora');
  }
  const updated: Group = {
    ...group,
    members: group.members.map((member) => (member.id === memberId ? { ...member, role } : member)),
    updatedAt: nowIso(),
  };
  await repositories.groups.put(updated);
  return updated;
}

export async function updateGroupMemberIncome(
  repositories: Repositories,
  groupId: string,
  memberId: string,
  monthlyIncomeMinor: number | null,
): Promise<Group> {
  const group = await repositories.groups.get(groupId);
  if (!group) throw new NotFoundError('El grupo no existe');
  const member = group.members.find((candidate) => candidate.id === memberId);
  if (!member) {
    throw new NotFoundError('El miembro no existe');
  }
  if (
    monthlyIncomeMinor !== null &&
    (!Number.isFinite(monthlyIncomeMinor) || monthlyIncomeMinor < 0)
  ) {
    throw new ValidationError('El ingreso mensual no puede ser negativo', 'monthlyIncomeMinor');
  }
  const updated: Group = {
    ...group,
    members: group.members.map((candidate) => {
      if (candidate.id !== memberId) return candidate;
      const rest = { ...candidate };
      delete rest.monthlyIncomeMinor;
      if (monthlyIncomeMinor && monthlyIncomeMinor > 0) {
        rest.monthlyIncomeMinor = Math.round(monthlyIncomeMinor);
      }
      if (candidate.accountId) {
        rest.incomeMode = 'manual';
      } else {
        delete rest.incomeMode;
        delete rest.incomeRecurrenceIds;
      }
      return rest;
    }),
    updatedAt: nowIso(),
  };
  await repositories.groups.put(updated);
  return updated;
}

export async function updateGroupMemberRecurrenceSelection(
  repositories: Repositories,
  groupId: string,
  memberId: string,
  recurrenceIds: string[],
): Promise<Group> {
  const group = await repositories.groups.get(groupId);
  if (!group) throw new NotFoundError('El grupo no existe');
  const member = group.members.find((candidate) => candidate.id === memberId);
  if (!member) throw new NotFoundError('El miembro no existe');
  if (!member.accountId) {
    throw new ValidationError('El miembro no tiene una cuenta vinculada', 'accountId');
  }
  const validated = await validateIncomeRecurrenceIds(repositories, member.accountId, recurrenceIds);
  const updated: Group = {
    ...group,
    members: group.members.map((candidate) =>
      candidate.id === memberId
        ? {
            ...candidate,
            incomeMode: 'recurrences',
            incomeRecurrenceIds: validated,
          }
        : candidate,
    ),
    updatedAt: nowIso(),
  };
  await repositories.groups.put(updated);
  return updated;
}

export async function updateGroupMemberAccount(
  repositories: Repositories,
  groupId: string,
  memberId: string,
  accountId: string | null,
): Promise<Group> {
  const group = await repositories.groups.get(groupId);
  if (!group) throw new NotFoundError('El grupo no existe');
  if (!group.members.some((member) => member.id === memberId)) {
    throw new NotFoundError('El miembro no existe');
  }
  if (accountId) {
    const account = await repositories.accounts.get(accountId);
    if (!account) throw new ValidationError('La cuenta vinculada no existe', 'accountId');
    if (group.members.some((member) => member.id !== memberId && member.accountId === accountId)) {
      throw new ValidationError('Esa cuenta ya está vinculada a otro miembro', 'accountId');
    }
  }
  const updated: Group = {
    ...group,
    members: group.members.map((member) => {
      if (member.id !== memberId) return member;
      const rest = { ...member };
      delete rest.accountId;
      delete rest.monthlyIncomeMinor;
      delete rest.incomeMode;
      delete rest.incomeRecurrenceIds;
      return accountId ? { ...rest, accountId } : rest;
    }),
    updatedAt: nowIso(),
  };
  await repositories.groups.put(updated);
  return updated;
}

export async function addGroupMember(
  repositories: Repositories,
  groupId: string,
  input: {
    name: string;
    role?: MemberRole;
    accountId?: string | null;
    incomeMode?: Member['incomeMode'];
    incomeRecurrenceIds?: string[] | null;
    monthlyIncomeMinor?: number | null;
  },
): Promise<Group> {
  const group = await repositories.groups.get(groupId);
  if (!group) throw new NotFoundError('El grupo no existe');
  const name = input.name.trim();
  if (!name) throw new ValidationError('El nombre del miembro es obligatorio', 'name');
  const normalized = name.toLocaleLowerCase('es');
  if (group.members.some((member) => member.name.trim().toLocaleLowerCase('es') === normalized)) {
    throw new ValidationError('Esa persona ya está en el grupo', 'name');
  }
  if (input.accountId) {
    const account = await repositories.accounts.get(input.accountId);
    if (!account) throw new ValidationError('La cuenta vinculada no existe', 'accountId');
    if (group.members.some((member) => member.accountId === input.accountId)) {
      throw new ValidationError('Esa cuenta ya está vinculada a otro miembro', 'accountId');
    }
  }
  const incomeFields = await resolveMemberIncomeFields(repositories, input);
  const member: Member = {
    id: createId('mem'),
    name,
    role: input.role ?? 'editor',
    ...(input.accountId ? { accountId: input.accountId } : {}),
    ...incomeFields,
  };
  const updated: Group = {
    ...group,
    members: [...group.members, member],
    updatedAt: nowIso(),
  };
  await repositories.groups.put(updated);
  return updated;
}

export async function updateGroup(
  repositories: Repositories,
  groupId: string,
  patch: { name?: string; currency?: string; settlementAccountId?: string | null },
): Promise<Group> {
  const group = await repositories.groups.get(groupId);
  if (!group) throw new NotFoundError('El grupo no existe');
  const name = patch.name?.trim() ?? group.name;
  if (!name) throw new ValidationError('El nombre del grupo es obligatorio', 'name');
  const currency = (patch.currency ?? group.currency).toUpperCase();
  validateCurrency(currency);
  if (patch.settlementAccountId) {
    const account = await repositories.accounts.get(patch.settlementAccountId);
    if (!account) throw new ValidationError('La cuenta de cobro no existe', 'settlementAccountId');
  }
  const updated: Group = {
    ...group,
    name,
    currency,
    settlementAccountId:
      patch.settlementAccountId !== undefined
        ? patch.settlementAccountId
        : group.settlementAccountId,
    updatedAt: nowIso(),
  };
  await repositories.groups.put(updated);
  return updated;
}

async function validateGroupExpenseInput(
  repositories: Repositories,
  group: Group,
  input: GroupExpenseInput,
) {
  if (!group.members.some((member) => member.id === input.payerMemberId)) {
    throw new ValidationError('Quien paga debe pertenecer al grupo', 'payerMemberId');
  }
  if (input.shares.length === 0) {
    throw new ValidationError('El gasto necesita participantes');
  }
  if (input.shares.some((share) => !group.members.some((member) => member.id === share.memberId))) {
    throw new ValidationError('Todos los participantes deben pertenecer al grupo');
  }
  const shareTotal = input.shares.reduce((sum, share) => sum + share.amountMinor, 0);
  if (shareTotal !== input.amountMinor || input.amountMinor <= 0) {
    throw new ValidationError('El reparto no cuadra con el importe total');
  }
  if (input.accountId) {
    const account = await repositories.accounts.get(input.accountId);
    if (!account) throw new ValidationError('La cuenta de origen no existe', 'accountId');
  }
  if (input.originalCurrency && input.originalCurrency !== group.currency) {
    if (!input.exchangeRate || input.exchangeRate <= 0) {
      throw new ValidationError('Indica el tipo de cambio aplicado');
    }
  }
}

export async function addGroupExpense(
  repositories: Repositories,
  input: GroupExpenseInput,
): Promise<GroupExpense> {
  const group = await repositories.groups.get(input.groupId);
  if (!group) throw new NotFoundError('El grupo no existe');
  await validateGroupExpenseInput(repositories, group, input);

  const expense: GroupExpense = {
    id: createId('gexp'),
    groupId: input.groupId,
    payerMemberId: input.payerMemberId,
    amountMinor: input.amountMinor,
    currency: group.currency,
    originalAmountMinor: input.originalAmountMinor,
    originalCurrency: input.originalCurrency,
    exchangeRate: input.exchangeRate ?? null,
    accountId: input.accountId ?? null,
    splitMode: input.splitMode,
    shares: input.shares,
    date: input.date,
    concept: input.concept.trim(),
    category: input.category,
    createdAt: nowIso(),
  };
  if (!expense.concept) throw new ValidationError('El concepto es obligatorio', 'concept');
  await repositories.groupExpenses.put(expense);
  return expense;
}

export async function updateGroupExpense(
  repositories: Repositories,
  expenseId: string,
  input: GroupExpenseInput,
): Promise<GroupExpense> {
  const existing = await repositories.groupExpenses.get(expenseId);
  if (!existing) throw new NotFoundError('El gasto no existe');
  if (input.groupId !== existing.groupId) {
    throw new ValidationError('El grupo no coincide', 'groupId');
  }
  const group = await repositories.groups.get(existing.groupId);
  if (!group) throw new NotFoundError('El grupo no existe');
  await validateGroupExpenseInput(repositories, group, input);

  const updated: GroupExpense = {
    ...existing,
    payerMemberId: input.payerMemberId,
    amountMinor: input.amountMinor,
    originalAmountMinor: input.originalAmountMinor,
    originalCurrency: input.originalCurrency,
    exchangeRate: input.exchangeRate ?? null,
    accountId: input.accountId ?? null,
    splitMode: input.splitMode,
    shares: input.shares,
    date: input.date,
    concept: input.concept.trim(),
    category: input.category ?? existing.category,
  };
  await repositories.groupExpenses.put(updated);
  return updated;
}

export async function settleTransfer(
  repositories: Repositories,
  input: { groupId: string; fromMemberId: string; toMemberId: string; amountMinor: number },
): Promise<Transfer> {
  const group = await repositories.groups.get(input.groupId);
  if (!group) throw new NotFoundError('El grupo no existe');
  if (input.amountMinor <= 0) throw new ValidationError('La transferencia debe ser positiva');
  const transfer: Transfer = {
    id: createId('trf'),
    groupId: input.groupId,
    fromMemberId: input.fromMemberId,
    toMemberId: input.toMemberId,
    amountMinor: input.amountMinor,
    currency: group.currency,
    status: 'settled',
    settledAt: nowIso(),
    createdAt: nowIso(),
  };
  await repositories.transfers.put(transfer);
  return transfer;
}

export type GroupSummary = {
  group: Group;
  expenses: GroupExpense[];
  transfers: Transfer[];
  settlement: ReturnType<typeof computeSettlement>;
  pendingTotalMinor: number;
  memberNames: Record<string, string>;
  /** Ingreso mensual resuelto por miembro: automático si tiene cuenta, manual si no. */
  memberIncomes: Record<string, number>;
  memberAccountNames: Record<string, string>;
  status: 'pending' | 'settled';
  settlementAccountName: string | null;
};

export async function getGroupSummary(
  repositories: Repositories,
  groupId: string,
): Promise<GroupSummary | null> {
  const group = await repositories.groups.get(groupId);
  if (!group) return null;
  const [expenses, transfers, accounts, recurrences] = await Promise.all([
    repositories.groupExpenses.listByGroup(groupId),
    repositories.transfers.listByGroup(groupId),
    repositories.accounts.list(),
    repositories.recurrences.list(),
  ]);
  const settlement = computeSettlement(group, expenses, transfers);
  const pendingTotalMinor = totalPendingForGroup(group, expenses, transfers);
  const memberNames = Object.fromEntries(group.members.map((member) => [member.id, member.name]));
  const memberIncomes = memberIncomesForMonth(group, recurrences, format(new Date(), 'yyyy-MM'));
  const memberAccountNames = Object.fromEntries(
    group.members
      .filter((member) => member.accountId)
      .map((member) => [
        member.id,
        accounts.find((account) => account.id === member.accountId)?.name ?? '',
      ]),
  );
  const settlementAccountName =
    accounts.find((account) => account.id === group.settlementAccountId)?.name ?? null;
  return {
    group,
    expenses: expenses.sort((a, b) => b.date.localeCompare(a.date)),
    transfers,
    settlement,
    pendingTotalMinor,
    memberNames,
    memberIncomes,
    memberAccountNames,
    status: pendingTotalMinor > 0 ? 'pending' : 'settled',
    settlementAccountName,
  };
}

export function buildGroupExpenseFromForm(input: {
  group: Group;
  payerMemberId: string;
  amountMinor: number;
  currency: string;
  exchangeRate?: number | null;
  splitMode: GroupExpense['splitMode'];
  memberIds: string[];
  percentages?: Record<string, number>;
  fixedAmounts?: Record<string, number>;
  incomes?: Record<string, number>;
  date: string;
  concept: string;
  accountId?: string | null;
  category?: string;
}): GroupExpenseInput {
  const total =
    input.currency === input.group.currency
      ? input.amountMinor
      : convertMinor(input.amountMinor, input.exchangeRate ?? 0);

  let shares = splitEqual(total, input.memberIds);
  if (input.splitMode === 'percentage') {
    shares = splitByPercentage(
      total,
      input.memberIds.map((memberId) => ({
        memberId,
        percentage: input.percentages?.[memberId] ?? 0,
      })),
    );
  } else if (input.splitMode === 'income') {
    shares = splitByIncome(
      total,
      input.memberIds.map((memberId) => ({
        memberId,
        incomeMinor: input.incomes?.[memberId] ?? 0,
      })),
    );
  } else if (input.splitMode === 'fixed') {
    shares = splitByFixed(
      total,
      input.memberIds.map((memberId) => ({
        memberId,
        amountMinor: input.fixedAmounts?.[memberId] ?? 0,
      })),
    );
  }

  return {
    groupId: input.group.id,
    payerMemberId: input.payerMemberId,
    amountMinor: total,
    originalAmountMinor: input.currency === input.group.currency ? undefined : input.amountMinor,
    originalCurrency: input.currency === input.group.currency ? undefined : input.currency,
    exchangeRate: input.currency === input.group.currency ? null : (input.exchangeRate ?? null),
    accountId: input.accountId ?? null,
    splitMode: input.splitMode,
    shares,
    date: input.date,
    concept: input.concept,
    category: input.category,
  };
}

export type Overview = {
  accounts: Account[];
  totalBalances: ReturnType<typeof aggregateBalances>;
  projections: ReturnType<typeof aggregateBalances>;
  month: ReturnType<typeof currentMonthMovements> & {
    estimate: ReturnType<typeof monthExpenseEstimate>;
  };
  upcoming: ReturnType<typeof upcomingPayments>;
  installments: InstallmentPlan[];
  recurrences: Recurrence[];
  recentMovements: Movement[];
  movementCount: number;
  dailyExpenses: ReturnType<typeof dailyTotals>;
  balancesByAccount: Record<string, ReturnType<typeof calculateAccountBalance>>;
};

function activeInstallments(
  plans: InstallmentPlan[],
  accounts: Account[],
  today: Date,
): InstallmentPlan[] {
  const accountIds = new Set(accounts.map((account) => account.id));
  return plans
    .filter(
      (plan) =>
        accountIds.has(plan.accountId) &&
        !plan.finishedAt &&
        plan.paidInstallments < plan.installments,
    )
    .sort((a, b) => {
      const aOverdue = installmentStatus(a, today) === 'overdue';
      const bOverdue = installmentStatus(b, today) === 'overdue';
      if (aOverdue !== bOverdue) return aOverdue ? -1 : 1;
      const aDue = nextInstallment(a)?.dueDate ?? '';
      const bDue = nextInstallment(b)?.dueDate ?? '';
      return aDue.localeCompare(bDue) || a.id.localeCompare(b.id);
    });
}

function activeRecurrences(recurrences: Recurrence[], accounts: Account[]): Recurrence[] {
  const accountIds = new Set(accounts.map((account) => account.id));
  return recurrences
    .filter(
      (recurrence) =>
        accountIds.has(recurrence.accountId) &&
        recurrence.type === 'expense' &&
        !recurrence.paused,
    )
    .sort(
      (a, b) =>
        a.nextDate.localeCompare(b.nextDate) ||
        a.concept.localeCompare(b.concept, 'es') ||
        a.id.localeCompare(b.id),
    );
}

export async function getOverview(
  repositories: Repositories,
  today = new Date(),
): Promise<Overview> {
  const [accounts, movements, recurrences, installments] = await Promise.all([
    repositories.accounts.list(),
    repositories.movements.list(),
    repositories.recurrences.list(),
    repositories.installments.list(),
  ]);
  const activeAccounts = accounts.filter((account) => !account.archivedAt);
  const currency = activeAccounts[0]?.currency ?? 'EUR';
  const projections = activeAccounts
    .filter((account) => account.includeInTotal)
    .map((account) => projectMonthEnd(account, movements, recurrences, installments, today));
  const projectedTotals = new Map<string, { minor: number; currency: string }>();
  for (const projection of projections) {
    const current = projectedTotals.get(projection.currency) ?? {
      minor: 0,
      currency: projection.currency,
    };
    projectedTotals.set(projection.currency, {
      minor: current.minor + projection.minor,
      currency: projection.currency,
    });
  }

  const todayKey = format(today, 'yyyy-MM-dd');
  const totalBalances = aggregateBalances(activeAccounts, movements, todayKey);
  const balanceAccounts = activeAccounts.filter(
    (account) => account.includeInTotal && account.currency === currency,
  );
  const balanceAccountIds = new Set(balanceAccounts.map((account) => account.id));
  const balanceMovements = movements.filter((movement) =>
    balanceAccountIds.has(movement.accountId),
  );
  const previousMonthEnd = format(endOfMonth(subMonths(today, 1)), 'yyyy-MM-dd');
  const openingBalanceMinor = balanceAccounts.reduce(
    (sum, account) => sum + calculateAccountBalance(account, movements, previousMonthEnd).minor,
    0,
  );

  return {
    accounts: activeAccounts,
    movementCount: movements.length,
    totalBalances,
    projections: [...projectedTotals.values()],
    month: {
      ...currentMonthMovements(
        balanceMovements,
        currency,
        today,
        openingBalanceMinor,
        accountBalanceAdjustments(balanceAccounts, movements),
      ),
      estimate: monthExpenseEstimate(movements, currency, today),
    },
    upcoming: upcomingPayments(recurrences, installments, activeAccounts, today),
    installments: activeInstallments(installments, activeAccounts, today),
    recurrences: activeRecurrences(recurrences, activeAccounts),
    recentMovements: movements
      .filter((movement) => activeAccounts.some((account) => account.id === movement.accountId))
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
      .slice(0, 4),
    dailyExpenses: dailyTotals(movements, currency, 7, today),
    balancesByAccount: Object.fromEntries(
      activeAccounts.map((account) => [
        account.id,
        calculateAccountBalance(account, movements, todayKey),
      ]),
    ),
  };
}

export function frequencyLabel(frequency: Frequency): string {
  return frequency === 'weekly' ? 'Semanal' : frequency === 'yearly' ? 'Anual' : 'Mensual';
}

export function budgetPeriodLabel(period: BudgetPeriod): string {
  return period === 'weekly' ? 'Esta semana' : period === 'yearly' ? 'Este año' : 'Este mes';
}

/** Inicio del periodo natural del límite; el fin es siempre el día de hoy. */
export function budgetPeriodStart(period: BudgetPeriod, today = new Date()): Date {
  if (period === 'weekly') return startOfWeek(today, { weekStartsOn: 1 });
  if (period === 'yearly') return startOfYear(today);
  return startOfMonth(today);
}

const statsToBudgetPeriod: Record<StatsPeriod, BudgetPeriod> = {
  week: 'weekly',
  month: 'monthly',
  year: 'yearly',
};

/** Rango cerrado a hoy del periodo elegido en el panel de estadísticas. */
export function periodRange(period: StatsPeriod, today = new Date()): PeriodRange {
  const budgetPeriod = statsToBudgetPeriod[period];
  const start = budgetPeriodStart(budgetPeriod, today);
  return {
    startKey: format(start, 'yyyy-MM-dd'),
    endKey: format(today, 'yyyy-MM-dd'),
    label: budgetPeriodLabel(budgetPeriod),
  };
}

type Rational = { numerator: number; denominator: number };

/** Importe de un periodo expresado en meses: semanal ×52/12 y anual ÷12. */
const monthlyFactor: Record<BudgetPeriod, Rational> = {
  weekly: { numerator: 52, denominator: 12 },
  monthly: { numerator: 1, denominator: 1 },
  yearly: { numerator: 1, denominator: 12 },
};

/**
 * Convierte el importe de un límite entre periodos con aritmética entera y una
 * sola división al final. Un mensual equivale a doce anuales y a 52/12 semanales.
 */
export function normalizeLimitAmount(
  amountMinor: number,
  from: BudgetPeriod,
  to: BudgetPeriod,
): number {
  const origin = monthlyFactor[from];
  const target = monthlyFactor[to];
  const numerator = amountMinor * origin.numerator * target.denominator;
  const denominator = origin.denominator * target.numerator;
  return Math.round(numerator / denominator);
}

function budgetState(percent: number): CategoryBudgetState {
  if (percent >= 100) return 'over';
  if (percent >= 80) return 'risk';
  return 'ok';
}

export function categoryBudgetStatus(
  budget: CategoryBudget,
  movements: Movement[],
  today = new Date(),
  period: StatsPeriod = 'month',
): CategoryBudgetStatus {
  const range = periodRange(period, today);
  const limitMinor = normalizeLimitAmount(
    budget.amountMinor,
    budget.period,
    statsToBudgetPeriod[period],
  );
  const spentMinor = movements.reduce((sum, movement) => {
    if (movement.type !== 'expense') return sum;
    if (movement.currency !== budget.currency) return sum;
    if (movement.category !== budget.category) return sum;
    if (movement.date < range.startKey || movement.date > range.endKey) return sum;
    return sum + movement.amountMinor;
  }, 0);
  const rawPercent = limitMinor <= 0 ? 100 : (spentMinor / limitMinor) * 100;
  const percent = Math.round(rawPercent);
  return {
    budget,
    limitMinor,
    spentMinor,
    remainingMinor: limitMinor - spentMinor,
    percent,
    state: budgetState(rawPercent),
  };
}

export type BudgetSummary = {
  limitMinor: number;
  spentMinor: number;
  remainingMinor: number;
  percent: number;
  state: CategoryBudgetState;
};

/** Agrega límites del mismo periodo y divisa; no suma importes incompatibles. */
export function budgetSummary(statuses: CategoryBudgetStatus[]): BudgetSummary {
  const limitMinor = statuses.reduce((sum, status) => sum + status.limitMinor, 0);
  const spentMinor = statuses.reduce((sum, status) => sum + status.spentMinor, 0);
  const rawPercent = limitMinor <= 0 ? 0 : (spentMinor / limitMinor) * 100;
  const percent = Math.round(rawPercent);
  return {
    limitMinor,
    spentMinor,
    remainingMinor: limitMinor - spentMinor,
    percent,
    state: budgetState(rawPercent),
  };
}

/**
 * Gasto del periodo elegido por categoría, para el desglose circular.
 * Ordena de mayor a menor y agrupa la cola en «Otros» a partir de la sexta.
 */
export function categoryTotals(
  movements: Movement[],
  currency: string,
  range: PeriodRange,
): CategoryTotals {
  const byCategory = new Map<string, { amountMinor: number; count: number }>();
  for (const movement of movements) {
    if (movement.type !== 'expense') continue;
    if (movement.currency !== currency) continue;
    if (movement.date < range.startKey || movement.date > range.endKey) continue;
    const entry = byCategory.get(movement.category) ?? { amountMinor: 0, count: 0 };
    entry.amountMinor += movement.amountMinor;
    entry.count += 1;
    byCategory.set(movement.category, entry);
  }
  const totalMinor = [...byCategory.values()].reduce((sum, entry) => sum + entry.amountMinor, 0);
  if (totalMinor === 0) return { totalMinor: 0, items: [] };

  const sorted = [...byCategory.entries()].sort(
    ([categoryA, entryA], [categoryB, entryB]) =>
      entryB.amountMinor - entryA.amountMinor || categoryA.localeCompare(categoryB),
  );
  const head = sorted.slice(0, 5);
  if (sorted.length > 5) {
    const tail = sorted.slice(5);
    const tailMinor = tail.reduce((sum, [, entry]) => sum + entry.amountMinor, 0);
    const tailCount = tail.reduce((sum, [, entry]) => sum + entry.count, 0);
    const othersIndex = head.findIndex(([category]) => category === 'Otros');
    if (othersIndex >= 0) {
      const current = head[othersIndex]![1];
      head[othersIndex] = [
        'Otros',
        { amountMinor: current.amountMinor + tailMinor, count: current.count + tailCount },
      ];
    } else {
      head.push(['Otros', { amountMinor: tailMinor, count: tailCount }]);
    }
  }

  return {
    totalMinor,
    items: head.map(([category, entry]) => ({
      category,
      amountMinor: entry.amountMinor,
      percent: Math.round((entry.amountMinor / totalMinor) * 100),
      count: entry.count,
    })),
  };
}

export type TopExpenseItem = {
  id: string;
  concept: string;
  category: string;
  date: string;
  amountMinor: number;
  /** Peso del gasto sobre el total del periodo, redondeado. */
  percent: number;
};

export type TopExpensesResult = {
  hasData: boolean;
  currency: string;
  period: string;
  totalMinor: number;
  /** Número de gastos del periodo, aunque el ranking solo pinte unos pocos. */
  count: number;
  items: TopExpenseItem[];
};

/**
 * Gastos del periodo en la divisa de referencia, de mayor a menor importe.
 * Devuelve la lista completa para que la vista decida cuántas filas caben en
 * el alto disponible sin fijar un top arbitrario.
 */
export function topExpenses(
  movements: Movement[],
  currency: string,
  range: PeriodRange,
): TopExpensesResult {
  const relevant = movements.filter(
    (movement) =>
      movement.type === 'expense' &&
      movement.currency === currency &&
      movement.date >= range.startKey &&
      movement.date <= range.endKey,
  );
  const totalMinor = relevant.reduce((sum, movement) => sum + movement.amountMinor, 0);
  const items = [...relevant]
    .sort((a, b) => b.amountMinor - a.amountMinor || b.date.localeCompare(a.date))
    .map((movement) => ({
      id: movement.id,
      concept: movement.concept,
      category: movement.category,
      date: movement.date,
      amountMinor: movement.amountMinor,
      percent:
        totalMinor > 0 ? Math.round((movement.amountMinor / totalMinor) * 100) : 0,
    }));

  return {
    hasData: items.length > 0,
    currency,
    period: range.label,
    totalMinor,
    count: relevant.length,
    items,
  };
}

export type CategoryBudgetInput = {
  category: string;
  amountMinor: number;
  currency: string;
  period: BudgetPeriod;
};

function validateCategoryBudgetInput(input: CategoryBudgetInput): CategoryBudgetInput {
  const category = input.category.trim();
  if (!category) {
    throw new ValidationError('La categoría es obligatoria', 'category');
  }
  if (!Number.isInteger(input.amountMinor) || input.amountMinor <= 0) {
    throw new ValidationError('El importe del límite debe ser mayor que cero', 'amountMinor');
  }
  const currency = input.currency.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) {
    throw new ValidationError('La divisa debe ser un código ISO de tres letras', 'currency');
  }
  if (input.period !== 'monthly' && input.period !== 'weekly' && input.period !== 'yearly') {
    throw new ValidationError('El periodo del límite no es válido', 'period');
  }
  return { category, amountMinor: input.amountMinor, currency, period: input.period };
}

function duplicateBudget(
  budgets: CategoryBudget[],
  category: string,
  currency: string,
  exceptId?: string,
): CategoryBudget | undefined {
  const normalized = category.trim().toLocaleLowerCase('es');
  return budgets.find(
    (budget) =>
      budget.id !== exceptId &&
      budget.currency === currency &&
      budget.category.trim().toLocaleLowerCase('es') === normalized,
  );
}

export async function createCategoryBudget(
  repositories: Repositories,
  input: CategoryBudgetInput,
): Promise<CategoryBudget> {
  const valid = validateCategoryBudgetInput(input);
  const existing = await repositories.categoryBudgets.list();
  if (duplicateBudget(existing, valid.category, valid.currency)) {
    throw new ValidationError(
      `Ya existe un límite para ${valid.category} en ${valid.currency}`,
      'category',
    );
  }
  const timestamp = nowIso();
  const budget: CategoryBudget = {
    id: createId('budget'),
    ...valid,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await repositories.categoryBudgets.put(budget);
  return budget;
}

export async function updateCategoryBudget(
  repositories: Repositories,
  budgetId: string,
  input: Partial<CategoryBudgetInput>,
): Promise<CategoryBudget> {
  const existing = await repositories.categoryBudgets.get(budgetId);
  if (!existing) throw new NotFoundError('El límite no existe');
  const valid = validateCategoryBudgetInput({
    category: input.category ?? existing.category,
    amountMinor: input.amountMinor ?? existing.amountMinor,
    currency: input.currency ?? existing.currency,
    period: input.period ?? existing.period,
  });
  const budgets = await repositories.categoryBudgets.list();
  if (duplicateBudget(budgets, valid.category, valid.currency, budgetId)) {
    throw new ValidationError(
      `Ya existe un límite para ${valid.category} en ${valid.currency}`,
      'category',
    );
  }
  const updated: CategoryBudget = {
    ...existing,
    ...valid,
    updatedAt: nowIso(),
  };
  await repositories.categoryBudgets.put(updated);
  return updated;
}

export async function deleteCategoryBudget(
  repositories: Repositories,
  budgetId: string,
): Promise<void> {
  const existing = await repositories.categoryBudgets.get(budgetId);
  if (!existing) throw new NotFoundError('El límite no existe');
  await repositories.categoryBudgets.delete(budgetId);
}

function validCategoryColor(color: string): CategoryColor {
  if (!(categoryColorKeys as readonly string[]).includes(color)) {
    throw new ValidationError('El color de la categoría no es válido', 'color');
  }
  return color as CategoryColor;
}

function activeCategoryUsage(
  categoryName: string,
  movements: Movement[],
  budgets: CategoryBudget[],
): { movements: number; budgets: number } {
  const normalized = categoryName.trim().toLocaleLowerCase('es');
  return {
    movements: movements.filter(
      (movement) => movement.category.trim().toLocaleLowerCase('es') === normalized,
    ).length,
    budgets: budgets.filter(
      (budget) => budget.category.trim().toLocaleLowerCase('es') === normalized,
    ).length,
  };
}

export async function createCategory(
  repositories: Repositories,
  input: { name: string; color?: CategoryColor },
): Promise<Category> {
  const name = input.name.trim();
  if (!name) throw new ValidationError('El nombre de la categoría es obligatorio', 'name');
  if (name.length > 40) {
    throw new ValidationError('El nombre no puede superar 40 caracteres', 'name');
  }
  const existing = await repositories.categories.list();
  if (
    existing.some(
      (category) => category.name.trim().toLocaleLowerCase('es') === name.toLocaleLowerCase('es'),
    )
  ) {
    throw new ValidationError(`Ya existe la categoría ${name}`, 'name');
  }
  const timestamp = nowIso();
  const category: Category = {
    id: createId('category'),
    name,
    color: input.color ? validCategoryColor(input.color) : 'amber',
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await repositories.categories.put(category);
  return category;
}

export async function updateCategoryColor(
  repositories: Repositories,
  categoryId: string,
  color: CategoryColor,
): Promise<Category> {
  const existing = await repositories.categories.get(categoryId);
  if (!existing) throw new NotFoundError('La categoría no existe');
  const updated: Category = {
    ...existing,
    color: validCategoryColor(color),
    updatedAt: nowIso(),
  };
  await repositories.categories.put(updated);
  return updated;
}

/**
 * Borra una categoría del catálogo. Si tiene movimientos o límites, exige una
 * categoría de destino y mueve esos datos antes de borrarla.
 */
export async function deleteCategory(
  repositories: Repositories,
  categoryId: string,
  reassignToId?: string,
): Promise<void> {
  const existing = await repositories.categories.get(categoryId);
  if (!existing) throw new NotFoundError('La categoría no existe');
  const [movements, budgets, categories] = await Promise.all([
    repositories.movements.list(),
    repositories.categoryBudgets.list(),
    repositories.categories.list(),
  ]);
  const usage = activeCategoryUsage(existing.name, movements, budgets);
  if (usage.movements === 0 && usage.budgets === 0) {
    await repositories.categories.delete(categoryId);
    return;
  }
  if (!reassignToId) {
    throw new ValidationError(
      'Elige una categoría de destino para los movimientos y límites',
      'reassignTo',
    );
  }
  if (reassignToId === categoryId) {
    throw new ValidationError('La categoría de destino debe ser distinta', 'reassignTo');
  }
  const target = categories.find((category) => category.id === reassignToId);
  if (!target) throw new NotFoundError('La categoría de destino no existe');

  const affectedMovements = movements.filter(
    (movement) =>
      movement.category.trim().toLocaleLowerCase('es') ===
      existing.name.trim().toLocaleLowerCase('es'),
  );
  for (const movement of affectedMovements) {
    await repositories.movements.put({ ...movement, category: target.name });
  }

  const affectedBudgets = budgets.filter(
    (budget) =>
      budget.category.trim().toLocaleLowerCase('es') ===
      existing.name.trim().toLocaleLowerCase('es'),
  );
  for (const budget of affectedBudgets) {
    const conflict = budgets.find(
      (other) =>
        other.id !== budget.id &&
        other.currency === budget.currency &&
        other.category.trim().toLocaleLowerCase('es') === target.name.toLocaleLowerCase('es'),
    );
    // Si el destino ya tiene un límite en esa divisa, prevalece el del destino.
    if (conflict) {
      await repositories.categoryBudgets.delete(budget.id);
    } else {
      await repositories.categoryBudgets.put({
        ...budget,
        category: target.name,
        updatedAt: nowIso(),
      });
    }
  }

  await repositories.categories.delete(categoryId);
}

export async function createContact(
  repositories: Repositories,
  input: { name?: string; inviteCode: string; source: ContactSource },
): Promise<Contact> {
  const providedName = input.name?.trim() ?? '';
  if (providedName.length > 40) {
    throw new ValidationError('El nombre del contacto no es válido');
  }
  const inviteCode = normalizeContactCode(input.inviteCode);
  if (!isContactCode(inviteCode)) {
    throw new ValidationError('El código de invitación no es válido');
  }
  const existing = await repositories.contacts.list();
  if (existing.some((contact) => contact.inviteCode === inviteCode)) {
    throw new ValidationError('Ese contacto ya está en tu lista');
  }
  const now = nowIso();
  const contact: Contact = {
    id: createId('ctc'),
    name: providedName || inviteCode,
    nameResolved: Boolean(providedName),
    inviteCode,
    status: 'pending',
    source: input.source,
    createdAt: now,
    updatedAt: now,
  };
  await repositories.contacts.put(contact);
  return contact;
}

export async function deleteContact(repositories: Repositories, id: string): Promise<void> {
  await repositories.contacts.delete(id);
}

export function payableToLabel(
  group: Group,
  transfer: { fromMemberId: string; toMemberId: string; amountMinor: number },
  currency: string,
) {
  return `${memberName(group, transfer.fromMemberId)} paga a ${memberName(
    group,
    transfer.toMemberId,
  )} ${(transfer.amountMinor / 100).toFixed(2)} ${currency}`;
}
