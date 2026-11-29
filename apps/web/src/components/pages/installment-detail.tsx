'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  deleteInstallmentPlan,
  formatMinor,
  frequencyLabel,
  installmentAmounts,
  installmentDueDate,
  installmentProgress,
  installmentStatus,
  nextInstallment,
  registerInstallment,
  updateInstallmentPlanFirstDueDate,
} from '@akari/domain';
import {
  Badge,
  Button,
  Card,
  DateField,
  InfoRow,
  Modal,
  ProgressInstallments,
  SectionHeader,
  Stack,
  StatePage,
  useToast,
} from '@akari/ui';
import { useInstallmentDetail } from '../hooks';
import { useData } from '../providers';
import { ActionLink } from '../action-link';
import { PageTitle } from '../page-title';
import { PageHeaderResponsive } from '../page-header-responsive';
import { PageSkeleton } from '../page-skeleton';
import { PaymentCalendar, type PaymentCalendarEntry } from '../payment-calendar';
import { appTodayKey } from '../../lib/clock';
import { errorMessage, formatLongDate } from '../../lib/format';

const statusLabel = {
  'on-track': 'Al día',
  overdue: 'Atrasado',
  completed: 'Completado',
} as const;

const statusTone = {
  'on-track': 'neutral',
  overdue: 'negative',
  completed: 'positive',
} as const;

