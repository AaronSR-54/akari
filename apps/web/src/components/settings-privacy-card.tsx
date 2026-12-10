'use client';

import Link from 'next/link';
import { Badge, Card, SectionHeader } from '@akari/ui';
import { DEVIATIONS_DOCS_URL, ENCRYPTION_DOCS_URL } from '../lib/external-links';

/** Tarjeta informativa sobre cifrado, contraseña local y copia de seguridad. */
export function SettingsPrivacyCard({ connected }: { connected: boolean }) {
  return (
    <Card padding="md" className="flex flex-col gap-2">
      <SectionHeader
        title="Privacidad"
        action={<Badge tone="warning">Nube en claro</Badge>}
      />
      <p className="text-ui-10 text-text-secondary">
        Tus datos se cifran en este navegador con una clave automática del dispositivo. Si conectas
        una cuenta, las filas que se sincronizan con Supabase viajan sin cifrar: no hay cifrado de
        extremo a extremo. Las copias se exportan cifradas con una contraseña propia de la copia.
      </p>
      <p className="text-ui-10 text-text-secondary">
        {connected
          ? 'La contraseña de la cuenta la gestiona Supabase; Akari no la guarda.'
          : 'Sin cuenta conectada no hay contraseña local: la clave vive en este dispositivo y cualquiera con acceso al navegador puede abrir los datos.'}
      </p>
      <p className="text-ui-10 text-text-secondary">
        Los contactos son locales: compartir grupos y cuentas conjuntas llegará en un cambio
        posterior.
      </p>
      <p className="flex flex-wrap gap-x-3 gap-y-1 text-ui-11-strong text-accent-strong">
        <Link href="/privacidad" className="underline-offset-4 hover:underline">
          Política de privacidad
        </Link>
        <a
          href={ENCRYPTION_DOCS_URL}
          className="underline-offset-4 hover:underline"
          target="_blank"
          rel="noreferrer"
        >
          Cómo funciona el cifrado
        </a>
        <a
          href={DEVIATIONS_DOCS_URL}
          className="underline-offset-4 hover:underline"
          target="_blank"
          rel="noreferrer"
        >
          Desviaciones documentadas
        </a>
      </p>
    </Card>
  );
}
