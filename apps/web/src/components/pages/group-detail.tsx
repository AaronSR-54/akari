'use client';

import { useEffect, useState } from 'react';
import {
  formatMinor,
  parseAmountToMinor,
  settleTransfer,
  updateGroup,
  updateGroupMemberAccount,
  updateGroupMemberIncome,
  updateGroupRole,
  type Group,
  type Member,
  type MemberRole,
} from '@akari/domain';
import {
  Amount,
  Avatar,
  Badge,
  Banner,
  Button,
  Card,
  Inline,
  SectionHeader,
  SelectPill,
  Stack,
  StatePage,
  useToast,
} from '@akari/ui';
import { GroupExpenseForm } from '../../components/forms/group-expense-form';
import { useAccounts, useGroupSummary } from '../../components/hooks';
import { PageTitle } from '../../components/page-title';
import { PageHeaderResponsive } from '../../components/page-header-responsive';
import { useData } from '../../components/providers';
import { ActionLink } from '../../components/action-link';
import { GroupStatusBadge } from '../../components/group-status-badge';
import { PageSkeleton } from '../../components/page-skeleton';
import { errorMessage, formatLongDate, formatShortDate } from '../../lib/format';
import { initialsFromName } from '../../lib/profile';
import { memberRoleOptions } from '../../lib/options';

const incomeFormatter = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  // Igual que `formatMoney`: el diseño siempre muestra el separador de miles.
  useGrouping: 'always',
} as unknown as Intl.NumberFormatOptions);

function MemberIncomeField({ group, member }: { group: Group; member: Member }) {
  const { repositories } = useData();
  const { toast } = useToast();
  const initial = member.monthlyIncomeMinor
    ? incomeFormatter.format(member.monthlyIncomeMinor / 100)
    : '';
  const [value, setValue] = useState(initial);

  useEffect(() => {
    setValue(initial);
  }, [initial]);

  const commit = async () => {
    const raw = value.trim();
    const minor = raw ? parseAmountToMinor(raw, group.currency) : null;
    if (raw && (minor === null || minor <= 0)) {
      toast({ title: 'Revisa el ingreso mensual', tone: 'error' });
      setValue(initial);
      return;
    }
    if ((minor ?? 0) === (member.monthlyIncomeMinor ?? 0)) return;
    try {
      await updateGroupMemberIncome(repositories, group.id, member.id, minor);
      toast({ title: 'Ingreso actualizado', tone: 'success' });
    } catch (error) {
      toast({
        title: 'No se ha podido guardar el ingreso',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
      setValue(initial);
    }
  };

  return (
    <>
      <span className="text-ui-10 text-text-secondary">Ingreso mensual</span>
      <span className="flex h-8 w-full min-w-0 items-center gap-1.5 rounded-full border border-border-subtle bg-surface-default pr-2.5 pl-3">
        <input
          aria-label={`Ingreso mensual de ${member.name}`}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onBlur={() => void commit()}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              event.currentTarget.blur();
            }
          }}
          inputMode="decimal"
          placeholder="Sin ingreso"
          className="min-w-0 flex-1 bg-transparent text-right text-ui-10-strong text-text-primary placeholder:text-text-placeholder focus:outline-none"
        />
        <span className="shrink-0 text-ui-10 text-text-secondary">{group.currency}/mes</span>
      </span>
    </>
  );
}

