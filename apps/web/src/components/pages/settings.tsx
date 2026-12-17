'use client';

import { autoRegisterPaymentsEnabled } from '@akari/domain';
import { Banner, Button, DetailColumns, Modal, Stack } from '@akari/ui';
import { SettingsAppearanceCard } from '../../components/settings-appearance-card';
import { SettingsContactsCard } from '../../components/settings-contacts-card';
import { SettingsDataSection } from '../../components/settings-data-section';
import { SettingsIdentityCard } from '../../components/settings-identity-card';
import { SettingsInstallCard } from '../../components/settings-install-card';
import { SettingsPaymentsCard } from '../../components/settings-payments-card';
import { SettingsPrivacyCard } from '../../components/settings-privacy-card';
import { SettingsProfileDialog } from '../../components/settings-profile-dialog';
import { SettingsStorageCard } from '../../components/settings-storage-card';
import { PageTitle } from '../../components/page-title';
import { PageHeaderResponsive } from '../../components/page-header-responsive';
import { useSettingsScreen } from '../../hooks/screens/use-settings-screen';
import { PageLoader } from '../../components/page-loader';
import { BackupPasscodeDialog } from '../../components/settings-passcode-dialog';
import { ContactsDialog } from '../../components/contacts-dialog';
import { ContactInvitePanel } from '../../components/contact-invite-panel';

export function SettingsScreen() {
  const {
    settings,
    install,
    cloud,
    connected,
    preference,
    setPreference,
    profileEditor,
    contactInvite,
    fileRef,
    data,
    demo,
    profileName,
    update,
    confirmAction,
    contactsOpen,
    setContactsOpen,
    contactQrOpen,
    setContactQrOpen,
    saveProfile,
  } = useSettingsScreen();

  if (!settings) {
    return <PageLoader />;
  }

  return (
    <div className="lg:flex lg:h-full lg:min-h-0 lg:flex-col">
      <PageTitle title="Ajustes" />
      <Stack gap={5} className="lg:min-h-0 lg:flex-1">
        <PageHeaderResponsive title="Ajustes" />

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

        <div data-settings-layout className="lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
          <DetailColumns
            className="gap-4 lg:min-h-0 lg:flex-1"
            asideClassName="lg:self-start"
            mainClassName="lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:pr-1"
            aside={
              <SettingsIdentityCard
                profileName={profileName}
                primaryCurrency={settings.primaryCurrency}
                primaryIncomeDay={settings.primaryIncomeDay}
                contactInvite={contactInvite}
                onOpenContactQr={() => setContactQrOpen(true)}
                onEdit={() =>
                  profileEditor.start({
                    displayName: profileName,
                    primaryCurrency: settings.primaryCurrency ?? 'EUR',
                    primaryIncomeDay: settings.primaryIncomeDay ?? null,
                  })
                }
              />
            }
          >
            <div data-settings-sections className="flex flex-col gap-4 pb-2">
              <SettingsAppearanceCard
                theme={preference}
                onThemeChange={(next) => {
                  setPreference(next);
                  void update({ theme: next });
                }}
              />
              <SettingsPaymentsCard
                autoRegister={autoRegisterPaymentsEnabled(settings)}
                onAutoRegisterChange={(checked) => void update({ autoRegisterPayments: checked })}
              />
              <SettingsContactsCard onOpen={() => setContactsOpen(true)} />
              <SettingsPrivacyCard connected={connected} />
              <SettingsStorageCard storage={data.storage} />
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
              <SettingsInstallCard install={install} />
            </div>
          </DetailColumns>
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
            : 'Se borrarán todas las cuentas, movimientos y grupos de este navegador, junto con su clave de cifrado local. Exporta una copia antes si quieres conservarlos.'}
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

      <Modal
        open={contactQrOpen}
        onClose={() => setContactQrOpen(false)}
        title="Tu invitación"
      >
        <ContactInvitePanel
          invite={contactInvite.invite}
          code={contactInvite.code}
          displayName={contactInvite.displayName}
          onCopy={() => void contactInvite.copyInvite()}
        />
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
        onSave={saveProfile}
      />
    </div>
  );
}
