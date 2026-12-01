'use client';

import Link from 'next/link';
import { useLayoutEffect, useRef, useState } from 'react';
import { formatMinor, type Overview } from '@akari/domain';
import {
  Amount,
  Button,
  Card,
  Icon,
  IconUpload,
  MonthBalance,
  MovementRow,
  SectionHeader,
  Stack,
  StatePage,
} from '@akari/ui';
import { useOverview, useSettings } from '../hooks';
import { AccountCard } from '../account-card';
import { BankIcon } from '../bank-icon';
import { PageTitle } from '../page-title';
import { PageHeaderResponsive } from '../page-header-responsive';
import { ActionButton } from '../action-link';
import { PageLoader } from '../page-loader';
import { MovementDetailDialog } from '../movement-detail-dialog';
import { useMovementComposer } from '../movement-composer';
import { useImportCsv } from '../import-csv-composer';
import { AccountDialog } from '../account-dialog';
import { UpcomingInstallments } from '../upcoming-installments';
import { CategoryBudgetsPanel } from '../category-budgets-panel';
import { CategoryBreakdown } from '../category-breakdown';
import { appNow } from '../../lib/clock';
import { defaultProfile } from '../../lib/profile';
import {
  formatFullDate,
  formatShortDate,
  formatWeekdayDate,
  formatWeekdayFullDate,
} from '../../lib/format';

function greeting() {
  const hour = appNow().getHours();
  if (hour < 12) return 'Buenos días';
  if (hour < 20) return 'Buenas tardes';
  return 'Buenas noches';
}

