'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useRef, useState } from 'react';
import type { CsvDateFormat } from '@akari/domain';
import {
  AnchoredSelectProvider,
  Badge,
  Banner,
  Button,
  IconUpload,
  Modal,
  SelectField,
  Stack,
  TextField,
  toBusinessKey,
  useToast,
} from '@akari/ui';
import { useAccounts, useCategories, useCategoryColors, useMovements } from './hooks';
import { useCsvImportFlow } from './use-csv-import';
import { PreviewTable, ResultCount } from './import-csv-preview';
import {
  CSV_AMOUNT_FORMAT_OPTIONS,
  CSV_DATE_FORMAT_OPTIONS,
  CSV_DELIMITER_OPTIONS,
  activeCsvMapping,
  csvColumnValue,
  csvMappingWithColumn,
  csvMappingWithOptionalColumn,
  csvOptionalColumnValue,
  isCsvMappingComplete,
  type CsvImportPreviewRow,
} from '../lib/csv-import';
import {
  ImportCsvMatchPopover,
  type ImportCsvAssociationTarget,
  type ImportCsvMatchCloseReason,
} from './import-csv-match-popover';
import { AccountPicker } from './account-picker';
import { BankIcon } from './bank-icon';
import { buildRecurrenceSuggestions } from '../lib/csv-association';
import { appNow } from '../lib/clock';
import { accountBalances } from '../lib/balances';

