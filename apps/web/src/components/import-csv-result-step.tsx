'use client';

import type { CsvImportSummary } from '@akari/domain';
import { Banner } from '@akari/ui';
import type { CsvImportPreviewRow } from '../lib/csv-import';
import { PreviewTable, ResultCount } from './import-csv-preview';

/** Paso final: resumen de la importación y filas resultantes. */
export function ImportCsvResultStep({
  summary,
  preview,
  categoryColors,
  categoryOptions,
}: {
  summary: CsvImportSummary;
  preview: CsvImportPreviewRow[];
  categoryColors: Record<string, string>;
  categoryOptions: Array<{ value: string; label: string }>;
}) {
  return (
    <>
      <Banner
        tone={summary.imported > 0 ? 'success' : 'info'}
        title={
          summary.imported > 0 ? 'Importación completada' : 'No se ha importado ningún movimiento'
        }
      >
        Los movimientos creados son normales: puedes editarlos o borrarlos como cualquier otro.
      </Banner>
      <div className="grid grid-cols-3 gap-2">
        <ResultCount label="Importados" value={summary.imported} tone="positive" />
        <ResultCount label="Omitidos" value={summary.skipped} tone="neutral" />
        <ResultCount label="Rechazados" value={summary.rejected} tone="danger" />
      </div>
      {preview.length > 0 ? (
        <PreviewTable
          rows={preview}
          categoryColors={categoryColors}
          categoryOptions={categoryOptions}
          compact
        />
      ) : null}
    </>
  );
}
