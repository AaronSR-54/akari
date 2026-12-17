'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  createGroup,
  formatMinor,
  memberIncomeMinor,
  monthKeyOfDate,
  parseAmountToMinor,
  type Group,
  type MemberRole,
} from '@akari/domain';
import {
  Button,
  Card,
  FormActions,
  SectionHeader,
  SelectField,
  Stack,
  TextField,
  useToast,
} from '@akari/ui';
import { useData } from '../providers';
import { useAccounts, useContacts, useRecurrences, useSettings } from '../../hooks';
import { appTodayKey } from '../../lib/clock';
import { currencyOptions, memberRoleOptions } from '../../lib/options';
import { errorMessage } from '../../lib/format';
import { currentUserName } from '../../lib/current-user';
import { AccountSelect } from '../account-select';

type DraftMember = {
  name: string;
  role: MemberRole;
  income: string;
  accountId: string;
  isSelf?: boolean;
  /** Contacto guardado del que se copió el nombre; no se puede renombrar aquí. */
  contactId?: string;
};

export function GroupForm({
  onCreated,
  onSavingChange,
  formId = 'group-form',
  showActions = true,
  framed = true,
}: {
  onCreated?: (group: Group) => void;
  onCancel?: () => void;
  onSavingChange?: (saving: boolean) => void;
  formId?: string;
  showActions?: boolean;
  framed?: boolean;
}) {
  const router = useRouter();
  const { repositories } = useData();
  const { toast } = useToast();
  const accounts = useAccounts() ?? [];
  const recurrences = useRecurrences() ?? [];
  const contacts = useContacts() ?? [];
  const settings = useSettings();
  const month = monthKeyOfDate(appTodayKey());
  const automaticIncomeFor = (member: DraftMember, index: number) =>
    member.accountId
      ? memberIncomeMinor(
          {
            id: `draft-${index}`,
            name: member.name,
            role: member.role,
            accountId: member.accountId,
          },
          recurrences,
          currency,
          month,
        )
      : 0;
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('EUR');
  const [members, setMembers] = useState<DraftMember[]>(() => [
    {
      name: currentUserName(settings),
      role: 'admin',
      income: '',
      accountId: '',
      isSelf: true,
    },
    { name: '', role: 'editor', income: '', accountId: '' },
  ]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const updateMember = (index: number, patch: Partial<DraftMember>) => {
    setMembers((current) =>
      current.map((member, position) => (position === index ? { ...member, ...patch } : member)),
    );
  };

  const normalizedMemberNames = members.map((member) =>
    member.name.trim().toLocaleLowerCase('es'),
  );
  const contactOptions = contacts
    .filter((contact) => !normalizedMemberNames.includes(contact.name.trim().toLocaleLowerCase('es')))
    .map((contact) => ({ value: contact.id, label: contact.name }));

  const addFromContact = (contactId: string) => {
    const contact = contacts.find((candidate) => candidate.id === contactId);
    if (!contact) return;
    setMembers((current) => [
      ...current,
      {
        name: contact.name,
        role: 'editor',
        income: '',
        accountId: '',
        contactId: contact.id,
      },
    ]);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = 'El nombre del grupo es obligatorio';
    const named = members
      .filter((member) => member.name.trim())
      .map((member) => {
        const raw = member.income.trim();
        const income = raw ? parseAmountToMinor(raw, currency) : null;
        if (raw && (income === null || income <= 0)) {
          nextErrors.members = 'Revisa el ingreso mensual de los miembros';
        }
        return {
          name: member.name,
          role: member.role,
          ...(member.isSelf ? { isSelf: true } : {}),
          ...(member.accountId ? { accountId: member.accountId } : {}),
          ...(!member.accountId && income && income > 0 ? { monthlyIncomeMinor: income } : {}),
        };
      });
    if (named.length < 2) nextErrors.members = 'Añade al menos dos miembros';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    onSavingChange?.(true);
    try {
      const group = await createGroup(repositories, { name, currency, members: named });
      toast({ title: 'Grupo creado', tone: 'success' });
      if (onCreated) onCreated(group);
      else router.push(`/grupos/${group.id}`);
    } catch (error) {
      const message = errorMessage(error, 'No se ha podido crear el grupo');
      toast({ title: 'Revisa los datos', description: message, tone: 'error' });
      setSaving(false);
      onSavingChange?.(false);
    }
  };

  const form = (
    <form id={formId} onSubmit={submit} noValidate>
      <Stack gap={5}>
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_220px]">
          <TextField
            label="Nombre del grupo"
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={errors.name}
            placeholder="Piso compartido"
            autoComplete="off"
            required
          />
          <SelectField
            label="Divisa del grupo"
            value={currency}
            onValueChange={setCurrency}
            options={currencyOptions}
          />
        </div>

        <section aria-labelledby="group-members" className="flex flex-col gap-3">
          <SectionHeader
            id="group-members"
            title="Miembros"
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  setMembers((current) => [
                    ...current,
                    { name: '', role: 'editor', income: '', accountId: '' },
                  ])
                }
              >
                Añadir miembro
              </Button>
            }
          />
          <p className="text-ui-10 text-text-secondary">
            Tú ya formas parte del grupo. Añade al menos otra persona. La administración podrá
            cambiar los roles después. El ingreso mensual es opcional y permite repartir gastos
            según ingresos.
          </p>
          {contactOptions.length > 0 ? (
            <SelectField
              label="Añadir desde contactos"
              value=""
              onValueChange={addFromContact}
              options={[{ value: '', label: 'Elegir contacto' }, ...contactOptions]}
              containerClassName="sm:max-w-xs"
            />
          ) : null}
          <div className="flex flex-col divide-y divide-border-subtle rounded-lg border border-border-subtle">
            {members.map((member, index) => (
              <div
                key={index}
                className="grid gap-2.5 p-3 md:grid-cols-[minmax(0,1fr)_158px_auto] md:items-end"
              >
                <TextField
                  label={member.isSelf ? 'Tú' : `Miembro ${index + 1}`}
                  value={member.name}
                  onChange={(event) => updateMember(index, { name: event.target.value })}
                  placeholder="Nombre"
                  autoComplete="off"
                  readOnly={member.isSelf || Boolean(member.contactId)}
                  className="md:col-start-1 md:row-start-1"
                  help={
                    member.isSelf
                      ? 'Se toma de tu perfil'
                      : member.contactId
                        ? 'Nombre del contacto guardado'
                        : undefined
                  }
                />
                <SelectField
                  label="Rol"
                  value={member.role}
                  onValueChange={(value) => updateMember(index, { role: value as MemberRole })}
                  options={memberRoleOptions}
                  containerClassName="md:col-start-2 md:row-start-1"
                />
                <Button
                  variant="tertiary"
                  size="sm"
                  onClick={() =>
                    setMembers((current) => current.filter((_, position) => position !== index))
                  }
                  disabled={members.length <= 2 || member.isSelf}
                  aria-label={`Quitar miembro ${index + 1}`}
                  className="justify-self-start md:col-start-3 md:row-start-1 md:justify-self-end"
                >
                  Quitar
                </Button>
                <AccountSelect
                  ariaLabel="Cuenta de la app"
                  label="Cuenta de la app"
                  value={member.accountId}
                  onChange={(value) => updateMember(index, { accountId: value })}
                  accounts={accounts ?? []}
                  emptyLabel="Sin cuenta (manual)"
                  allowEmpty
                  variant="field"
                  className="md:col-start-1 md:row-start-2"
                />
                {member.accountId ? (
                  <div
                    className="flex flex-col gap-1.5 md:col-start-2 md:row-start-2"
                    data-automatic-income
                  >
                    <span className="text-ui-12-strong text-text-primary">Ingreso mensual</span>
                    <span className="flex h-12 items-center rounded-lg bg-surface-canvas px-3.5 text-ui-13 text-text-secondary">
                      {automaticIncomeFor(member, index) > 0
                        ? `${formatMinor(automaticIncomeFor(member, index), currency)}/mes`
                        : 'Sin ingreso recurrente'}
                    </span>
                  </div>
                ) : (
                  <TextField
                    label="Ingreso mensual"
                    value={member.income}
                    onChange={(event) => updateMember(index, { income: event.target.value })}
                    placeholder="0,00"
                    inputMode="decimal"
                    autoComplete="off"
                    containerClassName="md:col-start-2 md:row-start-2"
                  />
                )}
              </div>
            ))}
          </div>
          {errors.members ? (
            <p role="alert" className="text-ui-10 text-status-danger-text">
              {errors.members}
            </p>
          ) : null}
        </section>

        {showActions ? (
          <FormActions padded={false}>
            <Button type="submit" loading={saving}>
              Crear grupo
            </Button>
          </FormActions>
        ) : null}
      </Stack>
    </form>
  );

  return framed ? <Card padding="lg">{form}</Card> : form;
}
