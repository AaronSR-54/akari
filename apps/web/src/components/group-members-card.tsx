'use client';

import type { Group } from '@akari/domain';
import { Avatar, Badge, Button, Card, SectionHeader } from '@akari/ui';
import { initialsFromName } from '../lib/profile';
import { memberRoleLabel } from '../lib/options';

export function GroupMembersCard({
  group,
  memberAccountNames,
  currentMemberId,
  onManage,
}: {
  group: Group;
  memberAccountNames: Record<string, string>;
  currentMemberId?: string | null;
  onManage: () => void;
}) {
  return (
    <Card padding="lg" className="flex flex-col gap-3">
      <SectionHeader
        id="miembros"
        title="Miembros"
        action={
          <div className="flex items-center gap-2">
            <Badge tone="neutral">{group.members.length}</Badge>
            <Button variant="tertiary" size="sm" onClick={onManage}>
              Gestionar
            </Button>
          </div>
        }
      />
      <div className="flex flex-col gap-2.5 rounded-xl bg-surface-sunken p-2.5">
        {group.members.map((member) => {
          const accountName = memberAccountNames[member.id];
          return (
            <div
              key={member.id}
              className="flex items-center gap-3 rounded-lg bg-surface-default px-3 py-2.5"
            >
              <Avatar
                initials={initialsFromName(member.name)}
                size="sm"
                tone="soft"
                label={member.name}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-ui-12-strong text-text-primary">{member.name}</p>
                <p className="truncate text-ui-10 text-text-secondary">
                  {memberRoleLabel(member.role)}
                  {accountName ? ` · ${accountName}` : ' · Manual'}
                </p>
              </div>
              {currentMemberId === member.id ? <Badge tone="neutral">Tú</Badge> : null}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
