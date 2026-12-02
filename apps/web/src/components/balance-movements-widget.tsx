'use client';

import Link from 'next/link';
import { formatMinor, type Account, type Movement } from '@akari/domain';
import { Card, MovementRow, SectionHeader, cn } from '@akari/ui';
import { ActionButton } from './action-link';
import { BankIcon } from './bank-icon';
import { CarouselDots } from './carousel-dots';
import { formatShortDate } from '../lib/format';
import { useCarousel } from '../lib/use-carousel';

const SLIDES = ['movements', 'balance'] as const;
const MOVEMENT_LIMIT = 2;

export function BalanceMovementsWidget({
  netMinor,
  currency,
  estimatedTotal,
  movements,
  bankIdFor,
  onSelectMovement,
  onAddMovement,
  className,
}: {
  netMinor: number;
  currency: string;
  estimatedTotal?: string;
  movements: Movement[];
  bankIdFor: (accountId: string) => Account['bankId'];
  onSelectMovement: (id: string) => void;
  onAddMovement: () => void;
  className?: string;
}) {
  const { ref, index, goTo, onScroll, onKeyDown } = useCarousel(SLIDES.length);
  const shown = movements.slice(0, MOVEMENT_LIMIT);
  const tone =
    netMinor > 0
      ? 'text-status-positive-text'
      : netMinor < 0
        ? 'text-status-danger-text'
        : 'text-text-primary';

  return (
    <Card
      padding="none"
      data-panel="balance-movements"
      className={cn('flex flex-col gap-2 py-5', className)}
    >
      <div
        ref={ref}
        role="group"
        aria-label="Últimos movimientos y balance"
        tabIndex={0}
        onScroll={onScroll}
        onKeyDown={onKeyDown}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring lg:cursor-grab"
      >
        <div className="flex w-full shrink-0 snap-start flex-col">
          <div className="px-5 pb-1">
            <SectionHeader
              id="ultimos-movimientos"
              title="Últimos movimientos"
              action={
                movements.length === 0 ? undefined : (
                  <Link
                    href="/movimientos"
                    className="text-ui-11-strong text-accent-strong underline-offset-4 hover:underline"
                  >
                    Ver todos
                  </Link>
                )
              }
            />
          </div>
          {movements.length === 0 ? (
            <div className="flex flex-col items-start justify-center gap-2 px-5">
              <p className="text-ui-11 text-text-secondary">
                Todavía no hay movimientos. Registra el primero para verlo aquí.
              </p>
              <ActionButton
                variant="secondary"
                className="h-9 px-4 text-ui-11-strong"
                onClick={onAddMovement}
              >
                Añadir movimiento
              </ActionButton>
            </div>
          ) : (
            <>
              {shown.map((movement) => (
                <MovementRow
                  key={movement.id}
                  concept={movement.concept}
                  category={movement.category}
                  dateLabel={formatShortDate(movement.date)}
                  amountMinor={movement.amountMinor}
                  currency={movement.currency}
                  type={movement.type}
                  dense
                  icon={<BankIcon bankId={bankIdFor(movement.accountId)} size={32} />}
                  iconTone="plain"
                  onClick={() => onSelectMovement(movement.id)}
                />
              ))}
            </>
          )}
        </div>
        <div className="flex w-full shrink-0 snap-start flex-col gap-1.5 px-5">
          <SectionHeader id="balance-movimientos" title="Balance del mes" />
          <p className="font-tabular text-ui-28-bold text-text-primary">
            <span className={tone}>{formatMinor(netMinor, currency, { signed: true })}</span>
          </p>
          {estimatedTotal ? (
            <p className="text-ui-10 text-text-secondary">
              Saldo total estimado a fin de mes:{' '}
              <span className="font-tabular text-text-primary">{estimatedTotal}</span>
            </p>
          ) : null}
        </div>
      </div>
      <CarouselDots
        count={SLIDES.length}
        index={index}
        onSelect={goTo}
        label="Vistas del balance"
      />
    </Card>
  );
}
