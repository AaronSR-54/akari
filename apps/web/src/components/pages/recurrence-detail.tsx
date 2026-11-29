'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { addMonths, format, parseISO } from 'date-fns';
import {
  addFrequency,
  deleteRecurrence,
  formatMinor,
  frequencyLabel,
  setRecurrencePaused,
  updateRecurrence,
} from '@akari/domain';
import {
  Badge,
  Banner,
  Button,
  Card,
  DateField,
  Icon,
  InfoRow,
  Modal,
  SectionHeader,
  Stack,
  StatePage,
  useToast,
} from '@akari/ui';
import { useRecurrenceDetail } from '../hooks';
import { useData } from '../providers';
import { ActionLink } from '../action-link';
import { PageTitle } from '../page-title';
import { PageHeaderResponsive } from '../page-header-responsive';
import { HeadingMeta } from '../heading-meta';
import { PageSkeleton } from '../page-skeleton';
import { PaymentCalendar, type PaymentCalendarEntry } from '../payment-calendar';
import { RecurrenceDialog } from '../recurrence-dialog';
import { appTodayKey } from '../../lib/clock';
import { errorMessage, formatLongDate } from '../../lib/format';

const FUTURE_MONTHS = 24;
const MAX_OCCURRENCES = 400;

export function RecurrenceDetailScreen({ recurrenceId }: { recurrenceId: string }) {
  const detail = useRecurrenceDetail(recurrenceId);
  const { repositories } = useData();
  const router = useRouter();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [nextDate, setNextDate] = useState('');
  const [dateError, setDateError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  if (detail === undefined) return <PageSkeleton />;

  if (detail === null) {
    return (
      <StatePage
        type="empty"
        title="La recurrencia no existe"
        description="Puede que se haya finalizado o que el enlace ya no sea válido."
        primaryAction={<ActionLink href="/pagos">Volver a pagos</ActionLink>}
      />
    );
  }

  const { recurrence, account, movements } = detail;
  const today = appTodayKey();

  const entries: PaymentCalendarEntry[] = [
    ...movements.map((movement) => ({
      id: `movement-${movement.id}`,
      date: movement.date,
      label: movement.concept,
      amountMinor: movement.amountMinor,
      currency: movement.currency,
      status: 'paid' as const,
    })),
    ...(recurrence.paused ? [] : buildFutureEntries(recurrence, today)),
  ];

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
      <Stack gap={5.5}>
        <PageHeaderResponsive
          title={recurrence.concept}
          breadcrumbs={
            <span>
              <Link href="/pagos" className="underline-offset-4 hover:underline">
                Pagos
              </Link>{' '}
              <span className="px-1">/</span> Recurrentes <span className="px-1">/</span>{' '}
              {recurrence.concept}
            </span>
          }
          actions={
            <>
              {account ? (
                <ActionLink href={`/cuentas/${account.id}`} variant="secondary">
                  Ver cuenta
                </ActionLink>
              ) : null}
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
            </>
          }
        />
        <HeadingMeta
          label="Pago recurrente"
          detail={`${frequencyLabel(recurrence.frequency)} · ${
            recurrence.type === 'income' ? 'Ingreso' : 'Gasto'
          }`}
        />

        <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
          <Card padding="md" className="flex flex-col gap-4">
            <SectionHeader
              title="Detalle"
              action={
                <div className="flex items-center gap-2">
                  {recurrence.type === 'income' ? <Badge tone="positive">Ingreso</Badge> : null}
                  <Badge tone={recurrence.paused ? 'neutral' : 'positive'}>
                    {recurrence.paused ? 'Pausada' : 'Activa'}
                  </Badge>
                </div>
              }
            />
            <div className="flex flex-col divide-y divide-border-subtle">
              <InfoRow label="Categoría" value={recurrence.category} />
              <InfoRow label="Frecuencia" value={frequencyLabel(recurrence.frequency)} />
              <InfoRow
                label="Fecha de fin"
                value={recurrence.endDate ? formatLongDate(recurrence.endDate) : 'Sin fin'}
              />
            </div>

            <div className="flex flex-col gap-1 rounded-xl bg-surface-sunken p-4">
              <p className="text-ui-11 text-text-secondary">Próximo pago</p>
              {recurrence.paused ? (
                <p className="text-ui-13-strong text-text-primary">En pausa</p>
              ) : (
                <>
                  <p className="font-tabular text-ui-28-bold text-text-primary">
                    {formatMinor(recurrence.amountMinor, recurrence.currency)}
                  </p>
                  <p className="text-ui-11 text-text-secondary">
                    {formatLongDate(recurrence.nextDate)}
                  </p>
                </>
              )}
            </div>

            {recurrence.paused ? (
              <Banner tone="info" title="Recurrencia pausada">
                No aparece en próximos pagos ni en avisos. Al reanudarla, si la fecha ya pasó,
                avanzará a la siguiente ocurrencia.
              </Banner>
            ) : null}
          </Card>

          <PaymentCalendar
            entries={entries}
            baseDate={recurrence.nextDate}
            baseDateLabel="Próxima fecha"
            onChangeBaseDate={openDateModal}
            emptyMessage="Sin pagos registrados ni próximos para esta recurrencia."
          />
        </div>
      </Stack>

      <RecurrenceDialog
        accounts={account ? [account] : []}
        account={account}
        recurrence={recurrence}
        open={editing}
        onClose={() => setEditing(false)}
      />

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

function buildFutureEntries(
  recurrence: {
    nextDate: string;
    frequency: Parameters<typeof addFrequency>[1];
    amountMinor: number;
    currency: string;
    endDate?: string | null;
  },
  today: string,
): PaymentCalendarEntry[] {
  const horizon = format(addMonths(parseISO(today), FUTURE_MONTHS), 'yyyy-MM-dd');
  const entries: PaymentCalendarEntry[] = [];
  let cursor = recurrence.nextDate;
  for (let index = 0; index < MAX_OCCURRENCES && cursor <= horizon; index += 1) {
    if (recurrence.endDate && cursor > recurrence.endDate) break;
    entries.push({
      id: `occurrence-${cursor}`,
      date: cursor,
      label: 'Pago programado',
      amountMinor: recurrence.amountMinor,
      currency: recurrence.currency,
      status: cursor < today ? 'overdue' : 'pending',
    });
    cursor = addFrequency(cursor, recurrence.frequency);
  }
  return entries;
}
