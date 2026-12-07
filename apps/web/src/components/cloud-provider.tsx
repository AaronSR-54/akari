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
import { useLiveQuery } from 'dexie-react-hooks';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import {
  bootstrapLocalState,
  clearSyncedData,
  createSupabaseGateway,
  createSyncEngine,
  discardDemoData,
  getSyncOwner,
  hasLocalData,
  setSyncOwner,
  type AkariDB,
  type AkariRepositories,
  type DataCodec,
  type LocalChangeListener,
  type SyncEngine,
} from '@akari/data';
import { useCloudCounters } from '../hooks/cloud/use-cloud-counters';
import { useCloudLocalChanges } from '../hooks/cloud/use-cloud-local-changes';
import { useCloudPolling } from '../hooks/cloud/use-cloud-polling';
import { cloudEnabled, getSupabaseClient } from '../lib/supabase';
import { demoModeEnabled } from '../lib/demo-mode';
import { fetchProfile, saveProfile } from '../lib/cloud-profile';
import {
  clearTemporarySession,
  readTemporarySession,
  startTemporarySession as beginTemporarySession,
  type TemporarySession,
} from '../lib/temporary-session';
import { resolveProfileName } from '../lib/profile';
import { VaultContext } from './vault-context';
import {
  CLOUD_OWNERSHIP_MESSAGE,
  clearConnectIntent,
  cloudAuthMessage,
  cloudConnectMode,
  cloudErrorMessage,
  cloudProfileKey,
  rememberConnectIntent,
} from '../lib/cloud-session';

export type CloudStatus =
  | 'disabled'
  | 'signed-out'
  | 'checking'
  | 'syncing'
  | 'idle'
  | 'offline'
  | 'error';

export type CloudUser = { id: string; email: string | null };

export type AuthResult = { needsConfirmation: boolean };

/** Qué hacer con los datos locales cuando la cuenta remota aún no los conoce. */
export type LocalDataChoice = 'sync' | 'discard';

type CloudContextValue = {
  enabled: boolean;
  demoMode: boolean;
  status: CloudStatus;
  user: CloudUser | null;
  lastSyncedAt: string | null;
  pendingChanges: number;
  error: string | null;
  hasLocalData: boolean;
  hasUnlinkedLocalData: boolean;
  temporarySession: TemporarySession | null;
  sessionReady: boolean;
  hasUser: boolean;
  startTemporarySession: () => void;
  signUp: (email: string, password: string, displayName: string) => Promise<AuthResult>;
  signIn: (
    email: string,
    password: string,
    options?: { localData?: LocalDataChoice },
  ) => Promise<AuthResult>;
  signInWithGoogle: (
    mode: 'signin' | 'signup',
    options?: { localData?: LocalDataChoice },
  ) => Promise<void>;
  signOut: () => Promise<void>;
  syncNow: () => Promise<void>;
};

const CloudContext = createContext<CloudContextValue | null>(null);

type CloudProviderProps = {
  db: AkariDB;
  repositories: AkariRepositories;
  codec: DataCodec;
  ready: boolean;
  subscribeLocalChanges: (listener: LocalChangeListener) => () => void;
  children: ReactNode;
};

