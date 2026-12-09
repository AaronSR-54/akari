import { existsSync, lstatSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { execGit } from './workflow.mjs';

function hasEntry(path) {
  try {
    lstatSync(path);
    return true;
  } catch {
    return false;
  }
}

/**
 * Enlaza `apps/web/.env.local` desde el checkout principal para que cualquier
 * worktree tenga la nube configurada sin copiar secretos ni duplicar el archivo.
 */
export function linkWorktreeEnv({ mainRoot, worktree }) {
  const source = join(mainRoot, 'apps', 'web', '.env.local');
  const targetDir = join(worktree, 'apps', 'web');
  const target = join(targetDir, '.env.local');
  if (!existsSync(source) || !existsSync(targetDir) || hasEntry(target)) return false;
  try {
    symlinkSync(source, target, 'file');
    return true;
  } catch {
    // Sin enlace, el worktree puede usar su propio .env.local.
    return false;
  }
}

/** Devuelve la raíz del worktree principal a partir de cualquier worktree. */
export function resolveMainWorktree(cwd) {
  try {
    const output = execGit(['worktree', 'list', '--porcelain'], { cwd }).stdout;
    const first = output.split('\n').find((line) => line.startsWith('worktree '));
    return first ? first.slice('worktree '.length).trim() : cwd;
  } catch {
    return cwd;
  }
}
