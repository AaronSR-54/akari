'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  deleteCsvImportLink,
  importMovements,
  inferCsvMapping,
  saveCsvImportLink,
  saveCsvImportProfile,
  type BankId,
  type CsvImportLink,
  type CsvImportProfile,
  type CsvImportSummary,
  type CsvInference,
  type CsvMapping,
  type CsvPresetMatch,
  type CsvTable,
  type Recurrence,
} from '@akari/domain';
import {
  buildCsvBasePreview,
  buildCsvPreviewRows,
  countCsvPreviewRows,
  csvImportRows,
  csvProfileId,
  isCsvMappingComplete,
  type CsvImportPreviewRow,
  type CsvPreviewCounts,
  type CsvRecurrenceOverride,
} from '../../lib/csv-import';
import { useAccounts, useCategories, useMovements, useRecurrences, useSettings } from '..';
import { readMovementFile, type MovementFileKind } from '../../lib/import-file';
import { useData } from '../../components/providers';

export { isCsvMappingComplete } from '../../lib/csv-import';
export type { CsvImportPreviewRow, CsvPreviewCounts } from '../../lib/csv-import';

export type CsvImportStep = 'file' | 'format' | 'preview' | 'result';

export type CsvImportFlow = {
  step: CsvImportStep;
  fileName: string;
  fileKind: MovementFileKind;
  table: CsvTable | null;
  inference: CsvInference | null;
  preset: CsvPresetMatch | null;
  mapping: CsvMapping | null;
  accountId: string;
  preview: CsvImportPreviewRow[];
  counts: CsvPreviewCounts;
  profiles: CsvImportProfile[];
  summary: CsvImportSummary | null;
  error: string | null;
  busy: boolean;
  setAccountId: (id: string) => void;
  setRowCategory: (line: number, category: string) => void;
  setRowDuplicateIncluded: (line: number, include: boolean) => void;
  associateRow: (line: number, movementId: string) => Promise<void>;
  associateRowToRecurrence: (line: number, recurrenceId: string) => Promise<void>;
  removeLink: (line: number, linkId?: string) => Promise<void>;
  recurrences: Recurrence[];
  loadFile: (file: File) => Promise<void>;
  applyPreset: (match: CsvPresetMatch) => void;
  applyProfile: (profile: CsvImportProfile) => void;
  updateMapping: (mapping: CsvMapping) => void;
  editMapping: () => void;
  showPreview: () => void;
  saveCurrentProfile: (label: string, bankId?: BankId) => Promise<string>;
  confirm: () => Promise<CsvImportSummary | null>;
  reset: () => void;
};

/**
 * Estado headless del flujo de importación: lee el archivo, detecta el formato,
 * calcula la vista previa y confirma la importación. La UI solo pinta.
 */
