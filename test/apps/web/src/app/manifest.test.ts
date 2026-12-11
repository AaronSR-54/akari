import { describe, expect, it } from 'vitest';
import { semanticColors } from '@akari/tokens';
import manifest from '../../../../../apps/web/app/manifest';

describe('manifest de la PWA', () => {
  const result = manifest();
  const icons = result.icons ?? [];

  it('declara nombre, idioma, arranque y modo standalone', () => {
    expect(result.name).toBe('akari · finanzas tranquilas');
    expect(result.short_name).toBe('akari');
    expect(result.lang).toBe('es');
    expect(result.start_url).toBe('/');
    expect(result.scope).toBe('/');
    expect(result.display).toBe('standalone');
    expect(result.id).toBe('/');
  });

  it('usa los colores de lienzo de los tokens', () => {
    const canvas = semanticColors['surface/canvas']!.light;
    expect(result.background_color).toBe(canvas);
    expect(result.theme_color).toBe(canvas);
  });

  it('declara los iconos de 192, 512 y maskable', () => {
    expect(icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          src: '/icons/icon-192.png',
          sizes: '192x192',
          type: 'image/png',
          purpose: 'any',
        }),
        expect.objectContaining({
          src: '/icons/icon-512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any',
        }),
        expect.objectContaining({
          src: '/icons/icon-maskable-512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable',
        }),
      ]),
    );
  });
});
