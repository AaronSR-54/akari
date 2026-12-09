import {
  addDays,
  addMonths,
  format,
  setDate,
  startOfDay,
  startOfMonth,
  subDays,
  subMonths,
} from 'date-fns';
import { countInstallmentsBefore, defaultCategories } from '@akari/domain';
import type {
  Account,
  Group,
  GroupExpense,
  InstallmentPlan,
  Movement,
  PlannedMovement,
  Recurrence,
  Transfer,
} from '@akari/domain';
import type { AkariRepositories } from './repositories.js';

/** Subir esta versión refresca automáticamente las demos antiguas. */
export const DEMO_SEED_VERSION = 9;

const iso = (date: Date) => format(date, 'yyyy-MM-dd');
const isoAt = (date: Date) => date.toISOString();

function dayInMonth(today: Date, day: number) {
  return setDate(startOfMonth(today), day);
}

export function demoAccounts(today = new Date()): Account[] {
  const createdAt = isoAt(subMonths(today, 6));
  return [
    {
      id: 'demo-acc-day',
      name: 'Cuenta diaria',
      type: 'personal',
      currency: 'EUR',
      bankId: 'bbva',
      initialBalanceMinor: 120000,
      includeInTotal: true,
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: 'demo-acc-joint',
      name: 'Cuenta conjunta',
      type: 'joint',
      currency: 'EUR',
      bankId: 'caixabank',
      initialBalanceMinor: 80000,
      includeInTotal: true,
      members: [
        { id: 'demo-mem-ana', name: 'Ana', role: 'admin' },
        { id: 'demo-mem-luis', name: 'Luis', role: 'editor' },
      ],
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: 'demo-acc-deposit',
      name: 'Depósito a plazo',
      type: 'deposit',
      currency: 'EUR',
      bankId: 'santander',
      initialBalanceMinor: 1000000,
      taeBps: 250,
      includeInTotal: true,
      createdAt,
      updatedAt: createdAt,
    },
  ];
}

