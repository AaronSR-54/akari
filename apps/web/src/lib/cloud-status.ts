import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import type { CloudStatus } from '../components/cloud-provider';

export type CloudStatusTone = 'positive' | 'negative' | 'warning' | 'neutral' | 'info';

/** Etiqueta, tono y explicación del estado de sincronización. */
export function cloudStatusInfo(status: CloudStatus): {
  label: string;
  tone: CloudStatusTone;
  text: string;
} {
  switch (status) {
    case 'disabled':
      return {
        label: 'Sin configurar',
        tone: 'neutral',
        text: 'Esta instalación no tiene Supabase configurado. Los datos se guardan solo en este dispositivo.',
      };
    case 'signed-out':
      return {
        label: 'Sin cuenta',
        tone: 'neutral',
        text: 'Conecta una cuenta para recuperar tus datos en otro dispositivo y no depender de este navegador.',
      };
    case 'checking':
      return { label: 'Comprobando', tone: 'info', text: 'Comprobando la sesión guardada…' };
    case 'syncing':
      return {
        label: 'Sincronizando',
        tone: 'info',
        text: 'Subiendo cambios y buscando novedades…',
      };
    case 'offline':
      return {
        label: 'Sin conexión',
        tone: 'warning',
        text: 'Los cambios se guardan en local y se enviarán cuando vuelva la conexión.',
      };
    case 'error':
      return {
        label: 'Con error',
        tone: 'negative',
        text: 'El último intento no terminó. Los cambios pendientes siguen guardados en este dispositivo.',
      };
    default:
      return {
        label: 'Al día',
        tone: 'positive',
        text: 'Tus datos están sincronizados con la nube.',
      };
  }
}

export function formatLastSync(value: string): string {
  try {
    return formatDistanceToNow(new Date(value), { addSuffix: true, locale: es });
  } catch {
    return 'hace un momento';
  }
}