export function InstallmentDetailScreen({ planId }: { planId: string }) {
  const detail = useInstallmentDetail(planId);
  const { repositories } = useData();
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [firstDueDate, setFirstDueDate] = useState('');
  const [dateError, setDateError] = useState<string | undefined>();

  if (detail === undefined) return <PageSkeleton />;

  if (detail === null) {
    return (
      <StatePage
        type="empty"
        title="El pago a plazos no existe"
        description="Puede que se haya eliminado o que el enlace ya no sea válido."
        primaryAction={<ActionLink href="/pagos">Volver a pagos</ActionLink>}
      />
    );
  }

  const { plan, account } = detail;
  const progress = installmentProgress(plan);
  const status = installmentStatus(plan);
  const next = nextInstallment(plan);
  const amounts = installmentAmounts(plan);
  const today = appTodayKey();
  const lastDueDate = installmentDueDate(plan, amounts.length - 1);
  const heroAmount = next?.amountMinor ?? amounts[0] ?? plan.totalMinor;
  const entries: PaymentCalendarEntry[] = amounts.map((amount, index) => {
    const dueDate = installmentDueDate(plan, index);
    const paid = index < plan.paidInstallments;
    return {
      id: `installment-${index + 1}`,
      date: dueDate,
      label: `Cuota ${index + 1}`,
      amountMinor: amount,
      currency: plan.currency,
      status: paid ? 'paid' : dueDate < today ? 'overdue' : 'pending',
    };
  });

  const openDateModal = () => {
    setFirstDueDate(plan.firstDueDate);
    setDateError(undefined);
    setDateOpen(true);
  };

  const saveDate = async () => {
    if (!firstDueDate) {
      setDateError('La fecha es obligatoria');
      return;
    }
    setBusy(true);
    setDateError(undefined);
    try {
      await updateInstallmentPlanFirstDueDate(repositories, plan.id, firstDueDate);
      toast({ title: 'Fecha actualizada', tone: 'success' });
      setDateOpen(false);
    } catch (error) {
      setDateError(errorMessage(error, 'No se ha podido cambiar la fecha'));
    } finally {
      setBusy(false);
    }
  };

  const register = async () => {
    setBusy(true);
    try {
      await registerInstallment(repositories, plan.id);
      toast({ title: 'Cuota registrada', tone: 'success' });
    } catch (error) {
      toast({
        title: 'No se ha podido registrar',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await deleteInstallmentPlan(repositories, plan.id);
      toast({ title: 'Plan eliminado', tone: 'success' });
      router.push('/pagos');
    } catch (error) {
      toast({
        title: 'No se ha podido eliminar',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
      setBusy(false);
    }
  };

  return (
    <div>
      <PageTitle title={plan.concept} />
      <Stack gap={5.5}>
        <PageHeaderResponsive
          title={plan.concept}
          breadcrumbs={
            <span>
              <Link href="/pagos" className="underline-offset-4 hover:underline">
                Pagos
              </Link>{' '}
              <span className="px-1">/</span> Cuotas <span className="px-1">/</span>{' '}
              {plan.concept}
            </span>
          }
          actions={
            <>
              {next ? (
                <Button onClick={() => void register()} loading={busy}>
                  Registrar cuota
                </Button>
              ) : null}
              <Button variant="tertiary" onClick={() => setConfirmDelete(true)}>
                Eliminar plan
              </Button>
            </>
          }
        />

        <section
          aria-label="Importe y progreso del plan"
          className="flex flex-col gap-1 md:flex-row md:items-end md:justify-between md:gap-6"
        >
          <div className="flex min-w-0 flex-col gap-1.5">
            <p className="text-ui-13-strong text-text-primary">
              <span className="font-bold">Pago a plazos</span>
              <span className="font-normal italic">
                {' · '}
                {plan.installments} cuotas
                {account ? ` · ${account.name}` : ''}
              </span>
            </p>
            <p className="font-tabular text-[40px] font-bold leading-none text-text-primary xl:text-[52px]">
              {formatMinor(heroAmount, plan.currency)}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <Badge tone={statusTone[status]}>{statusLabel[status]}</Badge>
              <span className="text-ui-11 text-text-secondary">
                {next
                  ? `Cuota ${next.number} de ${plan.installments} · ${formatLongDate(next.dueDate)}`
                  : 'Todas las cuotas están registradas'}
              </span>
            </div>
          </div>
        </section>

        <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr] lg:items-start">
          <PaymentCalendar
            entries={entries}
            baseDate={plan.firstDueDate}
            baseDateLabel="Primera cuota"
            onChangeBaseDate={openDateModal}
            emptyMessage="Sin cuotas programadas para este plan."
          />

          <Card padding="md" className="flex h-full flex-col gap-4">
            <SectionHeader title="Progreso" />
            <ProgressInstallments
              paid={progress.paid}
              total={progress.total}
              label={plan.concept}
              status={status}
              percent={progress.percent}
              remainingLabel={`Quedan ${progress.total - progress.paid} cuotas · ${formatMinor(progress.remainingAmountMinor, plan.currency)}`}
            />

            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-0.5 rounded-xl bg-surface-sunken p-3">
                <p className="text-ui-10 text-text-secondary">Pagado</p>
                <p className="font-tabular text-ui-20-bold text-text-primary">
                  {formatMinor(progress.paidAmountMinor, plan.currency)}
                </p>
                <p className="text-ui-9 text-text-secondary">
                  {progress.paid} de {progress.total} cuotas
                </p>
              </div>
              <div className="flex flex-col gap-0.5 rounded-xl bg-surface-sunken p-3">
                <p className="text-ui-10 text-text-secondary">Pendiente</p>
                <p className="font-tabular text-ui-20-bold text-text-primary">
                  {formatMinor(progress.remainingAmountMinor, plan.currency)}
                </p>
                <p className="text-ui-9 text-text-secondary">
                  {progress.total - progress.paid} cuotas
                </p>
              </div>
            </div>

            <div className="flex flex-col">
              {account ? (
                <InfoRow
                  className="border-b border-border-subtle py-2.5"
                  label="Cuenta"
                  value={
                    <Link
                      href={`/cuentas/${account.id}`}
                      className="text-accent-strong underline-offset-4 hover:underline"
                    >
                      {account.name}
                    </Link>
                  }
                />
              ) : null}
              <InfoRow
                className="border-b border-border-subtle py-2.5"
                label="Primera cuota"
                value={formatLongDate(plan.firstDueDate)}
              />
              <InfoRow
                className="border-b border-border-subtle py-2.5"
                label="Última cuota"
                value={formatLongDate(lastDueDate)}
              />
              <InfoRow
                className="border-b border-border-subtle py-2.5"
                label="Frecuencia"
                value={frequencyLabel(plan.frequency)}
              />
              <InfoRow
                className="border-b border-border-subtle py-2.5"
                label="Cuotas pagadas"
                value={`${progress.paid} de ${progress.total}`}
              />
              <InfoRow
                className="py-2.5"
                label="Importe total"
                value={formatMinor(plan.totalMinor, plan.currency)}
              />
            </div>

            {next ? (
              <div className="mt-auto flex flex-col gap-1 rounded-xl bg-surface-sunken p-4">
                <p className="text-ui-10 text-text-secondary">Próxima cuota</p>
                <p className="font-tabular text-ui-24-bold text-text-primary">
                  {formatMinor(next.amountMinor, plan.currency)}
                </p>
                <p className="text-ui-11 text-text-secondary">
                  Cuota {next.number} de {plan.installments} · {formatLongDate(next.dueDate)}
                </p>
              </div>
            ) : (
              <p className="mt-auto rounded-xl bg-status-positive-soft p-4 text-ui-12 text-status-positive-text">
                Plan completado. No quedan cuotas pendientes.
              </p>
            )}
          </Card>
        </div>
      </Stack>

      <Modal
        open={dateOpen}
        onClose={() => setDateOpen(false)}
        title="Cambiar fecha base"
        footer={
          <>
            <Button variant="tertiary" onClick={() => setDateOpen(false)} disabled={busy}>
              Cancelar
            </Button>
            <Button onClick={() => void saveDate()} loading={busy}>
              Guardar fecha
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-ui-12 text-text-secondary">
            El calendario se recalcula desde la nueva primera cuota. El progreso y los pagos ya
            realizados se conservan.
          </p>
          <DateField
            label="Primera cuota"
            value={firstDueDate}
            onValueChange={setFirstDueDate}
            error={dateError}
            required
          />
        </div>
      </Modal>

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Eliminar plan"
        footer={
          <>
            <Button
              variant="tertiary"
              onClick={() => setConfirmDelete(false)}
              disabled={busy}
            >
              Cancelar
            </Button>
            <Button onClick={() => void remove()} loading={busy}>
              Eliminar plan
            </Button>
          </>
        }
      >
        El plan se eliminará de este dispositivo. Los movimientos de las cuotas ya pagadas se
        conservan en la cuenta.
      </Modal>
    </div>
  );
}