export function ImportCsvDialog({
  open,
  defaultAccountId,
  onClose,
}: {
  open: boolean;
  defaultAccountId?: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const accounts = useAccounts();
  const categories = useCategories();
  const categoryColors = useCategoryColors();
  const movements = useMovements();
  const categoryOptions = useMemo(
    () => (categories ?? []).map((category) => ({ value: category.name, label: category.name })),
    [categories],
  );
  const balances = useMemo(
    () => accountBalances(accounts ?? [], movements ?? [], toBusinessKey(appNow())),
    [accounts, movements],
  );
  const flow = useCsvImportFlow(defaultAccountId ?? '');
  const fileRef = useRef<HTMLInputElement>(null);
  const [profileName, setProfileName] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [matchRow, setMatchRow] = useState<CsvImportPreviewRow | null>(null);
  const matchAnchorRef = useRef<HTMLElement | null>(null);

  const account = accounts?.find((item) => item.id === flow.accountId);

  const suggestions = useMemo(
    () => buildRecurrenceSuggestions(flow.preview, flow.recurrences, flow.accountId),
    [flow.preview, flow.recurrences, flow.accountId],
  );

  const activeMapping = activeCsvMapping(flow.mapping, flow.table);

  const columnOptions = (flow.table?.header ?? []).map((name, index) => ({
    value: String(index),
    label: `${index + 1}. ${name || `Columna ${index + 1}`}`,
  }));
  const optionalColumnOptions = [{ value: '', label: 'Sin columna' }, ...columnOptions];

  const columnValue = (key: 'date' | 'concept' | 'amount') =>
    csvColumnValue(activeMapping, key);
  const optionalColumnValue = (key: 'type' | 'category' | 'currency') =>
    csvOptionalColumnValue(activeMapping, key);
  const setColumn = (key: 'date' | 'concept' | 'amount', value: string) => {
    if (!activeMapping) return;
    flow.updateMapping(csvMappingWithColumn(activeMapping, key, value));
  };
  const setOptionalColumn = (key: 'type' | 'category' | 'currency', value: string) => {
    if (!activeMapping) return;
    flow.updateMapping(csvMappingWithOptionalColumn(activeMapping, key, value));
  };

  const saveMapping = async () => {
    setSavingProfile(true);
    try {
      await flow.saveCurrentProfile(
        profileName.trim() || flow.preset?.preset.name || 'Mi banco',
        flow.preset?.preset.bankId,
      );
      setProfileName('');
      toast({
        title: 'Mapeo guardado',
        description: 'Se aplicará la próxima vez que importes este banco.',
        tone: 'success',
      });
    } catch (cause) {
      toast({
        title: 'No se ha podido guardar el mapeo',
        description: cause instanceof Error ? cause.message : undefined,
        tone: 'error',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const applyAssociation = async (line: number, target: ImportCsvAssociationTarget) => {
    if (target.kind === 'movement') {
      await flow.associateRow(line, target.id);
      toast({
        title: 'Fila asociada a un gasto',
        description: 'No se importará y se recordará para las próximas importaciones.',
        tone: 'success',
      });
      return;
    }
    await flow.associateRowToRecurrence(line, target.id);
    toast({
      title: 'Fila asociada a una recurrencia',
      description: 'Se importará vinculada y se reconocerá en las próximas importaciones.',
      tone: 'success',
    });
  };

  const associateTarget = async (target: ImportCsvAssociationTarget) => {
    if (!matchRow) return;
    await applyAssociation(matchRow.line, target);
  };

  const linkSuggestion = async (line: number, recurrenceId: string) => {
    try {
      await applyAssociation(line, { kind: 'recurrence', id: recurrenceId });
    } catch (cause) {
      toast({
        title: 'No se ha podido asociar',
        description: cause instanceof Error ? cause.message : undefined,
        tone: 'error',
      });
    }
  };

  const removeLink = async (line: number, linkId?: string) => {
    try {
      await flow.removeLink(line, linkId);
      toast({ title: 'Vínculo eliminado', tone: 'neutral' });
    } catch (cause) {
      toast({
        title: 'No se ha podido eliminar el vínculo',
        description: cause instanceof Error ? cause.message : undefined,
        tone: 'error',
      });
    }
  };

  const closeMatch = (reason: ImportCsvMatchCloseReason) => {
    const line = matchRow?.line;
    setMatchRow(null);
    if (reason === 'dismiss') return;
    requestAnimationFrame(() => {
      const target =
        line === undefined
          ? null
          : document.querySelector<HTMLElement>(
              `[data-associate-line="${line}"], [data-associate-row="${line}"]`,
            );
      (target ?? document.querySelector<HTMLElement>('[role="dialog"]'))?.focus();
    });
  };

  const footer =
    flow.step === 'file' ? (
      <Button variant="secondary" onClick={onClose}>
        Cancelar
      </Button>
    ) : flow.step === 'format' ? (
      <>
        <div className="flex justify-center md:contents">
          <Button
            variant="tertiary"
            className="md:mr-auto"
            onClick={() => fileRef.current?.click()}
          >
            Cambiar archivo
          </Button>
        </div>
        <div className="flex gap-2 md:contents">
          <Button variant="secondary" className="flex-1 md:flex-none" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            className="flex-1 md:flex-none"
            onClick={flow.showPreview}
            disabled={!isCsvMappingComplete(flow.mapping)}
          >
            Ver vista previa
          </Button>
        </div>
      </>
    ) : flow.step === 'preview' ? (
      <>
        <div className="flex justify-center md:contents">
          <Button variant="tertiary" className="md:mr-auto" onClick={flow.editMapping}>
            Ajustar mapeo
          </Button>
        </div>
        <div className="flex gap-2 md:contents">
          <Button variant="secondary" className="flex-1 md:flex-none" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            className="flex-1 md:flex-none"
            onClick={() => void flow.confirm()}
            loading={flow.busy}
            disabled={flow.counts.ready === 0 || !flow.accountId}
          >
            Confirmar
          </Button>
        </div>
      </>
    ) : (
      <div className="flex gap-2 md:contents">
        <Button variant="secondary" className="flex-1 md:flex-none" onClick={onClose}>
          Cerrar
        </Button>
        <Button
          className="flex-1 md:flex-none"
          onClick={() => {
            onClose();
            router.push('/movimientos');
          }}
        >
          Ver movimientos
        </Button>
      </div>
    );

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title="Importar movimientos"
        width="wide"
        bodyClassName={
          flow.step === 'file'
            ? 'flex min-h-full flex-1 flex-col'
            : flow.step === 'format' || flow.step === 'preview'
              ? 'flex min-h-0 flex-1 flex-col'
              : undefined
        }
        footer={footer}
        spacing={flow.step === 'format' || flow.step === 'preview' ? 'compact' : 'default'}
      >
        <AnchoredSelectProvider>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
            className="sr-only"
            aria-label="Archivo de movimientos"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void flow.loadFile(file);
              event.target.value = '';
            }}
          />

          <Stack
            gap={flow.step === 'format' || flow.step === 'preview' ? 2 : 4}
            className={
              flow.step === 'file'
                ? 'flex-1'
                : flow.step === 'format' || flow.step === 'preview'
                  ? 'min-h-0 flex-1'
                  : undefined
            }
          >
            {flow.error ? (
              <Banner tone="error" title="No se ha podido continuar">
                {flow.error}
              </Banner>
            ) : null}

            {flow.step === 'file' ? (
              <>
                {!accounts || accounts.length === 0 ? (
                  <Banner tone="warning" title="Necesitas una cuenta">
                    Crea una cuenta antes de importar movimientos.
                  </Banner>
                ) : (
                  <AccountPicker
                    ariaLabel="Cuenta destino"
                    label="Cuenta destino"
                    help="Los movimientos importados se guardarán en esta cuenta."
                    value={flow.accountId}
                    onChange={flow.setAccountId}
                    accounts={accounts}
                    balances={balances}
                    emptyLabel="Selecciona una cuenta"
                    allowEmpty={false}
                    showIcon
                    variant="field"
                  />
                )}

                <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border-strong bg-surface-sunken px-4 py-8 text-center">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-surface-default text-accent-strong">
                    <IconUpload size={24} />
                  </span>
                  <p className="text-ui-13-strong text-text-primary">
                    Elige el extracto que has descargado de tu banco
                  </p>
                  <Button
                    variant="secondary"
                    onClick={() => fileRef.current?.click()}
                    loading={flow.busy}
                    disabled={!accounts || accounts.length === 0}
                  >
                    Elegir archivo CSV o Excel
                  </Button>
                  <p className="max-w-md text-ui-11 text-text-secondary">
                    Aceptamos CSV y Excel (.xlsx y .xls) de hasta 5 MB y 5.000 movimientos. El
                    archivo se procesa en tu navegador y no se sube a ningún servicio.
                  </p>
                </div>
              </>
            ) : null}

            {flow.step === 'format' && flow.table ? (
              <>
                <div className="flex flex-col gap-1">
                  <p className="text-ui-13-strong text-text-primary">
                    {flow.preset ? `Formato de ${flow.preset.preset.name}` : 'Configura el formato'}
                  </p>
                  <p className="text-ui-11 text-text-secondary">
                    {flow.preset
                      ? 'Hemos reconocido las columnas. Revisa que todo encaje antes de continuar.'
                      : 'No hemos reconocido la cabecera. Asigna qué columna contiene cada dato.'}
                  </p>
                </div>

                <div
                  data-mapping-form
                  className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain rounded-xl bg-surface-sunken p-4"
                >
                  {flow.inference && flow.inference.matches.length > 0 ? (
                    <SelectField
                      label="Formato detectado"
                      value={flow.preset?.preset.bankId ?? ''}
                      onValueChange={(value) => {
                        const match = flow.inference?.matches.find(
                          (item) => item.preset.bankId === value,
                        );
                        if (match) flow.applyPreset(match);
                      }}
                      options={[
                        { value: '', label: 'Mapeo manual' },
                        ...flow.inference.matches.map((match) => ({
                          value: match.preset.bankId,
                          label: match.preset.name,
                        })),
                      ]}
                    />
                  ) : null}

                  {flow.profiles.length > 0 ? (
                    <SelectField
                      label="Mapeos guardados"
                      value=""
                      onValueChange={(value) => {
                        const profile = flow.profiles.find((item) => item.id === value);
                        if (profile) flow.applyProfile(profile);
                      }}
                      options={[
                        { value: '', label: 'Ninguno' },
                        ...flow.profiles.map((profile) => ({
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
                      onValueChange={(value) => setColumn('date', value)}
                      options={columnOptions}
                    />
                    <SelectField
                      label="Concepto"
                      required
                      value={columnValue('concept')}
                      onValueChange={(value) => setColumn('concept', value)}
                      options={columnOptions}
                    />
                    <SelectField
                      label="Importe"
                      required
                      value={columnValue('amount')}
                      onValueChange={(value) => setColumn('amount', value)}
                      options={columnOptions}
                    />
                    <SelectField
                      label="Tipo"
                      value={optionalColumnValue('type')}
                      onValueChange={(value) => setOptionalColumn('type', value)}
                      options={optionalColumnOptions}
                      help="Si no lo indicas, se deduce del signo del importe."
                    />
                    <SelectField
                      label="Categoría"
                      value={optionalColumnValue('category')}
                      onValueChange={(value) => setOptionalColumn('category', value)}
                      options={optionalColumnOptions}
                    />
                    <SelectField
                      label="Divisa"
                      value={optionalColumnValue('currency')}
                      onValueChange={(value) => setOptionalColumn('currency', value)}
                      options={optionalColumnOptions}
                      help="Si falta, se usa la divisa de la cuenta destino."
                    />
                  </div>

                  <div
                    className={
                      flow.fileKind === 'csv'
                        ? 'grid gap-3 sm:grid-cols-3'
                        : 'grid gap-3 sm:grid-cols-2'
                    }
                  >
                    <SelectField
                      label="Formato de fecha"
                      value={activeMapping?.dateFormat ?? 'DD/MM/YYYY'}
                      onValueChange={(value) => {
                        if (!activeMapping) return;
                        flow.updateMapping({
                          ...activeMapping,
                          dateFormat: value as CsvDateFormat,
                        });
                      }}
                      options={CSV_DATE_FORMAT_OPTIONS}
                    />
                    <SelectField
                      label="Formato de importe"
                      value={activeMapping?.amountFormat ?? 'locale'}
                      onValueChange={(value) => {
                        if (!activeMapping) return;
                        flow.updateMapping({
                          ...activeMapping,
                          amountFormat: value === 'plain' ? 'plain' : 'locale',
                        });
                      }}
                      options={CSV_AMOUNT_FORMAT_OPTIONS}
                    />
                    {flow.fileKind === 'csv' ? (
                      <SelectField
                        label="Separador"
                        value={activeMapping?.delimiter ?? ';'}
                        onValueChange={(value) => {
                          if (!activeMapping) return;
                          flow.updateMapping({
                            ...activeMapping,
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
                      placeholder={flow.preset?.preset.name ?? 'Mi banco'}
                      value={profileName}
                      onChange={(event) => setProfileName(event.target.value)}
                      containerClassName="min-w-0 flex-1"
                      help="Así la próxima importación de este banco no tendrá que mapearse otra vez."
                    />
                    <Button
                      variant="secondary"
                      onClick={() => void saveMapping()}
                      loading={savingProfile}
                      disabled={!isCsvMappingComplete(flow.mapping)}
                    >
                      Guardar mapeo
                    </Button>
                  </div>
                </div>
              </>
            ) : null}

            {flow.step === 'preview' ? (
              <>
                {account ? (
                  <div className="flex items-center gap-3 rounded-xl bg-surface-sunken px-3 py-2.5">
                    <BankIcon bankId={account.bankId} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-ui-13-strong text-text-primary">{account.name}</p>
                      <p className="text-ui-11 text-text-secondary">
                        Los movimientos se guardarán en esta cuenta
                      </p>
                    </div>
                  </div>
                ) : null}

                <div className="flex min-w-0 items-center gap-2">
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge tone={flow.counts.ready > 0 ? 'positive' : 'neutral'}>
                      {flow.counts.ready} {flow.counts.ready === 1 ? 'listo' : 'listos'}
                    </Badge>
                    {flow.counts.duplicates > 0 ? (
                      <Badge tone="neutral">{flow.counts.duplicates} duplicados</Badge>
                    ) : null}
                    {flow.counts.possible > 0 ? (
                      <Badge tone="warning">{flow.counts.possible} posibles</Badge>
                    ) : null}
                    {flow.counts.invalid > 0 ? (
                      <Badge tone="warning">{flow.counts.invalid} con error</Badge>
                    ) : null}
                  </div>
                  {flow.counts.ready === 0 ? (
                    <p
                      role="status"
                      className="min-w-0 flex-1 truncate text-ui-11 text-text-secondary"
                      title="No hay movimientos nuevos: duplicados, omitidos o con errores."
                    >
                      No hay movimientos nuevos: duplicados, omitidos o con errores.
                    </p>
                  ) : null}
                </div>

                {!flow.accountId ? (
                  <Banner tone="warning" title="Elige una cuenta destino">
                    Vuelve al paso anterior para indicar dónde guardar los movimientos.
                  </Banner>
                ) : null}

                <PreviewTable
                  fill
                  rows={flow.preview}
                  categoryColors={categoryColors}
                  categoryOptions={categoryOptions}
                  onCategoryChange={flow.setRowCategory}
                  onToggleDuplicate={flow.setRowDuplicateIncluded}
                  onAssociate={(row, anchor) => {
                    matchAnchorRef.current = anchor;
                    setMatchRow(row);
                  }}
                  onRemoveLink={(line, linkId) => void removeLink(line, linkId)}
                  suggestions={suggestions}
                  associationLine={matchRow?.line}
                  onLinkSuggestion={(line, recurrenceId) => void linkSuggestion(line, recurrenceId)}
                />
              </>
            ) : null}

            {flow.step === 'result' && flow.summary ? (
              <>
                <Banner
                  tone={flow.summary.imported > 0 ? 'success' : 'info'}
                  title={
                    flow.summary.imported > 0
                      ? 'Importación completada'
                      : 'No se ha importado ningún movimiento'
                  }
                >
                  Los movimientos creados son normales: puedes editarlos o borrarlos como cualquier
                  otro.
                </Banner>
                <div className="grid grid-cols-3 gap-2">
                  <ResultCount label="Importados" value={flow.summary.imported} tone="positive" />
                  <ResultCount label="Omitidos" value={flow.summary.skipped} tone="neutral" />
                  <ResultCount label="Rechazados" value={flow.summary.rejected} tone="danger" />
                </div>
                {flow.preview.length > 0 ? (
                  <PreviewTable
                    rows={flow.preview}
                    categoryColors={categoryColors}
                    categoryOptions={categoryOptions}
                    compact
                  />
                ) : null}
              </>
            ) : null}
          </Stack>

          <ImportCsvMatchPopover
            open={Boolean(matchRow)}
            row={matchRow}
            anchorRef={matchAnchorRef}
            account={account}
            movements={movements ?? []}
            recurrences={flow.recurrences}
            categoryColors={categoryColors}
            onSelect={associateTarget}
            onClose={closeMatch}
          />
        </AnchoredSelectProvider>
      </Modal>
    </>
  );
}

