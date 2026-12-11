import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider, resolveTheme, useTheme } from '@ui/theme.js';
import { THEME_STORAGE_KEY, themeScript } from '@ui/theme-script.js';

type Bridge = { setTheme?: (preference: string) => void };

function nativeWindow() {
  return window as Window & { AkariNative?: Bridge };
}

afterEach(() => {
  delete nativeWindow().AkariNative;
});

function ThemeSwitch() {
  const { setPreference } = useTheme();
  return <button onClick={() => setPreference('dark')}>Oscuro</button>;
}

describe('theme', () => {
  it('resuelve claro, oscuro y sistema', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
  });

  it('el script aplica el tema antes del primer pintado', () => {
    const script = themeScript();
    expect(script).toContain(THEME_STORAGE_KEY);
    expect(script).toContain('prefers-color-scheme: dark');
    expect(script).toContain('dataset.theme');
  });

  it('el script comparte la preferencia con el contenedor nativo', () => {
    expect(themeScript()).toContain('AkariNative');
  });

  it('respeta la preferencia guardada y la aplica al documento', async () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    render(
      <ThemeProvider>
        <p>Tema</p>
      </ThemeProvider>,
    );
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('dark'));
    expect(screen.getByText('Tema')).toBeInTheDocument();
  });

  it('sincroniza el tema con la app nativa al arrancar y al cambiarlo', async () => {
    const setTheme = vi.fn();
    nativeWindow().AkariNative = { setTheme };
    localStorage.setItem(THEME_STORAGE_KEY, 'system');
    render(
      <ThemeProvider>
        <ThemeSwitch />
      </ThemeProvider>,
    );

    await waitFor(() => expect(setTheme).toHaveBeenCalledWith('system'));
    fireEvent.click(screen.getByText('Oscuro'));
    expect(setTheme).toHaveBeenLastCalledWith('dark');
  });

  it('sin preferencia guardada sigue al sistema', async () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: (query: string) => ({
        matches: query.includes('dark'),
        media: query,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }),
    });
    render(
      <ThemeProvider>
        <p>Tema</p>
      </ThemeProvider>,
    );
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('dark'));
  });
});
