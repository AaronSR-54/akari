'use client';

import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  DetailColumns,
  Icon,
  SectionHeader,
  SlidingTabs,
  Stack,
  StatePage,
  cn,
  type SegmentedOption,
} from '@akari/ui';
import { GroupActivityCard } from '../../components/group-activity-card';
import { GroupAddMemberDialog } from '../../components/group-add-member-dialog';
import { GroupDetailPositionCard } from '../../components/group-detail-position-card';
import { GroupExpenseDialog } from '../../components/group-expense-dialog';
import { GroupExpenseList } from '../../components/group-expense-list';
import { GroupMembersDialog } from '../../components/group-members-dialog';
import { GroupSettlement, GroupSettlementHistory } from '../../components/group-settlement';
import { groupSummaryRow } from '../../components/group-summary';
import { useAccounts, useGroupSummary, useOverview, useSettings } from '../../hooks';
import { useGroupDetailActions } from '../../hooks/screens/use-group-detail-actions';
import { PageTitle } from '../../components/page-title';
import { PageHeaderResponsive } from '../../components/page-header-responsive';
import { ActionLink } from '../../components/action-link';
import { PageLoader } from '../../components/page-loader';
import { currentUserName } from '../../lib/current-user';
import { settledTransfersSorted } from '../../lib/group-detail';

type GroupTab = 'resumen' | 'gastos';

const groupTabs: Array<SegmentedOption<GroupTab>> = [
  { value: 'resumen', label: 'Resumen' },
  { value: 'gastos', label: 'Gastos' },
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
  const [addMemberOpen, setAddMemberOpen] = useState(false);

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

  const { group, expenses, transfers, settlement, settlementAccountName } = summary;
  const settledTransfers = settledTransfersSorted(transfers);
  const detailExpense = expenses.find((expense) => expense.id === detailExpenseId) ?? null;
  const row = groupSummaryRow(summary, currentUserName(settings));
  const currentMemberId = row.memberId;
  const expenseEmptyAction = (
    <Button onClick={() => setCreatingExpense(true)}>Registrar gasto</Button>
  );
  const openMembers = () => setMembersOpen(true);
  const closeMembers = () => setMembersOpen(false);

  return (
    <div>
      <PageTitle title={group.name} />
      <Stack gap={5}>
        <PageHeaderResponsive title={group.name} />

        <DetailColumns
          className="lg:items-start"
          aside={
            <div className="flex flex-col gap-4 self-start lg:sticky lg:top-0">
              <GroupDetailPositionCard
                row={row}
                action={
                  <Button
                    icon={<Icon name="add" size={18} />}
                    onClick={() => setCreatingExpense(true)}
                    className="w-full"
                  >
                    Registrar gasto
                  </Button>
                }
              />
              <GroupActivityCard
                group={group}
                expenses={expenses}
                onManageMembers={openMembers}
                onAddMember={() => setAddMemberOpen(true)}
              />
            </div>
          }
        >
          <div className="flex flex-col gap-4">
            <SlidingTabs
              options={groupTabs}
              value={tab}
              onChange={setTab}
              ariaLabel="Secciones del grupo"
              className="w-full border border-border-subtle md:max-w-md"
            />

            <div role="tabpanel" aria-label={groupTabs.find((option) => option.value === tab)?.label}>
              {tab === 'resumen' ? (
                <div className="flex flex-col gap-5">
                  <GroupSettlement
                    settlement={settlement}
                    currentMemberId={currentMemberId}
                    memberNames={summary.memberNames}
                    currency={group.currency}
                    settlementAccountName={settlementAccountName}
                    onMarkSettled={(transfer) => void actions.markSettled(transfer)}
                  />
                  <div
                    className={cn(
                      'grid gap-5 lg:items-start',
                      settledTransfers.length > 0 && 'lg:grid-cols-5',
                    )}
                  >
                    {settledTransfers.length > 0 ? (
                      <div className="lg:col-span-2">
                        <GroupSettlementHistory
                          settledTransfers={settledTransfers}
                          memberNames={summary.memberNames}
                        />
                      </div>
                    ) : null}
                    <section
                      aria-labelledby="ultimos-gastos"
                      className={settledTransfers.length > 0 ? 'lg:col-span-3' : undefined}
                    >
                      <Card padding="none" className="overflow-hidden">
                        <div className="border-b border-border-subtle px-4 py-3">
                          <SectionHeader
                            id="ultimos-gastos"
                            title="Últimos gastos"
                            action={
                              expenses.length > 3 ? (
                                <Button
                                  variant="tertiary"
                                  size="sm"
                                  onClick={() => setTab('gastos')}
                                >
                                  Ver todos
                                </Button>
                              ) : null
                            }
                          />
                        </div>
                        <GroupExpenseList
                          expenses={expenses}
                          limit={3}
                          memberNames={summary.memberNames}
                          onOpen={setDetailExpenseId}
                          emptyAction={expenseEmptyAction}
                        />
                      </Card>
                    </section>
                  </div>
                </div>
              ) : null}

              {tab === 'gastos' ? (
                <section aria-labelledby="gastos-grupo">
                  <Card padding="none" className="overflow-hidden">
                    <div className="border-b border-border-subtle px-4 py-3">
                      <SectionHeader
                        id="gastos-grupo"
                        title="Gastos del grupo"
                        action={<Badge tone="neutral">{expenses.length}</Badge>}
                      />
                    </div>
                    <GroupExpenseList
                      expenses={expenses}
                      memberNames={summary.memberNames}
                      onOpen={setDetailExpenseId}
                      emptyAction={expenseEmptyAction}
                    />
                  </Card>
                </section>
              ) : null}

            </div>
          </div>
        </DetailColumns>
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
        onClose={closeMembers}
      />
      {addMemberOpen ? (
        <GroupAddMemberDialog
          group={group}
          open
          onClose={() => setAddMemberOpen(false)}
          onAddMember={actions.addMember}
        />
      ) : null}
    </div>
  );
}
