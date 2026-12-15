'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Group, GroupExpense } from '@akari/domain';
import { useGroupSummary } from '../../hooks';

export function useGroupExpenseDialog({
  group,
  groups,
  memberIncomes,
  expense,
  onClose,
}: {
  group?: Group;
  groups?: Group[];
  memberIncomes?: Record<string, number>;
  expense: GroupExpense | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const selectingGroup = !group;
  const automaticGroupId = groups?.length === 1 ? groups[0]!.id : '';
  const effectiveGroupId = group?.id ?? (selectedGroupId || automaticGroupId);
  const summary = useGroupSummary(selectingGroup ? effectiveGroupId : '');
  const activeGroup = group ?? summary?.group ?? null;
  const activeIncomes = memberIncomes ?? summary?.memberIncomes ?? {};
  const noGroups = selectingGroup && groups !== undefined && groups.length === 0;

  const close = () => {
    setSaving(false);
    onClose();
  };

  const goToGroups = () => {
    close();
    router.push('/grupos');
  };

  const title = expense ? 'Editar gasto' : 'Nuevo gasto grupal';
  const hasForm = Boolean(activeGroup);

  return {
    saving,
    setSaving,
    selectedGroupId,
    setSelectedGroupId,
    selectingGroup,
    effectiveGroupId,
    activeGroup,
    activeIncomes,
    noGroups,
    close,
    goToGroups,
    title,
    hasForm,
  };
}
