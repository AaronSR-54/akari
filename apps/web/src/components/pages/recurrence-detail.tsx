'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  deleteRecurrence,
  formatMinor,
  frequencyLabel,
  payRecurrence,
  setRecurrencePaused,
  updateRecurrence,
} from '@akari/domain';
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
  TabSwitch,
  cn,
  useToast,
} from '@akari/ui';
import { useCategoryColors, useRecurrenceDetail } from '../hooks';
import { useData } from '../providers';
import { ActionLink } from '../action-link';
import { PageTitle } from '../page-title';
import { PageHeaderResponsive } from '../page-header-responsive';
import { PageLoader } from '../page-loader';
import { PaymentCalendar } from '../payment-calendar';
import { recurrencePaymentEntries } from '../../lib/payment-entries';
import { RecurrenceDialog } from '../recurrence-dialog';
import { appTodayKey } from '../../lib/clock';
import { CURRENT_USER } from '../../lib/current-user';
import { errorMessage, formatLongDate, formatShortDate } from '../../lib/format';

export function RecurrenceDetailScreen({ recurrenceId }: { recurrenceId: string }) {
  const detail = useRecurrenceDetail(recurrenceId);
  const categoryColors = useCategoryColors();
  const { repositories } = useData();
  const router = useRouter();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [nextDate, setNextDate] = useState('');
  const [dateError, setDateError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState(false);
  const [confirmRegister, setConfirmRegister] = useState(false);
  const [paymentDateMode, setPaymentDateMode] = useState<'today' | 'scheduled'>('today');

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
  const today = appTodayKey();
  const registered = movements.filter((movement) => movement.type === recurrence.type);
  const registeredTotal = registered.reduce((sum, movement) => sum + movement.amountMinor, 0);
  const paidWord = recurrence.type === 'income' ? 'Cobrado' : 'Pagado';

  const entries = recurrencePaymentEntries(recurrence, movements, today);

  const openRegister = () => {
    setPaymentDateMode('today');
    setConfirmRegister(true);
  };

  const register = async () => {
    setPaying(true);
    try {
      await payRecurrence(repositories, recurrence.id, {
        date: paymentDateMode === 'today' ? today : recurrence.nextDate,
        currentMemberName: CURRENT_USER.name,
      });
      setConfirmRegister(false);
      toast({ title: 'Pago registrado', tone: 'success' });
    } catch (error) {
      toast({
        title: 'No se ha podido registrar el pago',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
    } finally {
      setPaying(false);
    }
  };

  const openDateModal = () => {
    setNextDate(recurrence.nextDate);
    setDateError(undefined);
    setDateOpen(true);
  };

  const togglePause = async () => {
    setBusy(true);
    try {
      await setRecurrencePaused(repositories, recurrence.id, !recurrence.paused);
      toast({
        title: recurrence.paused ? 'Recurrencia reanudada' : 'Recurrencia pausada',
        tone: 'success',
      });
    } catch (error) {
      toast({
        title: 'No se ha podido actualizar',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  const saveDate = async () => {
    if (!nextDate) {
      setDateError('La fecha es obligatoria');
      return;
    }
    setBusy(true);
    setDateError(undefined);
    try {
      await updateRecurrence(repositories, recurrence.id, {
        type: recurrence.type,
        amountMinor: recurrence.amountMinor,
        concept: recurrence.concept,
        category: recurrence.category,
        frequency: recurrence.frequency,
        nextDate,
        endDate: recurrence.endDate ?? null,
      });
      toast({ title: 'Fecha actualizada', tone: 'success' });
      setDateOpen(false);
    } catch (error) {
      setDateError(errorMessage(error, 'No se ha podido cambiar la fecha'));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await deleteRecurrence(repositories, recurrence.id);
      toast({ title: 'Recurrencia finalizada', tone: 'success' });
      router.push('/pagos');
    } catch (error) {
      toast({
        title: 'No se ha podido finalizar',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
      setBusy(false);
    }
  };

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
                'font-tabular text-[40px] font-bold leading-none xl:text-[52px]',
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
              onClick={() => setEditing(true)}
            >
              Editar
            </Button>
            <Button
              size="sm"
              variant="secondary"
              icon={<Icon name={recurrence.paused ? 'play' : 'pause'} size={16} />}
              onClick={() => void togglePause()}
              loading={busy}
            >
              {recurrence.paused ? 'Reanudar' : 'Pausar'}
            </Button>
            <Button size="sm" variant="tertiary" onClick={() => setConfirmDelete(true)}>
              Finalizar
            </Button>
          </div>
        </section>

        <DetailColumns
          className="gap-4"
          aside={
            <PaymentCalendar
              entries={entries}
              onChangeBaseDate={openDateModal}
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
                <Button size="sm" onClick={openRegister}>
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
        open={editing}
        onClose={() => setEditing(false)}
      />

      {recurrence.paused ? null : (
        <Modal
          open={confirmRegister}
          onClose={() => setConfirmRegister(false)}
          title={recurrence.type === 'income' ? 'Registrar cobro' : 'Registrar pago'}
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
              <TabSwitch
                ariaLabel="Fecha del movimiento"
                options={[
                  { value: 'today', label: `Hoy · ${formatShortDate(today)}` },
                  {
                    value: 'scheduled',
                    label: `Fecha prevista · ${formatShortDate(recurrence.nextDate)}`,
                  },
                ]}
                value={paymentDateMode}
                onChange={(value) => setPaymentDateMode(value as 'today' | 'scheduled')}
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
            El calendario se recalcula desde la nueva próxima fecha. Los pagos ya realizados
            conservan su fecha e importe.
          </p>
          <DateField
            label="Próxima fecha"
            value={nextDate}
            onValueChange={setNextDate}
            error={dateError}
            required
          />
        </div>
      </Modal>

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Finalizar recurrencia"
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
