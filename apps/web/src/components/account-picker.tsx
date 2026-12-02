'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { Account } from '@akari/domain';
import {
  Button,
  FieldShell,
  IconChevronDown,
  Modal,
  cn,
  FloatingScrim,
  MOBILE_MEDIA_QUERY,
  useAnchoredSelect,
  useFloatingPanel,
  useMediaQuery,
} from '@akari/ui';
import { AccountCard } from './account-card';
import { BankIcon } from './bank-icon';

type BalanceMap = Record<string, { minor: number } | undefined>;

/**
 * Selector de cuenta con el mismo desplegable que el cambio de cuenta del
 * detalle de cuenta: tarjetas con nombre y saldo. Mantiene el disparador
 * compacto donde ya vivía cada selector (pastilla de miembro o campo de gasto).
 */
export function AccountPicker({
  ariaLabel,
  label,
  help,
  value,
  onChange,
  accounts,
  balances = {},
  emptyLabel,
  emptyHint,
  allowEmpty = true,
  showIcon = false,
  variant = 'pill',
  className,
}: {
  ariaLabel: string;
  label?: string;
  help?: string;
  value: string;
  onChange: (accountId: string) => void;
  accounts: Account[];
  balances?: BalanceMap;
  emptyLabel: string;
  emptyHint?: string;
  /** Deja elegir «sin cuenta»; desactívalo cuando la cuenta sea obligatoria. */
  allowEmpty?: boolean;
  /** Muestra el banco de la cuenta seleccionada en el disparador cerrado. */
  showIcon?: boolean;
  variant?: 'pill' | 'field';
  className?: string;
}) {
  const generated = useId();
  const triggerId = `account-picker-${generated}`;
  const listboxId = `${triggerId}-listbox`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const anchored = useAnchoredSelect();
  const isMobile = useMediaQuery(MOBILE_MEDIA_QUERY);

  const selected = accounts.find((account) => account.id === value);
  const selectedLabel = selected?.name ?? emptyLabel;

  const position = useFloatingPanel({
    open,
    anchorRef: triggerRef,
    panelRef,
    minWidth: 320,
    maxHeight: anchored ? Number.POSITIVE_INFINITY : 420,
    expandWidth: anchored && isMobile,
    fitContent: anchored && !isMobile,
    maxWidth: anchored ? 600 : undefined,
    viewportMargin: anchored ? 16 : undefined,
    onDismiss: () => setOpen(false),
  });

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const choose = (accountId: string) => {
    setOpen(false);
    setMobileOpen(false);
    if (accountId !== value) onChange(accountId);
  };

  const options = (
    <>
      {allowEmpty ? (
        <button
          type="button"
          role="option"
          aria-selected={value === ''}
          onClick={() => choose('')}
          data-account=""
          className={cn(
            'flex flex-col gap-1 rounded-xl bg-surface-sunken p-4 text-left transition-colors duration-fast hover:bg-surface-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
            value === '' && 'ring-2 ring-inset ring-accent-default',
          )}
        >
          <span className="text-ui-13-strong text-text-primary">{emptyLabel}</span>
          {emptyHint ? <span className="text-ui-10 text-text-secondary">{emptyHint}</span> : null}
        </button>
      ) : null}
      {accounts.map((account) => (
        <AccountCard
          key={account.id}
          account={account}
          balanceMinor={balances[account.id]?.minor ?? 0}
          current={account.id === value}
          asOption
          compact
          reduced
          onSelect={choose}
        />
      ))}
    </>
  );

  const toggle = () => {
    if (window.matchMedia('(min-width: 768px)').matches || anchored) {
      setOpen((current) => !current);
      return;
    }
    setMobileOpen(true);
  };

  const trigger = (
    <button
      type="button"
      id={triggerId}
      ref={triggerRef}
      role="combobox"
      aria-haspopup="listbox"
      aria-expanded={open || mobileOpen}
      aria-controls={open || mobileOpen ? listboxId : undefined}
      aria-label={ariaLabel}
      aria-describedby={help ? `${triggerId}-help` : undefined}
      onClick={toggle}
      className={cn(
        variant === 'field'
          ? 'flex h-12 items-center justify-between gap-2 rounded-lg border border-border-subtle bg-surface-default px-3.5 text-left text-ui-14 text-text-primary transition-colors duration-fast focus-visible:border-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring'
          : 'flex h-8 items-center justify-between gap-2 rounded-full border border-border-subtle bg-surface-default px-3 text-left text-ui-10-strong text-text-primary transition-colors duration-fast focus-visible:border-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
        open && 'relative z-50',
        className,
      )}
    >
      <span className="flex min-w-0 items-center gap-2">
        {showIcon && selected ? (
          <BankIcon bankId={selected.bankId} size={variant === 'field' ? 20 : 16} />
        ) : null}
        <span className="min-w-0 truncate">{selectedLabel}</span>
      </span>
      <IconChevronDown
        size={16}
        className={cn(
          'shrink-0 text-text-secondary transition-transform duration-fast motion-reduce:transition-none',
          open && 'rotate-180',
        )}
      />
    </button>
  );

  return (
    <>
      {variant === 'field' && label ? (
        <FieldShell id={triggerId} label={label} help={help}>
          {trigger}
        </FieldShell>
      ) : (
        trigger
      )}
      {open && anchored ? <FloatingScrim onDismiss={() => setOpen(false)} /> : null}
      {open ? (
        <div
          id={listboxId}
          ref={panelRef}
          role="listbox"
          aria-label={ariaLabel}
          style={{
            position: 'fixed',
            left: position?.left,
            width: position?.width,
            top: position?.top,
            bottom: position?.bottom,
            maxHeight: position?.maxHeight,
            visibility: position ? 'visible' : 'hidden',
          }}
          className="z-50 overflow-y-auto overscroll-contain rounded-xl border border-border-subtle bg-surface-raised p-3 elevation-3"
        >
          <div className="flex flex-col gap-2">{options}</div>
        </div>
      ) : null}
      <Modal
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        title={ariaLabel}
        footer={
          <Button variant="secondary" onClick={() => setMobileOpen(false)}>
            Cerrar
          </Button>
        }
      >
        <div
          id={mobileOpen ? listboxId : undefined}
          role="listbox"
          aria-label={ariaLabel}
          className="flex flex-col gap-2"
        >
          {options}
        </div>
      </Modal>
    </>
  );
}
