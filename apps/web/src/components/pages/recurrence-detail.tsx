'use client';

import Link from 'next/link';
import { formatMinor, frequencyLabel } from '@akari/domain';
import {
  Banner,
  Button,
  Card,
  CategoryDot,
  DateField,
  DetailColumns,
  DetailField,
  Icon,
  Modal,
  SectionHeader,
  Stack,
  StatePage,
  SlidingTabs,
  cn,
} from '@akari/ui';
import { useCategoryColors, useRecurrenceDetail } from '../../hooks';
import { useRecurrenceDetailActions } from '../../hooks/screens/use-recurrence-detail-actions';
import { ActionLink } from '../action-link';
import { PageTitle } from '../page-title';
import { PageHeaderResponsive } from '../page-header-responsive';
import { PageLoader } from '../page-loader';
import { PaymentCalendar } from '../payment-calendar';
import { RecurrenceDialog } from '../recurrence-dialog';
import { appTodayKey } from '../../lib/clock';
import { buildRecurrenceDetailView } from '../../lib/recurrence-detail';
import { formatLongDate, formatShortDate } from '../../lib/format';

export function RecurrenceDetailScreen({ recurrenceId }: { recurrenceId: string }) {
  const detail = useRecurrenceDetail(recurrenceId);
  const categoryColors = useCategoryColors();
  const today = appTodayKey();
  const actions = useRecurrenceDetailActions({ recurrence: detail?.recurrence, today });

  if (detail === undefined) return <PageLoader />;

  if (detail === null) {
    return (
      <StatePage
        layout="panel"
        type="empty"
        title="La recurrencia no existe"
        description="Puede que se haya finalizado o que el enlace ya no sea válido."
        primaryAction={<ActionLink href="/pagos">Volver a pagos</ActionLink>}
      />
    );
  }

  const { recurrence, account, movements } = detail;
  const { registered, registeredTotal, paidWord, entries } = buildRecurrenceDetailView({
    recurrence,
    movements,
    today,
  });

  return (
    <div>
      <PageTitle title={recurrence.concept} />
      <Stack gap={3}>
        <div className="lg:hidden">
          <PageHeaderResponsive title={recurrence.concept} />
        </div>
        <section
          aria-label="Importe y próximo pago"
          className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-6"
        >
          <div className="flex min-w-0 flex-col gap-1.5">
            <p
              className={cn(
                'font-tabular text-ui-40-bold-tight xl:text-ui-52-bold-tight',
                recurrence.type === 'income'
                  ? 'text-status-positive-text'
                  : 'text-text-primary',
              )}
            >
              {formatMinor(recurrence.amountMinor, recurrence.currency)}
            </p>
            <p className="text-ui-13-strong text-text-primary">
              <span className="font-bold">
                {recurrence.type === 'income' ? 'Ingreso recurrente' : 'Pago recurrente'}
              </span>
              <span className="font-normal italic">
                {' · '}
                {frequencyLabel(recurrence.frequency)}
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
            <Button
              size="sm"
              variant="secondary"
              icon={<Icon name={recurrence.paused ? 'play' : 'pause'} size={16} />}
              onClick={() => void actions.togglePause()}
              loading={actions.busy}
            >
              {recurrence.paused ? 'Reanudar' : 'Pausar'}
            </Button>
            <Button size="sm" variant="tertiary" onClick={() => actions.setConfirmDelete(true)}>
              Finalizar
            </Button>
          </div>
        </section>

        <DetailColumns
          className="gap-4"
          aside={
            <PaymentCalendar
              entries={entries}
              onChangeBaseDate={actions.openDateModal}
              emptyMessage="Sin pagos registrados ni próximos para esta recurrencia."
            />
          }
        >
          <Card padding="md" className="flex h-full flex-col gap-2.5">
            <SectionHeader title="Detalle" />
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
              <DetailField
                label="Categoría"
                value={
                  <span className="inline-flex min-w-0 items-center gap-1.5">
                    {categoryColors?.[recurrence.category] ? (
                      <CategoryDot color={categoryColors[recurrence.category]} />
                    ) : null}
                    <span className="truncate">{recurrence.category}</span>
                  </span>
                }
              />
              <DetailField
                label="Tipo"
                value={recurrence.type === 'income' ? 'Ingreso' : 'Gasto'}
              />
              <DetailField label="Frecuencia" value={frequencyLabel(recurrence.frequency)} />
              <DetailField
                label="Fecha de fin"
                value={recurrence.endDate ? formatLongDate(recurrence.endDate) : 'Sin fin'}
              />
              <DetailField label="Alta" value={formatLongDate(recurrence.createdAt.slice(0, 10))} />
              <DetailField
                label={`${paidWord} hasta ahora`}
                value={
                  <span className="font-tabular">
                    {formatMinor(registeredTotal, recurrence.currency)}
                  </span>
                }
              />
              <DetailField label="Pagos registrados" value={String(registered.length)} />
            </div>

            {recurrence.paused ? (
              <Banner tone="info" title="Recurrencia pausada">
                No aparece en próximos pagos ni en avisos. Al reanudarla, si la fecha ya pasó,
                avanzará a la siguiente ocurrencia.
              </Banner>
            ) : null}

            <div className="mt-auto flex items-center justify-between gap-4 rounded-xl bg-surface-sunken p-4">
              <div className="flex min-w-0 flex-col gap-1">
                <p className="text-ui-10 text-text-secondary">
                  {recurrence.paused ? 'En pausa' : 'Próximo pago'}
                </p>
                <p className="font-tabular text-ui-24-bold text-text-primary">
                  {formatMinor(recurrence.amountMinor, recurrence.currency)}
                </p>
                <p className="text-ui-11 text-text-secondary">
                  {recurrence.paused ? 'Reanuda para retomar el calendario' : formatLongDate(recurrence.nextDate)}
                </p>
              </div>
              {recurrence.paused ? null : (
                <Button size="sm" onClick={actions.openRegister}>
                  {recurrence.type === 'income' ? 'Registrar cobro' : 'Registrar pago'}
                </Button>
              )}
            </div>
          </Card>
        </DetailColumns>
      </Stack>

      <RecurrenceDialog
        accounts={account ? [account] : []}
        account={account}
        recurrence={recurrence}
        open={actions.editing}
        onClose={() => actions.setEditing(false)}
      />

      {recurrence.paused ? null : (
        <Modal
          open={actions.confirmRegister}
          onClose={() => actions.setConfirmRegister(false)}
          title={recurrence.type === 'income' ? 'Registrar cobro' : 'Registrar pago'}
          footer={
            <>
              <Button
                variant="tertiary"
                onClick={() => actions.setConfirmRegister(false)}
                disabled={actions.paying}
              >
                Cancelar
              </Button>
              <Button onClick={() => void actions.register()} loading={actions.paying}>
                {recurrence.type === 'income' ? 'Registrar cobro' : 'Registrar pago'}
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-3">
            <p className="text-ui-13-strong text-text-primary">
              ¿Seguro que quieres registrar{' '}
              {recurrence.type === 'income' ? 'el cobro' : 'el pago'} de{' '}
              {formatMinor(recurrence.amountMinor, recurrence.currency)} correspondiente al{' '}
              {formatLongDate(recurrence.nextDate)}?
            </p>
            <div className="flex flex-col gap-1.5">
              <p className="text-ui-11 text-text-secondary">Fecha del movimiento</p>
              <SlidingTabs
                ariaLabel="Fecha del movimiento"
                options={[
                  { value: 'today', label: `Hoy · ${formatShortDate(today)}` },
                  {
                    value: 'scheduled',
                    label: `Fecha prevista · ${formatShortDate(recurrence.nextDate)}`,
                  },
                ]}
                value={actions.paymentDateMode}
                onChange={(value) => actions.setPaymentDateMode(value as 'today' | 'scheduled')}
              />
            </div>
            <p className="text-ui-12 text-text-secondary">
              Se creará un movimiento en {account?.name ?? 'la cuenta de la recurrencia'} y la
              próxima fecha avanzará según la frecuencia.
            </p>
          </div>
        </Modal>
      )}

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
            El calendario se recalcula desde la nueva próxima fecha. Los pagos ya realizados
            conservan su fecha e importe.
          </p>
          <DateField
            label="Próxima fecha"
            value={actions.nextDate}
            onValueChange={actions.setNextDate}
            error={actions.dateError}
            required
          />
        </div>
      </Modal>

      <Modal
        open={actions.confirmDelete}
        onClose={() => actions.setConfirmDelete(false)}
        title="Finalizar recurrencia"
        footer={
          <>
            <Button
              variant="tertiary"
              onClick={() => actions.setConfirmDelete(false)}
              disabled={actions.busy}
            >
              Cancelar
            </Button>
            <Button onClick={() => void actions.remove()} loading={actions.busy}>
              Finalizar
            </Button>
          </>
        }
      >
        «{recurrence.concept}» dejará de aparecer en próximos pagos y avisos. Los movimientos ya
        registrados se conservan en la cuenta.
      </Modal>
    </div>
  );
}
