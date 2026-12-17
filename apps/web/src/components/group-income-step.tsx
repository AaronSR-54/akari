'use client';

import { formatMinor, type Group } from '@akari/domain';
import {
  Avatar,
  Badge,
  Button,
  Checkbox,
  FormActions,
  Stack,
  TextField,
  cn,
} from '@akari/ui';
import { useGroupIncomeForm } from '../hooks/forms/use-group-income-form';
import { initialsFromName } from '../lib/profile';

export function GroupIncomeStep({
  group,
  formId = 'group-income-form',
  showActions = true,
  onSaved,
  onSavingChange,
}: {
  group: Group;
  formId?: string;
  showActions?: boolean;
  onSaved?: () => void;
  onSavingChange?: (saving: boolean) => void;
}) {
  const {
    drafts,
    accounts,
    editableMemberId,
    optionsByMember,
    resolvedIncomes,
    error,
    saving,
    toggleRecurrence,
    setManualIncome,
    submit,
  } = useGroupIncomeForm({ group, onSaved, onSavingChange });

  const form = (
    <form id={formId} onSubmit={submit} noValidate>
      <Stack gap={4}>
        <p className="text-ui-11 text-text-secondary">
          Solo puedes editar tus propios ingresos. Elige qué ingresos de tu cuenta cuentan para
          repartir los gastos del grupo; cada gasto usa el ingreso vigente en el mes de su fecha.
        </p>
        <div className="flex flex-col gap-3">
          {group.members.map((member) => {
            const draft = drafts[member.id];
            if (!draft) return null;
            const options = optionsByMember[member.id] ?? [];
            const account = accounts.find((candidate) => candidate.id === member.accountId);
            const resolved = resolvedIncomes[member.id] ?? 0;
            return (
              <section
                key={member.id}
                aria-label={`Ingreso de ${member.name}`}
                className="flex flex-col gap-3 rounded-xl border border-border-subtle p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar
                      initials={initialsFromName(member.name)}
                      size="xs"
                      tone="soft"
                      label={member.name}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="min-w-0 truncate text-ui-12-strong text-text-primary">
                          {member.name}
                        </p>
                        {member.isSelf ? <Badge tone="info">Tú</Badge> : null}
                      </div>
                      <p className="truncate text-ui-10 text-text-secondary">
                        {member.accountId
                          ? (account?.name ?? 'Cuenta vinculada')
                          : 'Sin cuenta · importe manual'}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-ui-9 tracking-overline text-text-secondary uppercase">
                      Ingreso mensual
                    </p>
                    <p className="font-tabular text-ui-14-strong text-text-primary">
                      {formatMinor(resolved, group.currency)}
                    </p>
                  </div>
                </div>

                {member.id === editableMemberId ? (
                  member.accountId ? (
                    options.length > 0 ? (
                      <div className="flex flex-col gap-1.5">
                        {options.map((option) => {
                          const checked = draft.selectedRecurrenceIds.includes(option.id);
                          return (
                            <div
                              key={option.id}
                              className={cn(
                                'flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 transition-colors duration-fast',
                                checked
                                  ? 'border-accent-default bg-accent-soft'
                                  : 'border-border-subtle bg-surface-default',
                              )}
                            >
                              <Checkbox
                                label={option.concept}
                                checked={checked}
                                onChange={(event) =>
                                  toggleRecurrence(member.id, option.id, event.target.checked)
                                }
                                className="min-w-0 flex-1"
                              />
                              <span className="shrink-0 font-tabular text-ui-10-strong text-text-primary">
                                {formatMinor(option.monthlyIncomeMinor, group.currency)}/mes
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="rounded-lg bg-surface-canvas px-3 py-2.5 text-ui-10 text-text-secondary">
                        Esta cuenta no tiene ingresos recurrentes en {group.currency}. Añade una
                        recurrencia de ingreso en la cuenta para que cuente.
                      </p>
                    )
                  ) : (
                    <TextField
                      label="Valor manual"
                      value={draft.manualIncome}
                      onChange={(event) => setManualIncome(member.id, event.target.value)}
                      placeholder="0,00"
                      inputMode="decimal"
                      autoComplete="off"
                      help={`En ${group.currency} al mes.`}
                    />
                  )
                ) : (
                  <p className="rounded-lg bg-surface-canvas px-3 py-2.5 text-ui-10 text-text-secondary">
                    {member.accountId
                      ? 'Solo cada persona puede editar sus propios ingresos desde su cuenta de Akari.'
                      : 'Valor manual añadido por otra persona del grupo.'}
                  </p>
                )}
              </section>
            );
          })}
        </div>
        {error ? (
          <p role="alert" className="text-ui-11 text-status-danger-text">
            {error}
          </p>
        ) : null}
        {showActions ? (
          <FormActions padded={false}>
            <Button type="submit" loading={saving}>
              Guardar ingresos
            </Button>
          </FormActions>
        ) : null}
      </Stack>
    </form>
  );

  return form;
}
