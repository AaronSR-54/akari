'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  formatMinor,
  frequencyLabel,
  installmentProgress,
  installmentStatus,
  nextInstallment,
  type InstallmentPlan,
  type Recurrence,
} from '@akari/domain';
import {
  Badge,
  Button,
  Card,
  Icon,
  IconChevronLeft,
  ProgressInstallments,
  SegmentedControl,
  Stack,
} from '@akari/ui';
import { useAccounts, useInstallments, useRecurrences } from '../hooks';
import { PageTitle } from '../page-title';
import { PageHeaderResponsive } from '../page-header-responsive';
import { PageSkeleton } from '../page-skeleton';
import { InstallmentPlanDialog } from '../installment-plan-dialog';
import { RecurrenceDialog } from '../recurrence-dialog';
import { formatShortDate } from '../../lib/format';

type PaymentsTab = 'recurrences' | 'installments';

const tabCopy: Record<PaymentsTab, { add: string; description: string }> = {
  recurrences: {
    add: 'Añadir recurrente',
    description:
      'Suscripciones, facturas, alquiler e ingresos que se repiten. No tienen un final atado a un importe.',
  },
  installments: {
    add: 'Añadir plazo',
    description:
      'Compras, hipotecas y préstamos que reparten un importe en cuotas hasta terminarlo.',
  },
};

export function PaymentsScreen() {
  const accounts = useAccounts();
  const recurrences = useRecurrences();
  const plans = useInstallments();
  const [tab, setTab] = useState<PaymentsTab>('recurrences');
  const [creatingRecurrence, setCreatingRecurrence] = useState(false);
  const [creatingPlan, setCreatingPlan] = useState(false);

  if (!accounts || !recurrences || !plans) {
    return <PageSkeleton />;
  }

  const activeAccounts = accounts.filter((account) => !account.archivedAt);
  const activeIds = new Set(activeAccounts.map((account) => account.id));
  const accountName = (id: string) => accounts.find((account) => account.id === id)?.name ?? '—';
  const visibleRecurrences = recurrences
    .filter((recurrence) => activeIds.has(recurrence.accountId))
    .sort((a, b) => {
      if (Boolean(a.paused) !== Boolean(b.paused)) return a.paused ? 1 : -1;
      return a.nextDate.localeCompare(b.nextDate);
    });
  const visiblePlans = plans
    .filter((plan) => activeIds.has(plan.accountId))
    .sort((a, b) => {
      const nextA = nextInstallment(a)?.dueDate ?? '9999-12-31';
      const nextB = nextInstallment(b)?.dueDate ?? '9999-12-31';
      return nextA.localeCompare(nextB);
    });
  const activePlans = visiblePlans.filter((plan) => nextInstallment(plan)).length;
  const empty = tab === 'recurrences' ? visibleRecurrences.length === 0 : visiblePlans.length === 0;

  const openCreate = () => {
    if (tab === 'recurrences') setCreatingRecurrence(true);
    else setCreatingPlan(true);
  };

  return (
    <div>
      <PageTitle title="Pagos" />
      <Stack gap={4}>
        <div className="hidden md:block">
          <PageHeaderResponsive
            title="Pagos"
            description="Suscripciones, facturas y compras a plazos de todas tus cuentas."
          />
        </div>

        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <SegmentedControl
              ariaLabel="Tipo de pago"
              options={[
                { value: 'recurrences', label: `Recurrentes · ${visibleRecurrences.length}` },
                { value: 'installments', label: `A plazos · ${activePlans}` },
              ]}
              value={tab}
              onChange={(value) => setTab(value as PaymentsTab)}
              size="md"
            />
            {empty ? null : (
              <Button
                size="sm"
                aria-label={tabCopy[tab].add}
                icon={<Icon name="add" size={16} />}
                onClick={openCreate}
              >
                <span className="hidden md:inline">{tabCopy[tab].add}</span>
              </Button>
            )}
          </div>
          <p className="max-w-xl text-ui-11 text-text-secondary">{tabCopy[tab].description}</p>
        </div>

        <Card padding="lg">
          {tab === 'recurrences' ? (
            visibleRecurrences.length === 0 ? (
              <EmptyState
                title="Sin pagos recurrentes"
                description="Añade una suscripción, una factura o un ingreso periódico para verlo aquí."
                action="Añadir recurrente"
                onAction={() => setCreatingRecurrence(true)}
              />
            ) : (
              <div className="flex flex-col divide-y divide-border-subtle">
                {visibleRecurrences.map((recurrence) => (
                  <RecurrenceRow
                    key={recurrence.id}
                    recurrence={recurrence}
                    accountName={accountName(recurrence.accountId)}
                  />
                ))}
              </div>
            )
          ) : visiblePlans.length === 0 ? (
            <EmptyState
              title="Sin pagos a plazos"
              description="Añade una compra a plazos, una hipoteca o un préstamo para seguir su progreso aquí."
              action="Añadir plazo"
              onAction={() => setCreatingPlan(true)}
            />
          ) : (
            <div className="flex flex-col divide-y divide-border-subtle">
              {visiblePlans.map((plan) => (
                <PlanRow key={plan.id} plan={plan} accountName={accountName(plan.accountId)} />
              ))}
            </div>
          )}
        </Card>
      </Stack>

      <InstallmentPlanDialog
        accounts={activeAccounts}
        open={creatingPlan}
        onClose={() => setCreatingPlan(false)}
      />
      <RecurrenceDialog
        accounts={activeAccounts}
        open={creatingRecurrence}
        onClose={() => setCreatingRecurrence(false)}
      />
    </div>
  );
}