function OverviewBody({
  overview,
  onCreateAccount,
}: {
  overview: Overview;
  onCreateAccount: () => void;
}) {
  const openMovement = useMovementComposer();
  const openImport = useImportCsv();
  const [detailId, setDetailId] = useState<string | null>(null);
  const bankIdFor = (accountId: string) =>
    overview.accounts.find((account) => account.id === accountId)?.bankId;
  const leftRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<HTMLDivElement>(null);
  const balanceRef = useRef<HTMLDivElement>(null);
  const quickRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const left = leftRef.current;
    const chart = chartRef.current;
    const balance = balanceRef.current;
    const quick = quickRef.current;
    if (!left || !chart || !balance || !quick) return;
    const update = () => {
      if (!window.matchMedia('(min-width: 1024px)').matches) {
        chart.style.height = '';
        return;
      }
      // Regla del dashboard (desktop): todo hueco entre paneles = 16px.
      const sideGap = 16;
      const minChart = 160;
      const height = left.offsetHeight - balance.offsetHeight - quick.offsetHeight - sideGap;
      chart.style.height = `${Math.max(height, minChart)}px`;
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(left);
    observer.observe(balance);
    observer.observe(quick);
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  const currency = overview.accounts[0]?.currency ?? 'EUR';
  const month = overview.month;
  const projected = overview.projections.find((entry) => entry.currency === currency);
  const plural = (count: number, one: string, many: string) =>
    `${count} ${count === 1 ? one : many}`;
  const monthDays = month.days.map((day) => ({
    id: day.date,
    label: formatWeekdayDate(day.date),
    balanceMinor: day.balanceMinor,
    total: formatMinor(day.balanceMinor, currency),
    items: day.movements.map((movement) => ({
      id: movement.id,
      label: movement.concept,
      value: formatMinor(
        movement.type === 'income' ? movement.amountMinor : -movement.amountMinor,
        currency,
        { signed: true },
      ),
    })),
    ariaLabel: `${formatWeekdayFullDate(day.date)}: saldo ${formatMinor(day.balanceMinor, currency)} con ${plural(day.count, 'movimiento', 'movimientos')}`,
  }));
  const estimatedTotal = projected ? formatMinor(projected.minor, projected.currency) : undefined;
  const openingTotal = formatMinor(month.openingBalanceMinor, currency);
  const openingLabel = formatWeekdayDate(month.openingDate);
  const openingAriaLabel = `${formatWeekdayFullDate(month.openingDate)}: saldo de cierre ${openingTotal}`;
  const balanceTone =
    month.netMinor > 0
      ? 'text-status-positive-text'
      : month.netMinor < 0
        ? 'text-status-danger-text'
        : 'text-text-primary';
  const multipleTotals = overview.totalBalances.length > 1;
  // SectionHeader renderiza `title` como children, así que admite énfasis en línea.
  const sectionTitle = (text: string) =>
    (<span className="font-bold">{text}</span>) as unknown as string;
  const accountsTitle = (
    <>
      <span className="font-bold">Cuentas</span>
      <span className="font-normal italic">
        {' · '}
        {plural(overview.accounts.length, 'cuenta', 'cuentas')} en este dispositivo
      </span>
    </>
  ) as unknown as string;

  return (
    <Stack gap={5.5} className="lg:gap-4">
      <section
        aria-label="Resumen de saldo y gastos del mes"
        className="flex flex-col lg:flex-row lg:gap-x-4"
      >
        <div ref={leftRef} className="contents lg:flex lg:flex-1 lg:flex-col lg:gap-4">
          <div
            className="order-1 flex flex-col items-start gap-1 text-left lg:order-none lg:pb-3 lg:pt-3"
            data-hero="balance"
          >
            {overview.totalBalances.length === 0 ? (
              <p className="text-ui-44-bold text-text-tertiary">—</p>
            ) : (
              <div className="flex flex-col">
                {overview.totalBalances.map((entry) => (
                  <Amount
                    key={entry.currency}
                    minor={entry.minor}
                    currency={entry.currency}
                    className={multipleTotals ? 'text-ui-28-bold' : 'text-ui-52-bold'}
                  />
                ))}
              </div>
            )}
            <p className="text-ui-13-strong text-text-primary">
              <span className="font-bold">Saldo actual</span>
              <span className="font-normal italic"> · {formatFullDate()}</span>
            </p>
          </div>
          <section
            aria-labelledby="ultimos"
            data-hero="recent"
            className="order-4 relative z-10 mt-5 lg:order-none lg:mt-0 lg:flex-1"
          >
            <Card padding="md" className="flex h-full flex-col gap-2.5">
              <SectionHeader
                id="ultimos"
                title={sectionTitle('Últimos movimientos')}
                action={
                  <Link
                    href="/movimientos"
                    className="text-ui-11-strong text-accent-strong underline-offset-4 hover:underline"
                  >
                    Ver todos
                  </Link>
                }
              />
              {overview.recentMovements.length === 0 ? (
                <StatePage
                  type="empty"
                  title="Todavía no hay movimientos"
                  description="Registra el primero para ver tu resumen cobrar vida."
                  primaryAction={
                    <ActionButton onClick={() => openMovement()}>Añadir movimiento</ActionButton>
                  }
                  className="border-0 bg-transparent py-6"
                />
              ) : (
                <div className="flex flex-col">
                  {overview.recentMovements.map((movement) => (
                    <MovementRow
                      key={movement.id}
                      concept={movement.concept}
                      category={movement.category}
                      dateLabel={formatShortDate(movement.date)}
                      amountMinor={movement.amountMinor}
                      currency={movement.currency}
                      type={movement.type}
                      icon={<BankIcon bankId={bankIdFor(movement.accountId)} size={32} />}
                      iconTone="plain"
                      onClick={() => setDetailId(movement.id)}
                    />
                  ))}
                </div>
              )}
            </Card>
          </section>
        </div>
        <div className="contents lg:flex lg:flex-1 lg:flex-col">
          <div
            ref={chartRef}
            className="order-2 hero-chart-emerge relative mt-6 flex min-h-28 flex-col lg:order-none lg:mt-0 lg:min-h-0 lg:pt-2.5"
            data-hero="month"
          >
            <MonthBalance
              days={monthDays}
              openingBalanceMinor={month.openingBalanceMinor}
              openingLabel={openingLabel}
              openingTotal={openingTotal}
              openingAriaLabel={openingAriaLabel}
              elapsedDays={month.elapsedDays}
              ariaLabel="Saldo del mes por día"
              className="flex-1"
            />
          </div>
          <div
            ref={balanceRef}
            data-hero="month-summary"
            className="order-3 relative z-10 lg:order-none lg:mt-0"
          >
            <Card padding="md" className="hero-card-shadow flex h-full flex-col gap-1 border-t-0">
              <SectionHeader id="balance-mes" title={sectionTitle('Balance del mes')} />
              <p className="font-tabular text-ui-28-bold text-text-primary">
                <span className={balanceTone}>
                  {formatMinor(month.netMinor, currency, { signed: true })}
                </span>
              </p>
              {estimatedTotal ? (
                <p className="text-ui-10 text-text-secondary">
                  Saldo total estimado a fin de mes:{' '}
                  <span className="font-tabular text-text-primary">{estimatedTotal}</span>
                </p>
              ) : null}
            </Card>
          </div>
          <section
            ref={quickRef}
            aria-label="Accesos rápidos"
            data-hero="quick"
            className="order-5 mt-5 lg:order-none lg:mt-4"
          >
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openMovement()}
                aria-label="Nuevo movimiento"
                className="bg-accent-default text-accent-ink hidden h-11 flex-auto items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2 text-ui-12-strong transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring md:inline-flex"
              >
                <Icon name="add" size={20} />
                <span>Nuevo movimiento</span>
              </button>
              <button
                type="button"
                onClick={() => openImport({ accountId: overview.accounts[0]?.id })}
                aria-label="Importar movimientos"
                className="border-border-strong bg-surface-default text-text-primary inline-flex h-11 flex-auto items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-2 text-ui-12-strong transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <IconUpload size={20} />
                <span>Importar</span>
              </button>
              <button
                type="button"
                onClick={onCreateAccount}
                aria-label="Nueva cuenta"
                className="border-border-strong bg-surface-default text-text-primary inline-flex h-11 flex-auto items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-2 text-ui-12-strong transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <Icon name="wallet" size={20} />
                <span>Nueva cuenta</span>
              </button>
              <Link
                href="/preguntas"
                aria-label="Preguntas rápidas"
                className="bg-text-primary text-text-inverse inline-flex h-11 flex-auto items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2 text-ui-12-strong transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <Icon name="insights" size={20} />
                <span className="md:hidden">Preguntas</span>
                <span className="hidden md:inline">Preguntas rápidas</span>
              </Link>
            </div>
          </section>
        </div>
      </section>

      <section aria-labelledby="cuentas" className="w-full">
        <Card padding="lg" data-panel="accounts">
          <SectionHeader id="cuentas" title={accountsTitle} className="mb-4" />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 lg:gap-3">
            {overview.accounts.map((account) => (
              <AccountCard
                key={account.id}
                account={account}
                balanceMinor={overview.balancesByAccount[account.id]?.minor ?? 0}
              />
            ))}
          </div>
        </Card>
      </section>

      {overview.installments.length > 0 ? (
        <section
          aria-label="Gasto por categoría y próximas cuotas"
          className="grid gap-4 lg:grid-cols-2 lg:items-start"
        >
          <div className="flex flex-col gap-4">
            <CategoryBreakdown currency={currency} />
            <CategoryBudgetsPanel currency={currency} />
          </div>
          <UpcomingInstallments
            plans={overview.installments}
            limit={4}
            action={
              <Link
                href="/pagos"
                className="text-ui-11-strong text-accent-strong underline-offset-4 hover:underline"
              >
                Ver todos los pagos
              </Link>
            }
          />
        </section>
      ) : (
        <>
          <CategoryBreakdown currency={currency} />
          <CategoryBudgetsPanel currency={currency} />
        </>
      )}

      <MovementDetailDialog
        movementId={detailId}
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
      />
    </Stack>
  );
}

