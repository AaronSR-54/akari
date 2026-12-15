'use client';

import { useEffect } from 'react';

/**
 * Mantiene `document.title` sincronizado con el título de la ruta incluso si
 * Next vuelve a aplicar su metadato después del commit.
 */
export function useDocumentTitle(expected: string) {
  useEffect(() => {
    const apply = () => {
      if (document.title !== expected) document.title = expected;
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [expected]);
}
