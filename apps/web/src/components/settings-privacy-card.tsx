'use client';

import { Badge, Card, SectionHeader } from '@akari/ui';
import { DEVIATIONS_DOCS_URL } from '../lib/external-links';

/** Tarjeta informativa sobre cifrado, contraseña local y copia de seguridad. */
export function SettingsPrivacyCard({ connected }: { connected: boolean }) {
  return (
    <Card padding="md" className="flex flex-col gap-2">
      <SectionHeader
        title="Privacidad"
        action={<Badge tone="warning">Sin cifrado</Badge>}
      />
      <p className="text-ui-10 text-text-secondary">
        Los datos se guardan en este navegador y, si conectas una cuenta, en Supabase. No hay
        cifrado de extremo a extremo ni contraseña local, así que evita datos reales sensibles. La
        copia de seguridad es un archivo JSON legible y sin cifrar.
      </p>
      <p className="text-ui-10 text-text-secondary">
        {connected
          ? 'La contraseña de la cuenta la gestiona Supabase; Akari no la guarda.'
          : 'Sin cuenta conectada no hay contraseña local: cualquiera con acceso al navegador puede abrir los datos.'}
      </p>
      <a
        href={DEVIATIONS_DOCS_URL}
        className="text-ui-11-strong text-accent-strong underline-offset-4 hover:underline"
        target="_blank"
        rel="noreferrer"
      >
        Ver desviaciones documentadas
      </a>
    </Card>
  );
}
