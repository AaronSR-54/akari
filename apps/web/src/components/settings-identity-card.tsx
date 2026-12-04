'use client';

import { useRouter } from 'next/navigation';
import {
  Avatar,
  Badge,
  Banner,
  Button,
  Card,
  DetailField,
  SectionHeader,
  useToast,
} from '@akari/ui';
import { useCloud } from './cloud-provider';
import { useDemoMode } from '../hooks/screens/use-demo-mode';
import { cloudStatusInfo, formatLastSync } from '../lib/cloud-status';
import { defaultProfile, initialsFromName } from '../lib/profile';

/**
 * Caja única de identidad: cabecera compacta con perfil, estado de cuenta y
 * acciones; debajo, los datos personales y de sincronización como campos.
 */
export function SettingsIdentityCard({
  profileName,
  primaryCurrency,
  primaryIncomeDay,
  onEdit,
}: {
  profileName: string;
  primaryCurrency: string | undefined;
  primaryIncomeDay: number | null | undefined;
  onEdit: () => void;
}) {
  const cloud = useCloud();
  const demo = useDemoMode();
  const router = useRouter();
  const { toast } = useToast();

  const info = cloud.demoMode
    ? {
        label: 'Modo demo',
        tone: 'info' as const,
        text: 'Los datos de ejemplo viven en una base local separada y la nube está desactivada.',
      }
    : cloudStatusInfo(cloud.status);

  const account = cloud.demoMode
    ? 'Base de ejemplo'
    : cloud.user?.email ?? (cloud.enabled ? 'Sin cuenta' : 'Solo este dispositivo');
  const sync = cloud.demoMode
    ? 'Nube desactivada'
    : cloud.user
      ? cloud.pendingChanges > 0
        ? `${cloud.pendingChanges} cambios pendientes`
        : cloud.lastSyncedAt
          ? `Al día · ${formatLastSync(cloud.lastSyncedAt)}`
          : 'Al día'
      : cloud.enabled
        ? 'Sin conectar'
        : 'Sin configurar';

  const signOut = () => {
    if (cloud.demoMode) {
      demo.setEnabled(false);
      return;
    }
    void cloud.signOut().then(() => {
      toast({
        title: 'Sesión cerrada',
        description: 'Los datos locales siguen aquí.',
        tone: 'success',
      });
    });
  };

  const sessionAction =
    cloud.demoMode && demo.selectable ? (
      <Button variant="secondary" size="sm" onClick={signOut}>
        Cerrar sesión
      </Button>
    ) : cloud.enabled ? (
      cloud.user ? (
        <Button variant="secondary" size="sm" onClick={signOut}>
          Cerrar sesión
        </Button>
      ) : (
        <Button size="sm" onClick={() => router.push('/entrar')}>
          Iniciar sesión
        </Button>
      )
    ) : null;

  return (
    <Card padding="md" className="flex flex-col gap-4" data-profile="panel">
      <SectionHeader
        title="Perfil"
        action={
          <Button variant="tertiary" size="sm" onClick={onEdit}>
            Editar
          </Button>
        }
      />
      <div className="flex flex-wrap items-center gap-3">
        <Avatar size="md" initials={initialsFromName(profileName)} label={profileName} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-ui-16-bold text-text-primary">{profileName}</p>
          <p className="text-ui-10 text-text-secondary">{defaultProfile.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={info.tone}>{info.label}</Badge>
          {sessionAction}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <DetailField label="Divisa principal" value={primaryCurrency ?? 'EUR'} />
        <DetailField
          label="Ingreso principal"
          value={
            primaryIncomeDay == null ? 'Sin definir' : `el día ${primaryIncomeDay} de cada mes`
          }
        />
        <DetailField label="Cuenta" value={account} />
        <DetailField label="Sincronización" value={sync} />
      </div>
      {cloud.error ? (
        <Banner
          tone="error"
          title={cloud.user ? 'No se ha podido sincronizar' : 'No se ha podido conectar'}
        >
          {cloud.error}
        </Banner>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-ui-10 text-text-tertiary">{info.text}</p>
        {cloud.enabled && cloud.user ? (
          <Button
            variant="tertiary"
            size="sm"
            onClick={() => void cloud.syncNow()}
            loading={cloud.status === 'syncing'}
          >
            Sincronizar ahora
          </Button>
        ) : null}
      </div>
    </Card>
  );
}
