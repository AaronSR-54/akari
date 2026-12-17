'use client';

import { useState } from 'react';
import type { SegmentedOption } from '@akari/ui';
import {
  useAccounts,
  useGroupSummary,
  useOverview,
  useSettings,
} from '../../hooks';
import { currentUserName } from '../../lib/current-user';
import { settledTransfersSorted } from '../../lib/group-detail';
import { groupSummaryRow } from '../../lib/group-summary';
import { useGroupDetailActions } from './use-group-detail-actions';

export type GroupTab = 'resumen' | 'gastos';

export const groupTabs: Array<SegmentedOption<GroupTab>> = [
  { value: 'resumen', label: 'Resumen' },
  { value: 'gastos', label: 'Gastos' },
];

export function useGroupDetailScreen({ groupId }: { groupId: string }) {
  const summary = useGroupSummary(groupId);
  const accounts = useAccounts();
  const overview = useOverview();
  const settings = useSettings();
  const actions = useGroupDetailActions({
    groupId,
    adminId: summary?.group.members.find((member) => member.role === 'admin')?.id,
  });
  const [tab, setTab] = useState<GroupTab>('resumen');
  const [detailExpenseId, setDetailExpenseId] = useState<string | null>(null);
  const [creatingExpense, setCreatingExpense] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [incomesOpen, setIncomesOpen] = useState(false);

  const loading = summary === undefined || !accounts || !settings;
  const missing = summary === null;
  const settledTransfers = summary ? settledTransfersSorted(summary.transfers) : [];
  const detailExpense = summary
    ? (summary.expenses.find((expense) => expense.id === detailExpenseId) ?? null)
    : null;
  const row = summary && settings ? groupSummaryRow(summary, currentUserName(settings)) : null;
  const currentMemberId = row?.memberId ?? null;

  return {
    summary,
    accounts,
    overview,
    settings,
    actions,
    tab,
    setTab,
    detailExpenseId,
    setDetailExpenseId,
    creatingExpense,
    setCreatingExpense,
    membersOpen,
    setMembersOpen,
    addMemberOpen,
    setAddMemberOpen,
    incomesOpen,
    setIncomesOpen,
    loading,
    missing,
    settledTransfers,
    detailExpense,
    row,
    currentMemberId,
    groupTabs,
  };
}
