'use client';

import { QRCodeSVG } from 'qrcode.react';
import { Button, Icon } from '@akari/ui';

const QR_SIZE = 160;
const QR_PREVIEW_SIZE = 144;

function QrCode({
  invite,
  displayName,
  size,
  placeholderClassName,
}: {
  invite: string;
  displayName: string;
  size: number;
  placeholderClassName: string;
}) {
  if (!invite) {
    return <div className={`${placeholderClassName} animate-pulse rounded-lg bg-surface-sunken`} />;
  }
  return (
    <QRCodeSVG
      value={invite}
      size={size}
      level="M"
      marginSize={2}
      bgColor="var(--color-paper-50)"
      fgColor="var(--color-ink-900)"
      title={`QR de invitación de ${displayName}`}
    />
  );
}

/** Solo el QR propio de la tarjeta de usuario; al pulsarlo se abre su detalle. */
export function ContactQrPreview({
  invite,
  displayName,
  onOpen,
}: {
  invite: string;
  displayName: string;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Ver detalle del QR de contacto de ${displayName}`}
      title="Ver QR de contacto"
      data-contact-qr="preview"
      className="group flex items-center justify-center rounded-xl border border-border-subtle bg-surface-sunken p-3 transition-colors duration-fast hover:border-accent-default hover:bg-surface-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface-default"
    >
      <span
        className="flex items-center justify-center rounded-lg border border-border-subtle p-2 elevation-1 transition-colors duration-fast group-hover:border-accent-default"
        style={{ backgroundColor: 'var(--color-paper-50)' }}
      >
        <QrCode
          invite={invite}
          displayName={displayName}
          size={QR_PREVIEW_SIZE}
          placeholderClassName="h-36 w-36"
        />
      </span>
    </button>
  );
}

/** QR y código propios para invitar a una persona. */
export function ContactInvitePanel({
  invite,
  code,
  displayName,
  onCopy,
}: {
  invite: string;
  code: string;
  displayName: string;
  onCopy: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-3">
      <div
        className="rounded-xl border border-border-subtle p-2 elevation-1"
        style={{ backgroundColor: 'var(--color-paper-50)' }}
      >
        <QrCode
          invite={invite}
          displayName={displayName}
          size={QR_SIZE}
          placeholderClassName="h-40 w-40"
        />
      </div>
      <p className="text-center text-ui-10 text-text-secondary">
        Comparte este QR o tu código con quien quieras añadir.
      </p>
      <p className="w-full select-all rounded-lg border border-border-subtle bg-surface-sunken px-3 py-2 text-center font-mono text-ui-20-bold tracking-wide text-text-primary">
        {code || 'Generando…'}
      </p>
      <p className="text-center text-ui-10 text-text-secondary">
        El QR incluye tu nombre. Si compartes solo el código, el nombre se completará al
        sincronizar con la cuenta.
      </p>
      <Button
        variant="secondary"
        size="sm"
        onClick={onCopy}
        disabled={!code}
        icon={<Icon name="qr" size={18} />}
      >
        Copiar código
      </Button>
    </div>
  );
}
