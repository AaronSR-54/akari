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
const cloudState = vi.hoisted(() => ({
  demoMode: false,
  user: null as { email?: string } | null,
}));

const settings: Settings = vi.hoisted(() => ({
  id: 'app',
  theme: 'system',
  shellMode: 'sidebar',
  onboardingCompleted: true,
  demoLoaded: false,
  primaryCurrency: 'EUR',
  primaryIncomeDay: 25,
  displayName: 'Lucía',
  contactCode: '1234-5678',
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
    user: cloudState.user,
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
  cloudState.user = null;
});

describe('Ajustes', () => {
  it('muestra las secciones de perfil, apariencia, datos y almacenamiento', () => {
    render(<SettingsScreen />);

    expect(screen.getByRole('heading', { name: 'Ajustes', level: 1 })).toBeInTheDocument();
    const profile = document.querySelector('[data-profile="panel"]') as HTMLElement;
    expect(profile?.textContent).toContain('Lucía');
    expect(within(profile).getByText('Divisa principal')).toBeInTheDocument();
    expect(within(profile).getByText('EUR')).toBeInTheDocument();
    expect(within(profile).getByText('Ingreso principal')).toBeInTheDocument();
    expect(within(profile).getByText('Día 25 de cada mes')).toBeInTheDocument();
    expect(within(profile).getByText('Solo este dispositivo')).toBeInTheDocument();
    expect(within(profile).queryByText('Cuenta')).toBeNull();
    expect(within(profile).queryByText('Sincronización')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Apariencia', level: 2 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Pagos', level: 2 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Privacidad', level: 2 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Datos y copia', level: 2 })).toBeInTheDocument();
    expect(screen.getByText('Disponible')).toBeInTheDocument();
  });

  it('muestra solo el QR en la tarjeta y abre su detalle al pulsarlo', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    render(<SettingsScreen />);

    const profile = document.querySelector('[data-profile="panel"]') as HTMLElement;
    expect(within(profile).queryByText('1234-5678')).toBeNull();
    const preview = within(profile).getByRole('button', {
      name: 'Ver detalle del QR de contacto de Lucía',
    });
    expect(preview).toHaveAttribute('data-contact-qr', 'preview');

    await user.click(preview);

    const dialog = screen.getByRole('dialog', { name: 'Tu invitación' });
    expect(
      within(dialog).getByRole('img', { name: 'QR de invitación de Lucía' }),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('1234-5678')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Copiar código' }));

    expect(writeText).toHaveBeenCalledWith('1234-5678');
  });

  it('ordena los apartados por preferencias, personas, privacidad, almacenamiento, datos e instalación', () => {
    render(<SettingsScreen />);

    const sections = document.querySelector('[data-settings-sections]') as HTMLElement;
    const headings = within(sections)
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent?.trim());
    expect(headings).toEqual([
      'Apariencia',
      'Pagos',
      'Contactos',
      'Privacidad',
      'Almacenamiento',
      'Datos y copia',
      'Aplicación',
    ]);
  });

  it('separa el perfil fijo y los apartados en la columna derecha con scroll propio', () => {
    render(<SettingsScreen />);

    const layout = document.querySelector('[data-settings-layout]') as HTMLElement;
    const profile = document.querySelector('[data-profile="panel"]') as HTMLElement;
    const sections = document.querySelector('[data-settings-sections]') as HTMLElement;
    expect(layout.className).toContain('lg:flex');
    expect(profile).toBeInTheDocument();
    expect(sections).toBeInTheDocument();
    expect(sections.contains(profile)).toBe(false);
    expect(sections.className).toContain('flex-col');
    expect(sections.parentElement?.className).toContain('lg:overflow-y-auto');
    expect(within(sections).getByText('Apariencia')).toBeInTheDocument();
    expect(within(sections).getByText('Datos y copia')).toBeInTheDocument();
    expect(within(sections).getByText('Aplicación')).toBeInTheDocument();
  });

  it('muestra el correo junto a la divisa cuando hay cuenta conectada', () => {
    cloudState.user = { email: 'ana@ejemplo.com' };
    render(<SettingsScreen />);

    const profile = document.querySelector('[data-profile="panel"]') as HTMLElement;
    expect(within(profile).getByText('Divisa principal')).toBeInTheDocument();
    expect(within(profile).getByText('Ingreso principal')).toBeInTheDocument();
    expect(within(profile).getByText('Correo')).toBeInTheDocument();
    expect(within(profile).getByText('ana@ejemplo.com')).toBeInTheDocument();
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
