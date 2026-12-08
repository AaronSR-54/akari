import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { REPO_ROOT, UI_SRC, WEB_SRC } from '@test/helpers/paths';

const root = REPO_ROOT;

// Escala de 4 px que comparten Figma, los tokens y el preset de Tailwind.
const SPACING = new Set([
  '0', '0.5', '1', '1.5', '2', '2.5', '3', '3.5', '4', '4.5', '5', '5.5', '6', '6.5', '7',
  '7.5', '8', '9', '10', '11', '12', '13', '14', '15', '16', '18', '20', '22', '24', '28',
  '32', '36', '40', '44', '48', '52', '56', '60', '64', '72', '80', '96',
]);

const SPACING_UTILITY = /(?:^|[\s"'`])(?:-)?(gap|space-x|space-y|p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr)-([0-9]+(?:\.[0-9]+)?)(?=[\s"'`]|$)/g;
const ARBITRARY_SPACING = /(?:^|[\s"'`])(?:-)?(gap|space-x|space-y|p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr)-\[/g;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) return files(full);
    if (!full.endsWith('.tsx') || full.endsWith('.test.tsx')) return [];
    // El logo usa geometría vectorial propia del archivo de diseño.
    if (full.endsWith('logo.tsx')) return [];
    return [full];
  });
}

describe('sistema de espaciado', () => {
  it('las pantallas y componentes solo usan pasos de la escala de diseño', () => {
    const offenders: string[] = [];
    for (const file of [...files(WEB_SRC), ...files(UI_SRC)]) {
      const source = readFileSync(file, 'utf8');
      for (const match of source.matchAll(SPACING_UTILITY)) {
        const step = match[2]!;
        if (!SPACING.has(step)) {
          offenders.push(`${path.relative(root, file)}: ${match[1]}-${step}`);
        }
      }
      for (const match of source.matchAll(ARBITRARY_SPACING)) {
        offenders.push(`${path.relative(root, file)}: ${match[1]}-[...]`);
      }
    }
    expect(offenders).toEqual([]);
  });
});


describe('columnas de detalle', () => {
  it('comparte la proporción de Pagos entre las pantallas con panel lateral', () => {
    const detail = readFileSync(path.join(UI_SRC, 'layout.tsx'), 'utf8');
    expect(detail).toContain('lg:grid-cols-[minmax(0,7fr)_minmax(0,13fr)]');

    const payments = readFileSync(path.join(WEB_SRC, 'components/pages/payments.tsx'), 'utf8');
    expect(payments).toContain('<DetailColumns');

    const movements = readFileSync(path.join(WEB_SRC, 'components/pages/movements.tsx'), 'utf8');
    expect(movements).toContain('lg:grid-cols-[minmax(0,7fr)_minmax(0,13fr)]');
    expect(movements).not.toContain('xl:grid-cols-[');

    const account = readFileSync(
      path.join(WEB_SRC, 'components/pages/account-detail.tsx'),
      'utf8',
    );
    expect(account).toContain('lg:grid-cols-[minmax(0,7fr)_minmax(0,13fr)]');
  });
});

describe('pantalla de carga', () => {
  it('usa un único tamaño de logo en todas las variantes', () => {
    const css = readFileSync(path.join(root, 'apps/web/app/globals.css'), 'utf8');
    const declarations = [...css.matchAll(/--akari-loader-size:\s*([^;]+);/g)];
    expect(declarations).toHaveLength(1);
    expect(declarations[0]?.[1]).toContain('clamp(64px, 10vw, 104px)');

    const fullscreen = css.slice(
      css.indexOf('.akari-loading--fullscreen'),
      css.indexOf('.akari-loading--leaving'),
    );
    expect(fullscreen).not.toContain('--akari-loader-size');
  });
});