export function useCsvImportFlow(defaultAccountId = ''): CsvImportFlow {
  const { repositories } = useData();
  const accounts = useAccounts();
  const settings = useSettings();
  const categories = useCategories();

  const [step, setStep] = useState<CsvImportStep>('file');
  const [fileName, setFileName] = useState('');
  const [fileKind, setFileKind] = useState<MovementFileKind>('csv');
  const [table, setTable] = useState<CsvTable | null>(null);
  const [inference, setInference] = useState<CsvInference | null>(null);
  const [preset, setPreset] = useState<CsvPresetMatch | null>(null);
  const [mapping, setMapping] = useState<CsvMapping | null>(null);
  const [categoryOverrides, setCategoryOverrides] = useState<Record<number, string>>({});
  const [includedDuplicates, setIncludedDuplicates] = useState<Record<number, boolean>>({});
  const [recurrenceOverrides, setRecurrenceOverrides] = useState<
    Record<number, CsvRecurrenceOverride>
  >({});
  const [links, setLinks] = useState<CsvImportLink[]>([]);
  const [accountId, setAccountId] = useState(defaultAccountId);
  const [summary, setSummary] = useState<CsvImportSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const account = accounts?.find((item) => item.id === accountId);
  const currency = account?.currency ?? settings?.primaryCurrency ?? 'EUR';
  const movements = useMovements(accountId || undefined);
  const recurrences = useRecurrences(accountId || undefined);
  const categoryNames = useMemo(
    () => (categories ?? []).map((category) => category.name),
    [categories],
  );
  const storedLinks = useMemo(() => settings?.csvImportLinks ?? [], [settings]);

  useEffect(() => {
    setLinks(storedLinks);
  }, [storedLinks]);

  const basePreview = useMemo(() => {
    if (!mapping || !table) return [];
    return buildCsvBasePreview({
      mapping,
      table,
      currency,
      categories: categoryNames,
      categoryOverrides,
    });
  }, [mapping, table, currency, categoryNames, categoryOverrides]);

  const preview = useMemo<CsvImportPreviewRow[]>(
    () =>
      buildCsvPreviewRows({
        rows: basePreview,
        accountId,
        movements: movements ?? [],
        recurrences: recurrences ?? [],
        links,
        includedDuplicates,
        recurrenceOverrides,
      }),
    [
      basePreview,
      accountId,
      movements,
      recurrences,
      links,
      includedDuplicates,
      recurrenceOverrides,
    ],
  );

  const counts = useMemo<CsvPreviewCounts>(
    () => countCsvPreviewRows(preview),
    [preview],
  );

  const setRowCategory = useCallback((line: number, category: string) => {
    setCategoryOverrides((current) => ({ ...current, [line]: category }));
  }, []);

  const setRowDuplicateIncluded = useCallback((line: number, include: boolean) => {
    setIncludedDuplicates((current) => ({ ...current, [line]: include }));
  }, []);

  const associateRow = useCallback(
    async (line: number, movementId: string) => {
      const row = basePreview.find((item) => item.line === line);
      if (!row || !accountId) return;
      if (!row.type || row.amountMinor === null) return;
      const next = await saveCsvImportLink(repositories, {
        accountId,
        movementId,
        concept: row.concept,
        amountMinor: row.amountMinor,
        type: row.type,
        currency: row.currency,
      });
      setRecurrenceOverrides((current) => ({ ...current, [line]: null }));
      setLinks(next.csvImportLinks ?? []);
    },
    [accountId, basePreview, repositories],
  );

  const associateRowToRecurrence = useCallback(
    async (line: number, recurrenceId: string) => {
      const row = basePreview.find((item) => item.line === line);
      if (!row || !accountId) return;
      if (!row.type || row.amountMinor === null) return;
      const next = await saveCsvImportLink(repositories, {
        accountId,
        recurrenceId,
        concept: row.concept,
        amountMinor: row.amountMinor,
        type: row.type,
        currency: row.currency,
      });
      const link = (next.csvImportLinks ?? []).find(
        (item) =>
          item.recurrenceId === recurrenceId &&
          item.type === row.type &&
          item.currency.toUpperCase() === row.currency.toUpperCase() &&
          item.amountMinor === row.amountMinor,
      );
      setRecurrenceOverrides((current) => ({
        ...current,
        [line]: { recurrenceId, linkId: link?.id },
      }));
      setLinks(next.csvImportLinks ?? []);
    },
    [accountId, basePreview, repositories],
  );

  const removeLink = useCallback(
    async (line: number, linkId?: string) => {
      setRecurrenceOverrides((current) => ({ ...current, [line]: null }));
      if (!linkId) return;
      const next = await deleteCsvImportLink(repositories, linkId);
      setLinks(next.csvImportLinks ?? []);
    },
    [repositories],
  );

  const changeAccount = useCallback((id: string) => {
    setAccountId(id);
    setCategoryOverrides({});
    setIncludedDuplicates({});
    setRecurrenceOverrides({});
  }, []);

  const loadFile = useCallback(
    async (file: File) => {
      setBusy(true);
      setError(null);
      setSummary(null);
      setCategoryOverrides({});
      setIncludedDuplicates({});
      setRecurrenceOverrides({});
      try {
        const { table: parsed, kind } = await readMovementFile(file);
        const nextInference = inferCsvMapping(parsed.header, parsed.delimiter);
        const saved = settings?.csvImportProfiles?.find(
          (profile) => profile.bankId && profile.bankId === nextInference.best?.preset.bankId,
        );
        const nextMapping = saved?.mapping ?? nextInference.best?.mapping ?? nextInference.manual;

        setFileName(file.name);
        setFileKind(kind);
        setTable(parsed);
        setInference(nextInference);
        setPreset(nextInference.best);
        setMapping(nextMapping);
        setStep(nextMapping ? 'preview' : 'format');
      } catch (cause) {
        setTable(null);
        setInference(null);
        setPreset(null);
        setMapping(null);
        setStep('file');
        setError(cause instanceof Error ? cause.message : 'No se ha podido leer el archivo');
      } finally {
        setBusy(false);
      }
    },
    [settings],
  );

  const applyPreset = useCallback((match: CsvPresetMatch) => {
    setPreset(match);
    setMapping(match.mapping);
    setCategoryOverrides({});
    setIncludedDuplicates({});
    setRecurrenceOverrides({});
    setStep('preview');
  }, []);

  const applyProfile = useCallback((profile: CsvImportProfile) => {
    setPreset(null);
    setMapping(profile.mapping);
    setCategoryOverrides({});
    setIncludedDuplicates({});
    setRecurrenceOverrides({});
    setStep('preview');
  }, []);

  const updateMapping = useCallback((next: CsvMapping) => {
    setMapping(next);
    setCategoryOverrides({});
    setIncludedDuplicates({});
    setRecurrenceOverrides({});
  }, []);

  const editMapping = useCallback(() => {
    setSummary(null);
    setStep('format');
  }, []);

  const showPreview = useCallback(() => {
    if (!isCsvMappingComplete(mapping)) {
      setError('Asigna al menos fecha, concepto e importe');
      return;
    }
    setError(null);
    setStep('preview');
  }, [mapping]);

  const saveCurrentProfile = useCallback(
    async (label: string, bankId?: BankId) => {
      if (!mapping) throw new Error('No hay un mapeo que guardar');
      const id = csvProfileId(label, bankId);
      await saveCsvImportProfile(repositories, { id, label, bankId, mapping });
      return id;
    },
    [mapping, repositories],
  );

  const confirm = useCallback(async () => {
    if (!accountId) {
      setError('Elige una cuenta destino');
      return null;
    }
    if (!isCsvMappingComplete(mapping)) {
      setError('Asigna al menos fecha, concepto e importe');
      return null;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await importMovements(repositories, {
        accountId,
        rows: csvImportRows(preview),
      });
      setSummary(result);
      setStep('result');
      return result;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se ha podido importar');
      return null;
    } finally {
      setBusy(false);
    }
  }, [accountId, mapping, preview, repositories]);

  const reset = useCallback(() => {
    setStep('file');
    setFileName('');
    setFileKind('csv');
    setTable(null);
    setInference(null);
    setPreset(null);
    setMapping(null);
    setCategoryOverrides({});
    setIncludedDuplicates({});
    setRecurrenceOverrides({});
    setAccountId(defaultAccountId);
    setSummary(null);
    setError(null);
    setBusy(false);
  }, [defaultAccountId]);

  return {
    step,
    fileName,
    fileKind,
    table,
    inference,
    preset,
    mapping,
    accountId,
    preview,
    counts,
    profiles: settings?.csvImportProfiles ?? [],
    summary,
    error,
    busy,
    recurrences: recurrences ?? [],
    setAccountId: changeAccount,
    setRowCategory,
    setRowDuplicateIncluded,
    associateRow,
    associateRowToRecurrence,
    removeLink,
    loadFile,
    applyPreset,
    applyProfile,
    updateMapping,
    editMapping,
    showPreview,
    saveCurrentProfile,
    confirm,
    reset,
  };
}