export function demoMovements(today = new Date()): Movement[] {
  const current = (day: number) => iso(dayInMonth(today, day));
  const previous = (day: number) => iso(dayInMonth(subMonths(today, 1), day));
  const monthsAgo = (months: number, day: number) =>
    iso(dayInMonth(subMonths(today, months), day));
  const base = isoAt(today);

  return [
    {
      id: 'demo-mov-salary',
      accountId: 'demo-acc-day',
      type: 'income',
      amountMinor: 240000,
      currency: 'EUR',
      date: current(1),
      concept: 'Nómina',
      category: 'Ingresos',
      createdAt: base,
    },
    {
      id: 'demo-mov-rent',
      accountId: 'demo-acc-day',
      type: 'expense',
      amountMinor: 85000,
      currency: 'EUR',
      date: current(2),
      concept: 'Alquiler',
      category: 'Vivienda',
      createdAt: base,
    },
    {
      id: 'demo-mov-groceries',
      accountId: 'demo-acc-day',
      type: 'expense',
      amountMinor: 12000,
      currency: 'EUR',
      date: iso(subDays(today, 6)),
      concept: 'Compra semanal',
      category: 'Alimentación',
      createdAt: base,
    },
    {
      id: 'demo-mov-dinner',
      accountId: 'demo-acc-day',
      type: 'expense',
      amountMinor: 4500,
      currency: 'EUR',
      date: iso(subDays(today, 3)),
      concept: 'Cena con amigos',
      category: 'Ocio',
      createdAt: base,
    },
    {
      id: 'demo-mov-shopping',
      accountId: 'demo-acc-day',
      type: 'expense',
      amountMinor: 6000,
      currency: 'EUR',
      date: iso(subDays(today, 2)),
      concept: 'Zapatillas',
      category: 'Compras',
      createdAt: base,
    },
    {
      id: 'demo-mov-streaming',
      accountId: 'demo-acc-day',
      type: 'expense',
      amountMinor: 1299,
      currency: 'EUR',
      date: iso(subDays(today, 1)),
      concept: 'Suscripción vídeo',
      category: 'Suscripciones',
      createdAt: base,
    },
    {
      id: 'demo-mov-prev-rent',
      accountId: 'demo-acc-day',
      type: 'expense',
      amountMinor: 85000,
      currency: 'EUR',
      date: previous(2),
      concept: 'Alquiler',
      category: 'Vivienda',
      createdAt: base,
    },
    {
      id: 'demo-mov-prev-groceries',
      accountId: 'demo-acc-day',
      type: 'expense',
      amountMinor: 15000,
      currency: 'EUR',
      date: previous(8),
      concept: 'Compra semanal',
      category: 'Alimentación',
      createdAt: base,
    },
    {
      id: 'demo-mov-prev-dinner',
      accountId: 'demo-acc-day',
      type: 'expense',
      amountMinor: 3000,
      currency: 'EUR',
      date: previous(12),
      concept: 'Cena',
      category: 'Ocio',
      createdAt: base,
    },
    {
      id: 'demo-mov-joint-groceries',
      accountId: 'demo-acc-joint',
      type: 'expense',
      amountMinor: 6000,
      currency: 'EUR',
      date: iso(subDays(today, 4)),
      concept: 'Compra del piso',
      category: 'Alimentación',
      memberId: 'demo-mem-ana',
      createdAt: base,
    },
    {
      id: 'demo-mov-joint-contribution',
      accountId: 'demo-acc-joint',
      type: 'income',
      amountMinor: 50000,
      currency: 'EUR',
      date: current(1),
      concept: 'Aportación mensual',
      category: 'Ingresos',
      memberId: 'demo-mem-luis',
      createdAt: base,
    },
    {
      id: 'demo-mov-week-refund',
      accountId: 'demo-acc-day',
      type: 'income',
      amountMinor: 30000,
      currency: 'EUR',
      date: iso(subDays(today, 5)),
      concept: 'Devolución Hacienda',
      category: 'Ingresos',
      createdAt: base,
    },
    {
      id: 'demo-mov-week-brunch',
      accountId: 'demo-acc-day',
      type: 'expense',
      amountMinor: 5000,
      currency: 'EUR',
      date: iso(today),
      concept: 'Brunch de domingo',
      category: 'Alimentación',
      createdAt: base,
    },
    {
      id: 'demo-mov-week-sale',
      accountId: 'demo-acc-day',
      type: 'income',
      amountMinor: 15000,
      currency: 'EUR',
      date: iso(today),
      concept: 'Venta de bici',
      category: 'Ingresos',
      createdAt: base,
    },
    {
      id: 'demo-mov-two-months-salary',
      accountId: 'demo-acc-day',
      type: 'income',
      amountMinor: 240000,
      currency: 'EUR',
      date: monthsAgo(2, 1),
      concept: 'Nómina',
      category: 'Ingresos',
      createdAt: base,
    },
    {
      id: 'demo-mov-two-months-rent',
      accountId: 'demo-acc-day',
      type: 'expense',
      amountMinor: 85000,
      currency: 'EUR',
      date: monthsAgo(2, 2),
      concept: 'Alquiler',
      category: 'Vivienda',
      createdAt: base,
    },
    {
      id: 'demo-mov-two-months-groceries',
      accountId: 'demo-acc-day',
      type: 'expense',
      amountMinor: 13500,
      currency: 'EUR',
      date: monthsAgo(2, 9),
      concept: 'Compra semanal',
      category: 'Alimentación',
      createdAt: base,
    },
    {
      id: 'demo-mov-two-months-dinner',
      accountId: 'demo-acc-day',
      type: 'expense',
      amountMinor: 4200,
      currency: 'EUR',
      date: monthsAgo(2, 14),
      concept: 'Cena',
      category: 'Ocio',
      createdAt: base,
    },
    {
      id: 'demo-mov-three-months-salary',
      accountId: 'demo-acc-day',
      type: 'income',
      amountMinor: 240000,
      currency: 'EUR',
      date: monthsAgo(3, 1),
      concept: 'Nómina',
      category: 'Ingresos',
      createdAt: base,
    },
    {
      id: 'demo-mov-three-months-rent',
      accountId: 'demo-acc-day',
      type: 'expense',
      amountMinor: 85000,
      currency: 'EUR',
      date: monthsAgo(3, 2),
      concept: 'Alquiler',
      category: 'Vivienda',
      createdAt: base,
    },
    {
      id: 'demo-mov-three-months-groceries',
      accountId: 'demo-acc-day',
      type: 'expense',
      amountMinor: 12800,
      currency: 'EUR',
      date: monthsAgo(3, 9),
      concept: 'Compra semanal',
      category: 'Alimentación',
      createdAt: base,
    },
    {
      id: 'demo-mov-three-months-dinner',
      accountId: 'demo-acc-day',
      type: 'expense',
      amountMinor: 3900,
      currency: 'EUR',
      date: monthsAgo(3, 14),
      concept: 'Cena',
      category: 'Ocio',
      createdAt: base,
    },
  ];
}

