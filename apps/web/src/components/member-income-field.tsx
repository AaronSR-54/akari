'use client';

import type { Group, Member } from '@akari/domain';
import { useMemberIncome } from '../hooks/screens/use-group-detail-actions';

/** Campo en línea del ingreso mensual de un miembro. */
export function MemberIncomeField({ group, member }: { group: Group; member: Member }) {
  const { value, setValue, commit } = useMemberIncome({
    groupId: group.id,
    member,
    currency: group.currency,
  });

  return (
    <>
      <span className="text-ui-10 text-text-secondary">Ingreso mensual</span>
      <span className="flex h-8 w-full min-w-0 items-center gap-1.5 rounded-full border border-border-subtle bg-surface-default pr-2.5 pl-3">
        <input
          aria-label={`Ingreso mensual de ${member.name}`}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onBlur={() => void commit()}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              event.currentTarget.blur();
            }
          }}
          inputMode="decimal"
          placeholder="Sin ingreso"
          className="text-control-touch min-w-0 flex-1 bg-transparent text-right text-ui-10-strong text-text-primary placeholder:text-text-placeholder focus:outline-none"
        />
        <span className="shrink-0 text-ui-10 text-text-secondary">{group.currency}/mes</span>
      </span>
    </>
  );
}
