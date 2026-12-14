'use client';

import Link from 'next/link';
import { useState } from 'react';
import { formatMinor, frequencyLabel } from '@akari/domain';
import {
  Badge,
  Banner,
  Button,
  Card,
  DetailColumns,
  DetailField,
  Modal,
  ProgressInstallments,
  SectionHeader,
  SlidingTabs,
  Stack,
  StatePage,
  TextField,
  type SegmentedOption,
} from '@akari/ui';
import { useAccounts, useInstallmentDetail } from '../../hooks';
import { useInstallmentDetailActions } from '../../hooks/screens/use-installment-detail-actions';
import { ActionLink } from '../action-link';
import { BankIcon } from '../bank-icon';
import { DetailTabs } from '../detail-tabs';
import { Metric } from '../metric';
import { PageTitle } from '../page-title';
import { PageHeaderResponsive } from '../page-header-responsive';
import { PageLoader } from '../page-loader';
import { InstallmentPlanDialog } from '../installment-plan-dialog';
import { PaymentCalendar } from '../payment-calendar';
import { appTodayKey } from '../../lib/clock';
import { buildInstallmentDetailView } from '../../lib/installment-detail';
import { formatCompactDate, formatLongDate, formatShortDate } from '../../lib/format';

type InstallmentTab = 'resumen' | 'historial';

