'use client';

import { Card, SelectPill, SectionHeader, type ThemePreference } from '@akari/ui';

/** Tarjeta de apariencia: el tema se elige con un selector compacto. */
export function SettingsAppearanceCard({
  theme,
  onThemeChange,
}: {
  theme: ThemePreference;
  onThemeChange: (value: ThemePreference) => void;
}) {
  return (
    <Card padding="md" className="flex flex-col gap-4">
      <SectionHeader title="Apariencia" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-ui-12-strong text-text-primary">Tema</p>
          <p className="text-ui-10 text-text-secondary">
            Sigue al sistema o fija el modo claro u oscuro para toda la app.
          </p>
        </div>
        <SelectPill
          ariaLabel="Tema"
          value={theme}
          onChange={(value) => onThemeChange(value as ThemePreference)}
          options={[
            { value: 'system', label: 'Sistema' },
            { value: 'light', label: 'Claro' },
            { value: 'dark', label: 'Oscuro' },
          ]}
        />
      </div>
    </Card>
  );
}