export function GroupDetailScreen({ groupId }: { groupId: string }) {
  const summary = useGroupSummary(groupId);
  const accounts = useAccounts();
  const { repositories } = useData();
  const { toast } = useToast();
  const [savingAccount, setSavingAccount] = useState(false);

  if (summary === undefined || !accounts) {
    return <PageSkeleton />;
  }

  if (summary === null) {
    return (
      <StatePage
        type="empty"
        title="El grupo no existe"
        description="Puede que se haya eliminado o que el enlace ya no sea válido."
        primaryAction={<ActionLink href="/grupos">Volver a grupos</ActionLink>}
      />
    );
  }

  const { group, expenses, pendingTotalMinor, transfers, settlement, settlementAccountName } =
    summary;
  const admin = group.members.find((member) => member.role === 'admin');

  const changeRole = async (memberId: string, role: MemberRole) => {
    if (!admin) return;
    try {
      await updateGroupRole(repositories, group.id, memberId, role, admin.id);
      toast({ title: 'Rol actualizado', tone: 'success' });
    } catch (error) {
      toast({
        title: 'No se ha podido cambiar el rol',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
    }
  };

  const changeSettlementAccount = async (accountId: string) => {
    setSavingAccount(true);
    try {
      await updateGroup(repositories, group.id, { settlementAccountId: accountId || null });
      toast({ title: 'Cuenta de cobro actualizada', tone: 'success' });
    } catch (error) {
      toast({
        title: 'No se ha podido guardar',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
    } finally {
      setSavingAccount(false);
    }
  };

  const changeMemberAccount = async (memberId: string, accountId: string) => {
    try {
      await updateGroupMemberAccount(repositories, group.id, memberId, accountId || null);
      toast({ title: 'Cuenta del miembro actualizada', tone: 'success' });
    } catch (error) {
      toast({
        title: 'No se ha podido vincular la cuenta',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
    }
  };

  const markSettled = async (transfer: {
    fromMemberId: string;
    toMemberId: string;
    amountMinor: number;
  }) => {
    try {
      await settleTransfer(repositories, { groupId: group.id, ...transfer });
      toast({ title: 'Transferencia saldada', tone: 'success' });
    } catch (error) {
      toast({
        title: 'No se ha podido saldar',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
    }
  };

  return (
    <div>
      <PageTitle title={group.name} />
      <Stack gap={5}>
        <PageHeaderResponsive
          title={group.name}
          breadcrumbs={
            <span>
              Grupos <span className="px-1">/</span> {group.name}
            </span>
          }
          actions={
            <>
              <GroupStatusBadge status={summary.status} />
              <ActionLink href="/grupos" variant="secondary">
                Todos los grupos
              </ActionLink>
            </>
          }
        />
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
          <p className="text-ui-13-strong text-text-primary">
            <span className="font-bold">{group.members.length} miembros</span>
            <span className="font-normal italic">{` · ${group.currency}`}</span>
          </p>
          <span aria-hidden="true" className="text-ui-10 text-text-secondary">
            ·
          </span>
          <span className="text-ui-10 text-text-secondary">Cobro en</span>
          <SelectPill
            ariaLabel="Cuenta de cobro"
            value={group.settlementAccountId ?? ''}
            onChange={(value) => void changeSettlementAccount(value)}
            options={[
              { value: '', label: 'Sin cuenta' },
              ...accounts.map((account) => ({
                value: account.id,
                label: `${account.name} · ${account.currency}`,
              })),
            ]}
            className={savingAccount ? 'pointer-events-none opacity-60' : undefined}
          />
        </div>

        <div
          data-hero="pending"
          className="flex flex-col items-center gap-1 pb-1 text-center lg:items-start lg:text-left"
        >
          <Amount
            minor={pendingTotalMinor}
            currency={group.currency}
            className="text-ui-44-bold text-text-primary"
          />
          <p className="text-ui-13-strong text-text-primary">
            <span className="font-bold">Pendiente de liquidar</span>
            <span className="font-normal italic">
              {' · '}
              {group.members.length} miembros · {group.currency}
            </span>
          </p>
          <p className="text-ui-10 text-text-secondary">
            Revisa quién paga a quién y marca las transferencias cuando se hayan hecho.
          </p>
        </div>

        {summary.status === 'settled' ? (
          <Banner tone="success" title="Grupo saldado">
            No quedan transferencias pendientes. Los gastos originales siguen en el historial.
          </Banner>
        ) : null}

        <section aria-labelledby="registrar-gasto">
          <Card padding="lg">
            <SectionHeader id="registrar-gasto" title="Registrar gasto" />
            <div className="pt-4">
              <GroupExpenseForm
                group={group}
                accounts={accounts}
                memberIncomes={summary.memberIncomes}
                framed={false}
              />
            </div>
          </Card>
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          <section aria-labelledby="liquidacion" className="lg:col-start-2 lg:row-start-1">
            <Card padding="lg" className="flex h-full flex-col gap-3">
              <SectionHeader
                id="liquidacion"
                title="Liquidación"
                action={
                  settlement.length > 0 ? <Badge tone="warning">{settlement.length}</Badge> : null
                }
              />
              {settlement.length === 0 ? (
                <StatePage
                  type="success"
                  title="Todo saldado"
                  description="No hay transferencias pendientes en este grupo."
                  className="border-0 bg-transparent py-6"
                />
              ) : (
                <div className="flex flex-col">
                  {settlement.map((transfer) => (
                    <div
                      key={`${transfer.fromMemberId}-${transfer.toMemberId}`}
                      className="flex flex-col gap-2 border-b border-border-subtle py-3 first:pt-0 last:border-0 last:pb-0 sm:flex-row sm:items-center sm:gap-3"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <Avatar
                          initials={initialsFromName(
                            summary.memberNames[transfer.fromMemberId] ?? '',
                          )}
                          size="xs"
                          tone="soft"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-ui-12-strong text-text-primary">
                            {summary.memberNames[transfer.fromMemberId]}{' '}
                            <span className="font-normal text-text-secondary">paga a</span>{' '}
                            {summary.memberNames[transfer.toMemberId]}
                          </p>
                          <p className="text-ui-10 text-text-secondary">
                            {settlementAccountName
                              ? `Cobro en ${settlementAccountName}`
                              : 'Sin cuenta de cobro'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <span className="font-tabular text-ui-12-strong text-text-primary">
                          {formatMinor(transfer.amountMinor, group.currency)}
                        </span>
                        <Button variant="secondary" size="sm" onClick={() => markSettled(transfer)}>
                          Marcar saldada
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {transfers.length > 0 ? (
                <div className="flex flex-col gap-1 border-t border-border-subtle pt-3">
                  <p className="text-ui-10-strong text-text-secondary">
                    Historial de transferencias
                  </p>
                  {transfers.map((transfer) => (
                    <Inline key={transfer.id} className="justify-between py-1">
                      <span className="text-ui-11 text-text-secondary">
                        {summary.memberNames[transfer.fromMemberId]} →{' '}
                        {summary.memberNames[transfer.toMemberId]}
                      </span>
                      <span className="text-ui-10 text-text-secondary">
                        {formatMinor(transfer.amountMinor, transfer.currency)} ·{' '}
                        {formatShortDate((transfer.settledAt ?? transfer.createdAt).slice(0, 10))}
                      </span>
                    </Inline>
                  ))}
                </div>
              ) : null}
            </Card>
          </section>

          <section aria-labelledby="gastos-grupo" className="lg:col-start-1 lg:row-start-1">
            <Card padding="lg" className="flex h-full flex-col gap-3">
              <SectionHeader
                id="gastos-grupo"
                title="Gastos del grupo"
                action={<Badge tone="neutral">{expenses.length}</Badge>}
              />
              {expenses.length === 0 ? (
                <StatePage
                  type="empty"
                  title="Todavía no hay gastos"
                  description="Registra el primero en el formulario de arriba para empezar a repartir."
                  className="border-0 bg-transparent py-6"
                />
              ) : (
                <div className="flex flex-col">
                  {expenses.map((expense) => (
                    <div
                      key={expense.id}
                      className="flex flex-wrap items-start justify-between gap-3 border-b border-border-subtle py-3 first:pt-0 last:border-0 last:pb-0"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-ui-12-strong text-text-primary">
                          {expense.concept}
                        </p>
                        <p className="text-ui-10 text-text-secondary">
                          Pagó {summary.memberNames[expense.payerMemberId]} ·{' '}
                          {formatLongDate(expense.date)} · {expense.shares.length}{' '}
                          {expense.shares.length === 1 ? 'participante' : 'participantes'}
                        </p>
                        {expense.originalCurrency ? (
                          <p className="text-ui-10 text-text-secondary">
                            Original:{' '}
                            {formatMinor(
                              expense.originalAmountMinor ?? 0,
                              expense.originalCurrency,
                            )}{' '}
                            · tipo {expense.exchangeRate}
                          </p>
                        ) : null}
                      </div>
                      <span className="font-tabular text-ui-12-strong text-text-primary">
                        {formatMinor(expense.amountMinor, expense.currency)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </section>

          <section aria-labelledby="miembros" className="lg:col-span-2 lg:row-start-2">
            <Card padding="lg" className="flex flex-col gap-3">
              <SectionHeader
                id="miembros"
                title="Miembros y roles"
                action={<Badge tone="neutral">{group.members.length}</Badge>}
              />
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {group.members.map((member) => (
                  <div
                    key={member.id}
                    className="grid grid-cols-[minmax(0,1fr)_9.5rem] items-center gap-x-3 gap-y-2 rounded-lg border border-border-subtle p-3"
                  >
                    <div className="col-span-2 flex items-center gap-2.5">
                      <Avatar
                        initials={initialsFromName(member.name)}
                        size="xs"
                        tone="soft"
                        label={member.name}
                      />
                      <p className="min-w-0 flex-1 truncate text-ui-12-strong text-text-primary">
                        {member.name}
                      </p>
                    </div>
                    <span className="text-ui-10 text-text-secondary">Rol</span>
                    <SelectPill
                      ariaLabel={`Rol de ${member.name}`}
                      value={member.role}
                      onChange={(value) => changeRole(member.id, value as MemberRole)}
                      options={memberRoleOptions}
                      className="w-full"
                    />
                    <span className="text-ui-10 text-text-secondary">Cuenta de la app</span>
                    <SelectPill
                      ariaLabel={`Cuenta de ${member.name}`}
                      value={member.accountId ?? ''}
                      onChange={(value) => void changeMemberAccount(member.id, value)}
                      options={[
                        { value: '', label: 'Manual' },
                        ...accounts.map((account) => ({
                          value: account.id,
                          label: account.name,
                        })),
                      ]}
                      className="w-full"
                    />
                    {member.accountId ? (
                      <>
                        <span className="text-ui-10 text-text-secondary">Ingreso mensual</span>
                        <span
                          className="flex h-8 min-w-0 items-center justify-end font-tabular text-ui-10-strong text-text-primary"
                          title={
                            summary.memberIncomes[member.id]
                              ? `${formatMinor(summary.memberIncomes[member.id]!, group.currency)}/mes`
                              : 'Sin ingreso recurrente'
                          }
                        >
                          <span className="truncate">
                            {summary.memberIncomes[member.id]
                              ? `${formatMinor(summary.memberIncomes[member.id]!, group.currency)}/mes`
                              : 'Sin ingreso recurrente'}
                          </span>
                        </span>
                      </>
                    ) : (
                      <MemberIncomeField group={group} member={member} />
                    )}
                  </div>
                ))}
              </div>
              <p className="text-ui-10 text-text-secondary">
                Solo la administración puede cambiar roles; siempre debe quedar al menos una persona
                administradora.
              </p>
            </Card>
          </section>
        </div>
      </Stack>
    </div>
  );
}
