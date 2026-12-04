'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useRef, useState } from 'react';
import {
  AnchoredSelectProvider,
  Banner,
  Modal,
  Stack,
  toBusinessKey,
  useToast,
} from '@akari/ui';
import { useAccounts, useCategories, useCategoryColors, useMovements } from '../hooks';
import { useCsvImportFlow } from '../hooks/screens/use-csv-import';
import { ImportCsvFileStep } from './import-csv-file-step';
import { ImportCsvFormatStep } from './import-csv-format-step';
import { ImportCsvPreviewStep } from './import-csv-preview-step';
import { ImportCsvResultStep } from './import-csv-result-step';
import { ImportCsvFooter } from './import-csv-footer';
import {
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

  const columnValue = (key: 'date' | 'concept' | 'amount') => csvColumnValue(activeMapping, key);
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

  const compactSteps = flow.step === 'format' || flow.step === 'preview';
  const canConfirm = flow.counts.ready > 0 && Boolean(flow.accountId);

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
            : compactSteps
              ? 'flex min-h-0 flex-1 flex-col'
              : undefined
        }
        footer={
          <ImportCsvFooter
            step={flow.step}
            busy={flow.busy}
            canConfirm={canConfirm}
            onCancel={onClose}
            onPickFile={() => fileRef.current?.click()}
            onShowPreview={flow.showPreview}
            onEditMapping={flow.editMapping}
            onConfirm={() => void flow.confirm()}
            onClose={onClose}
            onViewMovements={() => {
              onClose();
              router.push('/movimientos');
            }}
          />
        }
        spacing={compactSteps ? 'compact' : 'default'}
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
            gap={compactSteps ? 2 : 4}
            className={
              flow.step === 'file' ? 'flex-1' : compactSteps ? 'min-h-0 flex-1' : undefined
            }
          >
            {flow.error ? (
              <Banner tone="error" title="No se ha podido continuar">
                {flow.error}
              </Banner>
            ) : null}

            {flow.step === 'file' ? (
              <ImportCsvFileStep
                accounts={accounts}
                balances={balances}
                accountId={flow.accountId}
                onAccountChange={flow.setAccountId}
                onPickFile={() => fileRef.current?.click()}
                busy={flow.busy}
              />
            ) : null}

            {flow.step === 'format' && flow.table ? (
              <ImportCsvFormatStep
                fileKind={flow.fileKind}
                inference={flow.inference}
                preset={flow.preset}
                profiles={flow.profiles}
                mapping={activeMapping}
                columnOptions={columnOptions}
                optionalColumnOptions={optionalColumnOptions}
                columnValue={columnValue}
                optionalColumnValue={optionalColumnValue}
                onColumnChange={setColumn}
                onOptionalColumnChange={setOptionalColumn}
                onApplyPreset={flow.applyPreset}
                onApplyProfile={flow.applyProfile}
                onMappingChange={flow.updateMapping}
                profileName={profileName}
                onProfileNameChange={setProfileName}
                onSaveProfile={() => void saveMapping()}
                savingProfile={savingProfile}
                mappingComplete={isCsvMappingComplete(flow.mapping)}
              />
            ) : null}

            {flow.step === 'preview' ? (
              <ImportCsvPreviewStep
                account={account}
                counts={flow.counts}
                accountId={flow.accountId}
                preview={flow.preview}
                categoryColors={categoryColors}
                categoryOptions={categoryOptions}
                suggestions={suggestions}
                associationLine={matchRow?.line}
                onCategoryChange={flow.setRowCategory}
                onToggleDuplicate={flow.setRowDuplicateIncluded}
                onAssociate={(row, anchor) => {
                  matchAnchorRef.current = anchor;
                  setMatchRow(row);
                }}
                onRemoveLink={(line, linkId) => void removeLink(line, linkId)}
                onLinkSuggestion={(line, recurrenceId) => void linkSuggestion(line, recurrenceId)}
              />
            ) : null}

            {flow.step === 'result' && flow.summary ? (
              <ImportCsvResultStep
                summary={flow.summary}
                preview={flow.preview}
                categoryColors={categoryColors}
                categoryOptions={categoryOptions}
              />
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