export function demoRecurrences(today = new Date()): Recurrence[] {
  const createdAt = isoAt(subMonths(today, 3));
  return [
    {
      id: 'demo-rec-netflix',
      accountId: 'demo-acc-day',
      type: 'expense',
      amountMinor: 1299,
      currency: 'EUR',
      concept: 'Suscripción vídeo',
      category: 'Suscripciones',
      frequency: 'monthly',
      nextDate: iso(addDays(today, 5)),
      createdAt,
    },
    {
      id: 'demo-rec-rent',
      accountId: 'demo-acc-day',
      type: 'expense',
      amountMinor: 85000,
      currency: 'EUR',
      concept: 'Alquiler',
      category: 'Vivienda',
      frequency: 'monthly',
      nextDate: iso(dayInMonth(addMonths(today, 1), 2)),
      createdAt,
    },
    {
      id: 'demo-rec-salary',
      accountId: 'demo-acc-day',
      type: 'income',
      amountMinor: 240000,
      currency: 'EUR',
      concept: 'Nómina',
      category: 'Ingresos',
      frequency: 'monthly',
      nextDate: iso(dayInMonth(addMonths(today, 1), 1)),
      createdAt,
    },
    {
      id: 'demo-rec-gym',
      accountId: 'demo-acc-day',
      type: 'expense',
      amountMinor: 3990,
      currency: 'EUR',
      concept: 'Gimnasio',
      category: 'Salud',
      frequency: 'monthly',
      nextDate: iso(dayInMonth(addMonths(today, 2), 5)),
      createdAt,
    },
    {
      id: 'demo-rec-music',
      accountId: 'demo-acc-day',
      type: 'expense',
      amountMinor: 1099,
      currency: 'EUR',
      concept: 'Música en streaming',
      category: 'Suscripciones',
      frequency: 'monthly',
      nextDate: iso(dayInMonth(addMonths(today, 2), 8)),
      createdAt,
    },
    {
      id: 'demo-rec-electricity',
      accountId: 'demo-acc-day',
      type: 'expense',
      amountMinor: 6240,
      currency: 'EUR',
      concept: 'Luz',
      category: 'Vivienda',
      frequency: 'monthly',
      nextDate: iso(dayInMonth(addMonths(today, 2), 12)),
      createdAt,
    },
    {
      id: 'demo-rec-internet',
      accountId: 'demo-acc-day',
      type: 'expense',
      amountMinor: 3490,
      currency: 'EUR',
      concept: 'Internet fibra',
      category: 'Vivienda',
      frequency: 'monthly',
      nextDate: iso(dayInMonth(addMonths(today, 2), 15)),
      createdAt,
    },
    {
      id: 'demo-rec-water',
      accountId: 'demo-acc-day',
      type: 'expense',
      amountMinor: 2450,
      currency: 'EUR',
      concept: 'Agua',
      category: 'Vivienda',
      frequency: 'monthly',
      nextDate: iso(dayInMonth(addMonths(today, 2), 18)),
      createdAt,
    },
    {
      id: 'demo-rec-insurance',
      accountId: 'demo-acc-day',
      type: 'expense',
      amountMinor: 32000,
      currency: 'EUR',
      concept: 'Seguro del coche',
      category: 'Transporte',
      frequency: 'yearly',
      nextDate: iso(dayInMonth(addMonths(today, 2), 22)),
      createdAt,
    },
    {
      id: 'demo-rec-piano',
      accountId: 'demo-acc-day',
      type: 'expense',
      amountMinor: 2500,
      currency: 'EUR',
      concept: 'Clases de piano',
      category: 'Ocio',
      frequency: 'weekly',
      nextDate: iso(addDays(today, 18)),
      createdAt,
    },
    {
      id: 'demo-rec-freelance',
      accountId: 'demo-acc-day',
      type: 'income',
      amountMinor: 45000,
      currency: 'EUR',
      concept: 'Factura cliente',
      category: 'Ingresos',
      frequency: 'monthly',
      nextDate: iso(dayInMonth(addMonths(today, 2), 25)),
      createdAt,
    },
  ];
}

export function demoPlannedMovements(today = new Date()): PlannedMovement[] {
  const createdAt = isoAt(subDays(today, 2));
  return [
    {
      id: 'demo-planned-team-dinner',
      accountId: 'demo-acc-day',
      type: 'expense',
      amountMinor: 4500,
      currency: 'EUR',
      date: iso(dayInMonth(today, 26)),
      concept: 'Cena de equipo',
      category: 'Ocio',
      note: 'Pendiente de pagar la parte de Ana',
      createdAt,
    },
    {
      id: 'demo-planned-refund',
      accountId: 'demo-acc-day',
      type: 'income',
      amountMinor: 18000,
      currency: 'EUR',
      date: iso(dayInMonth(today, 28)),
      concept: 'Devolución Hacienda',
      category: 'Ingresos',
      createdAt,
    },
  ];
}

