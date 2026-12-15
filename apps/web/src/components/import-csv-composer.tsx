'use client';

import type { ReactNode } from 'react';
import { ImportCsvContext, useImportCsvState } from '../hooks/screens/use-import-csv';
import { ImportCsvDialog } from './import-csv-dialog';

export function ImportCsvProvider({ children }: { children: ReactNode }) {
  const { state, value, close } = useImportCsvState();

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
