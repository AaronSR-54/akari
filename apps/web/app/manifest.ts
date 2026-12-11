import type { MetadataRoute } from 'next';
import { semanticColors } from '@akari/tokens';

const canvas = semanticColors['surface/canvas']!.light;

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'akari · finanzas tranquilas',
    short_name: 'akari',
    description:
      'akari organiza cuentas, movimientos y gastos compartidos con una experiencia local-first.',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    lang: 'es',
    dir: 'ltr',
    background_color: canvas,
    theme_color: canvas,
    categories: ['finance'],
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
