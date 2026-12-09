'use client';

import { QRCodeSVG } from 'qrcode.react';
import { Button, Icon } from '@akari/ui';

const QR_SIZE = 160;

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
      <div className="rounded-xl p-2" style={{ backgroundColor: 'var(--color-paper-50)' }}>
        {invite ? (
          <QRCodeSVG
            value={invite}
            size={QR_SIZE}
            level="M"
            marginSize={2}
            bgColor="var(--color-paper-50)"
            fgColor="var(--color-ink-900)"
            title={`QR de invitación de ${displayName}`}
          />
        ) : (
          <div className="h-40 w-40 animate-pulse rounded-lg bg-surface-sunken" />
        )}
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
