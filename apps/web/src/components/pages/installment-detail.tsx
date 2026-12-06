'use client';

import Link from 'next/link';
import { formatMinor, frequencyLabel } from '@akari/domain';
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
  SlidingTabs,
  TextField,
} from '@akari/ui';
import { useAccounts, useInstallmentDetail } from '../../hooks';
import { useInstallmentDetailActions } from '../../hooks/screens/use-installment-detail-actions';
import { ActionLink } from '../action-link';
import { PageTitle } from '../page-title';
import { PageHeaderResponsive } from '../page-header-responsive';
import { PageLoader } from '../page-loader';
import { InstallmentPlanDialog } from '../installment-plan-dialog';
import { PaymentCalendar } from '../payment-calendar';
import { appTodayKey } from '../../lib/clock';
import { buildInstallmentDetailView } from '../../lib/installment-detail';
import { formatLongDate, formatShortDate } from '../../lib/format';

export function InstallmentDetailScreen({ planId }: { planId: string }) {
  const detail = useInstallmentDetail(planId);
  const accounts = useAccounts();
  const today = appTodayKey();
  const actions = useInstallmentDetailActions({ planId, today });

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
  const {
    progress,
    interest,
    status,
    next,
    lastDueDate,
    heroAmount,
    entries,
  } = buildInstallmentDetailView({ plan, today });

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
            <p className="font-tabular text-ui-40-bold-tight text-text-primary xl:text-ui-52-bold-tight">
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
              onClick={() => actions.setEditing(true)}
            >
              Editar
            </Button>
            {plan.finishedAt ? (
              <Button size="sm" variant="secondary" onClick={() => void actions.reopen()} loading={actions.busy}>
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
              onChangeBaseDate={() => actions.openDateModal(plan.firstDueDate)}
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
                <Button size="sm" onClick={actions.openRegister}>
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
        open={actions.editing}
        onClose={() => actions.setEditing(false)}
        onFinish={() => {
          actions.setEditing(false);
          actions.setFinalizeOpen(true);
        }}
        onDelete={() => {
          actions.setEditing(false);
          actions.openDelete();
        }}
      />

      {next ? (
        <Modal
          open={actions.confirmRegister}
          onClose={() => actions.setConfirmRegister(false)}
          title="Registrar cuota"
          footer={
            <>
              <Button
                variant="tertiary"
                onClick={() => actions.setConfirmRegister(false)}
                disabled={actions.paying}
              >
                Cancelar
              </Button>
              <Button onClick={() => void actions.register(next.dueDate)} loading={actions.paying}>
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
              <SlidingTabs
                ariaLabel="Fecha del movimiento"
                options={[
                  { value: 'today', label: `Hoy · ${formatShortDate(today)}` },
                  {
                    value: 'scheduled',
                    label: `Fecha cuota · ${formatShortDate(next.dueDate)}`,
                  },
                ]}
                value={actions.paymentDateMode}
                onChange={(value) => actions.setPaymentDateMode(value as 'today' | 'scheduled')}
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
        open={actions.dateOpen}
        onClose={() => actions.setDateOpen(false)}
        title="Cambiar fecha base"
        footer={
          <>
            <Button variant="tertiary" onClick={() => actions.setDateOpen(false)} disabled={actions.busy}>
              Cancelar
            </Button>
            <Button onClick={() => void actions.saveDate()} loading={actions.busy}>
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
            value={actions.firstDueDate}
            onValueChange={actions.setFirstDueDate}
            error={actions.dateError}
            required
          />
        </div>
      </Modal>

      <Modal
        open={actions.finalizeOpen}
        onClose={() => actions.setFinalizeOpen(false)}
        title="Marcar plan como finalizado"
        footer={
          <>
            <Button variant="tertiary" onClick={() => actions.setFinalizeOpen(false)} disabled={actions.busy}>
              Cancelar
            </Button>
            <Button onClick={() => void actions.finish()} loading={actions.busy}>
              Marcar como finalizado
            </Button>
          </>
        }
      >
        El plan dejará de aparecer en próximos pagos y avisos, pero sus cuotas, su progreso y los
        movimientos ya registrados se conservan para consultarlos.
      </Modal>

      <Modal
        open={actions.confirmDelete}
        onClose={() => actions.setConfirmDelete(false)}
        title="Eliminar plan"
        footer={
          <>
            <Button
              variant="tertiary"
              onClick={() => actions.setConfirmDelete(false)}
              disabled={actions.busy}
            >
              Cancelar
            </Button>
            <Button
              onClick={() => void actions.remove()}
              loading={actions.busy}
              disabled={actions.deleteText.trim().toLowerCase() !== 'eliminar'}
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
            value={actions.deleteText}
            onChange={(event) => actions.setDeleteText(event.target.value)}
            placeholder="eliminar"
            autoComplete="off"
          />
        </div>
      </Modal>
    </div>
  );
}
