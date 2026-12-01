'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useRef, useState } from 'react';
import { format, parseISO, subDays } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  calculateAccountBalance,
  formatMinor,
  type CsvDateFormat,
  type CsvMapping,
  type Recurrence,
} from '@akari/domain';
import {
  Amount,
  AnchoredSelectProvider,
  Badge,
  Banner,
  Button,
  Card,
  CategoryDot,
  cn,
  IconUpload,
  IconWarning,
  Modal,
  SelectField,
  SelectInline,
  Stack,
  TextField,
  toBusinessKey,
  useToast,
} from '@akari/ui';
import { useAccounts, useCategories, useCategoryColors, useMovements } from './hooks';
import { isCsvMappingComplete, useCsvImportFlow, type CsvImportPreviewRow } from './use-csv-import';
import {
  ImportCsvMatchPopover,
  type ImportCsvAssociationTarget,
  type ImportCsvMatchCloseReason,
} from './import-csv-match-popover';
import { AccountPicker } from './account-picker';
import { BankIcon } from './bank-icon';
import { suggestCsvRecurrence } from '../lib/csv-association';
import { appNow } from '../lib/clock';

const DATE_FORMAT_OPTIONS: { value: CsvDateFormat; label: string }[] = [
  { value: 'DD/MM/YYYY', label: 'DD/MM/AAAA' },
  { value: 'DD-MM-YYYY', label: 'DD-MM-AAAA' },
  { value: 'DD.MM.YYYY', label: 'DD.MM.AAAA' },
  { value: 'YYYY-MM-DD', label: 'AAAA-MM-DD' },
  { value: 'YYYY/MM/DD', label: 'AAAA/MM/DD' },
];

