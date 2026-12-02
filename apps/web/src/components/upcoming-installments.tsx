import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import {
  formatMinor,
  frequencyLabel,
  installmentProgress,
  installmentStatus,
  nextInstallment,
  type InstallmentPlan,
  type Recurrence,
} from '@akari/domain';
import { Badge, Card, ProgressInstallments, SectionHeader } from '@akari/ui';
import { appTodayKey } from '../lib/clock';
import { formatLongDate, parseDateOnly } from '../lib/format';

type ProgressMode = 'fraction' | 'remaining' | 'amount';

function planProgressLabel(plan: InstallmentPlan, mode: ProgressMode): string {
  const progress = installmentProgress(plan);
  if (mode === 'remaining') {
    const remaining = progress.total - progress.paid;
    return remaining === 1 ? 'Queda 1 cuota' : `Quedan ${remaining} cuotas`;
  }
  if (mode === 'amount') {
    return `${formatMinor(progress.paidAmountMinor, plan.currency)} de ${formatMinor(plan.totalMinor, plan.currency)}`;
  }
  return `${progress.paid} de ${progress.total}`;
}

function nextProgressMode(mode: ProgressMode): ProgressMode {
  if (mode === 'fraction') return 'remaining';
  if (mode === 'remaining') return 'amount';
  return 'fraction';
}

function PlanRow({ plan }: { plan: InstallmentPlan }) {
  const [mode, setMode] = useState<ProgressMode>('fraction');
  const progress = installmentProgress(plan);
  const today = appTodayKey();
  const status = installmentStatus(plan, parseDateOnly(today));
  const next = nextInstallment(plan);
  if (!next) return null;

  const label = planProgressLabel(plan, mode);
  const overdue = next.dueDate < today;

  return (
    <div className="relative -mx-3 rounded-lg transition-colors duration-fast hover:bg-surface-sunken">
      <Link
        href={`/cuotas/${plan.id}`}
        data-installment-plan={plan.id}
        aria-label={`Ver detalle de ${plan.concept}`}
        className="flex flex-col gap-2.5 px-3 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring"
      >
        <ProgressInstallments
          paid={progress.paid}
          total={progress.total}
          label={plan.concept}
          status={status}
          percent={progress.percent}
          showStatus={false}
          foot={null}
          value={<span className="invisible">{label}</span>}
        />
        <div className="flex items-center justify-between gap-2">
          <p className="text-ui-10 text-text-secondary">
            {next
              ? `Próxima: ${formatMinor(next.amountMinor, plan.currency)} · ${formatLongDate(next.dueDate)}`
              : 'Todas las cuotas registradas'}
          </p>
          {overdue ? <Badge tone="negative">Atrasado</Badge> : null}
        </div>
      </Link>
      <button
        type="button"
        onClick={() => setMode((current) => nextProgressMode(current))}
        aria-label={`Progreso de ${plan.concept}: ${label}. Pulsa para cambiar el detalle.`}
        className="absolute right-3 top-3 z-10 cursor-pointer rounded-sm text-ui-12-strong text-text-secondary transition-colors duration-fast hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        {label}
      </button>
    </div>
  );
}

function RecurrenceRow({ recurrence }: { recurrence: Recurrence }) {
  const overdue = recurrence.nextDate < appTodayKey();
  return (
    <Link
      href={`/recurrentes/${recurrence.id}`}
      data-recurrence={recurrence.id}
      aria-label={`Ver detalle de ${recurrence.concept}`}
      className="-mx-3 flex flex-col gap-2 rounded-lg px-3 py-3 transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="truncate text-ui-12-strong text-text-primary">{recurrence.concept}</span>
        <span className="shrink-0 text-ui-11 text-text-secondary">
          {frequencyLabel(recurrence.frequency)}
        </span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-ui-10 text-text-secondary">
          Próxima: {formatMinor(recurrence.amountMinor, recurrence.currency)} ·{' '}
          {formatLongDate(recurrence.nextDate)}
        </p>
        {overdue ? <Badge tone="negative">Atrasado</Badge> : null}
      </div>
    </Link>
  );
}

export function UpcomingInstallments({
  plans,
  recurrences = [],
  action,
  emptyMessage,
  limit,
  title = 'Próximas cuotas',
  fill = true,
}: {
  plans: InstallmentPlan[];
  recurrences?: Recurrence[];
  action?: ReactNode;
  emptyMessage?: string;
  /** Número máximo de pagos a listar; el resto queda en `/pagos`. */
  limit?: number;
  title?: string;
  /** Ocupa el alto de su columna; en el resumen se ajusta al contenido. */
  fill?: boolean;
}) {
  const activePlans = plans.filter((plan) => !plan.finishedAt && nextInstallment(plan));
  const activeRecurrences = recurrences.filter(
    (recurrence) => recurrence.type === 'expense' && !recurrence.paused,
  );
  const totalActive = activePlans.length + activeRecurrences.length;
  if (totalActive === 0 && !emptyMessage) return null;

  const today = appTodayKey();
  const entries: Array<
    | {
        kind: 'plan';
        key: string;
        concept: string;
        date: string;
        overdue: boolean;
        plan: InstallmentPlan;
      }
    | {
        kind: 'recurrence';
        key: string;
        concept: string;
        date: string;
        overdue: boolean;
        recurrence: Recurrence;
      }
  > = [
    ...activePlans.map((plan) => {
      const next = nextInstallment(plan)!;
      return {
        kind: 'plan' as const,
        key: `plan-${plan.id}`,
        concept: plan.concept,
        date: next.dueDate,
        overdue: next.dueDate < today,
        plan,
      };
    }),
    ...activeRecurrences.map((recurrence) => ({
      kind: 'recurrence' as const,
      key: `recurrence-${recurrence.id}`,
      concept: recurrence.concept,
      date: recurrence.nextDate,
      overdue: recurrence.nextDate < today,
      recurrence,
    })),
  ].sort(
    (a, b) =>
      Number(b.overdue) - Number(a.overdue) ||
      a.date.localeCompare(b.date) ||
      a.concept.localeCompare(b.concept, 'es') ||
      a.key.localeCompare(b.key),
  );
  const listed = limit ? entries.slice(0, limit) : entries;
  const countLabel = (() => {
    const many = limit && totalActive > listed.length;
    const noun = activeRecurrences.length > 0 ? 'pago' : 'plan';
    const plural = activeRecurrences.length > 0 ? 'pagos' : 'planes';
    if (many) return `${listed.length} de ${totalActive} ${plural} activos`;
    return totalActive === 1 ? `1 ${noun} activo` : `${totalActive} ${plural} activos`;
  })();

  return (
    <section aria-labelledby="proximas-cuotas" className={`w-full${fill ? ' h-full' : ''}`}>
      <Card
        padding="lg"
        className={`flex flex-col${fill ? ' h-full' : ''}`}
        data-panel="installments"
      >
        <SectionHeader
          id="proximas-cuotas"
          title={title}
          action={
            <div className="flex flex-wrap items-center justify-end gap-3">
              <span className="text-ui-11 text-text-secondary">{countLabel}</span>
              {action}
            </div>
          }
        />
        {totalActive === 0 ? (
          <p className="pt-4 text-ui-11 text-text-secondary">{emptyMessage}</p>
        ) : (
          <div className="flex flex-col gap-1 pt-4">
            {listed.map((entry) =>
              entry.kind === 'plan' ? (
                <PlanRow key={entry.key} plan={entry.plan} />
              ) : (
                <RecurrenceRow key={entry.key} recurrence={entry.recurrence} />
              ),
            )}
          </div>
        )}
      </Card>
    </section>
  );
}
