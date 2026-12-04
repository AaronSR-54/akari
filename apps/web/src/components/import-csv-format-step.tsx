'use client';

import type {
  CsvDateFormat,
  CsvImportProfile,
  CsvInference,
  CsvMapping,
  CsvPresetMatch,
} from '@akari/domain';
import { Button, SelectField, TextField } from '@akari/ui';
import type { MovementFileKind } from '../lib/import-file';
import {
  CSV_AMOUNT_FORMAT_OPTIONS,
  CSV_DATE_FORMAT_OPTIONS,
  CSV_DELIMITER_OPTIONS,
} from '../lib/csv-import';

/** Paso de mapeo: columnas, formatos y guardado del perfil. */
export function ImportCsvFormatStep({
  fileKind,
  inference,
  preset,
  profiles,
  mapping,
  columnOptions,
  optionalColumnOptions,
  columnValue,
  optionalColumnValue,
  onColumnChange,
  onOptionalColumnChange,
  onApplyPreset,
  onApplyProfile,
  onMappingChange,
  profileName,
  onProfileNameChange,
  onSaveProfile,
  savingProfile,
  mappingComplete,
}: {
  fileKind: MovementFileKind;
  inference: CsvInference | null;
  preset: CsvPresetMatch | null;
  profiles: CsvImportProfile[];
  mapping: CsvMapping | null;
  columnOptions: Array<{ value: string; label: string }>;
  optionalColumnOptions: Array<{ value: string; label: string }>;
  columnValue: (key: 'date' | 'concept' | 'amount') => string;
  optionalColumnValue: (key: 'type' | 'category' | 'currency') => string;
  onColumnChange: (key: 'date' | 'concept' | 'amount', value: string) => void;
  onOptionalColumnChange: (key: 'type' | 'category' | 'currency', value: string) => void;
  onApplyPreset: (match: CsvPresetMatch) => void;
  onApplyProfile: (profile: CsvImportProfile) => void;
  onMappingChange: (mapping: CsvMapping) => void;
  profileName: string;
  onProfileNameChange: (name: string) => void;
  onSaveProfile: () => void;
  savingProfile: boolean;
  mappingComplete: boolean;
}) {
  return (
    <>
      <div className="flex flex-col gap-1">
        <p className="text-ui-13-strong text-text-primary">
          {preset ? `Formato de ${preset.preset.name}` : 'Configura el formato'}
        </p>
        <p className="text-ui-11 text-text-secondary">
          {preset
            ? 'Hemos reconocido las columnas. Revisa que todo encaje antes de continuar.'
            : 'No hemos reconocido la cabecera. Asigna qué columna contiene cada dato.'}
        </p>
      </div>

      <div
        data-mapping-form
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain rounded-xl bg-surface-sunken p-4"
      >
        {inference && inference.matches.length > 0 ? (
          <SelectField
            label="Formato detectado"
            value={preset?.preset.bankId ?? ''}
            onValueChange={(value) => {
              const match = inference.matches.find((item) => item.preset.bankId === value);
              if (match) onApplyPreset(match);
            }}
            options={[
              { value: '', label: 'Mapeo manual' },
              ...inference.matches.map((match) => ({
                value: match.preset.bankId,
                label: match.preset.name,
              })),
            ]}
          />
        ) : null}

        {profiles.length > 0 ? (
          <SelectField
            label="Mapeos guardados"
            value=""
            onValueChange={(value) => {
              const profile = profiles.find((item) => item.id === value);
              if (profile) onApplyProfile(profile);
            }}
            options={[
              { value: '', label: 'Ninguno' },
              ...profiles.map((profile) => ({
                value: profile.id,
                label: profile.label,
              })),
            ]}
          />
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          <SelectField
            label="Fecha"
            required
            value={columnValue('date')}
            onValueChange={(value) => onColumnChange('date', value)}
            options={columnOptions}
          />
          <SelectField
            label="Concepto"
            required
            value={columnValue('concept')}
            onValueChange={(value) => onColumnChange('concept', value)}
            options={columnOptions}
          />
          <SelectField
            label="Importe"
            required
            value={columnValue('amount')}
            onValueChange={(value) => onColumnChange('amount', value)}
            options={columnOptions}
          />
          <SelectField
            label="Tipo"
            value={optionalColumnValue('type')}
            onValueChange={(value) => onOptionalColumnChange('type', value)}
            options={optionalColumnOptions}
            help="Si no lo indicas, se deduce del signo del importe."
          />
          <SelectField
            label="Categoría"
            value={optionalColumnValue('category')}
            onValueChange={(value) => onOptionalColumnChange('category', value)}
            options={optionalColumnOptions}
          />
          <SelectField
            label="Divisa"
            value={optionalColumnValue('currency')}
            onValueChange={(value) => onOptionalColumnChange('currency', value)}
            options={optionalColumnOptions}
            help="Si falta, se usa la divisa de la cuenta destino."
          />
        </div>

        <div
          className={
            fileKind === 'csv' ? 'grid gap-3 sm:grid-cols-3' : 'grid gap-3 sm:grid-cols-2'
          }
        >
          <SelectField
            label="Formato de fecha"
            value={mapping?.dateFormat ?? 'DD/MM/YYYY'}
            onValueChange={(value) => {
              if (!mapping) return;
              onMappingChange({ ...mapping, dateFormat: value as CsvDateFormat });
            }}
            options={CSV_DATE_FORMAT_OPTIONS}
          />
          <SelectField
            label="Formato de importe"
            value={mapping?.amountFormat ?? 'locale'}
            onValueChange={(value) => {
              if (!mapping) return;
              onMappingChange({ ...mapping, amountFormat: value === 'plain' ? 'plain' : 'locale' });
            }}
            options={CSV_AMOUNT_FORMAT_OPTIONS}
          />
          {fileKind === 'csv' ? (
            <SelectField
              label="Separador"
              value={mapping?.delimiter ?? ';'}
              onValueChange={(value) => {
                if (!mapping) return;
                onMappingChange({
                  ...mapping,
                  delimiter: value === ',' ? ',' : value === '\t' ? '\t' : ';',
                });
              }}
              options={CSV_DELIMITER_OPTIONS}
            />
          ) : null}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <TextField
            label="Guardar este mapeo como"
            placeholder={preset?.preset.name ?? 'Mi banco'}
            value={profileName}
            onChange={(event) => onProfileNameChange(event.target.value)}
            containerClassName="min-w-0 flex-1"
            help="Así la próxima importación de este banco no tendrá que mapearse otra vez."
          />
          <Button
            variant="secondary"
            onClick={onSaveProfile}
            loading={savingProfile}
            disabled={!mappingComplete}
          >
            Guardar mapeo
          </Button>
        </div>
      </div>
    </>
  );
}
