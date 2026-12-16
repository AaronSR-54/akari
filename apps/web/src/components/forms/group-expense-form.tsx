'use client';

import {
  formatMinor,
  type Account,
  type Group,
  type GroupExpense,
  type Recurrence,
} from '@akari/domain';
import {
  AmountField,
  Avatar,
  Button,
  Card,
  Checkbox,
  DateField,
  SectionHeader,
  SelectField,
  SlidingTabs,
  Stack,
  TextField,
} from '@akari/ui';
import { AccountSelect } from '../account-select';
import { splitModeOptions } from '../../lib/options';
import { formatLongDate } from '../../lib/format';
import { initialsFromName } from '../../lib/profile';
import { useGroupExpenseForm } from '../../hooks/forms/use-group-expense-form';

export function GroupExpenseForm({
  group,
  accounts,
  balances = {},
  memberIncomes = {},
  recurrences,
  expense,
  onSaved,
  onSavingChange,
  formId = 'group-expense-form',
  showActions = true,
  framed = true,
  stacked = false,
}: {
  group: Group;
  accounts: Account[];
  balances?: Record<string, { minor: number } | undefined>;
  memberIncomes?: Record<string, number>;
  recurrences?: Recurrence[];
  /** Gasto existente: el formulario arranca con sus datos y guarda una edición. */
  expense?: GroupExpense;
  onSaved?: () => void;
  onCancel?: () => void;
  onSavingChange?: (saving: boolean) => void;
  formId?: string;
  showActions?: boolean;
  framed?: boolean;
  /** Una sola columna, para usar el formulario dentro de un modal estrecho. */
  stacked?: boolean;
}) {
  const {
    concept,
    amount,
    currency,
    rate,
    payerMemberId,
    accountId,
    date,
    mode,
    selected,
    percentages,
    fixed,
    preview,
    resolvedMemberIncomes,
    memberIds,
    amountMinor,
    groupTotal,
    perShare,
    equalShare,
    currencyChoices,
    payerName,
    destination,
    error,
    saving,
    setConcept,
    setAmount,
    setCurrency,
    setRate,
    setPayerMemberId,
    setAccountId,
    setDate,
    setMode,
    setSelected,
    setPercentage,
    setFixed,
    submit,
  } = useGroupExpenseForm({
    group,
    accounts,
    memberIncomes,
    recurrences,
    expense,
    onSaved,
    onSavingChange,
  });

  const form = (
    <form id={formId} onSubmit={submit} noValidate>
      <Stack gap={5}>
        <div
          className={
            stacked ? 'grid items-start gap-5' : 'grid items-start gap-5 lg:grid-cols-[1.05fr_1fr]'
          }
        >
          <section aria-labelledby="group-expense-data" className="flex flex-col gap-3">
            <SectionHeader id="group-expense-data" title="Datos del gasto" />
            <div className="grid gap-4 sm:grid-cols-2">
              <AmountField
                label="Importe"
                value={amount}
                currency={currency}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0,00"
                required
                className="!h-12"
              />
              <TextField
                label="Concepto"
                value={concept}
                onChange={(event) => setConcept(event.target.value)}
                placeholder="Cena del piso"
                autoComplete="off"
                required
              />
              <DateField label="Fecha" value={date} onValueChange={setDate} required />
              <SelectField
                label="Pagó"
                value={payerMemberId}
                onValueChange={setPayerMemberId}
                options={group.members.map((member) => ({ value: member.id, label: member.name }))}
              />
              <SelectField
                label="Divisa del gasto"
                value={currency}
                onValueChange={setCurrency}
                options={currencyChoices}
              />
              <AccountSelect
                ariaLabel="Cuenta de origen"
                label="Cuenta de origen"
                help="Sin cuenta no se mueve ningún saldo hasta liquidar."
                value={accountId}
                onChange={setAccountId}
                accounts={accounts}
                balances={balances}
                emptyLabel="Sin cuenta (solo grupo)"
                emptyHint="El gasto queda solo en el grupo hasta liquidar."
                variant="field"
              />
            </div>
            {currency !== group.currency ? (
              <TextField
                label={`Tipo de cambio ${currency} → ${group.currency}`}
                value={rate}
                onChange={(event) => setRate(event.target.value)}
                inputMode="decimal"
                help="Se guarda con el gasto y no se recalcula después."
                required
              />
            ) : null}
          </section>

          <section aria-labelledby="group-expense-split" className="flex flex-col gap-3">
            <SectionHeader
              id="group-expense-split"
              title={`Reparto entre ${memberIds.length || group.members.length} personas`}
            />
            <SlidingTabs
              ariaLabel="Reparto"
              options={splitModeOptions}
              value={mode}
              onChange={setMode}
              size="sm"
            />
            {mode === 'income' ? (
              <p className="split-hint-in text-ui-10 text-text-secondary">
                Se reparte en proporción al ingreso mensual de cada persona. Quien no tenga ingreso
                declarado no paga.
              </p>
            ) : null}
            <fieldset className="rounded-lg border border-border-subtle">
              <legend className="sr-only">Participantes y partes</legend>
              <div className="flex flex-col divide-y divide-border-subtle">
                {group.members.map((member) => {
                  const share = preview.shares.find((entry) => entry.memberId === member.id);
                  return (
                    <div key={member.id} className="flex min-h-12 items-center gap-2.5 px-3 py-1.5">
                      <Avatar initials={initialsFromName(member.name)} size="xs" tone="soft" />
                      <Checkbox
                        label={member.name}
                        checked={Boolean(selected[member.id])}
                        onChange={(event) => setSelected(member.id, event.target.checked)}
                        className="min-w-0 flex-1"
                      />
                      {mode === 'percentage' ? (
                        <input
                          aria-label={`Porcentaje de ${member.name}`}
                          value={
                            percentages[member.id] ??
                            String((100 / Math.max(1, memberIds.length)).toFixed(2))
                          }
                          onChange={(event) => setPercentage(member.id, event.target.value)}
                          inputMode="decimal"
                          className="text-control-touch h-8 w-20 shrink-0 rounded-lg border border-border-subtle bg-surface-default px-2 text-right text-ui-11 sm:w-24"
                        />
                      ) : null}
                      {mode === 'fixed' ? (
                        <input
                          aria-label={`Parte de ${member.name}`}
                          value={
                            fixed[member.id] ??
                            (groupTotal > 0
                              ? (groupTotal / 100 / Math.max(1, memberIds.length)).toFixed(2)
                              : '0')
                          }
                          onChange={(event) => setFixed(member.id, event.target.value)}
                          inputMode="decimal"
                          className="text-control-touch h-8 w-20 shrink-0 rounded-lg border border-border-subtle bg-surface-default px-2 text-right text-ui-11 sm:w-24"
                        />
                      ) : null}
                      {mode === 'income' ? (
                        <span className="hidden shrink-0 text-ui-10 text-text-secondary sm:inline">
                          {resolvedMemberIncomes[member.id]
                            ? `${formatMinor(resolvedMemberIncomes[member.id]!, group.currency)}/mes`
                            : 'Sin ingreso'}
                        </span>
                      ) : null}
                      <span className="flex h-8 w-20 shrink-0 items-center justify-center rounded-lg bg-surface-canvas font-tabular text-ui-11-strong text-text-primary sm:w-24">
                        {share ? formatMinor(share.amountMinor, group.currency) : '—'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </fieldset>
            {preview.error ? (
              <p role="alert" className="text-ui-11 text-status-danger-text">
                {preview.error}
              </p>
            ) : null}

            <section
              aria-label="Resumen del gasto"
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-surface-canvas p-3.5"
            >
              <div className="min-w-0">
                <p className="text-ui-9 text-text-secondary">Total a repartir</p>
                <p className="font-tabular text-ui-20-bold text-text-primary">
                  {formatMinor(groupTotal, group.currency)}
                </p>
                <p className="text-ui-10 text-text-secondary">
                  {memberIds.length} {memberIds.length === 1 ? 'persona' : 'personas'}
                  {equalShare && perShare
                    ? ` · ${formatMinor(perShare, group.currency)} cada una`
                    : ''}{' '}
                  · {payerName ?? 'Sin pagador'} · {formatLongDate(date)}
                </p>
                {currency !== group.currency ? (
                  <p className="text-ui-10 text-text-secondary">
                    {formatMinor(amountMinor, currency)} a un tipo de {rate || '—'} {group.currency}
                  </p>
                ) : null}
              </div>
              <div className="text-right">
                <p className="text-ui-9 text-text-secondary">Se guardará en</p>
                <p className="text-ui-11-strong text-text-primary">{destination}</p>
              </div>
            </section>

            {error ? (
              <p role="alert" className="text-ui-11 text-status-danger-text">
                {error}
              </p>
            ) : null}

            {showActions ? (
              <div className="flex flex-wrap justify-end gap-2">
                <Button type="submit" loading={saving}>
                  Guardar y repartir
                </Button>
              </div>
            ) : null}
          </section>
        </div>
      </Stack>
    </form>
  );

  return framed ? <Card padding="lg">{form}</Card> : form;
}
