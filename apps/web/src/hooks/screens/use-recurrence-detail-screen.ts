'use client';

import { useState } from 'react';
import {
  useCategoryBudgets,
  useCategoryColors,
  useInstallments,
  useMovements,
  useRecurrenceDetail,
  useRecurrences,
} from '../../hooks';
import { appTodayKey } from '../../lib/clock';
import {
  buildCategoryMonthSpend,
  buildIncomeMonthTotals,
  buildOtherPaymentsOnDate,
  buildRecurrenceDetailView,
  buildRecurrenceFigures,
  buildRecurrenceTabs,
  recurrenceIncomePercent,
  resolveRecurrenceTab,
  visibleRecurrenceHistory,
  type RecurrenceDetailTab,
} from '../../lib/recurrence-detail';
import { useRecurrenceDetailActions } from './use-recurrence-detail-actions';

export function useRecurrenceDetailScreen({ recurrenceId }: { recurrenceId: string }) {
  const detail = useRecurrenceDetail(recurrenceId);
  const categoryColors = useCategoryColors();
  const today = appTodayKey();
  const actions = useRecurrenceDetailActions({ recurrence: detail?.recurrence, today });
  const accountId = detail?.recurrence.accountId;
  const accountRecurrences = useRecurrences(accountId);
  const accountPlans = useInstallments(accountId);
  const allMovements = useMovements();
  const budgets = useCategoryBudgets();
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [tab, setTab] = useState<RecurrenceDetailTab>('resumen');

  const recurrence = detail?.recurrence ?? null;
  const account = detail?.account;
  const movements = detail?.movements ?? [];

  const view = recurrence
    ? buildRecurrenceDetailView({ recurrence, movements, today })
    : null;
  const otherPayments = recurrence
    ? buildOtherPaymentsOnDate({
        current: recurrence,
        recurrences: accountRecurrences ?? [],
        plans: accountPlans ?? [],
        date: recurrence.nextDate,
      })
    : { entries: [], totalMinor: 0 };
  const monthSpend = recurrence
    ? buildCategoryMonthSpend({
        movements: allMovements ?? [],
        category: recurrence.category,
        currency: recurrence.currency,
        today,
      })
    : null;
  const monthIncomeMinor =
    recurrence?.type === 'income'
      ? buildIncomeMonthTotals({
          movements: allMovements ?? [],
          accountId: recurrence.accountId,
          currency: recurrence.currency,
          today,
        })
      : 0;
  const monthIncomePercent = recurrence
    ? recurrenceIncomePercent({
        type: recurrence.type,
        amountMinor: recurrence.amountMinor,
        monthIncomeMinor,
      })
    : null;
  const budgetStatus = recurrence
    ? budgets?.statuses.find(
        (status) =>
          status.budget.category === recurrence.category &&
          status.budget.currency === recurrence.currency,
      )
    : undefined;

  const registered = view?.registered ?? [];
  const registeredTotal = view?.registeredTotal ?? 0;
  const paidWord = view?.paidWord ?? '';
  const entries = view?.entries ?? [];
  const history = visibleRecurrenceHistory(registered, showAllHistory);
  const figuresRows = recurrence
    ? buildRecurrenceFigures({ recurrence, registered, registeredTotal, today })
    : [];
  const hasOtherPayments = otherPayments.entries.length > 0;
  const tabs = buildRecurrenceTabs(hasOtherPayments);
  const activeTab = resolveRecurrenceTab(tab, hasOtherPayments);

  return {
    detail,
    recurrence,
    account,
    categoryColors,
    today,
    actions,
    monthSpend,
    monthIncomeMinor,
    monthIncomePercent,
    budgetStatus,
    registered,
    registeredTotal,
    paidWord,
    entries,
    otherPayments,
    history,
    figuresRows,
    showAllHistory,
    setShowAllHistory,
    tabs,
    activeTab,
    setTab,
  };
}
