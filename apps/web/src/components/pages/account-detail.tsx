'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { formatMinor } from '@akari/domain';
import {
  Amount,
  Banner,
  Button,
  Card,
  CategoryDot,
  Icon,
  InfoRow,
  Modal,
  MonthBalance,
  MovementRow,
  SectionHeader,
  Stack,
  StatePage,
} from '@akari/ui';
import { useAccountSummary, useAccounts, useCategoryColors, useOverview, useRecurrences } from '../../hooks';
import { useAccountDetailLayout } from '../../hooks/layout/use-account-detail-layout';
import { PageTitle } from '../../components/page-title';
import { PageHeaderResponsive } from '../../components/page-header-responsive';
import { ActionLink } from '../../components/action-link';
import { PageLoader } from '../../components/page-loader';
import { useMovementComposer } from '../../hooks/screens/use-movement-composer';
import { useAccountEditActions } from '../../hooks/screens/use-account-edit-actions';
import { BankIcon } from '../../components/bank-icon';
import { AccountSelect } from '../../components/account-select';
import { AccountDialog } from '../../components/account-dialog';
import { InstallmentPlanDialog } from '../../components/installment-plan-dialog';
import { RecurrenceDialog } from '../../components/recurrence-dialog';
import { UpcomingInstallments } from '../../components/upcoming-installments';
import {
  formatFullDate,
  formatFullDayLabel,
  formatLongDate,
  formatWeekdayFullDate,
} from '../../lib/format';
import { appNow, appTodayKey } from '../../lib/clock';
import { accountTypeOptions } from '../../lib/options';
import { buildAccountMonthView, plural } from '../../lib/account-detail';

const typeLabel = Object.fromEntries(accountTypeOptions.map((option) => [option.value, option.label]));

