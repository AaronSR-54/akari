'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, Banner, Button, Card, Inline, SectionHeader, useToast } from '@akari/ui';
import { useCloud } from './cloud-provider';
import { cloudStatusInfo, formatLastSync } from '../lib/cloud-status';
import { CloudAuthDialog } from './cloud-auth-dialog';
import { useDemoMode } from '../hooks/screens/use-demo-mode';

export function CloudAccountCard({
  variant = 'settings',
  bare = false,
  defaultName = '',
  onConnected,
}: {
  variant?: 'settings' | 'onboarding';
  /** Sin el contenedor Card, para integrarlo en una tarjeta ya existente. */
  bare?: boolean;
  defaultName?: string;
  onConnected?: () => void;
}) {
  const cloud = useCloud();
  const router = useRouter();
  const { toast } = useToast();
  const demo = useDemoMode();
  const [dialogOpen, setDialogOpen] = useState(false);
  const info = cloud.demoMode
    ? {
        label: 'Modo demo',
        tone: 'info' as const,
        text: 'Los datos de ejemplo viven en una base local separada y la nube está desactivada.',
      }
    : cloudStatusInfo(cloud.status);
  const title = variant === 'settings' ? 'Cuenta y sincronización' : 'Guarda tus datos en la nube';

  const content = (
    <>
      <SectionHeader title={title} action={<Badge tone={info.tone}>{info.label}</Badge>} />

      {!cloud.enabled ? (
        <>
          <p className="text-ui-11 text-text-secondary">
            {cloud.demoMode ? (
              <>
                Estás en modo demo: los datos de ejemplo se guardan en una base local aparte y la
                nube está desactivada. Nada de lo que hagas aquí se sube a tu cuenta.
              </>
            ) : (
              <>
                La nube no está configurada en esta instalación. Define{' '}
                <code>NEXT_PUBLIC_SUPABASE_URL</code> y <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{' '}
                para activarla. Mientras tanto, todo se guarda en este dispositivo.
              </>
            )}
          </p>
          {cloud.demoMode && demo.selectable ? (
            <Inline>
              <Button variant="tertiary" size="sm" onClick={() => demo.setEnabled(false)}>
                Salir del modo demo
              </Button>
            </Inline>
          ) : null}
        </>
      ) : cloud.user ? (
        <>
          <p className="text-ui-11 text-text-secondary">{info.text}</p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-ui-10 text-text-secondary">
            <span className="text-ui-11-strong text-text-primary">
              {cloud.user.email ?? 'Cuenta conectada'}
            </span>
            <span>{cloud.pendingChanges} cambios pendientes</span>
            {cloud.lastSyncedAt ? (
              <span>Última sincronización {formatLastSync(cloud.lastSyncedAt)}</span>
            ) : null}
          </div>
          {cloud.error ? (
            <Banner tone="error" title="No se ha podido sincronizar">
              {cloud.error}
            </Banner>
          ) : null}
          <Inline className="flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void cloud.syncNow()}
              loading={cloud.status === 'syncing'}
            >
              Sincronizar ahora
            </Button>
            <Button
              variant="tertiary"
              size="sm"
              onClick={() => {
                void cloud.signOut().then(() => {
                  toast({
                    title: 'Sesión cerrada',
                    description: 'Los datos locales siguen aquí.',
                    tone: 'success',
                  });
                });
              }}
            >
              Cerrar sesión
            </Button>
          </Inline>
        </>
      ) : (
        <>
          <p className="text-ui-11 text-text-secondary">{info.text}</p>
          {cloud.error ? (
            <Banner tone="error" title="No se ha podido conectar">
              {cloud.error}
            </Banner>
          ) : null}
          <Inline>
            <Button
              size="sm"
              onClick={() =>
                variant === 'settings' ? router.push('/entrar') : setDialogOpen(true)
              }
            >
              Crear cuenta o iniciar sesión
            </Button>
          </Inline>
        </>
      )}

      <p className="text-ui-10 text-text-tertiary">
        Akari sigue guardando primero en este dispositivo. La nube es una copia de continuidad, no
        un requisito para usar la app.
      </p>

      {cloud.enabled ? (
        <CloudAuthDialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          defaultName={defaultName}
          onConnected={onConnected}
        />
      ) : null}
    </>
  );

  if (bare) {
    return (
      <div className="flex flex-col gap-3" data-cloud="panel">
        {content}
      </div>
    );
  }

  return (
    <Card padding="md" className="flex h-full flex-col gap-3" data-cloud="panel">
      {content}
    </Card>
  );
}
