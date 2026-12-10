'use client';

import { useState } from 'react';
import { Badge, Button, Card, SectionHeader } from '@akari/ui';
import type { InstallPrompt } from '../hooks/use-install-prompt';

const copy: Record<InstallPrompt['state'], string> = {
  prompt:
    'Añade akari a la pantalla de inicio para abrirla como aplicación, sin la barra del navegador.',
  ios: 'En iPhone o iPad, abre Compartir en Safari y elige «Añadir a inicio» para instalar akari.',
  installed: 'akari ya está instalada en este dispositivo y se abre como aplicación.',
  native: 'Estás usando la app nativa de akari en este dispositivo.',
  unsupported:
    'Este navegador no ofrece la instalación directa. Abre su menú y elige «Instalar aplicación» o «Añadir a inicio».',
};

/** Tarjeta de Ajustes con el estado real de instalación de la PWA. */
export function SettingsInstallCard({ install }: { install: InstallPrompt }) {
  const [installing, setInstalling] = useState(false);
  const { state } = install;

  const handleInstall = async () => {
    setInstalling(true);
    try {
      await install.promptInstall();
    } finally {
      setInstalling(false);
    }
  };

  return (
    <Card padding="md" className="flex flex-col gap-3">
      <SectionHeader
        title="Aplicación"
        action={
          state === 'installed' ? (
            <Badge tone="positive">Instalada</Badge>
          ) : state === 'native' ? (
            <Badge tone="info">App nativa</Badge>
          ) : undefined
        }
      />
      <p className="text-ui-12 text-text-secondary" role="status">
        {copy[state]}
      </p>
      {state === 'prompt' ? (
        <div>
          <Button onClick={() => void handleInstall()} loading={installing}>
            Instalar app
          </Button>
        </div>
      ) : null}
    </Card>
  );
}