export function demoInstallments(today = new Date()): InstallmentPlan[] {
  const createdAt = isoAt(subMonths(today, 6));
  const monthAfter = (day: number) => dayInMonth(addMonths(today, 2), day);
  const plans: InstallmentPlan[] = [
    {
      id: 'demo-plan-laptop',
      accountId: 'demo-acc-day',
      concept: 'Portátil',
      totalMinor: 90000,
      currency: 'EUR',
      installments: 6,
      paidInstallments: 2,
      firstDueDate: iso(subMonths(today, 1)),
      frequency: 'monthly',
      createdAt: isoAt(subMonths(today, 4)),
    },
    {
      id: 'demo-plan-phone',
      accountId: 'demo-acc-day',
      concept: 'Móvil',
      totalMinor: 96000,
      currency: 'EUR',
      installments: 12,
      paidInstallments: 8,
      firstDueDate: iso(subMonths(today, 7)),
      frequency: 'monthly',
      createdAt,
    },
    {
      id: 'demo-plan-sofa',
      accountId: 'demo-acc-joint',
      concept: 'Sofá',
      totalMinor: 72000,
      currency: 'EUR',
      installments: 6,
      paidInstallments: 2,
      firstDueDate: iso(subMonths(today, 1)),
      frequency: 'monthly',
      createdAt: isoAt(subMonths(today, 2)),
    },
    {
      id: 'demo-plan-trip',
      accountId: 'demo-acc-joint',
      concept: 'Viaje',
      totalMinor: 150000,
      currency: 'EUR',
      installments: 3,
      paidInstallments: 0,
      firstDueDate: iso(addDays(today, 12)),
      frequency: 'monthly',
      createdAt: isoAt(subDays(today, 5)),
    },
    {
      id: 'demo-plan-camera',
      accountId: 'demo-acc-day',
      concept: 'Cámara',
      totalMinor: 120000,
      currency: 'EUR',
      installments: 10,
      paidInstallments: 3,
      firstDueDate: iso(subMonths(monthAfter(18), 3)),
      frequency: 'monthly',
      createdAt: isoAt(subMonths(today, 5)),
    },
    {
      id: 'demo-plan-kitchen',
      accountId: 'demo-acc-joint',
      concept: 'Cocina',
      totalMinor: 240000,
      currency: 'EUR',
      installments: 12,
      paidInstallments: 2,
      firstDueDate: iso(subMonths(monthAfter(20), 2)),
      frequency: 'monthly',
      createdAt: isoAt(subMonths(today, 3)),
    },
    {
      id: 'demo-plan-course',
      accountId: 'demo-acc-day',
      concept: 'Curso de idiomas',
      totalMinor: 90000,
      currency: 'EUR',
      installments: 9,
      paidInstallments: 0,
      firstDueDate: iso(monthAfter(16)),
      frequency: 'monthly',
      createdAt: isoAt(subDays(today, 9)),
    },
    {
      id: 'demo-plan-console',
      accountId: 'demo-acc-day',
      concept: 'Consola',
      totalMinor: 48000,
      currency: 'EUR',
      installments: 8,
      paidInstallments: 1,
      firstDueDate: iso(subMonths(monthAfter(25), 1)),
      frequency: 'monthly',
      createdAt: isoAt(subMonths(today, 2)),
    },
    {
      id: 'demo-plan-bike',
      accountId: 'demo-acc-day',
      concept: 'Bicicleta eléctrica',
      totalMinor: 240000,
      currency: 'EUR',
      installments: 6,
      paidInstallments: 5,
      firstDueDate: iso(subMonths(monthAfter(10), 5)),
      frequency: 'monthly',
      createdAt: isoAt(subMonths(today, 7)),
    },
    {
      id: 'demo-plan-orthodontics',
      accountId: 'demo-acc-joint',
      concept: 'Ortodoncia',
      totalMinor: 300000,
      currency: 'EUR',
      installments: 24,
      paidInstallments: 6,
      firstDueDate: iso(subMonths(monthAfter(4), 6)),
      frequency: 'monthly',
      createdAt: isoAt(subMonths(today, 8)),
    },
    {
      id: 'demo-plan-washer',
      accountId: 'demo-acc-day',
      concept: 'Lavadora',
      totalMinor: 36000,
      currency: 'EUR',
      installments: 6,
      paidInstallments: 6,
      firstDueDate: iso(subMonths(today, 6)),
      frequency: 'monthly',
      createdAt: isoAt(subMonths(today, 8)),
    },
    {
      // Plan en curso dado de alta hoy: las cuotas anteriores al alta ya
      // estaban pagadas y no tienen movimientos; solo las futuras cuentan.
      id: 'demo-plan-car',
      accountId: 'demo-acc-day',
      concept: 'Coche',
      totalMinor: 1200000,
      currency: 'EUR',
      installments: 60,
      paidInstallments: 0,
      firstDueDate: iso(dayInMonth(subMonths(today, 24), 20)),
      frequency: 'monthly',
      createdAt: isoAt(today),
    },
  ];
  const car = plans.find((plan) => plan.id === 'demo-plan-car');
  if (car) {
    car.paidInstallments = countInstallmentsBefore(car, iso(today));
  }
  return plans;
}

