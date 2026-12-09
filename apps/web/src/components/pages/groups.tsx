'use client';

import Link from 'next/link';
import { useState } from 'react';
import { formatMinor, memberSettlementPosition, resolveCurrentMember } from '@akari/domain';
import { Button, Card, Grid, Icon, Stack, StatePage } from '@akari/ui';
import { useGroupSummary, useGroups, useSettings } from '../../hooks';
import { currentUserName } from '../../lib/current-user';
import { groupPositionDotClass, groupPositionView } from '../../lib/group-position';
import { ContactsDialog } from '../../components/contacts-dialog';
import { GroupDialog } from '../../components/group-dialog';
import { PageTitle } from '../../components/page-title';
import { PageHeaderResponsive } from '../../components/page-header-responsive';
import { HeadingMeta } from '../../components/heading-meta';
import { PageLoader } from '../../components/page-loader';

function GroupCard({
  groupId,
  name,
  currency,
  memberCount,
  currentMemberName,
}: {
  groupId: string;
  name: string;
  currency: string;
  memberCount: number;
  currentMemberName: string;
}) {
  const summary = useGroupSummary(groupId);
  const member = summary ? resolveCurrentMember(summary.group, currentMemberName) : undefined;
  const position =
    summary && member ? memberSettlementPosition(summary.settlement, member.id) : null;
  const view = summary
    ? groupPositionView({ position, pendingTotalMinor: summary.pendingTotalMinor })
    : null;

  return (
    <Link
      href={`/grupos/${groupId}`}
      className="block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
    >
      <Card
        padding="md"
        className="flex h-full flex-col justify-between gap-4 transition-colors duration-fast hover:bg-surface-sunken"
      >
        <div className="min-w-0">
          <h2 className="truncate text-ui-16-bold text-text-primary">{name}</h2>
          <p className="text-ui-11 text-text-secondary">
            {memberCount} {memberCount === 1 ? 'miembro' : 'miembros'} · {currency}
          </p>
        </div>
        <div>
          <p className="flex items-center gap-1.5 text-ui-10 text-text-secondary">
            {view ? (
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${groupPositionDotClass[view.kind]}`}
              />
            ) : null}
            {view?.label ?? 'Cargando…'}
          </p>
          <p className="font-tabular text-ui-24-bold text-text-primary">
            {view ? formatMinor(view.amountMinor, currency) : '—'}
          </p>
        </div>
      </Card>
    </Link>
  );
}

export function GroupsScreen() {
  const groups = useGroups();
  const settings = useSettings();
  const [creating, setCreating] = useState(false);
  const [contactsOpen, setContactsOpen] = useState(false);
  const memberName = currentUserName(settings);

  if (!groups) {
    return <PageLoader />;
  }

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
            label={`${groups.length} ${groups.length === 1 ? 'grupo' : 'grupos'}`}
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
        {groups.length === 0 ? (
          <StatePage
            layout="panel"
            type="empty"
            title="Todavía no hay grupos"
            description="Crea un grupo con las personas con las que compartes gastos y empieza a repartir."
            primaryAction={<Button onClick={() => setCreating(true)}>Crear grupo</Button>}
          />
        ) : (
          <Grid columns={3}>
            {groups.map((group) => (
              <GroupCard
                key={group.id}
                groupId={group.id}
                name={group.name}
                currency={group.currency}
                memberCount={group.members.length}
                currentMemberName={memberName}
              />
            ))}
          </Grid>
        )}
      </Stack>
      <GroupDialog open={creating} onClose={() => setCreating(false)} />
      {contactsOpen ? <ContactsDialog open onClose={() => setContactsOpen(false)} /> : null}
    </div>
  );
}
