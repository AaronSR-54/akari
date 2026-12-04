import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..',
);
export const WEB_SRC = path.join(REPO_ROOT, 'apps/web/src');
export const WEB_APP = path.join(REPO_ROOT, 'apps/web');
export const DOMAIN_SRC = path.join(REPO_ROOT, 'packages/domain/src');
export const DATA_SRC = path.join(REPO_ROOT, 'packages/data/src');
export const UI_SRC = path.join(REPO_ROOT, 'packages/ui/src');
export const TOKENS_SRC = path.join(REPO_ROOT, 'packages/tokens/src');
export const SCRIPTS_DIR = path.join(REPO_ROOT, 'scripts');
