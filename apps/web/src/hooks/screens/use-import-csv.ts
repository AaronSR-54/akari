'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { usePathname } from 'next/navigation';

type OpenOptions = { accountId?: string };
export type ImportCsv = (options?: OpenOptions) => void;

type ComposerState = { open: boolean; accountId?: string; key: number };

export const ImportCsvContext = createContext<ImportCsv | null>(null);

export function useImportCsv(): ImportCsv {
  const open = useContext(ImportCsvContext);
  if (!open) throw new Error('useImportCsv debe usarse dentro de ImportCsvProvider');
  return open;
}

export function useImportCsvState() {
  const pathname = usePathname();
  const [state, setState] = useState<ComposerState>({ open: false, key: 0 });

  const open = useCallback<ImportCsv>((options) => {
    setState((current) => ({
      open: true,
      accountId: options?.accountId,
      key: current.key + 1,
    }));
  }, []);

  const close = useCallback(() => {
    setState((current) => ({ ...current, open: false }));
  }, []);

  useEffect(() => {
    setState((current) => (current.open ? { ...current, open: false } : current));
  }, [pathname]);

  const value = useMemo(() => open, [open]);

  return { state, value, close };
}
