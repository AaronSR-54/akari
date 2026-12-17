import type { BankId } from './banks.js';
import type { CsvMapping } from './csv.js';

export type AccountType = 'personal' | 'joint' | 'deposit';
export type MovementType = 'expense' | 'income';
export type Frequency = 'weekly' | 'monthly' | 'yearly';
export type MemberRole = 'admin' | 'editor' | 'viewer';
export type SplitMode = 'equal' | 'percentage' | 'income' | 'fixed';
export type TransferStatus = 'pending' | 'settled';
export type ThemePreference = 'light' | 'dark' | 'system';
export type ShellMode = 'sidebar' | 'header';
export type ContactSource = 'qr' | 'code' | 'manual';
export type ContactStatus = 'pending' | 'linked';

/**
 * Persona añadida a la libreta local por QR o código. El vínculo con otra
 * cuenta llegará con la sincronización; por ahora solo se conserva la
 * invitación y queda pendiente.
 */
export type Contact = {
  id: string;
  name: string;
  /** false cuando solo se conoce el código y el nombre llegará al sincronizar. */
  nameResolved?: boolean;
  inviteCode: string;
  status: ContactStatus;
  source: ContactSource;
  linkedUserId?: string | null;
  createdAt: string;
  updatedAt: string;
};

/** Datos que viajan dentro del QR o del código de invitación. */
export type ContactInvitation = {
  name: string;
  code: string;
};

export type Member = {
  id: string;
  name: string;
  role: MemberRole;
  /** Marca al miembro que corresponde al perfil local dentro del grupo. */
  isSelf?: boolean;
  /** Cuenta de la app vinculada; su ingreso mensual se calcula automáticamente. */
  accountId?: string | null;
  /** Forma de resolver el ingreso mensual cuando hay cuenta vinculada. */
  incomeMode?: 'recurrences' | 'manual';
  /** Recurrencias de ingreso marcadas cuando `incomeMode` es `recurrences`. */
  incomeRecurrenceIds?: string[];
  /** Ingreso mensual neto declarado, en la divisa del grupo. */
  monthlyIncomeMinor?: number;
};

/** Corrección manual de saldo: el día `date` la cuenta pasa a tener `amountMinor`. */
export type BalanceAnchor = {
  /** Fecha de negocio (YYYY-MM-DD) en la que se actualizó el saldo. */
  date: string;
  /** Instante ISO 8601 de la actualización para ordenar dentro del mismo día. */
  at: string;
  amountMinor: number;
};