function emptyMapping(delimiter: CsvMapping['delimiter']): CsvMapping {
  return {
    delimiter,
    columns: { date: -1, concept: -1, amount: -1, type: null, category: null, currency: null },
    dateFormat: 'DD/MM/YYYY',
    amountFormat: 'locale',
  };
}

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
  const balances = useMemo(() => {
    const todayKey = toBusinessKey(appNow());
    return (accounts ?? []).reduce<Record<string, { minor: number }>>((result, item) => {
      result[item.id] = {
        minor: calculateAccountBalance(item, movements ?? [], todayKey).minor,
      };
      return result;
    }, {});
  }, [accounts, movements]);
  const flow = useCsvImportFlow(defaultAccountId ?? '');
  const fileRef = useRef<HTMLInputElement>(null);
  const [profileName, setProfileName] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [matchRow, setMatchRow] = useState<CsvImportPreviewRow | null>(null);
  const matchAnchorRef = useRef<HTMLElement | null>(null);

  const account = accounts?.find((item) => item.id === flow.accountId);

  const suggestions = useMemo(() => {
    const next = new Map<number, Recurrence>();
    for (const row of flow.preview) {
      const recurrence = suggestCsvRecurrence(row, flow.recurrences, flow.accountId);
      if (recurrence) next.set(row.line, recurrence);
    }
    return next;
  }, [flow.preview, flow.recurrences, flow.accountId]);

  const activeMapping = useMemo<CsvMapping | null>(() => {
    if (!flow.table) return null;
    return flow.mapping ?? emptyMapping(flow.table.delimiter);
  }, [flow.mapping, flow.table]);

  const columnOptions = (flow.table?.header ?? []).map((name, index) => ({
    value: String(index),
    label: `${index + 1}. ${name || `Columna ${index + 1}`}`,
  }));
  const optionalColumnOptions = [{ value: '', label: 'Sin columna' }, ...columnOptions];

  const columnValue = (key: 'date' | 'concept' | 'amount') => {
    const value = activeMapping?.columns[key] ?? -1;
    return value >= 0 ? String(value) : '';
  };
  const optionalColumnValue = (key: 'type' | 'category' | 'currency') => {
    const value = activeMapping?.columns[key];
    return value === null || value === undefined ? '' : String(value);
  };
  const setColumn = (key: 'date' | 'concept' | 'amount', value: string) => {
    if (!activeMapping) return;
    flow.updateMapping({
      ...activeMapping,
      columns: { ...activeMapping.columns, [key]: value === '' ? -1 : Number(value) },
    });
  };
  const setOptionalColumn = (key: 'type' | 'category' | 'currency', value: string) => {
    if (!activeMapping) return;
    flow.updateMapping({
      ...activeMapping,
      columns: { ...activeMapping.columns, [key]: value === '' ? null : Number(value) },
    });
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
                      options={DATE_FORMAT_OPTIONS}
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
                      options={[
                        { value: 'locale', label: '1.234,56 (español)' },
                        { value: 'plain', label: '1,234.56 (inglés)' },
                      ]}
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
                        options={[
                          { value: ';', label: 'Punto y coma (;)' },
                          { value: ',', label: 'Coma (,)' },
                          { value: '\t', label: 'Tabulador' },
                        ]}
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

function ResultCount({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: 'positive' | 'neutral' | 'danger';
}) {
  const color =
    tone === 'positive'
      ? 'text-status-positive-text'
      : tone === 'danger'
        ? 'text-status-danger-text'
        : 'text-text-primary';
  return (
    <div className="rounded-xl bg-surface-sunken px-3 py-3 text-center">
      <p className={`font-tabular text-ui-20-bold ${color}`}>{value}</p>
      <p className="text-ui-10 text-text-secondary">{label}</p>
    </div>
  );
}

function PreviewTable({
  rows,
  categoryColors,
  categoryOptions,
  onCategoryChange,
  onToggleDuplicate,
  onAssociate,
  onRemoveLink,
  onLinkSuggestion,
  suggestions,
  associationLine,
  compact = false,
  fill = false,
}: {
  rows: CsvImportPreviewRow[];
  categoryColors: Record<string, string>;
  categoryOptions: { value: string; label: string }[];
  onCategoryChange?: (line: number, category: string) => void;
  onToggleDuplicate?: (line: number, include: boolean) => void;
  onAssociate?: (row: CsvImportPreviewRow, anchor: HTMLElement) => void;
  onRemoveLink?: (line: number, linkId?: string) => void;
  onLinkSuggestion?: (line: number, recurrenceId: string) => void;
  suggestions?: Map<number, Recurrence>;
  associationLine?: number;
  compact?: boolean;
  /** Ocupa el alto restante del modal y desplaza la lista por dentro. */
  fill?: boolean;
}) {
  const visible = useMemo(() => {
    const limit = compact ? 20 : 500;
    return [...rows]
      .sort((a, b) => {
        if (a.date === b.date) return 0;
        if (!a.date) return 1;
        if (!b.date) return -1;
        return b.date.localeCompare(a.date);
      })
      .slice(0, limit);
  }, [rows, compact]);

  const groups = useMemo(() => {
    const byDate = new Map<string, CsvImportPreviewRow[]>();
    for (const row of visible) {
      const key = row.date ?? '';
      const group = byDate.get(key);
      if (group) {
        group.push(row);
      } else {
        byDate.set(key, [row]);
      }
    }
    return [...byDate.entries()];
  }, [visible]);

  const todayKey = toBusinessKey(appNow());
  const yesterdayKey = toBusinessKey(subDays(appNow(), 1));
  const dayLabel = (date: string) => {
    if (!date) return 'Sin fecha';
    if (date === todayKey) return 'Hoy';
    if (date === yesterdayKey) return 'Ayer';
    const label = format(parseISO(date), 'EEE d MMM', { locale: es });
    return label.charAt(0).toUpperCase() + label.slice(1);
  };

  return (
    <div className={cn('flex flex-col gap-2', fill && 'min-h-0 flex-1')}>
      <Card
        variant="sunken"
        padding="none"
        className={cn(
          'overflow-y-auto overscroll-contain',
          fill ? 'min-h-0 flex-1' : 'max-h-80 sm:max-h-96',
        )}
        data-preview-scroll
      >
        <div className="px-3 pb-3">
          <Stack gap={5}>
            {groups.map(([date, groupRows]) => {
              const amountWidth = previewAmountColumnWidth(groupRows);
              return (
                <div key={date || 'sin-fecha'}>
                  <p
                    data-day-group
                    data-date={date || undefined}
                    className="pb-1 pl-1 pt-3 text-left text-ui-12-strong text-text-primary"
                  >
                    <span data-day-band>{dayLabel(date)}</span>
                  </p>
                  <Card padding="none" data-day-card className="overflow-hidden">
                    <table className="w-full table-fixed border-separate border-spacing-0 text-left">
                      <tbody>
                        {groupRows.map((row) => (
                          <PreviewRow
                            key={`${row.line}-${row.concept}`}
                            row={row}
                            amountWidth={amountWidth}
                            categoryColors={categoryColors}
                            categoryOptions={categoryOptions}
                            onCategoryChange={onCategoryChange}
                            onToggleDuplicate={onToggleDuplicate}
                            onAssociate={onAssociate}
                            onRemoveLink={onRemoveLink}
                            onLinkSuggestion={onLinkSuggestion}
                            suggestedRecurrence={suggestions?.get(row.line)}
                            associationOpen={associationLine === row.line}
                          />
                        ))}
                      </tbody>
                    </table>
                  </Card>
                </div>
              );
            })}
          </Stack>
        </div>
      </Card>
      {rows.length > visible.length ? (
        <p className="text-ui-10 text-text-tertiary">
          Mostrando {visible.length} de {rows.length} filas.
        </p>
      ) : null}
    </div>
  );
}

function previewAmountLabel(row: CsvImportPreviewRow): string {
  if (row.amountMinor === null) return '—';
  const value = row.type === 'expense' ? -Math.abs(row.amountMinor) : row.amountMinor;
  return formatMinor(value, row.currency, { signed: Boolean(row.type) });
}

/**
 * Reserva a la columna del importe solo el ancho del importe más largo del día,
 * para que el concepto pueda truncarse sin desbordar la fila.
 */
function previewAmountColumnWidth(rows: CsvImportPreviewRow[]): string {
  const longest = rows.reduce((max, row) => Math.max(max, previewAmountLabel(row).length), 0);
  return `calc(${longest + 2}ch + 2rem)`;
}

function PreviewRow({
  row,
  amountWidth,
  categoryColors,
  categoryOptions,
  onCategoryChange,
  onToggleDuplicate,
  onAssociate,
  onRemoveLink,
  onLinkSuggestion,
  suggestedRecurrence,
  associationOpen = false,
}: {
  row: CsvImportPreviewRow;
  amountWidth: string;
  categoryColors: Record<string, string>;
  categoryOptions: { value: string; label: string }[];
  onCategoryChange?: (line: number, category: string) => void;
  onToggleDuplicate?: (line: number, include: boolean) => void;
  onAssociate?: (row: CsvImportPreviewRow, anchor: HTMLElement) => void;
  onRemoveLink?: (line: number, linkId?: string) => void;
  onLinkSuggestion?: (line: number, recurrenceId: string) => void;
  suggestedRecurrence?: Recurrence;
  associationOpen?: boolean;
}) {
  const hasError = Boolean(row.error);
  const currentCategory = row.category || 'Otros';
  const baseOptions = categoryOptions.some((option) => option.value === currentCategory)
    ? categoryOptions
    : [...categoryOptions, { value: currentCategory, label: currentCategory }];
  const options = baseOptions.map((option) => ({
    ...option,
    icon: categoryColors[option.value] ? (
      <CategoryDot color={categoryColors[option.value]} />
    ) : undefined,
  }));
  const duplicate = row.duplicate;
  const linked = duplicate?.kind === 'linked';
  const duplicateLabel = linked
    ? 'Asociado a un gasto'
    : duplicate?.kind === 'exact'
      ? 'Duplicado exacto'
      : 'Posible duplicado';

  return (
    <tr className={hasError ? 'bg-status-danger/5' : undefined}>
      <td className="w-full max-w-0 px-4 py-3 align-middle">
        <div className="min-w-0 text-left">
          <span
            data-concept
            className="block truncate text-ui-14-strong text-text-primary"
            title={row.concept || undefined}
          >
            {row.concept || 'Sin concepto'}
          </span>

          <div className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <span className="flex min-w-0 items-center gap-1.5 text-ui-11 text-text-secondary">
              {hasError ? (
                <span className="inline-flex min-w-0 items-center gap-1 text-status-danger-text">
                  <IconWarning size={16} className="shrink-0" />
                  <span className="truncate" title={row.error ?? undefined}>
                    {row.error}
                  </span>
                </span>
              ) : (
                <>
                  {onCategoryChange ? (
                    <SelectInline
                      ariaLabel={`Categoría de ${row.concept || 'movimiento'}`}
                      value={currentCategory}
                      onChange={(category) => onCategoryChange(row.line, category)}
                      options={options}
                      compactIcon
                      className="max-w-full"
                    />
                  ) : (
                    <span className="flex min-w-0 items-center gap-1.5">
                      {categoryColors[currentCategory] ? (
                        <CategoryDot color={categoryColors[currentCategory]} />
                      ) : null}
                      <span className="truncate">{currentCategory}</span>
                    </span>
                  )}
                </>
              )}
            </span>

            {!hasError ? (
              <span className="flex shrink-0 items-center gap-2 text-ui-10">
                {duplicate ? (
                  <>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 whitespace-nowrap',
                        linked
                          ? 'text-status-info-text'
                          : duplicate.kind === 'possible'
                            ? 'text-status-warning-text'
                            : 'text-text-secondary',
                      )}
                      title={duplicate.reason}
                      aria-label={`${duplicateLabel}: ${duplicate.reason}`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      {duplicateLabel}
                    </span>
                    {linked ? (
                      duplicate.linkId && onRemoveLink ? (
                        <button
                          type="button"
                          onClick={() => onRemoveLink(row.line, duplicate.linkId!)}
                          data-associate-row={row.line}
                          className="text-ui-10-strong text-text-secondary underline-offset-2 hover:text-text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                        >
                          Quitar vínculo
                        </button>
                      ) : null
                    ) : onToggleDuplicate ? (
                      <button
                        type="button"
                        onClick={() => onToggleDuplicate(row.line, !row.includeDuplicate)}
                        className="text-ui-10-strong text-accent-strong underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      >
                        {row.includeDuplicate ? 'Omitir' : 'Importar igualmente'}
                      </button>
                    ) : null}
                  </>
                ) : row.recurrenceAssociation || suggestedRecurrence ? null : onAssociate ? (
                  <button
                    type="button"
                    onClick={(event) => onAssociate(row, event.currentTarget)}
                    aria-label="Asociar a gasto o recurrencia"
                    data-associate-line={row.line}
                    className={cn(
                      'whitespace-nowrap text-ui-10-strong text-accent-strong underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                      associationOpen && 'relative z-50',
                    )}
                  >
                    Asociar
                  </button>
                ) : null}
              </span>
            ) : null}
          </div>

          {row.recurrenceAssociation ? (
            <div className="mt-1 flex min-w-0 items-center gap-2 text-ui-10 text-text-secondary">
              <span className="inline-flex shrink-0 items-center gap-1 text-status-info-text">
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                Recurrencia
              </span>
              <span className="min-w-0 flex-1 truncate" title={row.recurrenceAssociation.reason}>
                se importará vinculada a «{row.recurrenceAssociation.recurrence.concept}».
              </span>
              {onRemoveLink ? (
                <button
                  type="button"
                  onClick={() =>
                    onRemoveLink(row.line, row.recurrenceAssociation?.linkId ?? undefined)
                  }
                  data-associate-row={row.line}
                  className="shrink-0 text-ui-10-strong text-text-secondary underline-offset-2 hover:text-text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  Quitar vínculo
                </button>
              ) : null}
            </div>
          ) : null}

          {!hasError && suggestedRecurrence && !row.duplicate && !row.recurrenceAssociation ? (
            <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-ui-10">
              <span className="inline-flex min-w-0 flex-1 basis-40 items-center gap-1 text-status-info-text">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
                <span
                  className="truncate"
                  title={`Coincide con la recurrencia «${suggestedRecurrence.concept}»`}
                >
                  Parece «{suggestedRecurrence.concept}»
                </span>
              </span>
              <span className="ml-auto flex shrink-0 items-center gap-2">
                {onLinkSuggestion ? (
                  <button
                    type="button"
                    onClick={() => onLinkSuggestion(row.line, suggestedRecurrence.id)}
                    aria-label={`Vincular con ${suggestedRecurrence.concept}`}
                    className="text-ui-10-strong text-accent-strong underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    Vincular
                  </button>
                ) : null}
                {onAssociate ? (
                  <button
                    type="button"
                    onClick={(event) => onAssociate(row, event.currentTarget)}
                    aria-label={`Cambiar asociación de ${row.concept || 'movimiento'}`}
                    data-associate-line={row.line}
                    className={cn(
                      'text-ui-10-strong text-text-secondary underline-offset-2 hover:text-text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                      associationOpen && 'relative z-50',
                    )}
                  >
                    Cambiar
                  </button>
                ) : null}
              </span>
            </div>
          ) : null}
        </div>
      </td>
      <td className="whitespace-nowrap px-4 py-3 align-middle" style={{ width: amountWidth }}>
        <div
          className={cn(
            'flex h-10 items-center justify-end text-right',
            row.duplicate && !row.includeDuplicate && 'opacity-50',
          )}
        >
          {row.amountMinor === null ? (
            <span className="text-ui-14-strong text-text-tertiary">—</span>
          ) : (
            <Amount
              minor={row.amountMinor}
              currency={row.currency}
              type={row.type ?? undefined}
              signed={Boolean(row.type)}
              className="text-ui-14-strong"
            />
          )}
        </div>
      </td>
    </tr>
  );
}
