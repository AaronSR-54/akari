'use client';

import { useRouter } from 'next/navigation';
import {
  Avatar,
  Badge,
  Banner,
  Button,
  Card,
  DetailField,
  Icon,
  SectionHeader,
  useToast,
} from '@akari/ui';
import { useCloud } from './cloud-provider';
import { ContactQrPreview } from './contact-invite-panel';
import { useDemoMode } from '../hooks/screens/use-demo-mode';
import { cloudStatusInfo, formatLastSync } from '../lib/cloud-status';
import { initialsFromName } from '../lib/profile';

/**
 * Tarjeta de identidad: avatar y nombre como protagonistas, estado de cuenta y
 * sincronización, datos básicos del perfil y el QR de contacto como pieza
 * visual que abre su detalle al pulsarlo.
 */
export function SettingsIdentityCard({
  profileName,
  primaryCurrency,
  primaryIncomeDay,
  contactInvite,
  onOpenContactQr,
  onEdit,
}: {
  profileName: string;
  primaryCurrency: string | undefined;
  primaryIncomeDay: number | null | undefined;
  contactInvite: {
    invite: string;
    displayName: string;
  };
  onOpenContactQr: () => void;
  onEdit: () => void;
}) {
  const cloud = useCloud();
  const demo = useDemoMode();
  const router = useRouter();
  const { toast } = useToast();
  const email = cloud.user?.email ?? null;

  const accountStatus: {
    label: string;
    tone: 'positive' | 'negative' | 'warning' | 'neutral' | 'info';
  } = cloud.demoMode
    ? { label: 'Modo demo', tone: 'info' }
    : cloud.user
      ? cloudStatusInfo(cloud.status)
      : cloud.enabled
        ? { label: 'Sin cuenta', tone: 'neutral' }
        : { label: 'Solo este dispositivo', tone: 'neutral' };
  const syncDetail = cloud.demoMode
    ? 'Nube desactivada'
    : cloud.user
      ? cloud.pendingChanges > 0
        ? `${cloud.pendingChanges} ${
            cloud.pendingChanges === 1 ? 'cambio pendiente' : 'cambios pendientes'
          }`
        : cloud.lastSyncedAt
          ? `Última sync ${formatLastSync(cloud.lastSyncedAt)}`
          : null
      : null;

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
      <Button variant="tertiary" size="sm" onClick={signOut}>
        Cerrar sesión
      </Button>
    ) : cloud.enabled ? (
      cloud.user ? (
        <Button variant="tertiary" size="sm" onClick={signOut}>
          Cerrar sesión
        </Button>
      ) : (
        <Button size="sm" onClick={() => router.push('/entrar')}>
          Iniciar sesión
        </Button>
      )
    ) : null;

  return (
    <Card padding="md" className="flex flex-col gap-5" data-profile="panel">
      <SectionHeader
        title="Perfil"
        action={
          <div className="flex flex-wrap items-center justify-end gap-2">
            {sessionAction}
            <Button
              variant="secondary"
              size="sm"
              icon={<Icon name="pencil" size={16} />}
              onClick={onEdit}
            >
              Editar
            </Button>
          </div>
        }
      />
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex items-center gap-3">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-surface-sunken">
            <Avatar size="md" initials={initialsFromName(profileName)} label={profileName} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="truncate text-ui-22-bold text-text-primary">{profileName}</p>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Badge tone={accountStatus.tone}>{accountStatus.label}</Badge>
              {syncDetail ? (
                <span className="text-ui-10 text-text-secondary">{syncDetail}</span>
              ) : null}
            </div>
          </div>
        </div>
        <div className="flex justify-center">
          <ContactQrPreview
            invite={contactInvite.invite}
            displayName={contactInvite.displayName}
            onOpen={onOpenContactQr}
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <DetailField label="Divisa principal" value={primaryCurrency ?? 'EUR'} />
          <DetailField
            label="Ingreso principal"
            value={
              primaryIncomeDay == null ? 'Sin definir' : `Día ${primaryIncomeDay} de cada mes`
            }
          />
        </div>
        {email ? <DetailField label="Correo" value={email} /> : null}
        {cloud.error ? (
          <Banner
            tone="error"
            title={cloud.user ? 'No se ha podido sincronizar' : 'No se ha podido conectar'}
          >
            {cloud.error}
          </Banner>
        ) : null}
        {cloud.enabled && cloud.user ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="tertiary"
              size="sm"
              onClick={() => void cloud.syncNow()}
              loading={cloud.status === 'syncing'}
            >
              Sincronizar ahora
            </Button>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
