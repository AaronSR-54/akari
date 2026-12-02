'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { autoRegisterPaymentsEnabled, updateProfilePreferences } from '@akari/domain';
import {
  backupToJson,
  exportBackup,
  getStorageStatus,
  importBackup,
  loadDemoDatabase,
  resetDatabase,
  storageErrorMessage,
  type StorageStatus,
} from '@akari/data';
import { appNow } from '../../lib/clock';
import {
  Avatar,
  Badge,
  Banner,
  Button,
  Card,
  Inline,
  Modal,
  SectionHeader,
  SelectField,
  SelectPill,
  SettingRow,
  Stack,
  Switch,
  TextField,
  useToast,
  useTheme,
} from '@akari/ui';
import { useSettings } from '../../components/hooks';
import { PageTitle } from '../../components/page-title';
import { PageHeaderResponsive } from '../../components/page-header-responsive';
import { HeadingMeta } from '../../components/heading-meta';
import { defaultProfile, initialsFromName, resolveProfileName } from '../../lib/profile';
import { currencyOptions } from '../../lib/options';
import { useData } from '../../components/providers';
import { PageLoader } from '../../components/page-loader';
import { useCloud } from '../../components/cloud-provider';
import { CloudAccountCard } from '../../components/account-panel';

const DOCS_URL = 'https://github.com/AaronSR-54/akari/blob/main/docs/desarrollo/desviaciones.md';

