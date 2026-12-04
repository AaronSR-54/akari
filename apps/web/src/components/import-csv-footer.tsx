'use client';

import { Button } from '@akari/ui';
import type { CsvImportStep } from '../hooks/screens/use-csv-import';

/** Pie del diálogo según el paso del flujo. */
export function ImportCsvFooter({
  step,
  busy,
  canConfirm,
  onCancel,
  onPickFile,
  onShowPreview,
  onEditMapping,
  onConfirm,
  onClose,
  onViewMovements,
}: {
  step: CsvImportStep;
  busy: boolean;
  canConfirm: boolean;
  onCancel: () => void;
  onPickFile: () => void;
  onShowPreview: () => void;
  onEditMapping: () => void;
  onConfirm: () => void;
  onClose: () => void;
  onViewMovements: () => void;
}) {
  if (step === 'file') {
    return (
      <Button variant="secondary" onClick={onCancel}>
        Cancelar
      </Button>
    );
  }

  if (step === 'format') {
    return (
      <>
        <div className="flex justify-center md:contents">
          <Button variant="tertiary" className="md:mr-auto" onClick={onPickFile}>
            Cambiar archivo
          </Button>
        </div>
        <div className="flex gap-2 md:contents">
          <Button variant="secondary" className="flex-1 md:flex-none" onClick={onCancel}>
            Cancelar
          </Button>
          <Button className="flex-1 md:flex-none" onClick={onShowPreview}>
            Ver vista previa
          </Button>
        </div>
      </>
    );
  }

  if (step === 'preview') {
    return (
      <>
        <div className="flex justify-center md:contents">
          <Button variant="tertiary" className="md:mr-auto" onClick={onEditMapping}>
            Ajustar mapeo
          </Button>
        </div>
        <div className="flex gap-2 md:contents">
          <Button variant="secondary" className="flex-1 md:flex-none" onClick={onCancel}>
            Cancelar
          </Button>
          <Button
            className="flex-1 md:flex-none"
            onClick={onConfirm}
            loading={busy}
            disabled={!canConfirm}
          >
            Confirmar
          </Button>
        </div>
      </>
    );
  }

  return (
    <div className="flex gap-2 md:contents">
      <Button variant="secondary" className="flex-1 md:flex-none" onClick={onClose}>
        Cerrar
      </Button>
      <Button className="flex-1 md:flex-none" onClick={onViewMovements}>
        Ver movimientos
      </Button>
    </div>
  );
}
