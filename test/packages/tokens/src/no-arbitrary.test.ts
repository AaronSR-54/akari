import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../../..');

const SCAN_DIRS = [
  path.join(repo, 'packages/ui/src'),
  path.join(repo, 'apps/web/src'),
];

/**
 * Excepciones permitidas. Cada entrada debe llevar un motivo.
 * - Marca externa: colores oficiales de un logotipo de terceros.
 * - Técnica de render: máscaras o ajustes ópticos que no son medidas de diseño.
 */
const ALLOWLIST: Array<{ file: string; match: string; reason: string }> = [
  { file: 'apps/web/src/components/cloud-auth-form.tsx', match: '#FFC107', reason: 'marca externa de Google' },
  { file: 'apps/web/src/components/cloud-auth-form.tsx', match: '#FF3D00', reason: 'marca externa de Google' },
  { file: 'apps/web/src/components/cloud-auth-form.tsx', match: '#4CAF50', reason: 'marca externa de Google' },
  { file: 'apps/web/src/components/cloud-auth-form.tsx', match: '#1976D2', reason: 'marca externa de Google' },
  { file: 'packages/ui/src/logo.tsx', match: 'translate-y-[1px]', reason: 'ajuste óptico de línea base' },
  { file: 'packages/ui/src/data-display.tsx', match: 'rounded-[1px]', reason: 'ajuste óptico de la punta del tooltip' },
  { file: 'apps/web/src/components/pages/movements.tsx', match: 'mt-[23px]', reason: 'ajuste óptico de alineación del listado' },
  { file: 'apps/web/src/components/pages/movements.tsx', match: 'mt-[31px]', reason: 'ajuste óptico de alineación del listado' },
  { file: 'apps/web/src/components/pages/movements.tsx', match: 'mt-[41px]', reason: 'ajuste óptico de alineación del listado' },
  { file: 'apps/web/src/hooks/layout/use-near-viewport.ts', match: "'600px'", reason: 'margen técnico de la ventana de montaje, no una medida de diseño' },
];

const ARBITRARY_DIMENSION = /(?:^|[\s'"`])-?[a-z][a-z0-9:-]*?-\[[0-9.]+(?:px|rem|em)\]/g;
const ARBITRARY_COLOR = /#[0-9a-fA-F]{3,8}\b/g;
const COLOR_FUNCTION = /\b(?:rgb|rgba|hsl|hsla)\(/g;
const LITERAL_PX_STRING = /['"`][0-9.]+px['"`]/g;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) return walk(full);
    return /\.(ts|tsx)$/.test(entry) && !/\.(test|spec)\./.test(entry) ? [full] : [];
  });
}

function allowed(relative: string, match: string): boolean {
  return ALLOWLIST.some((entry) => entry.file === relative && match.includes(entry.match));
}

describe('tokens: sin valores arbitrarios', () => {
  it('no hay dimensiones, colores ni px literales fuera de la allowlist', () => {
    const violations: string[] = [];

    for (const file of SCAN_DIRS.flatMap(walk)) {
      const relative = path.relative(repo, file);
      const source = readFileSync(file, 'utf8');
      const checks: Array<[RegExp, string]> = [
        [ARBITRARY_DIMENSION, 'dimensión arbitraria'],
        [ARBITRARY_COLOR, 'color hexadecimal'],
        [COLOR_FUNCTION, 'color rgb/hsl literal'],
        [LITERAL_PX_STRING, 'px literal inline'],
      ];
      for (const [pattern, label] of checks) {
        for (const match of source.matchAll(pattern)) {
          const value = match[0].trim();
          if (allowed(relative, value)) continue;
          violations.push(`${relative}: ${label} «${value}»`);
        }
      }
    }

    expect(
      violations,
      `Añade un token en packages/tokens o justifica la excepción en ALLOWLIST (${path.relative(repo, fileURLToPath(import.meta.url))}):\n${violations.join('\n')}`
    ).toEqual([]);
  });
});
