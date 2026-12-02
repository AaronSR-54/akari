'use client';

import { useEffect, useState } from 'react';

/**
 * `true` cuando el viewport cumple la media query. Arranca en `false` para que
 * el primer render coincida con el servidor y se actualiza al montar.
 */
export function useMinWidth(query: string) {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [query]);

  return matches;
}
