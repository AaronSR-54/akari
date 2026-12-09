'use client';

import { useState } from 'react';
import { Badge, Button, Card, Grid, Icon, Stack, StatePage } from '@akari/ui';
import { useGroupsOverview, useSettings } from '../../hooks';
import { currentUserName } from '../../lib/current-user';
import { ContactsDialog } from '../../components/contacts-dialog';
import { GroupDialog } from '../../components/group-dialog';
import {
  GroupTile,
  GroupTotals,
  groupSummaryRows,
  sortGroupRows,
  sumGroupTotals,
  type GroupSummaryRow,
} from '../../components/group-summary';
import { PageTitle } from '../../components/page-title';
import { PageHeaderResponsive } from '../../components/page-header-responsive';
import { HeadingMeta } from '../../components/heading-meta';
import { PageLoader } from '../../components/page-loader';

function GroupBalance({
  rows,
  pendingCount,
}: {
  rows: GroupSummaryRow[];
  pendingCount: number;
}) {
  const totals = sumGroupTotals(rows);

  return (
    <Card className="flex flex-col gap-4" data-panel="groups-balance">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-ui-13-strong text-text-primary">Balance de grupos</h2>
          {pendingCount > 0 ? (
            <Badge tone="warning">
              {pendingCount} {pendingCount === 1 ? 'pendiente' : 'pendientes'}
            </Badge>
          ) : (
            <Badge tone="positive">Al día</Badge>
          )}
        </div>
      </div>
      {totals.length > 0 ? (
        <GroupTotals rows={rows} size="page" />
      ) : pendingCount > 0 ? (
        <p className="flex items-center gap-2 text-ui-11 text-text-secondary">
          <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-status-info" />
          Las liquidaciones pendientes son entre otros miembros.
        </p>
      ) : (
        <p className="flex items-center gap-2 rounded-lg bg-status-positive-soft px-4 py-3 text-ui-11 text-status-positive-text">
          <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-status-positive" />
          Todo saldado. No hay liquidaciones pendientes.
        </p>
      )}
    </Card>
  );
}

export function GroupsScreen() {
  const summaries = useGroupsOverview();
  const settings = useSettings();
  const [creating, setCreating] = useState(false);
  const [contactsOpen, setContactsOpen] = useState(false);
  const memberName = currentUserName(settings);

  if (!summaries || !settings) {
    return <PageLoader />;
  }

  const rows = sortGroupRows(groupSummaryRows(summaries, memberName));
  const pendingCount = rows.filter((row) => row.view.kind !== 'settled').length;

  return (
    <div>
      <PageTitle title="Grupos" />
      <Stack gap={5}>
        <div className="hidden md:block">
          <PageHeaderResponsive title="Grupos" />
        </div>
        <h1 className="text-ui-28-bold text-text-primary md:hidden">Grupos</h1>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <HeadingMeta
            label={`${summaries.length} ${summaries.length === 1 ? 'grupo' : 'grupos'}`}
            detail="Gastos y liquidaciones"
          />
          <div className="flex items-center gap-2">
            <Button
              variant="tertiary"
              size="sm"
              icon={<Icon name="users" size={18} />}
              onClick={() => setContactsOpen(true)}
              className="flex-1 sm:flex-none"
            >
              Contactos
            </Button>
            <Button
              size="sm"
              icon={<Icon name="add" size={18} />}
              onClick={() => setCreating(true)}
              className="flex-1 sm:flex-none"
            >
              Crear grupo
            </Button>
          </div>
        </div>
        {rows.length === 0 ? (
          <StatePage
            layout="panel"
            type="empty"
            title="Todavía no hay grupos"
            description="Crea un grupo con las personas con las que compartes gastos y empieza a repartir."
            primaryAction={<Button onClick={() => setCreating(true)}>Crear grupo</Button>}
          />
        ) : (
          <>
            <GroupBalance rows={rows} pendingCount={pendingCount} />
            <Grid columns={3} className="gap-3" data-panel="groups-list">
              {rows.map((row) => (
                <div key={row.summary.group.id} className="rounded-xl bg-surface-sunken p-2.5">
                  <GroupTile row={row} size="page" titleAs="h2" />
                </div>
              ))}
            </Grid>
          </>
        )}
      </Stack>
      <GroupDialog open={creating} onClose={() => setCreating(false)} />
      {contactsOpen ? <ContactsDialog open onClose={() => setContactsOpen(false)} /> : null}
    </div>
  );
}
