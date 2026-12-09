'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { usePathname } from 'next/navigation';
import { ImportCsvDialog } from './import-csv-dialog';

type OpenOptions = { accountId?: string };
type ImportCsv = (options?: OpenOptions) => void;

const ImportCsvContext = createContext<ImportCsv | null>(null);

type ComposerState = { open: boolean; accountId?: string; key: number };

export function ImportCsvProvider({ children }: { children: ReactNode }) {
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

  return (
    <ImportCsvContext.Provider value={value}>
      {children}
      <ImportCsvDialog
        key={state.key}
        open={state.open}
        defaultAccountId={state.accountId}
        onClose={close}
      />
    </ImportCsvContext.Provider>
  );
}

export function useImportCsv(): ImportCsv {
  const open = useContext(ImportCsvContext);
  if (!open) throw new Error('useImportCsv debe usarse dentro de ImportCsvProvider');
  return open;
}