function EmptyState({
  title,
  description,
  action,
  onAction,
}: {
  title: string;
  description: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
      <p className="text-ui-13-strong text-text-primary">{title}</p>
      <p className="max-w-sm text-ui-11 text-text-secondary">{description}</p>
      <Button variant="secondary" onClick={onAction}>
        {action}
      </Button>
    </div>
  );
}

function RowChevron() {
  return (
    <IconChevronLeft
      size={16}
      className="shrink-0 rotate-180 text-text-tertiary"
    />
  );
}

function RecurrenceRow({
  recurrence,
  accountName,
}: {
  recurrence: Recurrence;
  accountName: string;
}) {
  return (
    <Link
      href={`/recurrentes/${recurrence.id}`}
      data-recurrence={recurrence.id}
      aria-label={`Ver detalle de ${recurrence.concept}`}
      className="-mx-3 flex items-center justify-between gap-4 rounded-lg px-3 py-3.5 transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate text-ui-13-strong text-text-primary">
            {recurrence.concept}
          </span>
          {recurrence.type === 'income' ? <Badge tone="positive">Ingreso</Badge> : null}
          {recurrence.paused ? <Badge tone="neutral">Pausada</Badge> : null}
        </div>
        <p className="text-ui-10 text-text-secondary">
          {accountName} · {frequencyLabel(recurrence.frequency)} ·{' '}
          {recurrence.paused
            ? 'sin próxima fecha mientras esté pausada'
            : `próxima ${formatShortDate(recurrence.nextDate)}`}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <span className="font-tabular text-ui-13-strong text-text-primary">
          {formatMinor(recurrence.amountMinor, recurrence.currency)}
        </span>
        <RowChevron />
      </div>
    </Link>
  );
}

function PlanRow({ plan, accountName }: { plan: InstallmentPlan; accountName: string }) {
  const progress = installmentProgress(plan);
  const status = installmentStatus(plan);
  const next = nextInstallment(plan);
  return (
    <Link
      href={`/cuotas/${plan.id}`}
      data-installment-plan={plan.id}
      aria-label={`Ver detalle de ${plan.concept}`}
      className="-mx-3 flex items-center justify-between gap-3 rounded-lg px-3 py-3.5 transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
    >
      <div className="min-w-0 flex-1">
        <ProgressInstallments
          paid={progress.paid}
          total={progress.total}
          label={plan.concept}
          status={status}
          percent={progress.percent}
          remainingLabel={
            next
              ? `Quedan ${progress.total - progress.paid} cuotas · ${formatMinor(progress.remainingAmountMinor, plan.currency)}`
              : 'Completado'
          }
          showStatus
        />
        <p className="pt-1 text-ui-10 text-text-secondary">
          {accountName}
          {next
            ? ` · próxima ${formatMinor(next.amountMinor, plan.currency)} · ${formatShortDate(next.dueDate)}`
            : ' · todas las cuotas registradas'}
        </p>
      </div>
      <RowChevron />
    </Link>
  );
}
