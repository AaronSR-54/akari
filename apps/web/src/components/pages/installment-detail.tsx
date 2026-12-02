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
  installmentInterest,
  installmentProgress,
  installmentStatus,
  nextInstallment,
  registerInstallment,
  reopenInstallmentPlan,
  updateInstallmentPlanFirstDueDate,
} from '@akari/domain';
import {
  Banner,
  Button,
  Card,
  DateField,
  DetailColumns,
  DetailField,
  Icon,
  Modal,
  ProgressInstallments,
  SectionHeader,
  Stack,
  StatePage,
  TabSwitch,
  TextField,
  useToast,
} from '@akari/ui';
import { useAccounts, useInstallmentDetail } from '../hooks';
import { useData } from '../providers';
import { ActionLink } from '../action-link';
import { PageTitle } from '../page-title';
import { PageHeaderResponsive } from '../page-header-responsive';
import { PageLoader } from '../page-loader';
import { InstallmentPlanDialog } from '../installment-plan-dialog';
import { PaymentCalendar } from '../payment-calendar';
import { planPaymentEntries } from '../../lib/payment-entries';
import { appTodayKey } from '../../lib/clock';
import { errorMessage, formatLongDate, formatShortDate } from '../../lib/format';

export function InstallmentDetailScreen({ planId }: { planId: string }) {
  const detail = useInstallmentDetail(planId);
  const accounts = useAccounts();
  const { repositories } = useData();
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState(false);
  const [confirmRegister, setConfirmRegister] = useState(false);
  const [paymentDateMode, setPaymentDateMode] = useState<'today' | 'scheduled'>('today');
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const [finalizeOpen, setFinalizeOpen] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [firstDueDate, setFirstDueDate] = useState('');
  const [dateError, setDateError] = useState<string | undefined>();

  if (detail === undefined) return <PageLoader />;

  if (detail === null) {
    return (
      <StatePage
        layout="panel"
        type="empty"
        title="El pago a plazos no existe"
        description="Puede que se haya eliminado o que el enlace ya no sea válido."
        primaryAction={<ActionLink href="/pagos">Volver a pagos</ActionLink>}
      />
    );
  }

  const { plan, account } = detail;
  const progress = installmentProgress(plan);
  const interest = installmentInterest(plan);
  const status = installmentStatus(plan);
  const next = nextInstallment(plan);
  const amounts = installmentAmounts(plan);
  const today = appTodayKey();
  const lastDueDate = installmentDueDate(plan, amounts.length - 1);
  const heroAmount = next?.amountMinor ?? amounts[0] ?? plan.totalMinor;
  const entries = planPaymentEntries(plan, today, { includeUnpaid: !plan.finishedAt });

  const openRegister = () => {
    setPaymentDateMode('today');
    setConfirmRegister(true);
  };

  const register = async () => {
    if (!next) return;
    setPaying(true);
    try {
      await registerInstallment(repositories, plan.id, {
        date: paymentDateMode === 'today' ? today : next.dueDate,
      });
      setConfirmRegister(false);
      toast({ title: 'Cuota registrada', tone: 'success' });
    } catch (error) {
      toast({
        title: 'No se ha podido registrar la cuota',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
    } finally {
      setPaying(false);
    }
  };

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
            <Button
              size="sm"
              variant="secondary"
              icon={<Icon name="pencil" size={16} />}
              onClick={() => setEditing(true)}
            >
              Editar
            </Button>
            {plan.finishedAt ? (
              <Button size="sm" variant="secondary" onClick={() => void reopen()} loading={busy}>
                Reactivar
              </Button>
            ) : null}
          </div>
        </section>

        <DetailColumns
          className="gap-4"
          aside={
            <PaymentCalendar
              entries={entries}
              onChangeBaseDate={openDateModal}
              emptyMessage="Sin cuotas programadas para este plan."
            />
          }
        >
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
              label="Cuotas pagadas"
              status={status}
              percent={progress.percent}
              remainingLabel={
                plan.finishedAt ? 'Finalizado · conserva su historial' : undefined
              }
            />

            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-0.5 rounded-xl bg-surface-sunken p-3">
                <p className="text-ui-10 text-text-secondary">Pagado</p>
                <p className="font-tabular text-ui-20-bold text-text-primary">
                  {formatMinor(progress.paidAmountMinor, plan.currency)}
                </p>
              </div>
              <div className="flex flex-col gap-0.5 rounded-xl bg-surface-sunken p-3">
                <p className="text-ui-10 text-text-secondary">Pendiente</p>
                <p className="font-tabular text-ui-20-bold text-text-primary">
                  {formatMinor(progress.remainingAmountMinor, plan.currency)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
              {account ? (
                <DetailField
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
              <DetailField label="Primera cuota" value={formatLongDate(plan.firstDueDate)} />
              <DetailField label="Última cuota" value={formatLongDate(lastDueDate)} />
              <DetailField label="Frecuencia" value={frequencyLabel(plan.frequency)} />
              {plan.downPaymentMinor != null ? (
                <DetailField
                  label="Entrada"
                  value={
                    <span className="font-tabular">
                      {formatMinor(plan.downPaymentMinor, plan.currency)}
                    </span>
                  }
                />
              ) : null}
              {plan.finalPaymentMinor != null ? (
                <DetailField
                  label="Pago final"
                  value={
                    <span className="font-tabular">
                      {formatMinor(plan.finalPaymentMinor, plan.currency)}
                    </span>
                  }
                />
              ) : null}
              {interest ? (
                <DetailField
                  label="Capital"
                  value={
                    <span className="font-tabular">
                      {formatMinor(interest.principalMinor, plan.currency)}
                    </span>
                  }
                />
              ) : null}
              {interest ? (
                <DetailField
                  label="Intereses"
                  value={
                    <span className="font-tabular">
                      {formatMinor(interest.interestMinor, plan.currency)} ·{' '}
                      {interest.percent.toLocaleString('es-ES')} %
                    </span>
                  }
                />
              ) : null}
              <DetailField
                label="Importe total"
                value={
                  <span className="font-tabular">{formatMinor(plan.totalMinor, plan.currency)}</span>
                }
              />
            </div>

            {plan.finishedAt ? (
              <p className="mt-auto rounded-xl bg-surface-sunken p-4 text-ui-12 text-text-secondary">
                Plan finalizado el {formatLongDate(plan.finishedAt)}. Los datos se conservan para
                consultarlos.
              </p>
            ) : next ? (
              <div className="mt-auto flex items-center justify-between gap-4 rounded-xl bg-surface-sunken p-4">
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="text-ui-10 text-text-secondary">Próxima cuota</p>
                  <p className="font-tabular text-ui-24-bold text-text-primary">
                    {formatMinor(next.amountMinor, plan.currency)}
                  </p>
                  <p className="text-ui-11 text-text-secondary">
                    {formatLongDate(next.dueDate)}
                  </p>
                </div>
                <Button size="sm" onClick={openRegister}>
                  Registrar cuota
                </Button>
              </div>
            ) : (
              <p className="mt-auto rounded-xl bg-status-positive-soft p-4 text-ui-12 text-status-positive-text">
                Plan completado. No quedan cuotas pendientes.
              </p>
            )}
          </Card>
        </DetailColumns>
      </Stack>

      <InstallmentPlanDialog
        accounts={(accounts ?? []).filter((candidate) => !candidate.archivedAt)}
        plan={plan}
        open={editing}
        onClose={() => setEditing(false)}
        onFinish={() => {
          setEditing(false);
          setFinalizeOpen(true);
        }}
        onDelete={() => {
          setEditing(false);
          openDelete();
        }}
      />

      {next ? (
        <Modal
          open={confirmRegister}
          onClose={() => setConfirmRegister(false)}
          title="Registrar cuota"
          footer={
            <>
              <Button
                variant="tertiary"
                onClick={() => setConfirmRegister(false)}
                disabled={paying}
              >
                Cancelar
              </Button>
              <Button onClick={() => void register()} loading={paying}>
                Registrar cuota
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-3">
            <p className="text-ui-13-strong text-text-primary">
              ¿Seguro que quieres registrar la cuota de{' '}
              {formatMinor(next.amountMinor, plan.currency)} correspondiente al{' '}
              {formatLongDate(next.dueDate)}?
            </p>
            <div className="flex flex-col gap-1.5">
              <p className="text-ui-11 text-text-secondary">Fecha del movimiento</p>
              <TabSwitch
                ariaLabel="Fecha del movimiento"
                options={[
                  { value: 'today', label: `Hoy · ${formatShortDate(today)}` },
                  {
                    value: 'scheduled',
                    label: `Fecha cuota · ${formatShortDate(next.dueDate)}`,
                  },
                ]}
                value={paymentDateMode}
                onChange={(value) => setPaymentDateMode(value as 'today' | 'scheduled')}
              />
            </div>
            <p className="text-ui-12 text-text-secondary">
              Se creará un movimiento en {account?.name ?? 'la cuenta del plan'} y el plan avanzará
              una cuota.
            </p>
          </div>
        </Modal>
      ) : null}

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
