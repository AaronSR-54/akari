'use client';

import { useState } from 'react';
import { useGroupsOverview, useSettings } from '../../hooks';
import { currentUserName } from '../../lib/current-user';
import { groupSummaryRows, sortGroupRows } from '../../lib/group-summary';

export function useGroupsScreen() {
  const summaries = useGroupsOverview();
  const settings = useSettings();
  const [creating, setCreating] = useState(false);
  const [contactsOpen, setContactsOpen] = useState(false);
  const memberName = currentUserName(settings);

  const loading = !summaries || !settings;
  const rows =
    summaries && settings ? sortGroupRows(groupSummaryRows(summaries, memberName)) : [];
  const pendingCount = rows.filter((row) => row.view.kind !== 'settled').length;

  return {
    summaries,
    settings,
    creating,
    setCreating,
    contactsOpen,
    setContactsOpen,
    rows,
    pendingCount,
    loading,
  };
}
