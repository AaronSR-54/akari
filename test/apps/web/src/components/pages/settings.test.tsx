import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Settings } from '@akari/domain';

const replace = vi.hoisted(() => vi.fn());
const updateSettings = vi.hoisted(() => vi.fn());
const setPreference = vi.hoisted(() => vi.fn());
const exportBackupJson = vi.hoisted(() => vi.fn());
const loadDemo = vi.hoisted(() => vi.fn());
const resetDatabase = vi.hoisted(() => vi.fn());
const readBackupFile = vi.hoisted(() => vi.fn());
const importEncrypted = vi.hoisted(() => vi.fn());
const importLegacy = vi.hoisted(() => vi.fn());
const downloadTextFile = vi.hoisted(() => vi.fn());
const setDemoMode = vi.hoisted(() => vi.fn());
const cloudState = vi.hoisted(() => ({ demoMode: false }));

const settings: Settings = vi.hoisted(() => ({
  id: 'app',
  theme: 'system',
  shellMode: 'sidebar',
  onboardingCompleted: true,
  demoLoaded: false,
  primaryCurrency: 'EUR',
  primaryIncomeDay: 25,
  displayName: 'Lucía',
  autoRegisterPayments: false,
}));

const storage = vi.hoisted(() => ({
  available: true,
  usage: 1024,
  quota: 2048,
  persisted: true,
  message: 'Almacenamiento disponible',
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
}));

vi.mock('@web/components/providers', () => ({
  useData: () => ({
    repositories: { settings: { update: updateSettings } },
    ready: true,
    error: null,
  }),
}));

vi.mock('@web/hooks', () => ({
  useSettings: () => settings,
}));

vi.mock('@web/components/cloud-provider', () => ({
  useCloud: () => ({
    enabled: false,
    demoMode: cloudState.demoMode,
    status: 'disabled',
    user: null,
    lastSyncedAt: null,
    pendingChanges: 0,
    error: null,
    hasLocalData: false,
    hasUnlinkedLocalData: false,
    temporarySession: null,
    sessionReady: true,
    hasUser: false,
    startTemporarySession: vi.fn(),
    signUp: vi.fn(),
    signIn: vi.fn(),
    signInWithGoogle: vi.fn(),
    signOut: vi.fn(),
    syncNow: vi.fn(),
  }),
}));

vi.mock('@web/hooks/screens/use-settings-storage', () => ({
  useSettingsStorage: () => ({
    storage,
    busy: false,
    setBusy: vi.fn(),
    exportBackupJson,
    readBackupFile,
    importEncrypted,
    importLegacy,
    loadDemo,
    reset: resetDatabase,
    refresh: vi.fn(),
  }),
}));

vi.mock('@web/hooks/screens/use-demo-mode', () => ({
  useDemoMode: () => ({ selectable: true, setEnabled: setDemoMode }),
}));

vi.mock('@web/lib/download', () => ({ downloadTextFile }));

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return {
    ...actual,
    useToast: () => ({ toast: vi.fn() }),
    useTheme: () => ({ preference: 'system', setPreference }),
  };
});

import { SettingsScreen } from '@web/components/pages/settings';

beforeEach(() => {
  updateSettings.mockReset();
  updateSettings.mockResolvedValue(settings);
  replace.mockReset();
  exportBackupJson.mockReset();
  exportBackupJson.mockResolvedValue('{}');
  readBackupFile.mockReset();
  importEncrypted.mockReset();
  importLegacy.mockReset();
  loadDemo.mockReset();
  loadDemo.mockResolvedValue(undefined);
  resetDatabase.mockReset();
  resetDatabase.mockResolvedValue(undefined);
  setPreference.mockReset();
  downloadTextFile.mockReset();
  setDemoMode.mockReset();
  cloudState.demoMode = false;
});

