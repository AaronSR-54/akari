'use client';

import { useRef, useState } from 'react';
import { autoRegisterPaymentsEnabled } from '@akari/domain';
import { Banner, Button, Modal, Stack, useToast, useTheme } from '@akari/ui';
import { useSettings } from '../../hooks';
import { useProfileEditor } from '../../hooks/screens/use-profile-editor';
import { useSettingsDataActions } from '../../hooks/screens/use-settings-data-actions';
import { SettingsDataPanel } from '../../components/settings-data-panel';
import { SettingsContactsCard } from '../../components/settings-contacts-card';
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
import { useVault } from '../../components/vault-context';
import { CloudAccountCard } from '../../components/account-panel';
import {
  BackupPasscodeDialog,
  ChangePasscodeDialog,
} from '../../components/settings-passcode-dialog';
import { ContactsDialog } from '../../components/contacts-dialog';
import { ENCRYPTION_DOCS_URL } from '../../lib/external-links';

export function SettingsScreen() {
  const settings = useSettings();
  const { repositories } = useData();
  const cloud = useCloud();
  const vault = useVault();
  const connected = Boolean(cloud.user);
  const { toast } = useToast();
  const { preference, setPreference } = useTheme();
  const profileEditor = useProfileEditor();
  const fileRef = useRef<HTMLInputElement>(null);
  const data = useSettingsDataActions({ connected, fileRef });
  const [changePasscodeOpen, setChangePasscodeOpen] = useState(false);
  const [changePasscodeError, setChangePasscodeError] = useState<string | null>(null);
  const [contactsOpen, setContactsOpen] = useState(false);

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

  const confirmAction =
    data.confirm === 'demo'
      ? data.loadDemoData
      : data.confirm === 'import-legacy'
        ? data.importLegacy
        : data.resetData;

  return (
    <div>
      <PageTitle title="Ajustes" />
      <Stack gap={5}>
        <PageHeaderResponsive
          title="Ajustes"
          actions={
            <Button variant="secondary" onClick={() => data.exportData()}>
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

        <Banner tone="info" title="Cifrado local, nube en claro">
          Tus datos se cifran en este navegador y las copias se exportan cifradas con tu contraseña
          local. Si conectas una cuenta, las filas que se sincronizan con Supabase viajan sin
          cifrar: el cifrado de extremo a extremo no está incluido.{' '}
          <a
            href={ENCRYPTION_DOCS_URL}
            className="underline underline-offset-4"
            target="_blank"
            rel="noreferrer"
          >
            Cómo funciona el cifrado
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

        <SettingsContactsCard onOpen={() => setContactsOpen(true)} />

        <CloudAccountCard variant="settings" />

        <div className="grid gap-4 lg:grid-cols-[1.06fr_1fr]">
          <SettingsDataPanel
            connected={connected}
            encrypted={vault.status === 'unlocked'}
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
            onExport={() => data.exportData()}
            onImportClick={() => fileRef.current?.click()}
            onImportFile={(file) => void data.importData(file)}
            onDemo={() => data.setConfirm('demo')}
            onReset={() => data.setConfirm('reset')}
            onLock={() => vault.lock()}
            onChangePasscode={() => {
              setChangePasscodeError(null);
              setChangePasscodeOpen(true);
            }}
          />
          <SettingsStorageCards storage={data.storage} encrypted={vault.status === 'unlocked'} />
        </div>
      </Stack>

      <Modal
        open={data.confirm !== null}
        onClose={() => data.setConfirm(null)}
        title={
          data.confirm === 'demo'
            ? 'Cargar datos de ejemplo'
            : data.confirm === 'import-legacy'
              ? 'Importar copia sin cifrar'
              : 'Borrar base local'
        }
        footer={
          <>
            <Button variant="tertiary" onClick={() => data.setConfirm(null)}>
              Cancelar
            </Button>
            <Button onClick={() => void confirmAction()} loading={data.busy}>
              {data.confirm === 'demo'
                ? 'Cargar ejemplos'
                : data.confirm === 'import-legacy'
                  ? 'Importar de todos modos'
                  : 'Borrar datos'}
            </Button>
          </>
        }
      >
        {data.confirm === 'demo'
          ? 'Los datos actuales se sustituirán por cuentas, movimientos y grupos de ejemplo.'
          : data.confirm === 'import-legacy'
            ? 'Esta copia es un JSON antiguo sin cifrar: cualquiera con acceso al archivo puede leerla. Al importarla, sus datos quedarán cifrados en este dispositivo. ¿Quieres continuar?'
            : 'Se borrarán todas las cuentas, movimientos y grupos de este navegador, junto con la contraseña local y la clave de recuperación. Exporta una copia antes si quieres conservarlos.'}
      </Modal>

      <BackupPasscodeDialog
        open={data.passcodeMode !== null}
        mode={data.passcodeMode}
        busy={data.busy}
        error={data.passcodeError}
        onClose={() => data.setPasscodeMode(null)}
        onSubmit={(passcode) =>
          data.passcodeMode === 'import'
            ? data.submitImport(passcode)
            : data.submitExport(passcode)
        }
      />

      {contactsOpen ? <ContactsDialog open onClose={() => setContactsOpen(false)} /> : null}

      <ChangePasscodeDialog
        open={changePasscodeOpen}
        busy={vault.busy}
        error={changePasscodeError}
        onClose={() => setChangePasscodeOpen(false)}
        onSubmit={async (current, next) => {
          try {
            await vault.changePasscode(current, next);
            setChangePasscodeOpen(false);
            toast({ title: 'Contraseña actualizada', tone: 'success' });
          } catch (error) {
            setChangePasscodeError(
              error instanceof Error ? error.message : 'No se ha podido cambiar la contraseña',
            );
          }
        }}
      />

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