export function CloudProvider({
  db,
  repositories,
  codec,
  ready,
  subscribeLocalChanges,
  children,
}: CloudProviderProps) {
  const vault = useContext(VaultContext);
  // Mientras el espacio local espera la migración no se leen ni se empujan datos.
  // Fuera del VaultProvider (pruebas aisladas) se asume un espacio legible.
  const vaultReady = !vault || (vault.status !== 'migrate' && vault.status !== 'loading');
  const [client, setClient] = useState<SupabaseClient | null>(null);
  const [clientReady, setClientReady] = useState(!cloudEnabled || demoModeEnabled);
  const [status, setStatus] = useState<CloudStatus>(
    demoModeEnabled ? 'disabled' : cloudEnabled ? 'checking' : 'disabled',
  );
  const [user, setUser] = useState<CloudUser | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [temporarySession, setTemporarySession] = useState<TemporarySession | null>(null);
  const [temporaryChecked, setTemporaryChecked] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const sessionReady = temporaryChecked && authChecked;
  const hasUser = Boolean(user || temporarySession);

  const {
    pendingChanges,
    localData,
    unlinkedLocalData,
    lastSyncedAt,
    pendingRef,
    refreshCounters,
  } = useCloudCounters({ db, ready });

  useEffect(() => {
    setTemporarySession(readTemporarySession());
    setTemporaryChecked(true);
  }, []);

  // El SDK de la nube se carga en un chunk aparte. Hasta que esté listo no se
  // comprueba la sesión, para no expulsar a una cuenta válida por ir deprisa.
  useEffect(() => {
    if (demoModeEnabled || !cloudEnabled) {
      setClientReady(true);
      return;
    }
    let active = true;
    void getSupabaseClient()
      .then((next) => {
        if (!active) return;
        setClient(next);
        if (!next) setStatus('disabled');
        setClientReady(true);
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setError(cloudErrorMessage(loadError));
        setStatus('error');
        setClientReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const engineRef = useRef<SyncEngine | null>(null);
  const connectedUserRef = useRef<string | null>(null);
  const connectingRef = useRef<Promise<void> | null>(null);
  const syncingRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastPushedProfileRef = useRef<string | null>(null);

  const settings = useLiveQuery(
    async () => (ready && vaultReady ? repositories.settings.get() : undefined),
    [repositories, ready, vaultReady],
  );

  const startTemporarySession = useCallback(() => {
    const session = beginTemporarySession();
    setTemporarySession(session);
  }, []);

  const runSync = useCallback(
    async (manual = false) => {
      const engine = engineRef.current;
      if (!engine || syncingRef.current) return;
      if (manual) setError(null);
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setStatus('offline');
        return;
      }

      syncingRef.current = true;
      setStatus('syncing');
      try {
        await engine.sync();
        await refreshCounters();
        setError(null);
        setStatus('idle');
      } catch (syncError) {
        setError(cloudErrorMessage(syncError));
        setStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error');
      } finally {
        syncingRef.current = false;
      }
    },
    [refreshCounters],
  );

  const scheduleSync = useCallback(() => {
    if (!engineRef.current) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      void runSync();
    }, 1500);
  }, [runSync]);

  const resolveClient = useCallback(async () => {
    if (client) return client;
    const next = await getSupabaseClient();
    if (!next) throw new Error('La nube no está configurada en esta instalación.');
    setClient(next);
    setClientReady(true);
    return next;
  }, [client]);

  const doConnect = useCallback(
    async (current: CloudUser, mode: 'upload' | 'download' | 'keep') => {
      const activeClient = await resolveClient();

      const owner = await getSyncOwner(db);
      if (owner && owner !== current.id) {
        await activeClient.auth.signOut();
        setUser(null);
        connectedUserRef.current = null;
        engineRef.current = null;
        setStatus('error');
        throw new Error(CLOUD_OWNERSHIP_MESSAGE);
      }

      const adopting = owner === null;
      const settingsBefore = await repositories.settings.get();
      // La demo es un espacio de prueba local: al vincular una cuenta se
      // descarta para que no se suba ni se quede como datos de la cuenta.
      if (settingsBefore.demoLoaded) {
        await discardDemoData(db, codec);
      }
      if (adopting && mode === 'download') {
        await clearSyncedData(db);
      }
      if (adopting) {
        await setSyncOwner(db, current.id);
      }
      if (adopting && mode === 'upload') {
        await bootstrapLocalState(db);
      }

      engineRef.current = createSyncEngine({
        db,
        gateway: createSupabaseGateway(activeClient, current.id),
      });
      connectedUserRef.current = current.id;
      clearTemporarySession();
      setTemporarySession(null);

      try {
        const settingsNow = await repositories.settings.get();
        const localProfile = {
          displayName: resolveProfileName({
            displayName: settingsNow.displayName,
            demoLoaded: settingsNow.demoLoaded,
            email: current.email,
          }),
          currency: settingsNow.primaryCurrency ?? 'EUR',
          incomeDay: settingsNow.primaryIncomeDay ?? null,
        };
        const remote = await fetchProfile(activeClient, current.id);
        if (remote) {
          const remoteName = resolveProfileName({
            displayName: remote.displayName,
            email: current.email,
          });
          const next = {
            displayName: remoteName || localProfile.displayName,
            currency: remote.currency ?? localProfile.currency,
            incomeDay: remote.incomeDay ?? localProfile.incomeDay,
          };
          lastPushedProfileRef.current = cloudProfileKey(next);
          if (
            next.displayName !== settingsNow.displayName ||
            next.currency !== settingsNow.primaryCurrency ||
            next.incomeDay !== settingsNow.primaryIncomeDay
          ) {
            await repositories.settings.update({
              displayName: next.displayName,
              primaryCurrency: next.currency,
              primaryIncomeDay: next.incomeDay,
            });
          }
        } else {
          lastPushedProfileRef.current = cloudProfileKey(localProfile);
          await saveProfile(activeClient, current.id, localProfile);
        }
      } catch (profileError) {
        // El perfil no bloquea la sincronización de los datos financieros.
        setError(cloudErrorMessage(profileError));
      }

      await refreshCounters();
      await runSync();
    },
    [db, refreshCounters, repositories, resolveClient, runSync],
  );

  const handleSession = useCallback(
    (current: CloudUser, mode: 'upload' | 'download' | 'keep'): Promise<void> => {
      if (connectedUserRef.current === current.id) return Promise.resolve();
      if (connectingRef.current) return connectingRef.current;

      const promise = doConnect(current, mode)
        .catch((connectError: unknown) => {
          setError(cloudErrorMessage(connectError));
          setStatus('error');
          throw connectError;
        })
        .finally(() => {
          clearConnectIntent();
          connectingRef.current = null;
        });

      connectingRef.current = promise;
      return promise;
    },
    [doConnect],
  );

  // Sesión inicial y cambios de autenticación.
  useEffect(() => {
    if (!clientReady) return;
    if (!client) {
      setAuthChecked(true);
      return;
    }
    let active = true;

    const adoptSession = async (nextUser: User | null) => {
      if (!active) return;
      if (!nextUser) {
        setUser(null);
        connectedUserRef.current = null;
        engineRef.current = null;
        setStatus('signed-out');
        await refreshCounters();
        return;
      }

      const account = { id: nextUser.id, email: nextUser.email ?? null };
      setUser(account);
    };

    void client.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        if (data.session?.user) {
          void adoptSession(data.session.user).catch(() => undefined);
        } else {
          setStatus('signed-out');
        }
      })
      .catch(() => {
        if (active) setStatus('signed-out');
      })
      .finally(() => {
        if (active) setAuthChecked(true);
      });

    const { data: listener } = client.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        clearTemporarySession();
        setTemporarySession(null);
        setUser(null);
        connectedUserRef.current = null;
        engineRef.current = null;
        setStatus('signed-out');
        return;
      }
      if (session?.user && connectedUserRef.current !== session.user.id) {
        void adoptSession(session.user).catch(() => undefined);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [client, clientReady, db, handleSession, refreshCounters]);

  // La conexión se completa cuando el espacio local está desbloqueado; así una
  // sesión iniciada en /entrar no intenta leer datos cifrados.
  useEffect(() => {
    if (!vaultReady || !user) return;
    if (connectedUserRef.current === user.id) return;
    let active = true;
    void getSyncOwner(db)
      .then((owner) => {
        if (!active) return;
        return handleSession(user, cloudConnectMode(owner));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [db, handleSession, user, vaultReady]);

  useEffect(() => {
    if (vaultReady) return;
    engineRef.current = null;
    connectedUserRef.current = null;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, [vaultReady]);

  // Cambios locales: cuenta pendientes y sincroniza con un pequeño retardo.
  useCloudLocalChanges({ subscribeLocalChanges, refreshCounters, scheduleSync });

  // Foco, conexión y reintento periódico.
  useCloudPolling({ engineRef, pendingRef, timerRef, runSync, setStatus });

  // Cambios del perfil en local se reflejan en el perfil remoto.
  useEffect(() => {
    if (!client || !user || !vaultReady) return;
    const profile = {
      displayName: resolveProfileName({
        displayName: settings?.displayName,
        demoLoaded: settings?.demoLoaded,
        email: user.email,
      }),
      currency: settings?.primaryCurrency ?? 'EUR',
      incomeDay: settings?.primaryIncomeDay ?? null,
    };
    const key = cloudProfileKey(profile);
    if (key === lastPushedProfileRef.current) return;
    lastPushedProfileRef.current = key;
    void saveProfile(client, user.id, profile).catch((profileError: unknown) => {
      setError(cloudErrorMessage(profileError));
    });
  }, [
    client,
    settings?.displayName,
    settings?.primaryCurrency,
    settings?.primaryIncomeDay,
    user,
    vaultReady,
  ]);

  const signUp = useCallback(
    async (email: string, password: string, displayName: string): Promise<AuthResult> => {
      const activeClient = await resolveClient();
      setError(null);
      if (password.length < 8) {
        throw new Error('La contraseña debe tener al menos 8 caracteres.');
      }
      const owner = await getSyncOwner(db);
      if (owner) {
        throw new Error(CLOUD_OWNERSHIP_MESSAGE);
      }

      rememberConnectIntent('upload');
      const { data, error: authError } = await activeClient.auth.signUp({
        email,
        password,
        options: {
          data: {
            display_name: resolveProfileName({ displayName, email }),
            currency: settings?.primaryCurrency ?? 'EUR',
            income_day: settings?.primaryIncomeDay ?? null,
          },
          emailRedirectTo:
            typeof window !== 'undefined' ? `${window.location.origin}/onboarding` : undefined,
        },
      });
      if (authError) throw new Error(cloudAuthMessage(authError, 'signup'));
      if (!data.session?.user) {
        setStatus('signed-out');
        return { needsConfirmation: true };
      }

      const account = { id: data.session.user.id, email: data.session.user.email ?? null };
      setUser(account);
      await handleSession(account, 'upload');
      return { needsConfirmation: false };
    },
    [db, handleSession, resolveClient, settings?.primaryCurrency, settings?.primaryIncomeDay],
  );

  const signIn = useCallback(
    async (
      email: string,
      password: string,
      options?: { localData?: LocalDataChoice },
    ): Promise<AuthResult> => {
      const activeClient = await resolveClient();
      setError(null);

      const owner = await getSyncOwner(db);
      if (!owner && !options?.localData && (await hasLocalData(db))) {
        throw new Error(
          'Este dispositivo tiene datos sin sincronizar. Elige si quieres subirlos a tu cuenta o empezar con los de la cuenta.',
        );
      }

      const mode = options?.localData === 'sync' ? 'upload' : 'download';
      rememberConnectIntent(mode);
      const { data, error: authError } = await activeClient.auth.signInWithPassword({
        email,
        password,
      });
      if (authError) throw new Error(cloudAuthMessage(authError, 'signin'));
      if (!data.session?.user) throw new Error('No se ha podido abrir la sesión.');

      const account = { id: data.session.user.id, email: data.session.user.email ?? null };
      setUser(account);
      await handleSession(account, mode);
      if (connectedUserRef.current !== account.id) {
        throw new Error(CLOUD_OWNERSHIP_MESSAGE);
      }
      return { needsConfirmation: false };
    },
    [db, handleSession, resolveClient],
  );

  const signInWithGoogle = useCallback(
    async (
      mode: 'signin' | 'signup',
      options?: { localData?: LocalDataChoice },
    ): Promise<void> => {
      const activeClient = await resolveClient();
      setError(null);

      const owner = await getSyncOwner(db);
      if (mode === 'signup') {
        if (owner) throw new Error(CLOUD_OWNERSHIP_MESSAGE);
        rememberConnectIntent('upload');
      } else {
        if (!owner && !options?.localData && (await hasLocalData(db))) {
          throw new Error(
            'Este dispositivo tiene datos sin sincronizar. Elige si quieres subirlos a tu cuenta o empezar con los de la cuenta.',
          );
        }
        rememberConnectIntent(options?.localData === 'sync' ? 'upload' : 'download');
      }

      const redirectTo =
        typeof window !== 'undefined' ? `${window.location.origin}/entrar` : undefined;
      const { error: authError } = await activeClient.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo },
      });
      if (authError) {
        clearConnectIntent();
        throw new Error(cloudAuthMessage(authError, mode === 'signup' ? 'signup' : 'signin'));
      }
    },
    [db, resolveClient],
  );

  const signOut = useCallback(async () => {
    const activeClient = client ?? (await getSupabaseClient());
    if (!activeClient) return;
    await activeClient.auth.signOut();
    clearTemporarySession();
    setTemporarySession(null);
    engineRef.current = null;
    connectedUserRef.current = null;
    setUser(null);
    setStatus('signed-out');
    setError(null);
    await refreshCounters();
  }, [client, refreshCounters]);

  const syncNow = useCallback(async () => {
    if (!engineRef.current) return;
    await runSync(true);
  }, [runSync]);

  return (
    <CloudContext.Provider
      value={{
        enabled: cloudEnabled && !demoModeEnabled,
        demoMode: demoModeEnabled,
        status,
        user,
        lastSyncedAt,
        pendingChanges,
        error,
        hasLocalData: localData,
        hasUnlinkedLocalData: unlinkedLocalData,
        temporarySession,
        sessionReady,
        hasUser,
        startTemporarySession,
        signUp,
        signIn,
        signInWithGoogle,
        signOut,
        syncNow,
      }}
    >
      {children}
    </CloudContext.Provider>
  );
}

export function useCloudOptional(): CloudContextValue | null {
  return useContext(CloudContext);
}

export function useCloud(): CloudContextValue {
  const context = useCloudOptional();
  if (!context) throw new Error('useCloud debe usarse dentro de CloudProvider');
  return context;
}
