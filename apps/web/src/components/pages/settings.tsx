'use client';

import { useRef } from 'react';
import { autoRegisterPaymentsEnabled } from '@akari/domain';
import { Banner, Button, Modal, Stack, useToast, useTheme } from '@akari/ui';
import { useSettings } from '../../hooks';
import { useProfileEditor } from '../../hooks/screens/use-profile-editor';
import { useSettingsDataActions } from '../../hooks/screens/use-settings-data-actions';
import { useDemoMode } from '../../hooks/screens/use-demo-mode';
import { SettingsAppearanceCard } from '../../components/settings-appearance-card';
import { SettingsDataSection } from '../../components/settings-data-section';
import { SettingsPaymentsCard } from '../../components/settings-payments-card';
import { SettingsPrivacyCard } from '../../components/settings-privacy-card';
import { SettingsProfileCard } from '../../components/settings-profile-card';
import { SettingsProfileDialog } from '../../components/settings-profile-dialog';
import { SettingsStorageCard } from '../../components/settings-storage-card';
import { PageTitle } from '../../components/page-title';
import { PageHeaderResponsive } from '../../components/page-header-responsive';
import { HeadingMeta } from '../../components/heading-meta';
import { resolveProfileName } from '../../lib/profile';
import { storageErrorMessage } from '../../lib/storage-error';
import { useData } from '../../components/providers';
import { PageLoader } from '../../components/page-loader';
import { useCloud } from '../../components/cloud-provider';
import { CloudAccountCard } from '../../components/account-panel';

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
  const demo = useDemoMode();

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
        <PageHeaderResponsive title="Ajustes" />
        <HeadingMeta
          label="Perfil, preferencias y datos"
          detail="guardados en este dispositivo; la nube es opcional"
        />

        {cloud.demoMode ? (
          <Banner
            tone="info"
            title="Modo demo"
            action={
              demo.selectable ? (
                <Button variant="secondary" size="sm" onClick={() => demo.setEnabled(false)}>
                  Salir del modo demo
                </Button>
              ) : undefined
            }
          >
            Estás usando una base local separada con datos de ejemplo. La nube está desactivada y
            nada de lo que hagas aquí se sube a tu cuenta.
          </Banner>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-start">
          <div className="lg:col-start-1 lg:row-start-1">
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
          </div>

          <div className="lg:col-start-2 lg:row-start-1">
            <CloudAccountCard variant="settings" />
          </div>

          <div className="lg:col-start-1 lg:row-start-2">
            <SettingsAppearanceCard
              theme={preference}
              shellMode={settings.shellMode}
              onThemeChange={(next) => {
                setPreference(next);
                void update({ theme: next });
              }}
              onShellChange={(next) => void update({ shellMode: next })}
            />
          </div>

          <div className="lg:col-start-2 lg:row-start-2">
            <SettingsStorageCard storage={data.storage} />
          </div>

          <div className="lg:col-start-1 lg:row-start-3">
            <SettingsPaymentsCard
              autoRegister={autoRegisterPaymentsEnabled(settings)}
              onAutoRegisterChange={(checked) => void update({ autoRegisterPayments: checked })}
            />
          </div>

          <div className="lg:col-start-2 lg:row-start-3">
            <SettingsPrivacyCard connected={connected} />
          </div>

          <div className="lg:col-span-2 lg:row-start-4">
            <SettingsDataSection
              connected={connected}
              importBusy={data.busy}
              fileRef={fileRef}
              demoSelectable={demo.selectable}
              demoMode={cloud.demoMode}
              onDemoModeChange={demo.setEnabled}
              onExport={() => void data.exportData()}
              onImportClick={() => fileRef.current?.click()}
              onImportFile={(file) => void data.importData(file)}
              onDemo={() => data.setConfirm('demo')}
              onReset={() => data.setConfirm('reset')}
            />
          </div>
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