export function InstallmentDetailScreen({ planId }: { planId: string }) {
  const detail = useInstallmentDetail(planId);
  const accounts = useAccounts();
  const today = appTodayKey();
  const actions = useInstallmentDetailActions({ planId, today });
  const [tab, setTab] = useState<InstallmentTab>('resumen');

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
  const { progress, status, next, lastDueDate, entries } = buildInstallmentDetailView({
    plan,
    today,
  });

  const paidEntries = entries
    .filter((entry) => entry.status === 'paid')
    .sort((a, b) => b.date.localeCompare(a.date));

  const tabs: Array<SegmentedOption<InstallmentTab>> = [
    { value: 'resumen', label: 'Resumen' },
    { value: 'historial', label: 'Historial' },
  ];
  const activeTab = tabs.some((option) => option.value === tab) ? tab : 'resumen';

  return (
    <div className="lg:h-full lg:min-h-0">
      <PageTitle title={plan.concept} />
      <Stack gap={3} className="lg:h-full lg:min-h-0">
        <div className="lg:hidden">
          <PageHeaderResponsive title={plan.concept} />
        </div>
        <section
          aria-label="Importe total del plan"
          className="flex shrink-0 flex-wrap items-center justify-between gap-4 pb-2"
        >
          <p className="font-tabular text-ui-40-bold-tight text-text-primary xl:text-ui-52-bold-tight">
            {formatMinor(plan.totalMinor, plan.currency)}
          </p>
          {plan.finishedAt ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => void actions.reopen()}
              loading={actions.busy}
            >
              Reactivar
            </Button>
          ) : null}
        </section>

        <DetailColumns
          className="gap-4 lg:min-h-0 lg:flex-1"
          asideClassName="lg:self-start"
          mainClassName="lg:min-h-0 lg:overflow-y-auto"
          aside={
            <PaymentCalendar
              entries={entries}
              onEdit={() => actions.setEditing(true)}
              emptyMessage="Sin cuotas programadas para este plan."
            />
          }
        >
          <Card padding="md" className="flex flex-col gap-3">
            {next ? (
              <section aria-label="Próxima cuota" className="rounded-xl bg-accent-soft p-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex min-w-0 flex-col gap-1">
                    <p className="text-ui-10 font-semibold text-accent-strong">Próxima cuota</p>
                    <p className="font-tabular text-ui-24-bold text-text-primary">
                      {formatMinor(next.amountMinor, plan.currency)}
                    </p>
                    <p className="text-ui-11 text-text-secondary">
                      {formatLongDate(next.dueDate)}
                      {account ? ` · ${account.name}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={status === 'overdue' ? 'warning' : 'positive'}>
                      {status === 'overdue' ? 'Vencida' : 'Al día'}
                    </Badge>
                    <Button size="sm" onClick={actions.openRegister}>
                      Registrar cuota
                    </Button>
                  </div>
                </div>
              </section>
            ) : (
              <section
                aria-label={plan.finishedAt ? 'Plan finalizado' : 'Plan completado'}
                className="rounded-xl bg-accent-soft p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex min-w-0 flex-col gap-1">
                    <p className="text-ui-10 font-semibold text-accent-strong">
                      {plan.finishedAt ? 'Plan finalizado' : 'Plan completado'}
                    </p>
                    <p className="font-tabular text-ui-24-bold text-text-primary">
                      {formatMinor(progress.paidAmountMinor, plan.currency)}
                    </p>
                    <p className="text-ui-11 text-text-secondary">
                      {progress.paid} de {progress.total} cuotas pagadas
                      {plan.finishedAt
                        ? ` · Finalizado el ${formatLongDate(plan.finishedAt)}`
                        : ''}
                    </p>
                  </div>
                  <Badge tone={plan.finishedAt ? 'neutral' : 'positive'}>
                    {plan.finishedAt ? 'Finalizado' : 'Completado'}
                  </Badge>
                </div>
              </section>
            )}

            <section className="flex flex-col gap-2.5">
              <SectionHeader title="Progreso" />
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
                <Metric
                  label="Pagado"
                  value={formatMinor(progress.paidAmountMinor, plan.currency)}
                />
                <Metric
                  label="Pendiente"
                  value={formatMinor(progress.remainingAmountMinor, plan.currency)}
                />
              </div>
            </section>

            <DetailTabs<InstallmentTab>
              ariaLabel="Contenido del pago a plazos"
              options={tabs}
              value={activeTab}
              onChange={setTab}
            >
              {activeTab === 'resumen' ? (
                <div className="flex flex-col gap-3">
                  <div className="grid grid-cols-2 gap-2">
                    {account ? (
                      <DetailField
                        label="Cuenta"
                        value={
                          <span className="inline-flex min-w-0 items-center gap-1.5">
                            <BankIcon bankId={account.bankId} size={16} />
                            <Link
                              href={`/cuentas/${account.id}`}
                              className="truncate text-accent-strong underline-offset-4 hover:underline"
                            >
                              {account.name}
                            </Link>
                          </span>
                        }
                      />
                    ) : null}
                    <DetailField label="Frecuencia" value={frequencyLabel(plan.frequency)} />
                    <DetailField
                      label="Primera cuota"
                      value={
                        <>
                          <span className="md:hidden">{formatCompactDate(plan.firstDueDate)}</span>
                          <span className="hidden md:inline">
                            {formatLongDate(plan.firstDueDate)}
                          </span>
                        </>
                      }
                    />
                    <DetailField
                      label="Última cuota"
                      value={
                        <>
                          <span className="md:hidden">{formatCompactDate(lastDueDate)}</span>
                          <span className="hidden md:inline">{formatLongDate(lastDueDate)}</span>
                        </>
                      }
                    />
                  </div>

                  {plan.finishedAt ? (
                    <Banner tone="info" title="Plan finalizado">
                      Ya no cuenta en próximos pagos ni avisos. Sus cuotas y movimientos se
                      conservan para consultarlos; puedes reactivarlo cuando quieras.
                    </Banner>
                  ) : null}
                </div>
              ) : null}

              {activeTab === 'historial' ? (
                <div className="flex flex-col gap-2.5">
                  {paidEntries.length === 0 ? (
                    <p className="text-ui-12 text-text-secondary">
                      Todavía no hay cuotas pagadas.
                    </p>
                  ) : (
                    <>
                      <p className="text-ui-11 text-text-secondary">
                        {progress.paid} de {progress.total} cuotas pagadas ·{' '}
                        <span className="font-tabular text-ui-11-strong text-text-primary">
                          {formatMinor(progress.paidAmountMinor, plan.currency)}
                        </span>
                      </p>
                      <div className="flex flex-col">
                        {paidEntries.map((entry) => (
                          <div
                            key={entry.id}
                            data-detail-row
                            className="flex items-center gap-3 border-b border-border-subtle py-2.5 last:border-b-0"
                          >
                            <Badge tone="neutral">{entry.label}</Badge>
                            <span className="min-w-0 flex-1 truncate text-ui-11 text-text-secondary">
                              {formatLongDate(entry.date)}
                            </span>
                            <span className="shrink-0 font-tabular text-ui-12-strong text-text-primary">
                              {formatMinor(entry.amountMinor, entry.currency)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              ) : null}
            </DetailTabs>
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
        open={actions.finalizeOpen}
        onClose={() => actions.setFinalizeOpen(false)}
        title="Marcar plan como finalizado"
        footer={
          <>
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