export function demoGroups(today = new Date()): Group[] {
  const createdAt = isoAt(subMonths(today, 2));
  return [
    {
      id: 'demo-grp-flat',
      name: 'Piso compartido',
      currency: 'EUR',
      members: [
        { id: 'demo-mem-ana', name: 'Ana', role: 'admin', monthlyIncomeMinor: 220000 },
        { id: 'demo-mem-luis', name: 'Luis', role: 'editor', monthlyIncomeMinor: 140000 },
        {
          id: 'demo-mem-marta',
          name: 'Marta',
          role: 'editor',
          isSelf: true,
          accountId: 'demo-acc-day',
        },
      ],
      settlementAccountId: 'demo-acc-joint',
      createdAt,
      updatedAt: createdAt,
    },
  ];
}

export function demoGroupExpenses(today = new Date()): GroupExpense[] {
  const createdAt = isoAt(today);
  return [
    {
      id: 'demo-gexp-dinner',
      groupId: 'demo-grp-flat',
      payerMemberId: 'demo-mem-ana',
      amountMinor: 9000,
      currency: 'EUR',
      splitMode: 'equal',
      shares: [
        { memberId: 'demo-mem-ana', amountMinor: 3000 },
        { memberId: 'demo-mem-luis', amountMinor: 3000 },
        { memberId: 'demo-mem-marta', amountMinor: 3000 },
      ],
      date: iso(subDays(today, 5)),
      concept: 'Cena del piso',
      category: 'Ocio',
      createdAt,
    },
    {
      id: 'demo-gexp-market',
      groupId: 'demo-grp-flat',
      payerMemberId: 'demo-mem-luis',
      amountMinor: 6000,
      currency: 'EUR',
      splitMode: 'equal',
      shares: [
        { memberId: 'demo-mem-ana', amountMinor: 2000 },
        { memberId: 'demo-mem-luis', amountMinor: 2000 },
        { memberId: 'demo-mem-marta', amountMinor: 2000 },
      ],
      date: iso(subDays(today, 3)),
      concept: 'Supermercado',
      category: 'Alimentación',
      createdAt,
    },
  ];
}

export function demoTransfers(today = new Date()): Transfer[] {
  return [
    {
      id: 'demo-trf-settled',
      groupId: 'demo-grp-flat',
      fromMemberId: 'demo-mem-luis',
      toMemberId: 'demo-mem-ana',
      amountMinor: 1000,
      currency: 'EUR',
      status: 'settled',
      settledAt: isoAt(subDays(today, 1)),
      createdAt: isoAt(subDays(today, 2)),
    },
  ];
}

export async function seedDemoData(
  repositories: AkariRepositories,
  today = new Date(),
): Promise<void> {
  const accounts = demoAccounts(today);
  const movements = demoMovements(today);
  const plannedMovements = demoPlannedMovements(today);
  const recurrences = demoRecurrences(today);
  const installments = demoInstallments(today);
  const groups = demoGroups(today);
  const expenses = demoGroupExpenses(today);
  const transfers = demoTransfers(today);

  await Promise.all([
    ...defaultCategories.map((category) => repositories.categories.put(category)),
    ...accounts.map((account) => repositories.accounts.put(account)),
    ...movements.map((movement) => repositories.movements.put(movement)),
    ...plannedMovements.map((planned) => repositories.plannedMovements.put(planned)),
    ...recurrences.map((recurrence) => repositories.recurrences.put(recurrence)),
    ...installments.map((plan) => repositories.installments.put(plan)),
    ...groups.map((group) => repositories.groups.put(group)),
    ...expenses.map((expense) => repositories.groupExpenses.put(expense)),
    ...transfers.map((transfer) => repositories.transfers.put(transfer)),
  ]);
}

export function demoDateToday(today = new Date()): string {
  return format(startOfDay(today), 'yyyy-MM-dd');
}
