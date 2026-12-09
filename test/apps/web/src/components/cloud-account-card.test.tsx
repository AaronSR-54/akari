import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ setDemoMode: vi.fn() }));

vi.mock('@web/components/cloud-provider', () => ({
  useCloud: () => ({
    enabled: false,
    demoMode: true,
    status: 'disabled',
    user: null,
    lastSyncedAt: null,
    pendingChanges: 0,
    error: null,
    syncNow: vi.fn(),
    signOut: vi.fn(),
  }),
}));

vi.mock('@web/hooks/screens/use-demo-mode', () => ({
  useDemoMode: () => ({ selectable: true, setEnabled: state.setDemoMode }),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast: vi.fn() }) };
});

import { CloudAccountCard } from '@web/components/account-panel';

describe('CloudAccountCard en modo demo', () => {
  it('muestra el estado de demo y permite salir', async () => {
    const user = userEvent.setup();
    render(<CloudAccountCard />);

    expect(screen.getByText('Modo demo')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Salir del modo demo' }));

    expect(state.setDemoMode).toHaveBeenCalledWith(false);
  });
});
