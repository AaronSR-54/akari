'use client';

import {
  Avatar,
  Badge,
  Button,
  Icon,
  IconButton,
  Modal,
  SectionHeader,
  SlidingTabs,
  TextField,
} from '@akari/ui';
import { contactTabs, useContactsDialog } from '../hooks/screens/use-contacts-dialog';
import { useContactScanner } from '../hooks/screens/use-contact-scanner';
import { ContactInvitePanel } from './contact-invite-panel';
import { initialsFromName } from '../lib/profile';


function ContactScanner({ onScanned }: { onScanned: (text: string) => void }) {
  const { videoRef, error } = useContactScanner({ onScanned });

  return (
    <div className="flex flex-col gap-2">
      <div className="overflow-hidden rounded-xl border border-border-subtle bg-surface-sunken">
        <video
          ref={videoRef}
          className="aspect-video w-full object-cover"
          muted
          playsInline
          aria-label="Vista de la cámara para escanear el QR"
        />
      </div>
      {error ? (
        <p role="alert" className="text-ui-10 text-status-danger-text">
          {error}
        </p>
      ) : (
        <p className="text-ui-10 text-text-secondary">
          Apunta la cámara al QR de la otra persona.
        </p>
      )}
    </div>
  );
}

export function ContactsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { manager, tab, setTab, scanning, toggleScanning, scanned, close } =
    useContactsDialog({ open, onClose });
  const contacts = manager.contacts ?? [];

  return (
    <Modal open={open} onClose={close} title="Contactos" width="wide" height="content">
      <div className="flex flex-col gap-5">
        <SlidingTabs
          options={contactTabs}
          value={tab}
          onChange={setTab}
          ariaLabel="Contactos"
          className="w-full border border-border-subtle"
        />
        {tab === 'invite' ? (
          <section
            role="tabpanel"
            aria-label="Tu invitación"
            className="rounded-xl border border-border-subtle p-4"
          >
            <ContactInvitePanel
              invite={manager.invite}
              code={manager.code}
              displayName={manager.displayName}
              onCopy={() => void manager.copyInvite()}
            />
          </section>
        ) : (
          <section
            role="tabpanel"
            aria-label="Añadir contacto"
            className="flex flex-col gap-3"
          >
            <TextField
              label="Código de invitación"
              value={manager.codeInput}
              onChange={(event) => {
                manager.setCodeInput(event.target.value);
                manager.setError(null);
              }}
              placeholder="1234-5678"
              inputMode="numeric"
              help="8 dígitos. El nombre se toma del QR o se completará al sincronizar."
              error={manager.error ?? undefined}
              autoComplete="off"
            />
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => void manager.addFromInput()}
                loading={manager.adding}
                disabled={!manager.codeInput.trim()}
              >
                Añadir contacto
              </Button>
              <Button
                variant="secondary"
                onClick={toggleScanning}
                icon={<Icon name="camera" size={18} />}
              >
                {scanning ? 'Detener cámara' : 'Escanear QR'}
              </Button>
            </div>
            {scanning ? <ContactScanner onScanned={scanned} /> : null}
          </section>
        )}

        <section aria-labelledby="contactos-lista" className="flex flex-col gap-2">
          <SectionHeader
            id="contactos-lista"
            title="Tu libreta"
            action={<Badge tone="neutral">{contacts.length}</Badge>}
          />
          {contacts.length === 0 ? (
            <p className="rounded-xl border border-border-subtle px-4 py-3 text-ui-11 text-text-secondary">
              Todavía no has añadido a nadie. Comparte tu QR o pega el código de otra persona.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-border-subtle overflow-hidden rounded-xl border border-border-subtle">
              {contacts.map((contact) => {
                const resolved = contact.nameResolved !== false;
                const title = resolved ? contact.name : contact.inviteCode;
                return (
                  <div key={contact.id} className="flex items-center gap-3 px-3 py-2.5">
                    <Avatar
                      initials={resolved ? initialsFromName(contact.name) : '?'}
                      size="xs"
                      tone="soft"
                      label={title}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-ui-12-strong text-text-primary">{title}</p>
                      <p className="truncate text-ui-10 text-text-secondary">
                        {resolved
                          ? `${contact.source === 'qr' ? 'Añadido por QR' : 'Añadido por código'} · ${contact.inviteCode}`
                          : 'Nombre pendiente de sincronización'}
                      </p>
                    </div>
                    <Badge tone="warning">Pendiente</Badge>
                    <IconButton
                      aria-label={`Eliminar a ${title}`}
                      icon={<Icon name="trash" size={18} />}
                      size="sm"
                      onClick={() => void manager.remove(contact)}
                    />
                  </div>
                );
              })}
            </div>
          )}
          <p className="text-ui-10 text-text-secondary">
            La sincronización de grupos y cuentas conjuntas llegará en un cambio posterior.
          </p>
        </section>
      </div>
    </Modal>
  );
}
