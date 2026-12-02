'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { formatMinor, type Overview } from '@akari/domain';
import {
  Amount,
  Button,
  Icon,
  IconUpload,
  MonthBalance,
  SectionHeader,
  Stack,
  StatePage,
} from '@akari/ui';
import { useOverview, useSettings } from '../hooks';
import { AccountCard } from '../account-card';
import { PageTitle } from '../page-title';
import { PageHeaderResponsive } from '../page-header-responsive';
import { ActionButton } from '../action-link';
import { PageLoader } from '../page-loader';
import { useMovementComposer } from '../movement-composer';
import { useImportCsv } from '../import-csv-composer';
import { AccountDialog } from '../account-dialog';
import { UpcomingInstallments } from '../upcoming-installments';
import { BalanceMovementsWidget } from '../balance-movements-widget';
import { StatsPanel } from '../stats-panel';
import { CarouselDots } from '../carousel-dots';
import { useCarousel } from '../../lib/use-carousel';
import { useMinWidth } from '../../lib/use-min-width';
import { appNow } from '../../lib/clock';
import { balanceOrZero } from '../../lib/balances';
import { resolveProfileName } from '../../lib/profile';
import {
  formatFullDate,
  formatWeekdayDate,
  formatWeekdayFullDate,
} from '../../lib/format';

function greeting() {
  const hour = appNow().getHours();
  if (hour < 12) return 'Buenos días';
  if (hour >= 20) return 'Buenas noches';
  return 'Buenas tardes';
}

