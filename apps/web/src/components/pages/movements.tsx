'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo, useRef, useState } from 'react';
import { format, parseISO, subDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { aggregateBalances, calculateAccountBalance, formatMinor } from '@akari/domain';
import {
  BalanceCard,
  Button,
  Calendar,
  CalendarPanel,
  Card,
  CategoryDot,
  cn,
  DetailColumns,
  IconButton,
  IconDownload,
  IconSliders,
  IconUpload,
  MOBILE_MEDIA_QUERY,
  Modal,
  MovementList,
  SearchField,
  SelectPill,
  Stack,
  StatePage,
  toBusinessKey,
  useMediaQuery,
  type BusinessDateRange,
} from '@akari/ui';
import {
  useAccounts,
  useCategories,
  useCategoryColors,
  useMovements,
  useSettings,
} from '../../hooks';
import { PageTitle } from '../../components/page-title';
import { PageHeaderResponsive } from '../../components/page-header-responsive';
import { BankIcon } from '../../components/bank-icon';
import { AccountSelect } from '../../components/account-select';
import { useMovementComposer } from '../../hooks/screens/use-movement-composer';
import { useImportCsv } from '../../hooks/screens/use-import-csv';
import { PageLoader } from '../../components/page-loader';
import { appNow } from '../../lib/clock';
import { balanceOrZero } from '../../lib/balances';
import { formatFullDate, formatFullDayLabel } from '../../lib/format';
import { downloadCsv, movementsToCsv } from '../../lib/csv';
import { movementCategoryOptions } from '../../lib/options';
import { filterMovements, type MovementTypeFilter } from '../../lib/movement-filters';
import { useMovementsScroll } from '../../hooks/layout/use-movements-scroll';
import { PaymentsWeekStrip } from '../payments-week-strip';
import { TickerNumber } from '../ticker-number';

const typeOptions = [
  { value: 'all' as const, label: 'Todos' },
  { value: 'expense' as const, label: 'Gastos' },
  { value: 'income' as const, label: 'Ingresos' },
  { value: 'subscriptions' as const, label: 'Suscripciones' },
];

export function MovementsScreen() {
  const searchParams = useSearchParams();
  const initialAccount = searchParams.get('cuenta') ?? '';
  const accounts = useAccounts();
  const movements = useMovements();
  const settings = useSettings();
  const catalog = useCategories();
  const categoryColors = useCategoryColors();
  const categoryFilterOptions =
    catalog && catalog.length > 0
      ? catalog.map((category) => ({
          value: category.name,
          label: category.name,
          icon: <CategoryDot color={category.color} />,
        }))
      : movementCategoryOptions;
  const isMobile = useMediaQuery(MOBILE_MEDIA_QUERY);
  const [query, setQuery] = useState('');
  const [type, setType] = useState<MovementTypeFilter>('all');
  const [period, setPeriod] = useState<BusinessDateRange>({});
  const [category, setCategory] = useState('all');
  const [accountId, setAccountId] = useState(initialAccount);
  const router = useRouter();
  const openMovement = useMovementComposer();
  const openImport = useImportCsv();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const balanceRef = useRef<HTMLDivElement>(null);
  const { compactBalance, visibleDate } = useMovementsScroll({ isMobile, balanceRef });

  const filtered = useMemo(
    () => filterMovements(movements ?? [], { query, type, period, category, accountId }),
    [movements, query, type, period, category, accountId],
  );

  const todayKey = toBusinessKey(appNow());
  const primaryCurrency = settings?.primaryCurrency ?? 'EUR';
  const balances = useMemo(() => {
    if (!accounts || !movements) return [];
    if (accountId) {
      const account = accounts.find((item) => item.id === accountId);
      return account
        ? [calculateAccountBalance(account, movements, todayKey)]
        : balanceOrZero([], primaryCurrency);
    }
    return balanceOrZero(aggregateBalances(accounts, movements, todayKey), primaryCurrency);
  }, [accounts, movements, accountId, todayKey, primaryCurrency]);

  const historicalKey =
    compactBalance && visibleDate ? toBusinessKey(subDays(parseISO(visibleDate), 1)) : null;
  const displayBalances = useMemo(() => {
    if (!historicalKey || !accounts || !movements) return balances;
    if (accountId) {
      const account = accounts.find((item) => item.id === accountId);
      return account
        ? [calculateAccountBalance(account, movements, historicalKey)]
        : balances;
    }
    return balanceOrZero(
      aggregateBalances(accounts, movements, historicalKey),
      primaryCurrency,
    );
  }, [accounts, movements, accountId, balances, historicalKey, primaryCurrency]);

  const accountBalances = useMemo(
    () =>
      Object.fromEntries(
        (accounts ?? []).map((account) => [
          account.id,
          { minor: calculateAccountBalance(account, movements ?? [], todayKey).minor },
        ]),
      ),
    [accounts, movements, todayKey],
  );

  const exportCsv = useCallback(() => {
    const name = (id: string) => accounts?.find((account) => account.id === id)?.name ?? '—';
    downloadCsv(
      `akari-movimientos-${new Date().toISOString().slice(0, 10)}.csv`,
      movementsToCsv(filtered, name),
    );
  }, [accounts, filtered]);
  const yesterdayKey = toBusinessKey(subDays(appNow(), 1));
  const dayLabelFor = (date: string) => {
    if (date === todayKey) return 'Hoy';
    if (date === yesterdayKey) return 'Ayer';
    const label = format(parseISO(date), 'EEE d MMM', { locale: es });
    return label.charAt(0).toUpperCase() + label.slice(1);
  };

  if (!movements || !accounts) {
    return <PageLoader />;
  }

  const accountName = (id: string) => accounts.find((account) => account.id === id)?.name ?? '—';
  const accountFilterActive = Boolean(accountId);
  const baseBalanceLabel = accountFilterActive
    ? `Saldo Actual de ${accountName(accountId)}`
    : 'Saldo Actual';
  const periodActive = Boolean(period.start || period.end);

  const hasFilters = Boolean(
    query || type !== 'all' || periodActive || category !== 'all' || accountId,
  );

  const clearFilters = () => {
    setQuery('');
    setType('all');
    setPeriod({});
    setCategory('all');
    setAccountId('');
  };

  const changePeriod = (value: BusinessDateRange) => {
    setPeriod(value);
  };

  const actionButtons = (
    <>
      <Button
        variant="secondary"
        size="sm"
        aria-label="Importar movimientos"
        onClick={() => openImport({ accountId: accountId || undefined })}
      >
        Importar
      </Button>
      <Button variant="secondary" size="sm" aria-label="Exportar CSV" onClick={exportCsv}>
        Exportar
      </Button>
      <Button size="sm" onClick={() => openMovement()}>
        Añadir movimiento
      </Button>
    </>
  );

  const calendar = (
    <CalendarPanel data-calendar-filter>
      <Calendar range={period} onRangeChange={changePeriod} showToday={false} />
    </CalendarPanel>
  );

  const searchControl = (
    <SearchField
      aria-label="Buscar movimientos"
      placeholder="Buscar por concepto"
      showShortcut={false}
      value={query}
      onChange={(event) => {
        setQuery(event.target.value);
      }}
      className="min-w-0 flex-1 !rounded-xl !bg-surface-sunken md:w-72 md:flex-none lg:w-full"
    />
  );

  const accountLabel = (
    <AccountSelect
      ariaLabel="Cuenta"
      variant="subtitle"
      value={accountId}
      onChange={setAccountId}
      accounts={accounts ?? []}
      balances={accountBalances}
      emptyLabel="Todas las cuentas"
      allowEmpty
      showIcon
    />
  );

  const accountFilterField = (
    <AccountSelect
      ariaLabel="Cuenta"
      label="Cuenta"
      variant="field"
      value={accountId}
      onChange={setAccountId}
      accounts={accounts ?? []}
      balances={accountBalances}
      emptyLabel="Todas las cuentas"
      allowEmpty
      showIcon
    />
  );

  const advancedFilters = (stacked = false) => (
    <>
      <div
        className={
          stacked
            ? 'grid grid-cols-1 gap-2'
            : 'grid grid-cols-2 gap-2 md:flex md:flex-wrap md:items-center md:ml-auto lg:grid lg:ml-0 lg:w-full'
        }
      >
        <SelectPill
          ariaLabel="Tipo"
          placeholder="Tipo"
          className="w-full !rounded-xl !bg-surface-sunken md:w-auto lg:w-full"
          value={type}
          onChange={(value) => {
            setType(value as MovementTypeFilter);
          }}
          options={typeOptions}
        />
        <SelectPill
          ariaLabel="Categoría"
          placeholder="Categorías"
          className="w-full !rounded-xl !bg-surface-sunken md:w-auto lg:w-full"
          value={category}
          onChange={(value) => {
            setCategory(value);
          }}
          options={[{ value: 'all', label: 'Todas las categorías' }, ...categoryFilterOptions]}
        />
      </div>
      <div className="w-full">{calendar}</div>
    </>
  );

  const clearFiltersButton = hasFilters ? (
    <Button variant="tertiary" size="sm" onClick={clearFilters} className="w-full">
      Limpiar filtros
    </Button>
  ) : null;

  const filterFields = (
    <Card data-filters-panel padding="md" className="hidden md:block">
      <div className="flex flex-col gap-2.5 lg:items-stretch">
        {searchControl}
        {advancedFilters()}
      </div>
    </Card>
  );

  const mobileFilters = (
    <div className="flex items-center gap-2">
      {searchControl}
      <Button
        variant="secondary"
        size="sm"
        icon={<IconSliders size={18} />}
        aria-label="Filtros"
        onClick={() => setFiltersOpen(true)}
        className="shrink-0 px-3"
      />
    </div>
  );

  return (
    <div>
      <PageTitle title="Movimientos" />
      <div className="flex flex-col">
        <div className="mt-2 flex items-center justify-between gap-3 md:hidden">
          <h1 className="min-w-0 text-ui-28-bold text-text-primary">Movimientos</h1>
          <div className="flex shrink-0 items-center gap-1">
            <IconButton
              size="md"
              aria-label="Importar movimientos"
              icon={<IconUpload size={18} />}
              onClick={() => openImport({ accountId: accountId || undefined })}
              appearance="surface"
            />
            <IconButton
              size="md"
              aria-label="Exportar CSV"
              icon={<IconDownload size={18} />}
              onClick={exportCsv}
              appearance="surface"
            />
          </div>
        </div>
        <div className="hidden md:block">
          <PageHeaderResponsive title="Movimientos" />
        </div>
        <DetailColumns
          className="lg:items-start"
          asideClassName="lg:self-stretch"
          mainClassName="lg:flex lg:flex-col lg:self-stretch"
          aside={
            <Stack gap={5} data-side-panel className="min-w-0 self-start lg:sticky lg:top-0">
              <div ref={balanceRef}>
                <BalanceCard
                  label={baseBalanceLabel}
                  dateLabel={formatFullDate()}
                  balances={balances}
                  labelControl={isMobile ? undefined : accountLabel}
                  renderAmount={(balance) => (
                    <span data-amount className="font-tabular">
                      <TickerNumber
                        value={balance.minor}
                        format={(minor) => formatMinor(minor, balance.currency)}
                        className="text-ui-40-bold-tall text-text-primary xl:text-ui-52-bold-tall"
                      />
                    </span>
                  )}
                  bare
                />
              </div>
              <div className="hidden md:block">
                {filterFields}
                {clearFiltersButton}
              </div>
            </Stack>
          }
        >
          <div data-movements-main className="lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
            <div className="lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
              {isMobile ? (
                <div data-mobile-toolbar className={cn('mb-3', compactBalance && 'invisible')}>
                  {mobileFilters}
                </div>
              ) : (
                <div className="mb-3 flex items-center justify-end gap-2">{actionButtons}</div>
              )}
              {filtered.length === 0 ? (
                <div className="lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
                  <StatePage
                    layout="panel"
                    type="empty"
                    title={hasFilters ? 'Ningún movimiento coincide' : 'Todavía no hay movimientos'}
                    description={
                      hasFilters
                        ? 'Prueba con otros filtros o límpialos para ver todo.'
                        : 'Registra el primer gasto o ingreso para empezar.'
                    }
                    primaryAction={
                      hasFilters ? (
                        <Button onClick={clearFilters}>Limpiar filtros</Button>
                      ) : (
                        <Button onClick={() => openMovement()}>Añadir movimiento</Button>
                      )
                    }
                  />
                </div>
              ) : (
                <>
                  <MovementList
                    layout="desktop"
                    movements={filtered}
                    accounts={accounts}
                    accountFilterActive={accountFilterActive}
                    categoryColors={categoryColors}
                    onSelect={(id) => router.push(`/movimientos/${id}`)}
                    formatDayLabel={dayLabelFor}
                    renderAccountIcon={(account, size) => (
                      <BankIcon bankId={account?.bankId} size={size} />
                    )}
                  />
                  <MovementList
                    layout="mobile"
                    movements={filtered}
                    accounts={accounts}
                    accountFilterActive={accountFilterActive}
                    categoryColors={categoryColors}
                    onSelect={(id) => router.push(`/movimientos/${id}`)}
                    formatDayLabel={dayLabelFor}
                    renderAccountIcon={(account, size) => (
                      <BankIcon bankId={account?.bankId} size={size} />
                    )}
                  />
                </>
              )}
            </div>
          </div>
        </DetailColumns>
      </div>
      {compactBalance ? (
        <div
          data-balance-compact
          className="compact-balance-in fixed inset-x-0 top-0 z-20 md:hidden"
        >
          <Card
            padding="md"
            className="relative !rounded-t-none !rounded-b-xl !border-x-0 !border-t-0 elevation-2"
            style={{
              // El fondo cubre la barra de estado y la píldora de acciones
              // (h-18 = 72 px); el contenido arranca justo debajo para que los
              // botones no lo tapen sin dejar una franja vacía de más.
              paddingTop:
                'calc(env(safe-area-inset-top, 0px) + var(--space-16) + var(--space-2) + var(--space-1))',
            }}
          >
            <h1
              className="absolute left-5 right-0 flex h-18 items-center pr-44 text-ui-18-bold text-text-primary"
              style={{ top: 'env(safe-area-inset-top, 0px)' }}
            >
              <span className="truncate">Movimientos</span>
            </h1>
            <div className="flex min-w-0 flex-col items-start">
              <p className="truncate text-ui-11 font-semibold text-text-secondary">
                {formatFullDayLabel(visibleDate ?? todayKey)}
              </p>
              <div className="mt-1.5 flex w-full items-center justify-between gap-3">
                <div className="flex min-w-0 flex-wrap items-baseline gap-x-3">
                  {displayBalances.length === 0 ? (
                    <span className="text-ui-20-strong text-text-tertiary">—</span>
                  ) : (
                    displayBalances.map((balance) => (
                      <span key={balance.currency} data-amount className="font-tabular">
                        <TickerNumber
                          value={balance.minor}
                          format={(minor) => formatMinor(minor, balance.currency)}
                          className="text-ui-24-bold text-text-primary"
                        />
                      </span>
                    ))
                  )}
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<IconSliders size={18} />}
                  aria-label="Filtros"
                  title="Filtros"
                  onClick={() => setFiltersOpen(true)}
                  className="shrink-0 px-3"
                />
              </div>
              <div className="mt-2 w-full">
                <PaymentsWeekStrip
                  date={visibleDate ?? todayKey}
                  todayKey={todayKey}
                  badges={{}}
                />
              </div>
            </div>
          </Card>
        </div>
      ) : null}
      {isMobile ? (
        <Modal
          open={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          title="Filtros"
          footer={
            <Button className="w-full" onClick={() => setFiltersOpen(false)}>
              Ver movimientos
            </Button>
          }
        >
          <div className="flex flex-col gap-2.5 pt-1">
            <div className="w-full">{searchControl}</div>
            {accountFilterField}
            {advancedFilters(true)}
            {clearFiltersButton}
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
