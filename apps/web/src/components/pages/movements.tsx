'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { format, parseISO, subDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { aggregateBalances, calculateAccountBalance } from '@akari/domain';
import {
  Amount,
  BalanceCard,
  BottomSheet,
  Button,
  Calendar,
  Card,
  CategoryDot,
  cn,
  IconDownload,
  IconSliders,
  MOBILE_MEDIA_QUERY,
  MovementList,
  SearchField,
  SelectLabel,
  SelectPill,
  Stack,
  StatePage,
  toBusinessKey,
  useMediaQuery,
  type BusinessDateRange,
} from '@akari/ui';
import { useAccounts, useCategories, useCategoryColors, useMovements, useSettings } from '../../components/hooks';
import { PageTitle } from '../../components/page-title';
import { PageHeaderResponsive } from '../../components/page-header-responsive';
import { MovementDetailDialog } from '../../components/movement-detail-dialog';
import { BankIcon } from '../../components/bank-icon';
import { useMovementComposer } from '../../components/movement-composer';
import { PageLoader } from '../../components/page-loader';
import { appNow } from '../../lib/clock';
import { balanceOrZero } from '../../lib/balances';
import { formatFullDate } from '../../lib/format';
import { downloadCsv, movementsToCsv } from '../../lib/csv';
import { movementCategoryOptions } from '../../lib/options';

type TypeFilter = 'all' | 'expense' | 'income' | 'subscriptions';

const MOBILE_TOP_BAR_HEIGHT = 56;
const COMPACT_BALANCE_LINE = 164;

const typeOptions = [
  { value: 'all' as const, label: 'Todos' },
  { value: 'expense' as const, label: 'Gastos' },
  { value: 'income' as const, label: 'Ingresos' },
  { value: 'subscriptions' as const, label: 'Suscripciones' },
];

