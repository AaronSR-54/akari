'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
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
  type SegmentedOption,
} from '@akari/ui';
import { useContactsManager } from '../hooks/screens/use-contacts-manager';
import { initialsFromName } from '../lib/profile';

const QR_SIZE = 160;

function ContactScanner({ onScanned }: { onScanned: (text: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const element = videoRef.current;
    if (!element) return;
    let cancelled = false;
    let handled = false;
    let controls: { stop: () => void } | null = null;

    void (async () => {
      try {
        const { BrowserQRCodeReader } = await import('@zxing/browser');
        const reader = new BrowserQRCodeReader();
        controls = await reader.decodeFromVideoDevice(undefined, element, (result) => {
          if (!result || handled || cancelled) return;
          handled = true;
          controls?.stop();
          onScanned(result.getText());
        });
        if (cancelled || handled) controls.stop();
      } catch {
        if (!cancelled) {
          setError('No se pudo abrir la cámara. Revisa los permisos del navegador.');
        }
      }
    })();

    return () => {
      cancelled = true;
      controls?.stop();
    };
  }, [onScanned]);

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

type ContactTab = 'invite' | 'add';

const contactTabs: Array<SegmentedOption<ContactTab>> = [
  { value: 'invite', label: 'Tu invitación' },
  { value: 'add', label: 'Añadir contacto' },
];

export function ContactsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const manager = useContactsManager();
  const [tab, setTab] = useState<ContactTab>('invite');
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    if (!open) setScanning(false);
  }, [open]);

  const close = () => {
    setScanning(false);
    manager.setError(null);
    onClose();
  };

  const add = manager.add;
  const scanned = useCallback(
    (text: string) => {
      setScanning(false);
      void add({ code: text }, 'qr');
    },
    [add],
  );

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
            className="flex flex-col items-center gap-3 rounded-xl border border-border-subtle p-4"
          >
            <div
              className="rounded-xl p-2"
              style={{ backgroundColor: 'var(--color-paper-50)' }}
            >
              {manager.invite ? (
                <QRCodeSVG
                  value={manager.invite}
                  size={QR_SIZE}
                  level="M"
                  marginSize={2}
                  bgColor="var(--color-paper-50)"
                  fgColor="var(--color-ink-900)"
                  title={`QR de invitación de ${manager.displayName}`}
                />
              ) : (
                <div className="h-40 w-40 animate-pulse rounded-lg bg-surface-sunken" />
              )}
            </div>
            <p className="text-center text-ui-10 text-text-secondary">
              Comparte este QR o tu código con quien quieras añadir.
            </p>
            <p className="w-full select-all rounded-lg border border-border-subtle bg-surface-sunken px-3 py-2 text-center font-mono text-ui-20-bold tracking-wide text-text-primary">
              {manager.code || 'Generando…'}
            </p>
            <p className="text-center text-ui-10 text-text-secondary">
              El QR incluye tu nombre. Si compartes solo el código, el nombre se completará al
              sincronizar con la cuenta.
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void manager.copyInvite()}
              disabled={!manager.code}
              icon={<Icon name="qr" size={18} />}
            >
              Copiar código
            </Button>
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
                onClick={() => setScanning((current) => !current)}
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