export function AccountDetailScreen({ accountId }: { accountId: string }) {
  const summary = useAccountSummary(accountId);
  const accounts = useAccounts();
  const overview = useOverview();
  const categoryColors = useCategoryColors();
  const recurrences = useRecurrences(accountId);
  const [creatingAccount, setCreatingAccount] = useState(false);
  const accountActions = useAccountEditActions({ accountId });
  const router = useRouter();
  const openMovement = useMovementComposer();
  const [creatingPlan, setCreatingPlan] = useState(false);
  const [creatingRecurrence, setCreatingRecurrence] = useState(false);
  const leftRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const balanceRef = useRef<HTMLDivElement>(null);
  const detailsRef = useRef<HTMLElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const rightPadRef = useRef<HTMLDivElement>(null);

  useAccountDetailLayout({
    leftRef,
    chartRef,
    heroRef,
    balanceRef,
    detailsRef,
    rowRef,
    rightRef,
    rightPadRef,
    enabled: Boolean(summary),
  });

  if (summary === undefined || accounts === undefined) {
    return <PageLoader />;
  }

  if (summary === null) {
    return (
      <StatePage
        layout="panel"
        type="empty"
        title="La cuenta no existe"
        description="Puede que se haya eliminado o que el enlace ya no sea válido."
        primaryAction={<ActionLink href="/">Volver al resumen</ActionLink>}
      />
    );
  }

  const { account, movements, plans, projected } = summary;
  const activeAccounts = accounts.filter((candidate) => !candidate.archivedAt);
  const {
    balance,
    monthData,
    monthDays,
    openingBalanceMinor,
    openingTotal,
    balanceTone,
    monthMovements,
    comparisonLabel,
  } = buildAccountMonthView({
    account,
    movements,
    now: appNow(),
    today: appTodayKey(),
  });

  return (
    <div>
      <PageTitle title={account.name} />
      <Stack gap={5.5} className="lg:gap-3">
        <PageHeaderResponsive
          title={account.name}
          titleNode={
            <AccountSelect
              ariaLabel="Cuentas"
              variant="heading"
              value={account.id}
              onChange={(accountId) => {
                if (accountId && accountId !== account.id) router.push(`/cuentas/${accountId}`);
              }}
              accounts={activeAccounts}
              balances={overview?.balancesByAccount ?? {}}
              emptyLabel="Sin cuenta"
              allowEmpty={false}
              heading={{
                title: account.name,
                icon: <BankIcon bankId={account.bankId} size={28} />,
              }}
              onCreateAccount={() => setCreatingAccount(true)}
            />
          }
        />
        {projected.minor < 0 ? (
          <Banner tone="warning" title="El saldo estimado a fin de mes es negativo">
            Revisa las cuotas y los pagos recurrentes antes de que llegue el vencimiento.
          </Banner>
        ) : null}

        <div
          ref={heroRef}
          data-hero="balance"
          className="flex flex-col items-center gap-1 text-center lg:sticky lg:z-20 lg:-mb-3 lg:-mt-3 lg:items-start lg:pt-3 lg:text-left"
        >
          <Amount minor={balance.minor} currency={account.currency} className="text-ui-52-bold" />
          <p className="text-ui-13-strong text-text-primary">
            <span className="font-bold">Saldo actual</span>
            <span className="font-normal italic"> · {formatFullDate()}</span>
          </p>
        </div>

        <div
          ref={rowRef}
          className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,13fr)] lg:items-start lg:gap-x-5"
        >
          <div
            ref={leftRef}
            data-account-column="left"
            className="contents lg:sticky lg:flex lg:min-w-0 lg:flex-col lg:gap-4 lg:self-start"
          >
            <div className="order-2 flex flex-col lg:order-none">
              {/* Ensancha la gráfica (gap de 20 px + inset de 8 px del trazado) para que su borde visible coincida con «Últimos movimientos». */}
              <div
                ref={chartRef}
                data-hero="month"
                className="hero-chart-emerge relative flex min-h-40 flex-col lg:-mr-7"
              >
                <MonthBalance
                  days={monthDays}
                  openingBalanceMinor={openingBalanceMinor}
                  openingLabel={formatFullDayLabel(monthData.openingDate)}
                  openingTotal={openingTotal}
                  openingAriaLabel={`${formatWeekdayFullDate(monthData.openingDate)}: saldo de cierre ${openingTotal}`}
                  elapsedDays={monthData.elapsedDays}
                  ariaLabel={`Saldo de ${account.name} por día`}
                  className="flex-1"
                />
              </div>
              <div ref={balanceRef} data-hero="month-summary" className="relative z-10">
                <Card
                  padding="md"
                  className="hero-card-shadow flex h-full flex-col gap-1 border-t-0"
                >
                  <SectionHeader id="balance-mes" title="Balance del mes" />
                  <p className="font-tabular text-ui-28-bold text-text-primary">
                    <span className={balanceTone}>
                      {formatMinor(monthData.netMinor, account.currency, { signed: true })}
                    </span>
                  </p>
                  <p className="text-ui-10 text-text-secondary">
                    Saldo real estimado a fin de mes:{' '}
                    <span className="font-tabular text-text-primary">
                      {formatMinor(projected.minor, account.currency)}
                    </span>
                  </p>
                </Card>
              </div>
            </div>

            <section
              ref={detailsRef}
              aria-labelledby="detalles-cuenta"
              className="order-3 lg:order-none"
            >
              <Card padding="lg">
                <SectionHeader id="detalles-cuenta" title="Detalles de la cuenta" />
                <div className="grid gap-x-8 gap-y-1 pt-4 sm:grid-cols-2">
                  <InfoRow label="Tipo" value={typeLabel[account.type] ?? account.type} />
                  <InfoRow label="Divisa" value={account.currency} />
                  <InfoRow
                    label="Titular"
                    value={account.members?.map((member) => member.name).join(', ') || 'Cuenta local'}
                  />
                  <InfoRow
                    label="Incluida en el saldo total"
                    value={account.includeInTotal ? 'Sí' : 'No'}
                  />
                  {account.type === 'deposit' ? (
                    <InfoRow label="TAE" value={`${((account.taeBps ?? 0) / 100).toFixed(2)} %`} />
                  ) : null}
                  <InfoRow label="Creada" value={formatLongDate(account.createdAt.slice(0, 10))} />
                </div>
              </Card>
            </section>
          </div>

          <div
            ref={rightRef}
            data-account-column="right"
            className="contents lg:block lg:min-w-0"
          >
            <div className="contents lg:flex lg:flex-col lg:gap-4">
              <div className="order-4 flex justify-end lg:order-none">
                <Button
                  size="sm"
                  variant="tertiary"
                  icon={<Icon name="pencil" size={16} />}
                  onClick={() => accountActions.setEditing(true)}
                >
                  Editar
                </Button>
              </div>
              <section
                aria-labelledby="ultimos"
              data-hero="recent"
              className="order-4 relative z-10 lg:order-none"
            >
              <Card padding="md" className="flex h-full flex-col gap-2.5 hero-recent-union">
                <SectionHeader
                  id="ultimos"
                  title="Últimos movimientos"
                  action={
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/movimientos?cuenta=${account.id}`}
                        className="text-ui-11-strong text-accent-strong underline-offset-4 hover:underline"
                      >
                        Ver todos
                      </Link>
                      <Button
                        size="sm"
                        className="hidden md:inline-flex"
                        onClick={() => openMovement({ accountId: account.id })}
                      >
                        Añadir movimiento
                      </Button>
                    </div>
                  }
                />
                <p className="text-ui-10 text-text-secondary">
                  {plural(monthMovements.length, 'movimiento este mes', 'movimientos este mes')} ·{' '}
                  {comparisonLabel}
                </p>
                <div className="flex flex-col">
                  {movements.slice(0, 5).map((movement) => (
                    <MovementRow
                      key={movement.id}
                      concept={movement.concept}
                      category={movement.category}
                      categoryColor={categoryColors[movement.category]}
                      dateLabel={formatLongDate(movement.date)}
                      amountMinor={movement.amountMinor}
                      currency={movement.currency}
                      type={movement.type}
                      icon={null}
                      onClick={() => router.push(`/movimientos/${movement.id}`)}
                    />
                  ))}
                </div>
                <Button className="w-full md:hidden" onClick={() => openMovement({ accountId: account.id })}>
                  Añadir movimiento
                </Button>
              </Card>
            </section>

            <div className="order-5 lg:order-none">
              <UpcomingInstallments
                plans={plans}
                action={
                  <div className="flex items-center gap-3">
                    <Link
                      href="/pagos"
                      className="text-ui-11-strong text-accent-strong underline-offset-4 hover:underline"
                    >
                      Ver planes
                    </Link>
                    <Button variant="secondary" size="sm" onClick={() => setCreatingPlan(true)}>
                      Añadir plazo
                    </Button>
                  </div>
                }
                emptyMessage="Sin planes activos. Añade uno para repartir un importe en cuotas."
              />
            </div>

            <section aria-labelledby="recurrentes" className="order-6 lg:order-none">
              <Card padding="md" className="flex h-full flex-col gap-2.5">
                <SectionHeader
                  id="recurrentes"
                  title="Recurrentes"
                  action={
                    <div className="flex items-center gap-2">
                      <Link
                        href="/pagos"
                        className="text-ui-11-strong text-accent-strong underline-offset-4 hover:underline"
                      >
                        Ver recurrentes
                      </Link>
                      <Button
                        size="sm"
                        className="hidden md:inline-flex"
                        onClick={() => setCreatingRecurrence(true)}
                      >
                        Añadir recurrente
                      </Button>
                    </div>
                  }
                />
                <p className="text-ui-10 text-text-secondary">
                  {plural(
                    recurrences?.length ?? 0,
                    'recurrente en esta cuenta',
                    'recurrentes en esta cuenta',
                  )}
                </p>
                {recurrences && recurrences.length > 0 ? (
                  <div className="flex flex-col">
                    {recurrences.map((recurrence) => (
                      <Link
                        key={recurrence.id}
                        href={`/recurrentes/${recurrence.id}`}
                        className="flex min-h-14 w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-ui-13-strong text-text-primary">
                            {recurrence.concept}
                          </span>
                          <span className="flex min-w-0 items-center gap-1.5 text-ui-11 text-text-secondary">
                            <span className="truncate">
                              {recurrence.paused
                                ? 'Pausada'
                                : formatLongDate(recurrence.nextDate)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex min-w-0 items-center gap-1.5">
                              {categoryColors[recurrence.category] ? (
                                <CategoryDot color={categoryColors[recurrence.category]} />
                              ) : null}
                              <span className="truncate">{recurrence.category}</span>
                            </span>
                          </span>
                        </span>
                        <Amount
                          minor={recurrence.amountMinor}
                          currency={recurrence.currency}
                          className="whitespace-nowrap text-right text-ui-14-strong"
                        />
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-ui-11 text-text-secondary">
                    Sin recurrencias. Añade una suscripción, un alquiler o un ingreso periódico.
                  </p>
                )}
                <Button
                  className="w-full md:hidden"
                  onClick={() => setCreatingRecurrence(true)}
                >
                  Añadir recurrente
                </Button>
              </Card>
            </section>
            </div>
            <div ref={rightPadRef} aria-hidden="true" className="hidden lg:block" />
          </div>
        </div>
      </Stack>

      <AccountDialog open={creatingAccount} onClose={() => setCreatingAccount(false)} />
      <AccountDialog
        open={accountActions.editing}
        onClose={() => accountActions.setEditing(false)}
        account={account}
        currentBalanceMinor={balance.minor}
        onDelete={accountActions.openDelete}
      />
      <Modal
        open={accountActions.confirmDelete}
        onClose={() => accountActions.setConfirmDelete(false)}
        title="Eliminar cuenta"
        footer={
          <>
            <Button onClick={() => void accountActions.remove()} loading={accountActions.busy}>
              Eliminar cuenta
            </Button>
          </>
        }
      >
        {movements.length > 0
          ? 'Esta cuenta tiene movimientos. No se puede eliminar mientras existan; archívala o elimina sus movimientos primero.'
          : 'La cuenta se eliminará de este navegador. Esta acción no se puede deshacer.'}
      </Modal>

      <InstallmentPlanDialog
        accounts={[account]}
        account={account}
        open={creatingPlan}
        onClose={() => setCreatingPlan(false)}
      />

      <RecurrenceDialog
        accounts={[account]}
        account={account}
        open={creatingRecurrence}
        onClose={() => setCreatingRecurrence(false)}
      />
    </div>
  );
}