export type Account = {
  id: string;
  name: string;
  type: AccountType;
  currency: string;
  initialBalanceMinor: number;
  taeBps?: number | null;
  /** Banco del catálogo local; ausente en cuentas creadas antes de este campo. */
  bankId?: BankId | null;
  includeInTotal: boolean;
  members?: Member[];
  /** Anclajes de saldo en orden de edición; cada uno reinicia el acumulado. */
  balanceAnchors?: BalanceAnchor[] | null;
  archivedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Movement = {
  id: string;
  accountId: string;
  type: MovementType;
  /** Siempre positivo; el tipo determina el signo. */
  amountMinor: number;
  currency: string;
  date: string;
  concept: string;
  category: string;
  note?: string;
  /** Miembro de la cuenta que registró el movimiento; solo en cuentas conjuntas. */
  memberId?: string | null;
  recurrenceId?: string;
  installmentPlanId?: string;
  groupExpenseId?: string;
  createdAt: string;
};

/** Gasto o ingreso esperado que todavía no afecta al saldo hasta marcarlo. */
export type PlannedMovement = {
  id: string;
  accountId: string;
  type: MovementType;
  /** Siempre positivo; el tipo determina el signo. */
  amountMinor: number;
  currency: string;
  /** Fecha prevista de cobro o pago, en `YYYY-MM-DD`. */
  date: string;
  concept: string;
  category: string;
  note?: string;
  createdAt: string;
};

export type RecurrenceRate = {
  /** Mes `YYYY-MM` desde el que aplican `amountMinor` y `frequency`. */
  effectiveMonth: string;
  amountMinor: number;
  frequency: Frequency;
};

export type Recurrence = {
  id: string;
  accountId: string;
  type: MovementType;
  amountMinor: number;
  currency: string;
  concept: string;
  category: string;
  frequency: Frequency;
  nextDate: string;
  endDate?: string | null;
  /** Una recurrencia pausada no entra en próximos pagos, proyecciones ni avisos. */
  paused?: boolean;
  /** Histórico de importe y frecuencia con mes de vigencia; ausente en datos anteriores. */
  rateHistory?: RecurrenceRate[];
  createdAt: string;
};

export type BudgetPeriod = 'monthly' | 'weekly' | 'yearly';
export type CategoryBudgetState = 'ok' | 'risk' | 'over';

/** Periodo natural del panel de estadísticas del resumen. */
export type StatsPeriod = 'week' | 'month' | 'year';

/** Rango cerrado a hoy del periodo elegido, con su etiqueta visible. */
export type PeriodRange = {
  startKey: string;
  endKey: string;
  label: string;
};

/** Colores de categoría disponibles; cada clave apunta a un token del tema. */
export const categoryColorKeys = ['amber', 'clay', 'olive', 'sky', 'plum', 'rose', 'sand'] as const;

export type CategoryColor = (typeof categoryColorKeys)[number];

/** Categoría editable del catálogo: agrupa los movimientos y elige su color. */
export type Category = {
  id: string;
  name: string;
  color: CategoryColor;
  createdAt: string;
  updatedAt: string;
};

export const defaultCategories: Category[] = [
  { id: 'cat-food', name: 'Alimentación', color: 'amber' },
  { id: 'cat-home', name: 'Vivienda', color: 'clay' },
  { id: 'cat-transport', name: 'Transporte', color: 'olive' },
  { id: 'cat-leisure', name: 'Ocio', color: 'plum' },
  { id: 'cat-shopping', name: 'Compras', color: 'rose' },
  { id: 'cat-subscriptions', name: 'Suscripciones', color: 'sky' },
  { id: 'cat-health', name: 'Salud', color: 'sand' },
  { id: 'cat-income', name: 'Ingresos', color: 'olive' },
  { id: 'cat-installments', name: 'Plazos', color: 'sky' },
  { id: 'cat-other', name: 'Otros', color: 'sand' },
].map((category, index) => ({
  ...category,
  color: category.color as CategoryColor,
  createdAt: new Date(Date.UTC(2026, 0, 1, 0, index)).toISOString(),
  updatedAt: new Date(Date.UTC(2026, 0, 1, 0, index)).toISOString(),
}));

export type CategoryBudget = {
  id: string;
  category: string;
  /** Importe máximo del periodo, en unidad menor. */
  amountMinor: number;
  currency: string;
  period: BudgetPeriod;
  createdAt: string;
  updatedAt: string;
};

export type CategoryBudgetStatus = {
  budget: CategoryBudget;
  /** Importe del límite normalizado al periodo elegido, en unidad menor. */
  limitMinor: number;
  spentMinor: number;
  remainingMinor: number;
  percent: number;
  state: CategoryBudgetState;
};

export type CategoryTotal = {
  category: string;
  amountMinor: number;
  percent: number;
  count: number;
};

export type CategoryTotals = {
  totalMinor: number;
  items: CategoryTotal[];
};

export type InstallmentStatus = 'on-track' | 'overdue' | 'completed';

export type InstallmentPlan = {
  id: string;
  accountId: string;
  concept: string;
  /** Categoría del gasto; los planes anteriores a la v10 se tratan como «Otros». */
  category?: string;
  /** Importe total del plan, en unidad menor. */
  totalMinor: number;
  currency: string;
  installments: number;
  paidInstallments: number;
  firstDueDate: string;
  frequency: Frequency;
  /** Importe de la primera cuota (entrada), si difiere del resto. */
  downPaymentMinor?: number;
  /** Importe de la última cuota (pago final), si difiere del resto. */
  finalPaymentMinor?: number;
  /** Capital financiado sin intereses; permite calcular los intereses del plan. */
  principalMinor?: number;
  /** Fecha de la última cuota si no cae en la cadencia de la frecuencia. */
  lastDueDate?: string;
  /** Fecha en la que se finalizó el plan sin completar todas las cuotas. */
  finishedAt?: string;
  createdAt: string;
};

export type Group = {
  id: string;
  name: string;
  currency: string;
  members: Member[];
  settlementAccountId?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type GroupShare = {
  memberId: string;
  /** Parte en la divisa del grupo, en unidad menor. */
  amountMinor: number;
};

export type GroupExpense = {
  id: string;
  groupId: string;
  payerMemberId: string;
  /** Importe en la divisa del grupo, en unidad menor. */
  amountMinor: number;
  currency: string;
  originalAmountMinor?: number;
  originalCurrency?: string;
  /** Tipo de cambio aplicado en el momento de crear el gasto. */
  exchangeRate?: number | null;
  accountId?: string | null;
  splitMode: SplitMode;
  shares: GroupShare[];
  date: string;
  concept: string;
  category?: string;
  createdAt: string;
};

export type Transfer = {
  id: string;
  groupId: string;
  fromMemberId: string;
  toMemberId: string;
  amountMinor: number;
  currency: string;
  status: TransferStatus;
  settledAt?: string | null;
  createdAt: string;
};

/** Mapeo de columnas guardado para volver a importar el CSV de un banco. */
export type CsvImportProfile = {
  id: string;
  label: string;
  bankId?: BankId;
  mapping: CsvMapping;
  updatedAt: string;
};

/**
 * Vínculo recordado entre un patrón del extracto y un movimiento existente.
 * Sirve para que las próximas importaciones reconozcan la fila y no la vuelvan
 * a proponer.
 */
export type CsvImportLink = {
  id: string;
  accountId: string;
  /** Movimiento existente cuando la fila ya está registrada. */
  movementId?: string;
  /** Recurrencia cuando la fila es el pago de una suscripción o nómina. */
  recurrenceId?: string;
  /** Concepto original de la fila del banco que se asoció. */
  concept: string;
  /** Concepto normalizado (sin prefijos, tarjeta ni códigos) para comparar. */
  conceptKey: string;
  amountMinor: number;
  type: MovementType;
  currency: string;
  createdAt: string;
};

export type Settings = {
  id: 'app';
  theme: ThemePreference;
  shellMode: ShellMode;
  onboardingCompleted: boolean;
  demoLoaded: boolean;
  /** Nombre editable del perfil; se resuelve con el valor por defecto si falta. */
  displayName?: string;
  /** Divisa principal para nuevas cuentas y formato por defecto. */
  primaryCurrency?: string;
  /** Día del mes del ingreso principal (1-31); se ajusta al último día si el mes es corto. */
  primaryIncomeDay?: number | null;
  /** Versión del seed de ejemplo; permite refrescar demos antiguas. */
  demoSeedVersion?: number;
  /** Identificadores de avisos ya vistos; se recorta a los más recientes. */
  seenNotificationIds?: string[];
  /** Identificadores de avisos descartados con «Limpiar»; se recortan a los más recientes. */
  dismissedNotificationIds?: string[];
  /** Mapeos CSV guardados en este dispositivo. */
  csvImportProfiles?: CsvImportProfile[];
  /** Vínculos recordados entre filas del banco y movimientos existentes. */
  csvImportLinks?: CsvImportLink[];
  /** Registra solos los pagos periódicos y las cuotas al llegar su fecha. */
  autoRegisterPayments?: boolean;
  /** Código propio de invitación para compartir por QR o en texto. */
  contactCode?: string;
};

export const DEMO_PROFILE_NAME = 'Marta';

export const defaultSettings: Settings = {
  id: 'app',
  theme: 'system',
  shellMode: 'sidebar',
  onboardingCompleted: false,
  demoLoaded: false,
  primaryCurrency: 'EUR',
  primaryIncomeDay: null,
  autoRegisterPayments: true,
};

/** El registro automático está activo salvo que se desactive explícitamente. */
export function autoRegisterPaymentsEnabled(
  settings?: Pick<Settings, 'autoRegisterPayments'> | null,
): boolean {
  return settings?.autoRegisterPayments !== false;
}

export type AccountInput = {
  name: string;
  type: AccountType;
  currency: string;
  initialBalanceMinor: number;
  taeBps?: number | null;
  bankId?: BankId | null;
  includeInTotal?: boolean;
  members?: Member[];
};

export type MovementInput = {
  accountId: string;
  type: MovementType;
  amountMinor: number;
  date: string;
  concept: string;
  category: string;
  note?: string;
  /** Miembro autor cuando la cuenta es conjunta. */
  memberId?: string | null;
  repeat?: {
    frequency: Frequency;
    endDate?: string | null;
  } | null;
};

export type GroupExpenseInput = {
  groupId: string;
  payerMemberId: string;
  amountMinor: number;
  originalAmountMinor?: number;
  originalCurrency?: string;
  exchangeRate?: number | null;
  accountId?: string | null;
  splitMode: SplitMode;
  shares: GroupShare[];
  date: string;
  concept: string;
  category?: string;
};
