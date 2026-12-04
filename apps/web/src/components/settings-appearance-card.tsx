'use client';

import { Card, SectionHeader, SegmentedControl, type ThemePreference } from '@akari/ui';

/** Tarjeta de apariencia: tema y variante de navegación de escritorio. */
export function SettingsAppearanceCard({
  theme,
  shellMode,
  onThemeChange,
  onShellChange,
}: {
  theme: ThemePreference;
  shellMode: 'sidebar' | 'header';
  onThemeChange: (value: ThemePreference) => void;
  onShellChange: (value: 'sidebar' | 'header') => void;
}) {
  return (
    <Card padding="md" className="flex flex-col gap-4">
      <SectionHeader title="Apariencia" />
      <div className="flex flex-col gap-2">
        <div>
          <p className="text-ui-12-strong text-text-primary">Tema</p>
          <p className="text-ui-10 text-text-secondary">
            Sigue al sistema o fija el modo claro u oscuro para toda la app.
          </p>
        </div>
        <SegmentedControl
          ariaLabel="Tema"
          value={theme}
          onChange={onThemeChange}
          options={[
            { value: 'system', label: 'Sistema' },
            { value: 'light', label: 'Claro' },
            { value: 'dark', label: 'Oscuro' },
          ]}
          size="sm"
        />
      </div>
      <div className="flex flex-col gap-2">
        <div>
          <p className="text-ui-12-strong text-text-primary">Navegación de escritorio</p>
          <p className="text-ui-10 text-text-secondary">
            Elige entre la barra lateral o la cabecera superior. En móvil no cambia.
          </p>
        </div>
        <SegmentedControl
          ariaLabel="Navegación de escritorio"
          value={shellMode}
          onChange={onShellChange}
          options={[
            { value: 'sidebar', label: 'Sidebar' },
            { value: 'header', label: 'Header' },
          ]}
          size="sm"
        />
      </div>
    </Card>
  );
}
