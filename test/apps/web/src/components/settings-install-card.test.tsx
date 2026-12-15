import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SettingsInstallCard } from '@web/components/settings-install-card';
import type { InstallPrompt } from '@web/hooks/screens/use-install-prompt';

function fakeInstall(overrides: Partial<InstallPrompt> = {}): InstallPrompt {
  return {
    canPrompt: false,
    isStandalone: false,
    isNative: false,
    platform: 'desktop',
    state: 'unsupported',
    promptInstall: vi.fn().mockResolvedValue('accepted'),
    ...overrides,
  };
}

describe('SettingsInstallCard', () => {
  it('ofrece instalar cuando hay prompt y ejecuta la acción', async () => {
    const install = fakeInstall({ state: 'prompt', canPrompt: true });
    render(<SettingsInstallCard install={install} />);

    const button = screen.getByRole('button', { name: 'Instalar app' });
    await userEvent.click(button);

    expect(install.promptInstall).toHaveBeenCalledTimes(1);
  });

  it('explica el flujo de iOS sin botón', () => {
    render(<SettingsInstallCard install={fakeInstall({ state: 'ios', platform: 'ios' })} />);

    expect(screen.getByText(/Compartir en Safari/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Instalar app' })).not.toBeInTheDocument();
  });

  it('indica que ya está instalada', () => {
    render(
      <SettingsInstallCard
        install={fakeInstall({ state: 'installed', isStandalone: true })}
      />,
    );

    expect(screen.getByText('Instalada')).toBeInTheDocument();
    expect(screen.getByText(/ya está instalada/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Instalar app' })).not.toBeInTheDocument();
  });

  it('indica que se usa como app nativa', () => {
    render(<SettingsInstallCard install={fakeInstall({ state: 'native', isNative: true })} />);

    expect(screen.getByText('App nativa')).toBeInTheDocument();
    expect(screen.getByText(/app nativa de akari/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Instalar app' })).not.toBeInTheDocument();
  });

  it('explica el menú del navegador cuando no hay instalación directa', () => {
    render(<SettingsInstallCard install={fakeInstall()} />);

    expect(screen.getByText(/menú del navegador|Abre su menú/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Instalar app' })).not.toBeInTheDocument();
  });
});
