'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  deleteCsvImportLink,
  importMovements,
  inferCsvMapping,
  markCsvDuplicates,
  normalizeCsvRows,
  saveCsvImportLink,
  saveCsvImportProfile,
  type BankId,
  type CsvImportLink,
  type CsvImportProfile,
  type CsvImportSummary,
  type CsvInference,
  type CsvMapping,
  type CsvPresetMatch,
  type CsvPreviewRow,
  type CsvRecurrenceAssociation,
  type CsvTable,
  type Recurrence,
} from '@akari/domain';
import { useAccounts, useCategories, useMovements, useRecurrences, useSettings } from './hooks';
import { readMovementFile, type MovementFileKind } from '../lib/import-file';
import { useData } from './providers';

export type CsvImportStep = 'file' | 'format' | 'preview' | 'result';

export function isCsvMappingComplete(mapping: CsvMapping | null): mapping is CsvMapping {
  return Boolean(
    mapping &&
    mapping.columns.date >= 0 &&
    mapping.columns.concept >= 0 &&
    mapping.columns.amount >= 0,
  );
}

export type CsvPreviewCounts = {
  ready: number;
  duplicates: number;
  possible: number;
  invalid: number;
};

export type CsvImportPreviewRow = CsvPreviewRow & {
  /** Falso cuando la persona mantiene omitida una fila duplicada. */
  includeDuplicate: boolean;
};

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
    Record<number, { recurrenceId: string; linkId?: string } | null>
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
    const rows = normalizeCsvRows(mapping, table.rows, { currency, categories: categoryNames });
    if (Object.keys(categoryOverrides).length === 0) return rows;
    return rows.map((row) => {
      const category = categoryOverrides[row.line];
      return category ? { ...row, category } : row;
    });
  }, [mapping, table, currency, categoryNames, categoryOverrides]);

  const preview = useMemo<CsvImportPreviewRow[]>(() => {
    const rows = markCsvDuplicates(basePreview, {
      accountId,
      movements: movements ?? [],
      recurrences: recurrences ?? [],
      links,
    });
    return rows.map((row) => {
      const override = recurrenceOverrides[row.line];
      let recurrenceAssociation: CsvRecurrenceAssociation | null = row.recurrenceAssociation;
      if (override !== undefined) {
        const recurrence = override
          ? (recurrences ?? []).find((item) => item.id === override.recurrenceId)
          : undefined;
        recurrenceAssociation = recurrence
          ? {
              recurrence,
              linkId: override?.linkId,
              source: 'manual',
              reason: `Se importará en «${recurrence.concept}».`,
            }
          : null;
      }
      return {
        ...row,
        recurrenceAssociation,
        includeDuplicate: row.duplicate ? Boolean(includedDuplicates[row.line]) : true,
      };
    });
  }, [
    basePreview,
    accountId,
    movements,
    recurrences,
    links,
    includedDuplicates,
    recurrenceOverrides,
  ]);

  const counts = useMemo<CsvPreviewCounts>(() => {
    let ready = 0;
    let duplicates = 0;
    let possible = 0;
    let invalid = 0;
    for (const row of preview) {
      if (row.error || !row.date || row.type === null || row.amountMinor === null) {
        invalid += 1;
        continue;
      }
      if (row.duplicate && !row.includeDuplicate) {
        if (row.duplicate.kind === 'possible') possible += 1;
        else duplicates += 1;
        continue;
      }
      ready += 1;
    }
    return { ready, duplicates, possible, invalid };
  }, [preview]);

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
      const slug = label
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const id = bankId ? `bank:${bankId}` : `custom:${slug || 'perfil'}`;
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
      const rows = preview.map(
        ({ duplicate, includeDuplicate, recurrenceAssociation, ...row }) => ({
          ...row,
          recurrenceId: recurrenceAssociation?.recurrence.id ?? null,
          allowDuplicate: Boolean(duplicate) && includeDuplicate,
          skip: Boolean(duplicate) && !includeDuplicate,
        }),
      );
      const result = await importMovements(repositories, { accountId, rows });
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
