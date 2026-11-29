'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  deleteInstallmentPlan,
  finishInstallmentPlan,
  formatMinor,
  frequencyLabel,
  installmentAmounts,
  installmentDueDate,
  installmentProgress,
  installmentStatus,
  nextInstallment,
  reopenInstallmentPlan,
  updateInstallmentPlanFirstDueDate,
} from '@akari/domain';
import {
  Banner,
  Button,
  Card,
  DateField,
  InfoRow,
  Modal,
  ProgressInstallments,
  SectionHeader,
  Stack,
  StatePage,
  TextField,
  useToast,
} from '@akari/ui';
import { useInstallmentDetail } from '../hooks';
import { useData } from '../providers';
import { ActionLink } from '../action-link';
import { PageTitle } from '../page-title';
import { PageHeaderResponsive } from '../page-header-responsive';
import { PageSkeleton } from '../page-skeleton';
import { PaymentCalendar } from '../payment-calendar';
import { planPaymentEntries } from '../../lib/payment-entries';
import { appTodayKey } from '../../lib/clock';
import { errorMessage, formatLongDate } from '../../lib/format';

export function InstallmentDetailScreen({ planId }: { planId: string }) {
  const detail = useInstallmentDetail(planId);
  const { repositories } = useData();
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const [finalizeOpen, setFinalizeOpen] = useState(false);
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
  const entries = planPaymentEntries(plan, today, { includeUnpaid: !plan.finishedAt });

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

  const finish = async () => {
    setBusy(true);
    try {
      await finishInstallmentPlan(repositories, plan.id, appTodayKey());
      toast({ title: 'Plan finalizado', tone: 'success' });
      setFinalizeOpen(false);
    } catch (error) {
      toast({
        title: 'No se ha podido finalizar',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  const reopen = async () => {
    setBusy(true);
    try {
      await reopenInstallmentPlan(repositories, plan.id);
      toast({ title: 'Plan reactivado', tone: 'success' });
    } catch (error) {
      toast({
        title: 'No se ha podido reactivar',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  const openDelete = () => {
    setDeleteText('');
    setConfirmDelete(true);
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
      <Stack gap={3}>
        <div className="lg:hidden">
          <PageHeaderResponsive title={plan.concept} />
        </div>
        <section
          aria-label="Importe y progreso del plan"
          className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-6"
        >
          <div className="flex min-w-0 flex-col gap-1.5">
            <p className="font-tabular text-[40px] font-bold leading-none text-text-primary xl:text-[52px]">
              {formatMinor(heroAmount, plan.currency)}
            </p>
            <p className="text-ui-13-strong text-text-primary">
              <span className="font-bold">Pago a plazos</span>
              <span className="font-normal italic">
                {' · '}
                {plan.installments} cuotas
                {account ? ` · ${account.name}` : ''}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
            {plan.finishedAt ? (
              <Button variant="secondary" onClick={() => void reopen()} loading={busy}>
                Reactivar
              </Button>
            ) : status !== 'completed' ? (
              <Button variant="tertiary" onClick={() => setFinalizeOpen(true)}>
                Marcar como finalizado
              </Button>
            ) : null}
            <Button variant="tertiary" onClick={openDelete}>
              Eliminar plan
            </Button>
          </div>
        </section>

        <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          <PaymentCalendar
            entries={entries}
            onChangeBaseDate={openDateModal}
            emptyMessage="Sin cuotas programadas para este plan."
          />

          <Card padding="md" className="flex h-full flex-col gap-2.5">
            <SectionHeader title="Progreso" />
            {plan.finishedAt ? (
              <Banner tone="info" title="Plan finalizado">
                Ya no cuenta en próximos pagos ni avisos. Sus cuotas y movimientos se conservan
                para consultarlos; puedes reactivarlo cuando quieras.
              </Banner>
            ) : null}
            <ProgressInstallments
              paid={progress.paid}
              total={progress.total}
              label={plan.concept}
              status={status}
              percent={progress.percent}
              remainingLabel={
                plan.finishedAt
                  ? 'Finalizado · conserva su historial'
                  : `Quedan ${progress.total - progress.paid} cuotas · ${formatMinor(progress.remainingAmountMinor, plan.currency)}`
              }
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
                  className="border-b border-border-subtle py-2"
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
                className="border-b border-border-subtle py-2"
                label="Primera cuota"
                value={formatLongDate(plan.firstDueDate)}
              />
              <InfoRow
                className="border-b border-border-subtle py-2"
                label="Última cuota"
                value={formatLongDate(lastDueDate)}
              />
              <InfoRow
                className="border-b border-border-subtle py-2"
                label="Frecuencia"
                value={frequencyLabel(plan.frequency)}
              />
              <InfoRow
                className="border-b border-border-subtle py-2"
                label="Cuotas pagadas"
                value={`${progress.paid} de ${progress.total}`}
              />
              <InfoRow
                className="py-2"
                label="Importe total"
                value={formatMinor(plan.totalMinor, plan.currency)}
              />
            </div>

            {plan.finishedAt ? (
              <p className="mt-auto rounded-xl bg-surface-sunken p-4 text-ui-12 text-text-secondary">
                Plan finalizado el {formatLongDate(plan.finishedAt)}. Los datos se conservan para
                consultarlos.
              </p>
            ) : next ? (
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
        open={finalizeOpen}
        onClose={() => setFinalizeOpen(false)}
        title="Marcar plan como finalizado"
        footer={
          <>
            <Button variant="tertiary" onClick={() => setFinalizeOpen(false)} disabled={busy}>
              Cancelar
            </Button>
            <Button onClick={() => void finish()} loading={busy}>
              Marcar como finalizado
            </Button>
          </>
        }
      >
        El plan dejará de aparecer en próximos pagos y avisos, pero sus cuotas, su progreso y los
        movimientos ya registrados se conservan para consultarlos.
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
            <Button
              onClick={() => void remove()}
              loading={busy}
              disabled={deleteText.trim().toLowerCase() !== 'eliminar'}
            >
              Eliminar plan
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-ui-12 text-text-secondary">
            El plan se eliminará de este dispositivo. Los movimientos de las cuotas ya pagadas se
            conservan en la cuenta.
          </p>
          <TextField
            label="Escribe «eliminar» para confirmar"
            value={deleteText}
            onChange={(event) => setDeleteText(event.target.value)}
            placeholder="eliminar"
            autoComplete="off"
          />
        </div>
      </Modal>
    </div>
  );
}
