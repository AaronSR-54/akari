'use client';

import type { Group } from '@akari/domain';
import { Avatar, Badge, Button, Modal, SectionHeader } from '@akari/ui';
import { useContactsManager } from '../hooks/screens/use-contacts-manager';
import { initialsFromName } from '../lib/profile';
import { ContactInvitePanel } from './contact-invite-panel';

export function GroupAddMemberDialog({
  group,
  open,
  onClose,
  onAddMember,
}: {
  group: Group;
  open: boolean;
  onClose: () => void;
  onAddMember: (name: string) => Promise<void>;
}) {
  const manager = useContactsManager();
  const memberNames = new Set(
    group.members.map((member) => member.name.trim().toLocaleLowerCase('es')),
  );
  const available = (manager.contacts ?? []).filter(
    (contact) => !memberNames.has(contact.name.trim().toLocaleLowerCase('es')),
  );

  return (
    <Modal open={open} onClose={onClose} title="Añadir miembro" width="wide" height="content">
      <div className="flex flex-col gap-5">
        <p className="text-ui-11 text-text-secondary">
          Comparte tu QR con la otra persona o elige un contacto guardado. Los grupos siguen
          siendo locales: la otra persona no recibe una invitación real todavía.
        </p>

        <section
          aria-labelledby="invitar-miembro"
          className="flex flex-col gap-3 rounded-xl border border-border-subtle p-4"
        >
          <SectionHeader
            id="invitar-miembro"
            title="Tu invitación"
            action={<Badge tone="neutral">QR y código</Badge>}
          />
          <ContactInvitePanel
            invite={manager.invite}
            code={manager.code}
            displayName={manager.displayName}
            onCopy={() => void manager.copyInvite()}
          />
        </section>

        <section aria-labelledby="contactos-miembro" className="flex flex-col gap-2">
          <SectionHeader
            id="contactos-miembro"
            title="Contactos guardados"
            action={<Badge tone="neutral">{available.length}</Badge>}
          />
          {available.length === 0 ? (
            <p className="rounded-xl border border-border-subtle px-4 py-3 text-ui-11 text-text-secondary">
              No hay contactos nuevos. Comparte tu QR o añade uno desde «Contactos».
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-border-subtle overflow-hidden rounded-xl border border-border-subtle">
              {available.map((contact) => (
                <div key={contact.id} className="flex items-center gap-3 px-3 py-2.5">
                  <Avatar
                    initials={initialsFromName(contact.name)}
                    size="xs"
                    tone="soft"
                    label={contact.name}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-ui-12-strong text-text-primary">{contact.name}</p>
                    <p className="truncate text-ui-10 text-text-secondary">
                      {contact.inviteCode}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void onAddMember(contact.name)}
                  >
                    Añadir
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </Modal>
  );
}