function DesktopAccountsCarousel({
  accounts,
  balancesByAccount,
}: {
  accounts: Overview['accounts'];
  balancesByAccount: Overview['balancesByAccount'];
}) {
  const isWide = useMinWidth('(min-width: 1536px)');
  const pageSize = isWide ? 4 : 3;
  const pages: Overview['accounts'][] = [];
  for (let offset = 0; offset < accounts.length; offset += pageSize) {
    pages.push(accounts.slice(offset, offset + pageSize));
  }
  const { ref, index, goTo, onScroll, onKeyDown } = useCarousel(pages.length);

  return (
    <>
      <div
        ref={ref}
        role="list"
        aria-label="Cuentas del dispositivo"
        tabIndex={0}
        onScroll={onScroll}
        onKeyDown={onKeyDown}
        className="no-scrollbar flex snap-x snap-mandatory gap-6 overflow-x-auto overscroll-x-contain focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring lg:cursor-grab"
      >
        {pages.map((page, pageIndex) => (
          <div
            key={pageIndex}
            role="presentation"
            className="flex w-full shrink-0 snap-start px-6"
          >
            <div
              role="presentation"
              className={`grid w-full gap-3 ${isWide ? 'grid-cols-4' : 'grid-cols-3'}`}
            >
              {page.map((account) => (
                <div key={account.id} role="listitem" className="min-w-0">
                  <AccountCard
                    account={account}
                    balanceMinor={balancesByAccount[account.id]?.minor ?? 0}
                    surface="responsive"
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <CarouselDots
        count={pages.length}
        index={index}
        onSelect={goTo}
        label="Páginas de cuentas"
        className="mt-3"
      />
    </>
  );
}

function OverviewBody({
  overview,
  primaryCurrency,
  onCreateAccount,
}: {
  overview: Overview;
  primaryCurrency: string;
  onCreateAccount: () => void;
}) {
  const router = useRouter();
  const openMovement = useMovementComposer();
  const openImport = useImportCsv();
  const isDesktop = useMinWidth('(min-width: 1024px)');
  const openMovementDetail = (id: string) => router.push(`/movimientos/${id}`);
  const bankIdFor = (accountId: string) =>
    overview.accounts.find((account) => account.id === accountId)?.bankId;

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
  const estimatedTotal = projected
    ? formatMinor(projected.minor, projected.currency)
    : undefined;
  const openingTotal = formatMinor(month.openingBalanceMinor, currency);
  const openingLabel = formatWeekdayDate(month.openingDate);
  const openingAriaLabel = `${formatWeekdayFullDate(month.openingDate)}: saldo de cierre ${openingTotal}`;
  const totalBalances = balanceOrZero(overview.totalBalances, primaryCurrency);
  const multipleTotals = totalBalances.length > 1;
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
    <Stack gap={5.5} className="lg:grid lg:grid-cols-2 lg:gap-x-2 lg:gap-y-2">
      <div
        className="order-1 flex flex-col items-start gap-1 text-left lg:col-span-2 lg:row-start-1 lg:pb-3 lg:pt-3"
        data-hero="balance"
      >
        <div className="flex flex-col">
          {totalBalances.map((entry) => (
            <Amount
              key={entry.currency}
              minor={entry.minor}
              currency={entry.currency}
              className={multipleTotals ? 'text-ui-28-bold' : 'text-ui-52-bold'}
            />
          ))}
        </div>
        <p className="text-ui-13-strong text-text-primary">
          <span className="font-bold">Saldo actual</span>
          <span className="font-normal italic"> · {formatFullDate()}</span>
        </p>
      </div>

      <div
        className="order-5 lg:col-start-1 lg:row-span-3 lg:row-start-2"
        data-hero="upcoming-slot"
      >
        <UpcomingInstallments
          plans={overview.installments}
          recurrences={overview.recurrences}
          title="Próximos pagos"
          limit={4}
          mobileLimit={4}
          fitToHeight
          hideEmptyOnMobile
          emptyMessage="No tienes pagos activos. Añade una suscripción o un pago a plazos desde Pagos."
          action={
            <Link
              href="/pagos"
              className="text-ui-11-strong text-accent-strong underline-offset-4 hover:underline"
            >
              Ver todos los pagos
            </Link>
          }
        />
      </div>

      <div
        className="order-2 flex flex-col lg:col-start-2 lg:row-span-3 lg:row-start-2 lg:min-h-0"
        data-hero="balance-group"
      >
        <div
          className="relative flex min-h-28 flex-col sm:min-h-40 lg:min-h-0 lg:flex-1 lg:pt-2.5"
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

        <div className="relative z-10 -mt-2" data-hero="balance-widget">
          <BalanceMovementsWidget
            netMinor={month.netMinor}
            currency={currency}
            estimatedTotal={estimatedTotal}
            movements={overview.recentMovements}
            bankIdFor={bankIdFor}
            onSelectMovement={openMovementDetail}
            onAddMovement={() => openMovement()}
          />
        </div>

        <section
          aria-label="Accesos rápidos"
          data-hero="quick"
          className="order-3 mt-2 max-lg:mt-5.5"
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
              onClick={onCreateAccount}
              aria-label="Nueva cuenta"
              className="border-border-strong bg-surface-default text-text-primary inline-flex h-11 flex-auto items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-2 text-ui-12-strong transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <Icon name="wallet" size={20} />
              <span>Nueva cuenta</span>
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
          </div>
        </section>
      </div>

      <section
        aria-labelledby="cuentas"
        className="order-4 w-full lg:col-span-2 lg:row-start-5"
      >
        <div
          data-panel="accounts"
          className="lg:rounded-xl lg:border lg:border-border-subtle lg:bg-surface-default lg:py-6"
        >
          <div className="mb-4 hidden px-6 lg:block">
            <SectionHeader id="cuentas" title={accountsTitle} />
          </div>
          {isDesktop ? (
            <DesktopAccountsCarousel
              accounts={overview.accounts}
              balancesByAccount={overview.balancesByAccount}
            />
          ) : (
            <div
              role="list"
              aria-label="Cuentas del dispositivo"
              className="no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto overscroll-x-contain px-5 md:-mx-6 md:scroll-px-6 md:px-6"
            >
              {overview.accounts.map((account) => (
                <div
                  key={account.id}
                  role="listitem"
                  className="min-w-0 shrink-0 basis-[85%] snap-start sm:basis-[calc(50%-0.375rem)]"
                >
                  <AccountCard
                    account={account}
                    balanceMinor={overview.balancesByAccount[account.id]?.minor ?? 0}
                    surface="responsive"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section
        aria-labelledby="estadisticas"
        className="order-6 w-full lg:col-start-1 lg:row-start-6"
      >
        <StatsPanel currency={currency} onSelectMovement={openMovementDetail} />
      </section>
    </Stack>
  );
}

export function DashboardScreen() {
  const overview = useOverview();
  const settings = useSettings();
  const openMovement = useMovementComposer();
  const openImport = useImportCsv();
  const [creatingAccount, setCreatingAccount] = useState(false);
  const profileName = resolveProfileName({
    displayName: settings?.displayName,
    demoLoaded: settings?.demoLoaded,
  });
  const greetingTitle = profileName ? `${greeting()}, ${profileName}` : greeting();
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
          {greetingTitle}
        </h1>
        <div className="hidden md:block">
          <PageHeaderResponsive title={greetingTitle} actions={actions} />
        </div>
        <div className="flex flex-wrap items-center gap-2.5 md:hidden">{actions}</div>
        <StatePage
          layout="panel"
          type="empty"
          title="Tu resumen empieza con una cuenta"
          description="Crea una cuenta personal, conjunta o de depósito y registra su saldo inicial."
          primaryAction={<Button onClick={openAccountDialog}>Añadir cuenta</Button>}
        />
        <AccountDialog open={creatingAccount} onClose={() => setCreatingAccount(false)} />
      </Stack>
    );
  }

  return (
    <Stack gap={5.5}>
      <PageTitle title="Resumen" />
      <h1
        className={`flex h-10 items-center text-ui-28-bold text-text-primary md:hidden ${
          overview.movementCount > 0 ? '-mb-5.5' : ''
        }`}
      >
        {greetingTitle}
      </h1>
      <div
        className={
          settings?.shellMode === 'header' ? 'hidden md:block' : 'hidden md:block lg:hidden'
        }
      >
        <PageHeaderResponsive
          title={greetingTitle}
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
      <OverviewBody
        overview={overview}
        primaryCurrency={settings?.primaryCurrency ?? 'EUR'}
        onCreateAccount={openAccountDialog}
      />
      <AccountDialog open={creatingAccount} onClose={() => setCreatingAccount(false)} />
    </Stack>
  );
}