function formatBytes(value: number | null): string {
  if (value === null) return '—';
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

export function SettingsScreen() {
  const settings = useSettings();
  const { db, repositories } = useData();
  const cloud = useCloud();
  const connected = Boolean(cloud.user);
  const { toast } = useToast();
  const { preference, setPreference } = useTheme();
  const router = useRouter();
  const [storage, setStorage] = useState<StorageStatus | null>(null);
  const [confirm, setConfirm] = useState<'reset' | 'demo' | 'import' | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [currencyDraft, setCurrencyDraft] = useState('EUR');
  const [incomeDayDraft, setIncomeDayDraft] = useState('');
  const [nameError, setNameError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void getStorageStatus().then(setStorage);
  }, []);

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

  const saveProfile = async () => {
    setBusy(true);
    setNameError(undefined);
    try {
      await updateProfilePreferences(repositories, {
        displayName: nameDraft,
        primaryCurrency: currencyDraft,
        primaryIncomeDay: incomeDayDraft.trim() === '' ? null : Number(incomeDayDraft),
      });
      setEditingName(false);
      toast({ title: 'Perfil actualizado', tone: 'success' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se ha podido guardar el perfil.';
      setNameError(message);
      toast({ title: 'No se ha podido guardar', description: message, tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const exportData = async () => {
    try {
      const backup = await exportBackup(db);
      const blob = new Blob([backupToJson(backup)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `akari-copia-${new Date().toISOString().slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      toast({
        title: 'Copia exportada',
        description: 'Recuerda que no está cifrada.',
        tone: 'success',
      });
    } catch (error) {
      toast({
        title: 'No se ha podido exportar',
        description: storageErrorMessage(error),
        tone: 'error',
      });
    }
  };

  const importData = async (file: File | null) => {
    if (!file) return;
    if (connected) {
      toast({ title: 'Desconecta la cuenta para importar', tone: 'info' });
      return;
    }
    setBusy(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const result = await importBackup(db, parsed);
      setConfirm(null);
      toast({
        title: 'Copia importada',
        description: `${result.imported} registros restaurados.`,
        tone: 'success',
      });
    } catch (error) {
      toast({
        title: 'No se ha podido importar',
        description: error instanceof Error ? error.message : storageErrorMessage(error),
        tone: 'error',
      });
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const loadDemo = async () => {
    if (connected) {
      toast({ title: 'Desconecta la cuenta para cargar ejemplos', tone: 'info' });
      return;
    }
    setBusy(true);
    try {
      await loadDemoDatabase(db, appNow());
      setConfirm(null);
      toast({ title: 'Datos de ejemplo cargados', tone: 'success' });
      router.replace('/');
    } catch (error) {
      toast({
        title: 'No se han podido cargar los datos',
        description: storageErrorMessage(error),
        tone: 'error',
      });
      setBusy(false);
    }
  };

  const reset = async () => {
    if (connected) {
      toast({ title: 'Desconecta la cuenta para borrar la base local', tone: 'info' });
      return;
    }
    setBusy(true);
    try {
      await resetDatabase(db);
      setConfirm(null);
      toast({ title: 'Datos eliminados', tone: 'success' });
      router.replace('/onboarding');
    } catch (error) {
      toast({
        title: 'No se han podido eliminar',
        description: storageErrorMessage(error),
        tone: 'error',
      });
      setBusy(false);
    }
  };

  const usagePercent =
    storage?.usage && storage.quota
      ? Math.min(100, Math.round((storage.usage / storage.quota) * 100))
      : 0;

  return (
    <div>
      <PageTitle title="Ajustes" />
      <Stack gap={5}>
        <PageHeaderResponsive
          title="Ajustes"
          actions={
            <Button variant="secondary" onClick={exportData}>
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
            href={DOCS_URL}
            className="underline underline-offset-4"
            target="_blank"
            rel="noreferrer"
          >
            Ver desviaciones documentadas
          </a>
          .
        </Banner>

        <Card padding="md" className="flex flex-col gap-3" data-profile="panel">
          <SectionHeader
            title="Perfil"
            action={
              <Button
                variant="tertiary"
                size="sm"
                onClick={() => {
                  setNameDraft(profileName);
                  setCurrencyDraft(settings.primaryCurrency ?? 'EUR');
                  setIncomeDayDraft(
                    settings.primaryIncomeDay == null ? '' : String(settings.primaryIncomeDay),
                  );
                  setNameError(undefined);
                  setEditingName(true);
                }}
              >
                Editar
              </Button>
            }
          />
          <div className="flex items-center gap-3">
            <Avatar size="md" initials={initialsFromName(profileName)} label={profileName} />
            <div className="min-w-0">
              <p className="text-ui-12-strong text-text-primary">{profileName}</p>
              <p className="text-ui-10 text-text-secondary">{defaultProfile.subtitle}</p>
            </div>
          </div>
          <p className="text-ui-10 text-text-secondary">
            Divisa principal: {settings.primaryCurrency ?? 'EUR'} · Ingreso principal:{' '}
            {settings.primaryIncomeDay == null
              ? 'sin definir'
              : `el día ${settings.primaryIncomeDay} de cada mes`}
            . Se sincroniza con tu perfil si hay una cuenta conectada. La foto se representa con
            iniciales y no se almacenan imágenes.
          </p>
        </Card>

        <CloudAccountCard variant="settings" />

        <div className="grid gap-4 lg:grid-cols-[1.06fr_1fr]">
          <Card padding="none" className="px-5 py-2">
            <div className="flex flex-col divide-y divide-border-subtle">
              <SettingRow
                title="Ubicación de los datos"
                description={
                  connected
                    ? 'IndexedDB en este dispositivo + copia en Supabase'
                    : 'Base local en este dispositivo · IndexedDB, sin cifrar'
                }
                action={
                  <Badge tone={connected ? 'positive' : 'neutral'}>
                    {connected ? 'Local + nube' : 'Local'}
                  </Badge>
                }
              />
              <SettingRow
                title="Apariencia"
                description={`Tema ${preference} · navegación ${settings.shellMode === 'header' ? 'superior' : 'lateral'}`}
                action={
                  <div className="flex flex-wrap justify-end gap-2">
                    <SelectPill
                      ariaLabel="Tema"
                      value={preference}
                      onChange={(value) => {
                        const next = value as 'light' | 'dark' | 'system';
                        setPreference(next);
                        void update({ theme: next });
                      }}
                      options={[
                        { value: 'system', label: 'Sistema' },
                        { value: 'light', label: 'Claro' },
                        { value: 'dark', label: 'Oscuro' },
                      ]}
                    />
                    <SelectPill
                      ariaLabel="Navegación de escritorio"
                      value={settings.shellMode}
                      onChange={(value) =>
                        void update({ shellMode: value as 'sidebar' | 'header' })
                      }
                      options={[
                        { value: 'sidebar', label: 'Sidebar' },
                        { value: 'header', label: 'Header' },
                      ]}
                    />
                  </div>
                }
              />
              <SettingRow
                title="Registro automático de pagos"
                description={
                  autoRegisterPaymentsEnabled(settings)
                    ? 'Los pagos periódicos y las cuotas se registran solos al llegar su fecha; las ocurrencias anteriores al alta no cuentan'
                    : 'Los pagos se registran a mano desde los avisos cuando llega su fecha'
                }
                action={
                  <Switch
                    checked={autoRegisterPaymentsEnabled(settings)}
                    onChange={(checked) => void update({ autoRegisterPayments: checked })}
                    label="Registro automático de pagos"
                    hideLabel
                  />
                }
              />
              <SettingRow
                title="Sincronización en la nube"
                description={
                  connected
                    ? `Conectada como ${cloud.user?.email ?? 'tu cuenta'}`
                    : 'Opcional · conecta una cuenta para continuar en otro dispositivo'
                }
                action={
                  <Badge tone={connected ? 'positive' : 'neutral'}>
                    {connected ? 'Activa' : 'Sin conectar'}
                  </Badge>
                }
              />
              {connected ? (
                <SettingRow
                  title="Sesión"
                  description="Cierra la sesión en este dispositivo. Los datos locales se conservan."
                  action={
                    <Button
                      variant="tertiary"
                      size="sm"
                      onClick={() => {
                        void cloud.signOut().then(() => {
                          toast({ title: 'Sesión cerrada', tone: 'success' });
                        });
                      }}
                    >
                      Cerrar sesión
                    </Button>
                  }
                />
              ) : null}
              <SettingRow
                title="Contraseña"
                description={
                  connected
                    ? 'La gestiona Supabase; Akari no guarda tu contraseña'
                    : 'Sin contraseña local · el cifrado de la base local sigue pendiente'
                }
                action={
                  <Badge tone={connected ? 'info' : 'warning'}>
                    {connected ? 'Supabase' : 'Pendiente'}
                  </Badge>
                }
              />
              <SettingRow
                title="Exportar copia"
                description="Archivo JSON legible con todos los datos, sin cifrar"
                action={
                  <Button variant="secondary" size="sm" onClick={exportData}>
                    Exportar
                  </Button>
                }
              />
              <SettingRow
                title="Importar copia"
                description={
                  connected
                    ? 'Desconecta la cuenta para importar: una copia local no debe sustituir la nube'
                    : 'Restaura una copia exportada desde este u otro navegador'
                }
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => fileRef.current?.click()}
                    loading={busy}
                    disabled={connected}
                  >
                    Importar
                  </Button>
                }
              />
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                className="sr-only"
                aria-label="Archivo de copia de seguridad"
                onChange={(event) => void importData(event.target.files?.[0] ?? null)}
              />
              <SettingRow
                title="Datos de ejemplo"
                description={
                  connected
                    ? 'Desconecta la cuenta para sustituir los datos locales por ejemplos'
                    : 'Sustituye los datos actuales por cuentas, movimientos y grupos de ejemplo'
                }
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setConfirm('demo')}
                    disabled={connected}
                  >
                    Cargar
                  </Button>
                }
              />
              <SettingRow
                title="Borrar base local"
                description={
                  connected
                    ? 'Desconecta la cuenta para borrar la base local sin afectar a la nube'
                    : 'Elimina los datos de este dispositivo. No se puede deshacer'
                }
                danger
                action={
                  <Button
                    variant="tertiary"
                    size="sm"
                    onClick={() => setConfirm('reset')}
                    disabled={connected}
                  >
                    Borrar
                  </Button>
                }
              />
            </div>
          </Card>

          <div className="flex flex-col gap-4">
            <Card padding="md" className="flex flex-col gap-1.5">
              <p className="text-ui-11 text-text-secondary">Estado del almacenamiento</p>
              <p
                className={
                  storage?.available
                    ? 'text-ui-24-bold text-text-primary'
                    : 'text-ui-24-bold text-status-danger-text'
                }
              >
                {storage?.available ? 'Disponible' : 'No disponible'}
              </p>
              <p className="text-ui-10 text-text-secondary">
                {formatBytes(storage?.usage ?? null)} de {formatBytes(storage?.quota ?? null)} ·{' '}
                {storage?.persisted === null || storage?.persisted === undefined
                  ? 'persistencia no confirmada'
                  : storage.persisted
                    ? 'persistencia concedida'
                    : 'persistencia no concedida'}
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-sunken">
                <div
                  className="h-full rounded-full bg-accent-default"
                  style={{ width: `${Math.max(4, usagePercent)}%` }}
                />
              </div>
              <p className="mt-2 text-ui-10 text-text-secondary">
                {storage?.message ?? 'Comprobando almacenamiento…'}
              </p>
            </Card>

            <Card padding="md" className="flex flex-col gap-1.5">
              <p className="text-ui-11 text-text-secondary">Copia de seguridad</p>
              <p className="text-ui-24-bold text-text-primary">Sin cifrar</p>
              <p className="text-ui-10 text-text-secondary">
                El archivo se puede leer con cualquier editor. Guárdalo en un lugar seguro o espera
                al cambio de cifrado.
              </p>
            </Card>

            <Card padding="md" className="flex flex-col gap-1.5">
              <SectionHeader title="Límites de esta fase" />
              <p className="text-ui-10 text-text-secondary">
                Sin cifrado de extremo a extremo ni app móvil. Los datos viven en IndexedDB y, si
                conectas una cuenta, se sincronizan con Supabase. Los grupos compartidos entre
                usuarios llegarán en un cambio posterior.
              </p>
              <Inline className="pt-1">
                <a
                  href={DOCS_URL}
                  className="text-ui-11-strong text-accent-strong underline-offset-4 hover:underline"
                  target="_blank"
                  rel="noreferrer"
                >
                  Leer desviaciones
                </a>
              </Inline>
            </Card>
          </div>
        </div>
      </Stack>

      <Modal
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={
          confirm === 'demo'
            ? 'Cargar datos de ejemplo'
            : confirm === 'import'
              ? 'Importar copia'
              : 'Borrar base local'
        }
        footer={
          <>
            <Button variant="tertiary" onClick={() => setConfirm(null)}>
              Cancelar
            </Button>
            <Button onClick={confirm === 'demo' ? loadDemo : reset} loading={busy}>
              {confirm === 'demo' ? 'Cargar ejemplos' : 'Borrar datos'}
            </Button>
          </>
        }
      >
        {confirm === 'demo'
          ? 'Los datos actuales se sustituirán por cuentas, movimientos y grupos de ejemplo.'
          : 'Se borrarán todas las cuentas, movimientos y grupos de este navegador. Exporta una copia antes si quieres conservarlos.'}
      </Modal>

      <Modal
        open={editingName}
        onClose={() => setEditingName(false)}
        title="Editar perfil"
        footer={
          <>
            <Button variant="tertiary" onClick={() => setEditingName(false)}>
              Cancelar
            </Button>
            <Button onClick={() => void saveProfile()} loading={busy}>
              Guardar
            </Button>
          </>
        }
      >
        <Stack gap={3}>
          <TextField
            label="Nombre"
            value={nameDraft}
            onChange={(event) => setNameDraft(event.target.value)}
            error={nameError}
            help="Se muestra en tu perfil y en el acceso de usuario. Máximo 40 caracteres."
            maxLength={40}
            data-autofocus
          />
          <SelectField
            label="Divisa principal"
            value={currencyDraft}
            onValueChange={setCurrencyDraft}
            options={currencyOptions}
            help="Se usará como divisa por defecto al crear nuevas cuentas."
          />
          <TextField
            label="Día del ingreso principal"
            type="number"
            min={1}
            max={31}
            value={incomeDayDraft}
            onChange={(event) => setIncomeDayDraft(event.target.value)}
            placeholder="Sin definir"
            help="Opcional. Entre 1 y 31; si el mes es más corto, se ajusta al último día."
          />
        </Stack>
      </Modal>
    </div>
  );
}
