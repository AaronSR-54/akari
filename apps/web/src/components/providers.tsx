'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { ThemeProvider, ToastProvider } from '@akari/ui';
import {
  DEMO_SEED_VERSION,
  createCodec,
  createRepositories,
  createTrackedRepositories,
  hasLocalData,
  loadDemoDatabase,
  openDatabase,
  storageErrorMessage,
  type AkariDB,
  type AkariRepositories,
  type DataCodec,
  type LocalChangeListener,
} from '@akari/data';
import { appNow } from '../lib/clock';
import { demoDatabaseName, resolveCurrentDemoMode } from '../lib/demo-mode';
import { CloudProvider } from './cloud-provider';
import { NativeAuthDeepLink } from './native-auth-deep-link';
import { VaultProvider } from './vault-provider';

type DataContextValue = {
  db: AkariDB;
  repositories: AkariRepositories;
  codec: DataCodec;
  ready: boolean;
  error: string | null;
  subscribeLocalChanges: (listener: LocalChangeListener) => () => void;
};

export const DataContext = createContext<DataContextValue | null>(null);

export function Providers({ children }: { children: ReactNode }) {
  const [demoMode] = useState(() => resolveCurrentDemoMode());
  const [db] = useState(() => openDatabase(demoMode ? demoDatabaseName : undefined));
  const [codec] = useState(() => createCodec());
  const listeners = useRef(new Set<LocalChangeListener>());
  const [repositories] = useState(() =>
    createTrackedRepositories(createRepositories(db, codec), db, (table) => {
      for (const listener of listeners.current) listener(table);
    }),
  );
  const subscribeLocalChanges = useCallback((listener: LocalChangeListener) => {
    listeners.current.add(listener);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setReady(false);
    setError(null);

    const prepare = async () => {
      await db.open();
      if (!demoMode) return;
      const settings = await repositories.settings.get();
      if (settings.demoLoaded) return;
      if (await hasLocalData(db)) return;
      await loadDemoDatabase(db, appNow());
    };

    prepare()
      .then(() => {
        if (active) setReady(true);
      })
      .catch((openingError: unknown) => {
        if (active) setError(storageErrorMessage(openingError));
      });

    return () => {
      active = false;
    };
  }, [db, attempt, repositories, demoMode]);

  useEffect(() => {
    if (!ready) return;
    let active = true;
    const refreshDemo = async () => {
      const settings = await repositories.settings.get();
      if (!active || !settings?.demoLoaded) return;
      if ((settings.demoSeedVersion ?? 1) >= DEMO_SEED_VERSION) return;
      await loadDemoDatabase(db, appNow());
    };
    void refreshDemo().catch(() => undefined);
    return () => {
      active = false;
    };
  }, [ready, db, repositories]);

  return (
    <ThemeProvider>
      <ToastProvider>
        <DataContext.Provider
          value={{
            db,
            repositories,
            codec,
            ready,
            error,
            subscribeLocalChanges,
          }}
        >
          <VaultProvider ready={ready} demoMode={demoMode}>
            <CloudProvider
              db={db}
              repositories={repositories}
              codec={codec}
              ready={ready}
              demoMode={demoMode}
              subscribeLocalChanges={subscribeLocalChanges}
            >
              <NativeAuthDeepLink />
              <div data-retry={attempt} className="contents">
                <RetryBridge onRetry={() => setAttempt((value) => value + 1)}>
                  {children}
                </RetryBridge>
              </div>
            </CloudProvider>
          </VaultProvider>
        </DataContext.Provider>
      </ToastProvider>
    </ThemeProvider>
  );
}

const RetryContext = createContext<() => void>(() => undefined);
export function useDataRetry() {
  return useContext(RetryContext);
}

function RetryBridge({ onRetry, children }: { onRetry: () => void; children: ReactNode }) {
  return <RetryContext.Provider value={onRetry}>{children}</RetryContext.Provider>;
}

export function useData(): DataContextValue {
  const context = useContext(DataContext);
  if (!context) throw new Error('useData debe usarse dentro de Providers');
  return context;
}