export function MovementsScreen() {
  const searchParams = useSearchParams();
  const initialAccount = searchParams.get('cuenta') ?? '';
  const initialMovementId = searchParams.get('movimiento') ?? '';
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
  const [type, setType] = useState<TypeFilter>('all');
  const [period, setPeriod] = useState<BusinessDateRange>({});
  const [category, setCategory] = useState('all');
  const [accountId, setAccountId] = useState(initialAccount);
  const [detailId, setDetailId] = useState<string | null>(null);
  const openMovement = useMovementComposer();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [compactBalance, setCompactBalance] = useState(false);
  const [visibleDate, setVisibleDate] = useState<string | null>(null);
  const balanceRef = useRef<HTMLDivElement>(null);
  const initialMovementOpened = useRef(false);

  // Deep link desde el planificador: abre el movimiento cuando los datos están
  // listos y deja la lista intacta si el identificador no existe.
  useEffect(() => {
    if (initialMovementOpened.current || !initialMovementId || !movements) return;
    initialMovementOpened.current = true;
    if (movements.some((movement) => movement.id === initialMovementId)) {
      setDetailId(initialMovementId);
    }
  }, [initialMovementId, movements]);

  const filtered = useMemo(() => {
    if (!movements) return [];
    const normalized = query.trim().toLowerCase();
    return movements
      .filter((movement) => {
        if (normalized && !movement.concept.toLowerCase().includes(normalized)) return false;
        if (type === 'expense' && movement.type !== 'expense') return false;
        if (type === 'income' && movement.type !== 'income') return false;
        if (type === 'subscriptions' && movement.category !== 'Suscripciones') return false;
        if (period.start && movement.date < period.start) return false;
        if (period.end && movement.date > period.end) return false;
        if (category !== 'all' && movement.category !== category) return false;
        if (accountId && movement.accountId !== accountId) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [movements, query, type, period, category, accountId]);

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

  useEffect(() => {
    const root = document.documentElement;
    if (!isMobile) {
      delete root.dataset.compactBalance;
      setCompactBalance(false);
      setVisibleDate(null);
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const card = balanceRef.current;
      const shouldCompact = Boolean(card && card.getBoundingClientRect().bottom <= MOBILE_TOP_BAR_HEIGHT);
      setCompactBalance(shouldCompact);
      if (shouldCompact) {
        root.dataset.compactBalance = 'true';
      } else {
        delete root.dataset.compactBalance;
      }
      if (!shouldCompact) {
        setVisibleDate(null);
        return;
      }
      const groups = Array.from(
        document.querySelectorAll<HTMLElement>('[data-day-group][data-date]'),
      ).filter((element) => element.getBoundingClientRect().width > 0);
      const active =
        groups.filter((element) => element.getBoundingClientRect().top <= COMPACT_BALANCE_LINE).pop() ??
        groups[0];
      setVisibleDate(active?.dataset.date ?? null);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    const scroller = document.querySelector<HTMLElement>('[data-shell-scroll]');
    const target: EventTarget = scroller ?? window;
    update();
    target.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      target.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
      delete root.dataset.compactBalance;
    };
  }, [isMobile]);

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
  const baseBalanceLabel = accountFilterActive ? `Saldo Actual de ${accountName(accountId)}` : 'Saldo Actual';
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
      <Button variant="secondary" size="sm" onClick={exportCsv}>
        Exportar CSV
      </Button>
      <Button size="sm" onClick={() => openMovement()}>
        Añadir movimiento
      </Button>
    </>
  );

  const calendar = (
    <div data-calendar-filter className="rounded-xl border-transparent bg-surface-sunken">
      <Calendar
        range={period}
        onRangeChange={changePeriod}
        showToday={false}
      />
    </div>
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
      className="min-w-0 flex-1 !rounded-xl !border-0 !bg-surface-sunken md:w-72 md:flex-none lg:w-full"
    />
  );

  const accountOptions = [
    { value: '', label: 'Todas las cuentas' },
    ...accounts.map((account) => ({
      value: account.id,
      label: account.name,
      icon: <BankIcon bankId={account.bankId} size={16} />,
    })),
  ];

  const accountLabel = (
    <SelectLabel
      ariaLabel="Cuenta"
      value={accountId}
      onChange={(value) => setAccountId(value)}
      options={accountOptions}
    />
  );

  const advancedFilters = (
    <>
      <div className="grid grid-cols-2 gap-2 md:flex md:flex-wrap md:items-center md:ml-auto lg:grid lg:ml-0 lg:w-full">
        <SelectPill
          ariaLabel="Tipo"
          placeholder="Tipo"
          className="w-full !rounded-xl !border-0 !border-transparent !bg-surface-sunken md:w-auto lg:w-full"
          value={type}
          onChange={(value) => {
            setType(value as TypeFilter);
          }}
          options={typeOptions}
        />
        <SelectPill
          ariaLabel="Categoría"
          placeholder="Categorías"
          className="w-full !rounded-xl !border-0 !border-transparent !bg-surface-sunken md:w-auto lg:w-full"
          value={category}
          onChange={(value) => {
            setCategory(value);
          }}
          options={[
            { value: 'all', label: 'Todas las categorías' },
            ...categoryFilterOptions,
          ]}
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
    <Card data-filters-panel padding="sm" className="hidden md:block">
      <div className="flex flex-col gap-2.5 lg:items-stretch">
        {searchControl}
        {advancedFilters}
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
          <h1 className="text-ui-28-bold text-text-primary">Movimientos</h1>
          <Button
            variant="secondary"
            size="sm"
            aria-label="Exportar CSV"
            icon={<IconDownload size={18} />}
            onClick={exportCsv}
          />
        </div>
        <div className="hidden md:block">
          <PageHeaderResponsive title="Movimientos" />
        </div>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)] xl:grid-cols-[minmax(0,380px)_minmax(0,1fr)] 2xl:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:items-start">
          <Stack gap={5} data-side-panel className="min-w-0 self-start lg:sticky lg:top-0">
            <div ref={balanceRef}>
              <BalanceCard
                label={baseBalanceLabel}
                dateLabel={formatFullDate()}
                balances={balances}
                labelControl={compactBalance ? <span className="invisible">{accountLabel}</span> : accountLabel}
                bare
              />
            </div>
            <div className="hidden md:block">
              {filterFields}
              {clearFiltersButton}
            </div>
          </Stack>
          <div className="min-w-0 lg:flex lg:flex-col lg:self-stretch">
            <div className="lg:mt-[23px] xl:mt-[41px] lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
              {isMobile ? (
                <div data-mobile-toolbar className={cn('mb-3', compactBalance && 'invisible')}>
                  {mobileFilters}
                </div>
              ) : (
                <div className="mb-3 flex items-center justify-end gap-2">{actionButtons}</div>
              )}
              {filtered.length === 0 ? (
                <div className="lg:mt-[31px] lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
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
                    onSelect={setDetailId}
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
                    onSelect={setDetailId}
                    formatDayLabel={dayLabelFor}
                    renderAccountIcon={(account, size) => (
                      <BankIcon bankId={account?.bankId} size={size} />
                    )}
                  />
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      {compactBalance ? (
        <div
          data-balance-compact
          className="compact-balance-in fixed inset-x-0 top-0 z-20 md:hidden"
        >
          <Card
            padding="md"
            className="!rounded-t-none !rounded-b-xl !border-x-0 !border-t-0 elevation-2"
          >
            <div className="flex min-w-0 flex-col items-start">
              <p className="pr-28 text-ui-11 font-semibold text-text-secondary">
                {dayLabelFor(visibleDate ?? todayKey)}
              </p>
              <div className="mt-1 flex min-w-0 flex-wrap items-baseline gap-x-3">
                {displayBalances.length === 0 ? (
                  <span className="text-ui-20-strong text-text-tertiary">—</span>
                ) : (
                  displayBalances.map((balance) => (
                    <Amount
                      key={balance.currency}
                      minor={balance.minor}
                      currency={balance.currency}
                      className="text-ui-24-bold"
                    />
                  ))
                )}
              </div>
              <div className="mt-1">{accountLabel}</div>
              <div className="mt-3 w-full">{mobileFilters}</div>
            </div>
          </Card>
        </div>
      ) : null}
      {isMobile ? (
        <BottomSheet
          open={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          title="Filtros"
          className="h-[calc(100dvh-64px)] !max-h-[calc(100dvh-64px)]"
          footer={
            <Button className="w-full" onClick={() => setFiltersOpen(false)}>
              Ver movimientos
            </Button>
          }
        >
          <div className="flex flex-col gap-2.5">
            {advancedFilters}
            {clearFiltersButton}
          </div>
        </BottomSheet>
      ) : null}
      <MovementDetailDialog
        movementId={detailId}
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        showBankIcon={!accountId}
      />
    </div>
  );
}
