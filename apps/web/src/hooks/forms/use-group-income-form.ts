'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  memberIncomeMinor,
  monthKeyOfDate,
  resolveCurrentMember,
  updateGroupMemberIncome,
  updateGroupMemberRecurrenceSelection,
  type Group,
  type Member,
  type Recurrence,
} from '@akari/domain';
import { useToast } from '@akari/ui';
import { useData } from '../../components/providers';
import { useAccounts } from '../data/accounts';
import { useRecurrences } from '../data/recurrences';
import { useSettings } from '../data/settings';
import { appTodayKey } from '../../lib/clock';
import { currentUserName } from '../../lib/current-user';
import { errorMessage } from '../../lib/format';
import {
  incomeRecurrenceOptions,
  initialMemberIncomeDrafts,
  isInvalidMemberIncome,
  parseMemberIncome,
  type IncomeRecurrenceOption,
  type MemberIncomeDraft,
} from '../../lib/group-detail';

function draftIncomeMinor(
  member: Member,
  draft: MemberIncomeDraft,
  group: Group,
  recurrences: Recurrence[],
  month: string,
): number {
  if (member.accountId) {
    return memberIncomeMinor(
      {
        ...member,
        incomeMode: 'recurrences',
        incomeRecurrenceIds: draft.selectedRecurrenceIds,
      },
      recurrences,
      group.currency,
      month,
    );
  }
  const raw = draft.manualIncome.trim();
  return raw ? (parseMemberIncome(raw, group.currency) ?? 0) : 0;
}

export function useGroupIncomeForm({
  group,
  onSaved,
  onSavingChange,
}: {
  group: Group;
  onSaved?: () => void;
  onSavingChange?: (saving: boolean) => void;
}) {
  const { repositories } = useData();
  const { toast } = useToast();
  const settings = useSettings();
  const recurrencesQuery = useRecurrences();
  const accountsQuery = useAccounts();
  const recurrences = useMemo(() => recurrencesQuery ?? [], [recurrencesQuery]);
  const accounts = useMemo(() => accountsQuery ?? [], [accountsQuery]);
  const editableMemberId = resolveCurrentMember(group, currentUserName(settings))?.id ?? null;
  const month = monthKeyOfDate(appTodayKey());
  const [drafts, setDrafts] = useState<Record<string, MemberIncomeDraft>>(() =>
    initialMemberIncomeDrafts(group, recurrences, month),
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!recurrencesQuery) return;
    setDrafts(initialMemberIncomeDrafts(group, recurrencesQuery, month));
  }, [group, recurrencesQuery, month]);

  const optionsByMember = useMemo(
    () =>
      Object.fromEntries(
        group.members.map((member) => [
          member.id,
          incomeRecurrenceOptions(recurrences, member.accountId, group.currency, month),
        ]),
      ) as Record<string, IncomeRecurrenceOption[]>,
    [group.currency, group.members, month, recurrences],
  );

  const resolvedIncomes = useMemo(
    () =>
      Object.fromEntries(
        group.members.map((member) => {
          const draft = drafts[member.id];
          return [
            member.id,
            draft ? draftIncomeMinor(member, draft, group, recurrences, month) : 0,
          ];
        }),
      ) as Record<string, number>,
    [drafts, group, month, recurrences],
  );

  const toggleRecurrence = (memberId: string, recurrenceId: string, checked: boolean) => {
    setError(null);
    setDrafts((current) => {
      const draft = current[memberId];
      if (!draft) return current;
      const selectedRecurrenceIds = checked
        ? [...new Set([...draft.selectedRecurrenceIds, recurrenceId])]
        : draft.selectedRecurrenceIds.filter((id) => id !== recurrenceId);
      return {
        ...current,
        [memberId]: { ...draft, selectedRecurrenceIds },
      };
    });
  };

  const setManualIncome = (memberId: string, manualIncome: string) => {
    setError(null);
    setDrafts((current) => {
      const draft = current[memberId];
      if (!draft) return current;
      return { ...current, [memberId]: { ...draft, manualIncome } };
    });
  };

  const submit = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    const editableMember = group.members.find((member) => member.id === editableMemberId);
    const editableDraft = editableMember ? drafts[editableMember.id] : undefined;
    if (!editableMember || !editableDraft) {
      onSaved?.();
      return;
    }
    if (!editableMember.accountId) {
      const raw = editableDraft.manualIncome.trim();
      const minor = raw ? parseMemberIncome(raw, group.currency) : null;
      if (isInvalidMemberIncome(raw, minor)) {
        setError(`Revisa el valor manual de ${editableMember.name}`);
        return;
      }
    }

    setSaving(true);
    onSavingChange?.(true);
    try {
      if (editableMember.accountId) {
        await updateGroupMemberRecurrenceSelection(
          repositories,
          group.id,
          editableMember.id,
          editableDraft.selectedRecurrenceIds,
        );
      } else {
        const raw = editableDraft.manualIncome.trim();
        const minor = raw ? parseMemberIncome(raw, group.currency) : null;
        if ((minor ?? 0) !== (editableMember.monthlyIncomeMinor ?? 0)) {
          await updateGroupMemberIncome(repositories, group.id, editableMember.id, minor);
        }
      }
      toast({ title: 'Ingresos actualizados', tone: 'success' });
      onSaved?.();
    } catch (saveError) {
      setError(errorMessage(saveError, 'No se han podido guardar los ingresos'));
    } finally {
      setSaving(false);
      onSavingChange?.(false);
    }
  };

  return {
    drafts,
    accounts,
    editableMemberId,
    optionsByMember,
    resolvedIncomes,
    error,
    saving,
    toggleRecurrence,
    setManualIncome,
    submit,
  };
}