describe('Ajustes', () => {
  it('muestra las secciones de perfil, apariencia, datos y almacenamiento', () => {
    render(<SettingsScreen />);

    expect(screen.getByRole('heading', { name: 'Ajustes', level: 1 })).toBeInTheDocument();
    const profile = document.querySelector('[data-profile="panel"]') as HTMLElement;
    expect(profile?.textContent).toContain('Lucía');
    expect(profile?.textContent).toContain('día 25');
    expect(within(profile).getByText('Solo este dispositivo')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Apariencia', level: 2 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Pagos', level: 2 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Privacidad', level: 2 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Datos y copia', level: 2 })).toBeInTheDocument();
    expect(screen.getByText('Disponible')).toBeInTheDocument();
  });

  it('edita el perfil con los valores actuales', async () => {
    const user = userEvent.setup();
    render(<SettingsScreen />);

    const profile = document.querySelector('[data-profile="panel"]') as HTMLElement;
    await user.click(within(profile).getByRole('button', { name: 'Editar' }));

    const dialog = screen.getByRole('dialog');
    const name = within(dialog).getByLabelText('Nombre');
    expect(name).toHaveValue('Lucía');
    await user.clear(name);
    await user.type(name, 'Ana');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));

    await waitFor(() =>
      expect(updateSettings).toHaveBeenCalledWith({
        displayName: 'Ana',
        primaryCurrency: 'EUR',
        primaryIncomeDay: 25,
      }),
    );
  });

  it('exporta la copia y cambia el tema', async () => {
    const user = userEvent.setup();
    render(<SettingsScreen />);

    await user.click(screen.getByRole('button', { name: 'Exportar copia' }));
    const exportDialog = screen.getByRole('dialog');
    await user.type(within(exportDialog).getByLabelText(/Contraseña de la copia/), 'contraseña-larga');
    await user.click(within(exportDialog).getByRole('button', { name: 'Exportar' }));
    await waitFor(() => expect(exportBackupJson).toHaveBeenCalledWith('contraseña-larga'));
    expect(downloadTextFile).toHaveBeenCalledWith('{}', expect.stringContaining('akari-copia-'));

    const theme = screen.getByRole('combobox', { name: 'Tema' });
    await user.click(theme);
    await user.click(screen.getByRole('option', { name: 'Oscuro' }));
    expect(setPreference).toHaveBeenCalledWith('dark');
    await waitFor(() => expect(updateSettings).toHaveBeenCalledWith({ theme: 'dark' }));
  });

  it('activa el modo demo desde datos y copia', async () => {
    const user = userEvent.setup();
    render(<SettingsScreen />);

    await user.click(screen.getByRole('button', { name: 'Activar modo demo' }));

    expect(setDemoMode).toHaveBeenCalledWith(true);
  });

  it('sale del modo demo desde el aviso y la fila de datos', async () => {
    const user = userEvent.setup();
    cloudState.demoMode = true;
    render(<SettingsScreen />);

    const exits = screen.getAllByRole('button', { name: 'Salir del modo demo' });
    expect(exits.length).toBeGreaterThan(0);
    await user.click(exits[0]!);

    expect(setDemoMode).toHaveBeenCalledWith(false);
  });

  it('cierra la sesión demo desde la caja de identidad', async () => {
    const user = userEvent.setup();
    cloudState.demoMode = true;
    render(<SettingsScreen />);

    const profile = document.querySelector('[data-profile="panel"]') as HTMLElement;
    await user.click(within(profile).getByRole('button', { name: 'Cerrar sesión' }));

    expect(setDemoMode).toHaveBeenCalledWith(false);
  });

  it('confirma la carga de datos de ejemplo', async () => {
    const user = userEvent.setup();
    render(<SettingsScreen />);

    await user.click(screen.getByRole('button', { name: 'Cargar' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Cargar datos de ejemplo')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Cargar ejemplos' }));

    await waitFor(() => expect(loadDemo).toHaveBeenCalledTimes(1));
    expect(replace).toHaveBeenCalledWith('/');
  });
});
