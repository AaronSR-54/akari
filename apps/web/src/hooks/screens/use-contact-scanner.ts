'use client';

import { useEffect, useRef, useState } from 'react';

export function useContactScanner({ onScanned }: { onScanned: (text: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const element = videoRef.current;
    if (!element) return;
    let cancelled = false;
    let handled = false;
    let controls: { stop: () => void } | null = null;

    void (async () => {
      try {
        const { BrowserQRCodeReader } = await import('@zxing/browser');
        const reader = new BrowserQRCodeReader();
        controls = await reader.decodeFromVideoDevice(undefined, element, (result) => {
          if (!result || handled || cancelled) return;
          handled = true;
          controls?.stop();
          onScanned(result.getText());
        });
        if (cancelled || handled) controls.stop();
      } catch {
        if (!cancelled) {
          setError('No se pudo abrir la cámara. Revisa los permisos del navegador.');
        }
      }
    })();

    return () => {
      cancelled = true;
      controls?.stop();
    };
  }, [onScanned]);

  return { videoRef, error };
}
