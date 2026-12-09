'use client';

import { useState } from 'react';
import { memberSettlementPosition, resolveCurrentMember } from '@akari/domain';
import {
  Amount,
  Badge,
  Button,
  Icon,
  SectionHeader,
  SlidingTabs,
  Stack,
  StatePage,
  type SegmentedOption,
} from '@akari/ui';
import { GroupExpenseDialog } from '../../components/group-expense-dialog';
import { GroupExpenseList } from '../../components/group-expense-list';
import { GroupMembersCard } from '../../components/group-members-card';
import { GroupMembersDialog } from '../../components/group-members-dialog';
import { GroupSettlement } from '../../components/group-settlement';
import { GroupSummaryStats } from '../../components/group-summary-stats';
import { useAccounts, useGroupSummary, useOverview, useSettings } from '../../hooks';
import { useGroupDetailActions } from '../../hooks/screens/use-group-detail-actions';
import { PageTitle } from '../../components/page-title';
import { PageHeaderResponsive } from '../../components/page-header-responsive';
import { ActionLink } from '../../components/action-link';
import { PageLoader } from '../../components/page-loader';
import { currentUserName } from '../../lib/current-user';
import { settledTransfersSorted } from '../../lib/group-detail';
import { groupPositionDotClass, groupPositionView } from '../../lib/group-position';

type GroupTab = 'resumen' | 'gastos' | 'miembros';

const groupTabs: Array<SegmentedOption<GroupTab>> = [
  { value: 'resumen', label: 'Resumen' },
  { value: 'gastos', label: 'Gastos' },
  { value: 'miembros', label: 'Miembros' },
];

export function GroupDetailScreen({ groupId }: { groupId: string }) {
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

  if (summary === undefined || !accounts || !settings) {
    return <PageLoader />;
  }

  if (summary === null) {
    return (
      <StatePage
        layout="panel"
        type="empty"
        title="El grupo no existe"
        description="Puede que se haya eliminado o que el enlace ya no sea válido."
        primaryAction={<ActionLink href="/grupos">Volver a grupos</ActionLink>}
      />
    );
  }

  const { group, expenses, pendingTotalMinor, transfers, settlement, settlementAccountName } =
    summary;
  const settledTransfers = settledTransfersSorted(transfers);
  const detailExpense = expenses.find((expense) => expense.id === detailExpenseId) ?? null;
  const currentMember = resolveCurrentMember(group, currentUserName(settings));
  const position = currentMember
    ? memberSettlementPosition(settlement, currentMember.id)
    : null;
  const view = groupPositionView({ position, pendingTotalMinor });
  const expenseEmptyAction = (
    <Button onClick={() => setCreatingExpense(true)}>Registrar gasto</Button>
  );

  return (
    <div>
      <PageTitle title={group.name} />
      <Stack gap={5}>
        <PageHeaderResponsive title={group.name} />

        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div
            data-hero="pending"
            className="flex flex-col items-center gap-1 pb-1 text-center lg:items-start lg:text-left"
          >
            <p className="flex items-center justify-center gap-1.5 text-ui-13-strong text-text-primary lg:justify-start">
              <span
                aria-hidden="true"
                className={`h-2 w-2 shrink-0 rounded-full ${groupPositionDotClass[view.kind]}`}
              />
              <span className="font-bold">{view.label}</span>
            </p>
            <Amount
              minor={view.amountMinor}
              currency={group.currency}
              className="text-ui-52-bold text-text-primary"
            />
            {view.detail ? (
              <p className="text-ui-10 text-text-secondary">{view.detail}</p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 lg:justify-end">
            <Button icon={<Icon name="add" size={18} />} onClick={() => setCreatingExpense(true)}>
              Registrar gasto
            </Button>
          </div>
        </div>

        <SlidingTabs
          options={groupTabs}
          value={tab}
          onChange={setTab}
          ariaLabel="Secciones del grupo"
          className="w-full border border-border-subtle md:max-w-md"
        />

        <div role="tabpanel" aria-label={groupTabs.find((option) => option.value === tab)?.label}>
          {tab === 'resumen' ? (
            <Stack gap={5}>
              <GroupSummaryStats
                expenses={expenses}
                memberCount={group.members.length}
                currency={group.currency}
              />
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-start">
                <GroupSettlement
                  settlement={settlement}
                  settledTransfers={settledTransfers}
                  currentMemberId={currentMember?.id}
                  memberNames={summary.memberNames}
                  currency={group.currency}
                  settlementAccountName={settlementAccountName}
                  onMarkSettled={(transfer) => void actions.markSettled(transfer)}
                />
                <section aria-labelledby="ultimos-gastos" className="flex flex-col gap-4">
                  <SectionHeader
                    id="ultimos-gastos"
                    title="Últimos gastos"
                    className="px-4"
                    action={
                      expenses.length > 3 ? (
                        <Button variant="tertiary" size="sm" onClick={() => setTab('gastos')}>
                          Ver todos
                        </Button>
                      ) : null
                    }
                  />
                  <GroupExpenseList
                    expenses={expenses}
                    limit={3}
                    memberNames={summary.memberNames}
                    onOpen={setDetailExpenseId}
                    emptyAction={expenseEmptyAction}
                  />
                </section>
              </div>
            </Stack>
          ) : null}

          {tab === 'gastos' ? (
            <section aria-labelledby="gastos-grupo" className="flex flex-col gap-4">
              <SectionHeader
                id="gastos-grupo"
                title="Gastos del grupo"
                className="px-4"
                action={<Badge tone="neutral">{expenses.length}</Badge>}
              />
              <GroupExpenseList
                expenses={expenses}
                memberNames={summary.memberNames}
                onOpen={setDetailExpenseId}
                emptyAction={expenseEmptyAction}
              />
            </section>
          ) : null}

          {tab === 'miembros' ? (
            <GroupMembersCard
              group={group}
              memberAccountNames={summary.memberAccountNames}
              currentMemberId={currentMember?.id}
              onManage={() => setMembersOpen(true)}
            />
          ) : null}
        </div>
      </Stack>

      <GroupExpenseDialog
        group={group}
        accounts={accounts}
        balances={overview?.balancesByAccount ?? {}}
        memberIncomes={summary.memberIncomes}
        expense={null}
        open={creatingExpense}
        onClose={() => setCreatingExpense(false)}
      />
      <GroupExpenseDialog
        group={group}
        accounts={accounts}
        balances={overview?.balancesByAccount ?? {}}
        memberIncomes={summary.memberIncomes}
        expense={detailExpense}
        open={Boolean(detailExpense)}
        onClose={() => setDetailExpenseId(null)}
      />
      <GroupMembersDialog
        group={group}
        accounts={accounts}
        balances={overview?.balancesByAccount ?? {}}
        memberIncomes={summary.memberIncomes}
        actions={actions}
        open={membersOpen}
        onClose={() => setMembersOpen(false)}
      />
    </div>
  );
}
