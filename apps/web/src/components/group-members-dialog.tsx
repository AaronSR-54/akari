'use client';

import { useEffect, useRef } from 'react';
import { formatMinor, type Account, type Group, type MemberRole } from '@akari/domain';
import { Avatar, Badge, Modal, SelectField, SelectPill } from '@akari/ui';
import { AccountSelect } from './account-select';
import { MemberIncomeField } from './member-income-field';
import { useContacts } from '../hooks';
import { memberRoleOptions } from '../lib/options';
import { initialsFromName } from '../lib/profile';

type BalanceMap = Record<string, { minor: number } | undefined>;

/** Gestión de roles, cuentas e ingresos de los miembros, fuera de la página informativa. */
export function GroupMembersDialog({
  group,
  accounts,
  balances,
  memberIncomes,
  actions,
  open,
  onClose,
  focusAdd = false,
}: {
  group: Group;
  accounts: Account[];
  balances: BalanceMap;
  memberIncomes: Record<string, number>;
  actions: {
    changeRole: (memberId: string, role: MemberRole) => Promise<void>;
    changeMemberAccount: (memberId: string, accountId: string) => Promise<void>;
    addMember: (name: string) => Promise<void>;
  };
  open: boolean;
  onClose: () => void;
  /** Abre el diálogo con la sección de alta desde contactos enfocada. */
  focusAdd?: boolean;
}) {
  const contacts = useContacts() ?? [];
  const addSectionRef = useRef<HTMLDivElement>(null);
  const memberNames = new Set(
    group.members.map((member) => member.name.trim().toLocaleLowerCase('es')),
  );
  const contactOptions = contacts
    .filter((contact) => !memberNames.has(contact.name.trim().toLocaleLowerCase('es')))
    .map((contact) => ({ value: contact.id, label: contact.name }));

  const addFromContact = (contactId: string) => {
    const contact = contacts.find((candidate) => candidate.id === contactId);
    if (contact) void actions.addMember(contact.name);
  };

  useEffect(() => {
    if (!open || !focusAdd) return;
    const node = addSectionRef.current;
    if (!node) return;
    node.scrollIntoView?.({ block: 'center' });
    const target = node.querySelector<HTMLElement>('button, [role="combobox"], input, select');
    target?.focus();
  }, [open, focusAdd]);

  return (
    <Modal open={open} onClose={onClose} title="Miembros y roles">
      <div className="flex flex-col gap-4">
        <p className="text-ui-11 text-text-secondary">
          Solo la administración puede cambiar roles; siempre debe quedar al menos una persona
          administradora. Los cambios se guardan al instante.
        </p>
        {contactOptions.length > 0 ? (
          <div ref={addSectionRef}>
            <SelectField
              label="Añadir desde contactos"
              value=""
              onValueChange={addFromContact}
              options={[{ value: '', label: 'Elegir contacto' }, ...contactOptions]}
            />
          </div>
        ) : focusAdd ? (
          <p className="text-ui-11 text-text-secondary">
            No hay contactos nuevos para añadir. Guarda uno desde «Contactos» y vuelve a
            intentarlo.
          </p>
        ) : null}
        <div className="flex flex-col gap-3">
          {group.members.map((member) => {
            const income = memberIncomes[member.id] ?? 0;
            return (
              <div
                key={member.id}
                className="grid grid-cols-[minmax(0,1fr)_9.5rem] items-center gap-x-3 gap-y-2 rounded-xl border border-border-subtle p-3"
              >
                <div className="col-span-2 flex items-center gap-2.5">
                  <Avatar
                    initials={initialsFromName(member.name)}
                    size="xs"
                    tone="soft"
                    label={member.name}
                  />
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <p className="min-w-0 truncate text-ui-12-strong text-text-primary">
                      {member.name}
                    </p>
                    {member.isSelf ? <Badge tone="info">Tú</Badge> : null}
                  </div>
                </div>
                <span className="text-ui-10 text-text-secondary">Rol</span>
                <SelectPill
                  ariaLabel={`Rol de ${member.name}`}
                  value={member.role}
                  onChange={(value) => void actions.changeRole(member.id, value as MemberRole)}
                  options={memberRoleOptions}
                  className="w-full"
                />
                <span className="text-ui-10 text-text-secondary">Cuenta de la app</span>
                <AccountSelect
                  ariaLabel={`Cuenta de ${member.name}`}
                  value={member.accountId ?? ''}
                  onChange={(value) => void actions.changeMemberAccount(member.id, value)}
                  accounts={accounts}
                  balances={balances}
                  emptyLabel="Manual"
                  emptyHint="Ingreso mensual declarado a mano"
                  className="w-full"
                />
                {member.accountId ? (
                  <>
                    <span className="text-ui-10 text-text-secondary">Ingreso mensual</span>
                    <span
                      className="flex h-8 min-w-0 items-center justify-end font-tabular text-ui-10-strong text-text-primary"
                      title={
                        income
                          ? `${formatMinor(income, group.currency)}/mes`
                          : 'Sin ingreso recurrente'
                      }
                    >
                      <span className="truncate">
                        {income
                          ? `${formatMinor(income, group.currency)}/mes`
                          : 'Sin ingreso recurrente'}
                      </span>
                    </span>
                  </>
                ) : (
                  <MemberIncomeField group={group} member={member} />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
