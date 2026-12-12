import type { SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** La nube es opcional: sin variables de entorno la app funciona en local. */
export const cloudEnabled = Boolean(supabaseUrl && supabaseAnonKey);

let clientPromise: Promise<SupabaseClient | null> | null = null;

/**
 * El SDK de Supabase se carga de forma diferida: quien usa Akari solo en local
 * no paga su peso en el bundle inicial. La promesa se reutiliza para no crear
 * más de un cliente.
 */
export function getSupabaseClient(): Promise<SupabaseClient | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (!cloudEnabled) return Promise.resolve(null);

  if (!clientPromise) {
    const url = supabaseUrl;
    const key = supabaseAnonKey;
    if (!url || !key) return Promise.resolve(null);

    clientPromise = import('@supabase/supabase-js')
      .then(({ createClient }) =>
        createClient(url, key, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
            // El canje del código OAuth (web y app nativa) necesita el verifier
            // guardado en este mismo origen; no dependemos del valor por defecto.
            flowType: 'pkce',
          },
        }),
      )
      .catch((error: unknown) => {
        // Un fallo de red o de chunk no debe dejar el cliente bloqueado.
        clientPromise = null;
        throw error;
      });
  }
  return clientPromise;
}