export function DashboardScreen() {
  const overview = useOverview();
  const settings = useSettings();
  const openMovement = useMovementComposer();
  const openImport = useImportCsv();
  const [creatingAccount, setCreatingAccount] = useState(false);
  const profileName = settings?.displayName ?? defaultProfile.displayName;
  const openAccountDialog = () => setCreatingAccount(true);

  if (!overview) {
    return <PageLoader />;
  }

  if (overview.accounts.length === 0) {
    const actions = (
      <>
        <Button onClick={openAccountDialog}>Añadir cuenta</Button>
        <ActionButton variant="secondary" onClick={() => openMovement()}>
          Añadir movimiento
        </ActionButton>
      </>
    );
    return (
      <Stack gap={5.5}>
        <h1 className="flex h-10 items-center text-ui-28-bold text-text-primary md:hidden">
          {greeting()}, {profileName}
        </h1>
        <div className="hidden md:block">
          <PageHeaderResponsive title={`${greeting()}, ${profileName}`} actions={actions} />
        </div>
        <div className="flex flex-wrap items-center gap-2.5 md:hidden">{actions}</div>
        <StatePage
          type="empty"
          title="Tu resumen empieza con una cuenta"
          description="Crea una cuenta personal, conjunta o de depósito y registra su saldo inicial. Después te guiaremos para añadir tu primer movimiento."
          primaryAction={<Button onClick={openAccountDialog}>Añadir cuenta</Button>}
        />
        <Card padding="md" data-first-steps>
          <SectionHeader title="Primeros pasos" />
          <ol className="mt-3 flex flex-col gap-3">
            <li className="flex items-center gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent-default text-ui-11-strong text-accent-ink">
                1
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-ui-12-strong text-text-primary">Crea tu primera cuenta</p>
                <p className="text-ui-10 text-text-secondary">
                  Indica su saldo inicial y, si quieres, su banco.
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={openAccountDialog}>
                Crear
              </Button>
            </li>
            <li className="flex items-center gap-3 opacity-60">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-surface-sunken text-ui-11-strong text-text-tertiary">
                2
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-ui-12-strong text-text-primary">Añade tu primer movimiento</p>
                <p className="text-ui-10 text-text-secondary">
                  Se activa cuando tengas una cuenta.
                </p>
              </div>
            </li>
          </ol>
        </Card>
        <AccountDialog open={creatingAccount} onClose={() => setCreatingAccount(false)} />
      </Stack>
    );
  }

  return (
    <Stack gap={5.5}>
      <PageTitle title="Resumen" />
      <div
        className={`flex items-center justify-between gap-3 md:hidden ${
          overview.movementCount > 0 ? '-mb-5.5' : ''
        }`}
      >
        <h1 className="flex h-10 items-center text-ui-28-bold text-text-primary">
          {greeting()}, {profileName}
        </h1>
      </div>
      <div
        className={
          settings?.shellMode === 'header' ? 'hidden md:block' : 'hidden md:block lg:hidden'
        }
      >
        <PageHeaderResponsive
          title={`${greeting()}, ${profileName}`}
          actions={
            <Button
              variant="secondary"
              aria-label="Importar movimientos"
              onClick={() => openImport({ accountId: overview.accounts[0]?.id })}
            >
              Importar
            </Button>
          }
        />
      </div>
      {overview.movementCount === 0 ? (
        <Card padding="md" data-first-steps>
          <SectionHeader title="Primeros pasos" />
          <div className="mt-3 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent-default text-ui-11-strong text-accent-ink">
                ✓
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-ui-12-strong text-text-primary">Cuenta creada</p>
                <p className="text-ui-10 text-text-secondary">Ya puedes registrar movimientos.</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-surface-sunken text-ui-11-strong text-text-secondary">
                2
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-ui-12-strong text-text-primary">Añade tu primer movimiento</p>
                <p className="text-ui-10 text-text-secondary">
                  Un gasto o un ingreso para empezar a ver el resumen.
                </p>
              </div>
              <ActionButton
                variant="secondary"
                onClick={() => openMovement({ accountId: overview.accounts[0]?.id })}
              >
                Añadir
              </ActionButton>
            </div>
          </div>
        </Card>
      ) : null}
      <OverviewBody overview={overview} onCreateAccount={openAccountDialog} />
      <AccountDialog open={creatingAccount} onClose={() => setCreatingAccount(false)} />
    </Stack>
  );
}
