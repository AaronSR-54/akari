import { DEMO_PROFILE_NAME, defaultCategories, toStorageError } from '@akari/domain';
import type { AkariDB } from './db.js';
import { isDemoEntityId } from './demo.js';
import { createRepositories } from './repositories.js';
import { DEMO_SEED_VERSION, seedDemoData } from './seed.js';
import { syncKey } from './sync/state.js';
import { SYNC_TABLES } from './sync/types.js';

export async function loadDemoDatabase(db: AkariDB, today = new Date()): Promise<void> {
  // Todo en una transacción: si la demo se refresca con la app abierta, las
  // vistas no llegan a ver la configuración por defecto (sin onboarding) y
  // no rebotan a la pantalla de bienvenida.
  const owner = await db.syncMeta.get('ownerId');
  await db.transaction('rw', db.tables, async () => {
    for (const name of db.tables.map((table) => table.name)) {
      await db.table(name).clear();
    }
    // La demo sustituye los datos, no la cuenta vinculada al dispositivo.
    if (owner) await db.syncMeta.put(owner);
    const repositories = createRepositories(db);
    await seedDemoData(repositories, today);
    await repositories.settings.update({
      onboardingCompleted: true,
      demoLoaded: true,
      demoSeedVersion: DEMO_SEED_VERSION,
      displayName: DEMO_PROFILE_NAME,
      theme: 'system',
      shellMode: 'sidebar',
    });
  });
}

export async function resetDatabase(db: AkariDB): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const name of db.tables.map((table) => table.name)) {
      await db.table(name).clear();
    }
    // El catálogo de categorías es contenido de fábrica, no dato del usuario.
    await db.categories.bulkPut(defaultCategories);
  });
}

/**
 * Descarta el contenido del seed de ejemplo sin tocar los datos propios.
 * Se usa al vincular una cuenta en la nube: la demo es un espacio de prueba
 * del dispositivo y no debe formar parte de la cuenta.
 */
export async function discardDemoData(db: AkariDB): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    const removedKeys: string[] = [];

    for (const table of SYNC_TABLES) {
      const entities = (await db.table(table).toArray()) as Array<{ id: string }>;
      const demoIds = entities.filter((entity) => isDemoEntityId(entity.id)).map((entity) => entity.id);
      if (demoIds.length === 0) continue;
      await db.table(table).bulkDelete(demoIds);
      for (const id of demoIds) removedKeys.push(syncKey(table, id));
    }

    if (removedKeys.length > 0) await db.syncState.bulkDelete(removedKeys);

    const settings = await db.settings.get('app');
    if (settings) {
      await db.settings.put({ ...settings, demoLoaded: false, demoSeedVersion: undefined });
    }
  });
}

export type StorageStatus = {
  available: boolean;
  usage: number | null;
  quota: number | null;
  persisted: boolean | null;
  message: string;
};

export async function getStorageStatus(): Promise<StorageStatus> {
  if (typeof indexedDB === 'undefined') {
    return {
      available: false,
      usage: null,
      quota: null,
      persisted: null,
      message:
        'Este navegador no permite almacenamiento local. Los cambios no se pueden guardar en este dispositivo.',
    };
  }

  try {
    const estimate = await navigator.storage?.estimate?.();
    const persisted = (await navigator.storage?.persisted?.()) ?? null;
    return {
      available: true,
      usage: estimate?.usage ?? null,
      quota: estimate?.quota ?? null,
      persisted,
      message: 'Los datos se guardan en este navegador. El cifrado y la sincronización llegan en una fase posterior.',
    };
  } catch (error) {
    const storageError = toStorageError(error);
    return {
      available: false,
      usage: null,
      quota: null,
      persisted: null,
      message: storageError.message,
    };
  }
}

export function storageErrorMessage(error: unknown): string {
  return toStorageError(error).message;
}
