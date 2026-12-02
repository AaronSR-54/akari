'use client';

import { useRef } from 'react';
import { autoRegisterPaymentsEnabled } from '@akari/domain';
import { Banner, Button, Modal, Stack, useToast, useTheme } from '@akari/ui';
import { useSettings } from '../../components/hooks';
import { useProfileEditor } from '../../components/hooks/use-profile-editor';
import { useSettingsDataActions } from '../../components/hooks/use-settings-data-actions';
import { SettingsDataPanel } from '../../components/settings-data-panel';
import { SettingsProfileCard } from '../../components/settings-profile-card';
import { SettingsProfileDialog } from '../../components/settings-profile-dialog';
import { SettingsStorageCards } from '../../components/settings-storage-cards';
import { PageTitle } from '../../components/page-title';
import { PageHeaderResponsive } from '../../components/page-header-responsive';
import { HeadingMeta } from '../../components/heading-meta';
import { resolveProfileName } from '../../lib/profile';
import { storageErrorMessage } from '../../lib/storage-error';
import { useData } from '../../components/providers';
import { PageLoader } from '../../components/page-loader';
import { useCloud } from '../../components/cloud-provider';
import { CloudAccountCard } from '../../components/account-panel';
import { DEVIATIONS_DOCS_URL } from '../../lib/external-links';

export function SettingsScreen() {
  const settings = useSettings();
  const { repositories } = useData();
  const cloud = useCloud();
  const connected = Boolean(cloud.user);
  const { toast } = useToast();
  const { preference, setPreference } = useTheme();
  const profileEditor = useProfileEditor();
  const fileRef = useRef<HTMLInputElement>(null);
  const data = useSettingsDataActions({ connected, fileRef });

  if (!settings) {
    return <PageLoader />;
  }

  const profileName =
    resolveProfileName({
      displayName: settings.displayName,
      demoLoaded: settings.demoLoaded,
      email: cloud.user?.email,
    }) || 'Sin nombre';

  const update = async (patch: Parameters<typeof repositories.settings.update>[0]) => {
    try {
      await repositories.settings.update(patch);
      toast({ title: 'Ajustes guardados', tone: 'success' });
    } catch (error) {
      toast({
        title: 'No se han podido guardar',
        description: storageErrorMessage(error),
        tone: 'error',
      });
    }
  };

  return (
    <div>
      <PageTitle title="Ajustes" />
      <Stack gap={5}>
        <PageHeaderResponsive
          title="Ajustes"
          actions={
            <Button variant="secondary" onClick={() => void data.exportData()}>
              Exportar copia
            </Button>
          }
        />
        <HeadingMeta detail="Tu perfil y los datos guardados en este dispositivo, con una copia opcional en la nube." />

        {cloud.demoMode ? (
          <Banner tone="info" title="Modo demo">
            Estás usando una base local separada con datos de ejemplo. La nube está desactivada y
            nada de lo que hagas aquí se sube a tu cuenta.
          </Banner>
        ) : null}

        <Banner tone="info" title="Sin cifrado de extremo a extremo">
          Los datos se guardan en este navegador y, si conectas una cuenta, en Supabase. No hay
          cifrado de extremo a extremo ni contraseña local. No uses datos reales sensibles.{' '}
          <a
            href={DEVIATIONS_DOCS_URL}
            className="underline underline-offset-4"
            target="_blank"
            rel="noreferrer"
          >
            Ver desviaciones documentadas
          </a>
          .
        </Banner>

        <SettingsProfileCard
          profileName={profileName}
          primaryCurrency={settings.primaryCurrency}
          primaryIncomeDay={settings.primaryIncomeDay}
          onEdit={() =>
            profileEditor.start({
              displayName: profileName,
              primaryCurrency: settings.primaryCurrency ?? 'EUR',
              primaryIncomeDay: settings.primaryIncomeDay ?? null,
            })
          }
        />

        <CloudAccountCard variant="settings" />

        <div className="grid gap-4 lg:grid-cols-[1.06fr_1fr]">
          <SettingsDataPanel
            connected={connected}
            email={cloud.user?.email}
            theme={preference}
            shellMode={settings.shellMode}
            autoRegister={autoRegisterPaymentsEnabled(settings)}
            importBusy={data.busy}
            fileRef={fileRef}
            onThemeChange={(next) => {
              setPreference(next);
              void update({ theme: next });
            }}
            onShellChange={(next) => void update({ shellMode: next })}
            onAutoRegisterChange={(checked) => void update({ autoRegisterPayments: checked })}
            onSignOut={() => {
              void cloud.signOut().then(() => {
                toast({ title: 'Sesión cerrada', tone: 'success' });
              });
            }}
            onExport={() => void data.exportData()}
            onImportClick={() => fileRef.current?.click()}
            onImportFile={(file) => void data.importData(file)}
            onDemo={() => data.setConfirm('demo')}
            onReset={() => data.setConfirm('reset')}
          />
          <SettingsStorageCards storage={data.storage} />
        </div>
      </Stack>

      <Modal
        open={data.confirm !== null}
        onClose={() => data.setConfirm(null)}
        title={
          data.confirm === 'demo'
            ? 'Cargar datos de ejemplo'
            : data.confirm === 'import'
              ? 'Importar copia'
              : 'Borrar base local'
        }
        footer={
          <>
            <Button variant="tertiary" onClick={() => data.setConfirm(null)}>
              Cancelar
            </Button>
            <Button
              onClick={() =>
                void (data.confirm === 'demo' ? data.loadDemoData() : data.resetData())
              }
              loading={data.busy}
            >
              {data.confirm === 'demo' ? 'Cargar ejemplos' : 'Borrar datos'}
            </Button>
          </>
        }
      >
        {data.confirm === 'demo'
          ? 'Los datos actuales se sustituirán por cuentas, movimientos y grupos de ejemplo.'
          : 'Se borrarán todas las cuentas, movimientos y grupos de este navegador. Exporta una copia antes si quieres conservarlos.'}
      </Modal>

      <SettingsProfileDialog
        open={profileEditor.open}
        name={profileEditor.name}
        currency={profileEditor.currency}
        incomeDay={profileEditor.incomeDay}
        error={profileEditor.error}
        saving={profileEditor.saving}
        onNameChange={profileEditor.setName}
        onCurrencyChange={profileEditor.setCurrency}
        onIncomeDayChange={profileEditor.setIncomeDay}
        onClose={profileEditor.close}
        onSave={() => {
          void profileEditor.save().then((result) => {
            if (!result.ok) {
              toast({
                title: 'No se ha podido guardar',
                description: result.message,
                tone: 'error',
              });
              return;
            }
            toast({ title: 'Perfil actualizado', tone: 'success' });
          });
        }}
      />
    </div>
  );
}
