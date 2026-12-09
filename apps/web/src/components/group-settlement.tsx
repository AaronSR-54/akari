'use client';

import { formatMinor, type SettlementTransfer, type Transfer } from '@akari/domain';
import { Avatar, Badge, Button, Card, SectionHeader, StatePage, cn } from '@akari/ui';
import { formatLongDate } from '../lib/format';
import { initialsFromName } from '../lib/profile';
import { settlementForDisplay } from '../lib/group-detail';

export function GroupSettlement({
  settlement,
  settledTransfers,
  currentMemberId,
  memberNames,
  currency,
  settlementAccountName,
  onMarkSettled,
}: {
  settlement: SettlementTransfer[];
  settledTransfers: Transfer[];
  currentMemberId?: string | null;
  memberNames: Record<string, string>;
  currency: string;
  settlementAccountName: string | null;
  onMarkSettled: (transfer: SettlementTransfer) => void;
}) {
  const visibleSettlement = settlementForDisplay(settlement, currentMemberId);

  return (
    <section aria-labelledby="liquidacion" className="flex flex-col gap-4">
      <SectionHeader
        id="liquidacion"
        title="Liquidación"
        className="px-4"
        action={settlement.length > 0 ? <Badge tone="warning">{settlement.length}</Badge> : null}
      />
      {settlement.length === 0 ? (
        <Card padding="lg">
          <StatePage
            type="success"
            title="Todo saldado"
            description="No hay transferencias pendientes en este grupo."
            className="border-0 bg-transparent py-4"
          />
        </Card>
      ) : (
        <div className="flex flex-col gap-2.5 rounded-xl bg-surface-sunken p-2.5">
          {visibleSettlement.map((transfer) => {
            const outgoing = currentMemberId === transfer.fromMemberId;
            const incoming = currentMemberId === transfer.toMemberId;
            return (
              <div
                key={`${transfer.fromMemberId}-${transfer.toMemberId}`}
                className="flex flex-col gap-3 rounded-lg bg-surface-default px-4 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar
                    initials={initialsFromName(memberNames[transfer.fromMemberId] ?? '')}
                    size="md"
                    tone="soft"
                    label={memberNames[transfer.fromMemberId]}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-ui-14-strong text-text-primary">
                      {outgoing ? (
                        <>
                          Tú{' '}
                          <span className="font-normal text-text-secondary">pagas a</span>{' '}
                          {memberNames[transfer.toMemberId]}
                        </>
                      ) : incoming ? (
                        <>
                          {memberNames[transfer.fromMemberId]}{' '}
                          <span className="font-normal text-text-secondary">te paga</span>
                        </>
                      ) : (
                        <>
                          {memberNames[transfer.fromMemberId]}{' '}
                          <span className="font-normal text-text-secondary">paga a</span>{' '}
                          {memberNames[transfer.toMemberId]}
                        </>
                      )}
                    </p>
                    <p className="truncate text-ui-11 text-text-secondary">
                      {settlementAccountName
                        ? `Cobro en ${settlementAccountName}`
                        : 'Sin cuenta de cobro'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 sm:shrink-0">
                  <div
                    className={cn(
                      'flex flex-col items-end gap-0.5 rounded-lg px-3 py-2',
                      outgoing
                        ? 'bg-status-warning-soft'
                        : incoming
                          ? 'bg-status-positive-soft'
                          : 'bg-surface-sunken',
                    )}
                  >
                    <span
                      className={cn(
                        'text-ui-9-strong uppercase tracking-overline',
                        outgoing
                          ? 'text-status-warning-text'
                          : incoming
                            ? 'text-status-positive-text'
                            : 'text-text-secondary',
                      )}
                    >
                      {outgoing ? 'Pagas' : incoming ? 'Cobras' : 'Pago'}
                    </span>
                    <span className="font-tabular text-ui-16-bold text-text-primary">
                      {formatMinor(transfer.amountMinor, currency)}
                    </span>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onMarkSettled(transfer)}
                  >
                    Marcar saldada
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {settledTransfers.length > 0 ? (
        <section aria-label="Historial de transferencias" className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3 px-4">
            <h3 className="text-ui-12-strong text-text-primary">Historial de transferencias</h3>
            <span className="text-ui-10 text-text-secondary">
              {settledTransfers.length}{' '}
              {settledTransfers.length === 1 ? 'transferencia' : 'transferencias'}
            </span>
          </div>
          <div className="flex flex-col gap-2.5 rounded-xl bg-surface-sunken p-2.5">
            {settledTransfers.map((transfer) => (
              <div
                key={transfer.id}
                className="flex items-center gap-3 rounded-lg bg-surface-default px-4 py-3.5"
              >
                <Avatar
                  initials={initialsFromName(memberNames[transfer.fromMemberId] ?? '')}
                  size="md"
                  tone="sunken"
                  label={memberNames[transfer.fromMemberId]}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-ui-14-strong text-text-primary">
                    {memberNames[transfer.fromMemberId]} → {memberNames[transfer.toMemberId]}
                  </p>
                  <p className="text-ui-11 text-text-secondary">
                    {formatLongDate((transfer.settledAt ?? transfer.createdAt).slice(0, 10))}
                  </p>
                </div>
                <span className="shrink-0 font-tabular text-ui-14-strong text-text-primary">
                  {formatMinor(transfer.amountMinor, transfer.currency)}
                </span>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </section>
  );
}
