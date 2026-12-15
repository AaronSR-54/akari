'use client';

import type { ReactNode } from 'react';
import type { Account } from '@akari/domain';
import { Button, FieldShell, IconChevronDown, Modal, cn, FloatingScrim } from '@akari/ui';
import { AccountCard } from './account-card';
import { BankIcon } from './bank-icon';
import { useAccountSelect } from '../hooks/screens/use-account-select';
import {
  resolveAccountSelectLabel,
  type AccountSelectVariant,
} from '../lib/account-select';

type BalanceMap = Record<string, { minor: number } | undefined>;

/**
 * Selector de cuenta único de la app. Usa las mismas tarjetas que el detalle de
 * cuenta en un panel anclado de escritorio y en una hoja inferior de móvil.
 * El disparador cambia según el contexto: título de página, pastilla o campo.
 */
export function AccountSelect({
  ariaLabel,
  label,
  help,
  error,
  required,
  disabled = false,
  value,
  onChange,
  accounts,
  balances,
  emptyLabel,
  emptyHint,
  allowEmpty = true,
  showIcon = false,
  variant = 'pill',
  heading,
  onCreateAccount,
  mobileTitle,
  className,
}: {
  ariaLabel: string;
  label?: string;
  help?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  value: string;
  onChange: (accountId: string) => void;
  accounts: Account[];
  /** Si se omite, las tarjetas muestran divisa y tipo sin inventar un saldo. */
  balances?: BalanceMap;
  emptyLabel: string;
  emptyHint?: string;
  /** Deja elegir «sin cuenta»; desactívalo cuando la cuenta sea obligatoria. */
  allowEmpty?: boolean;
  /** Muestra el banco de la cuenta seleccionada en el disparador cerrado. */
  showIcon?: boolean;
  variant?: AccountSelectVariant;
  /** Título e icono del disparador cuando el selector sustituye a un encabezado. */
  heading?: { title: string; icon?: ReactNode };
  /** Acción opcional para crear una cuenta desde el panel. */
  onCreateAccount?: () => void;
  /** Título de la hoja inferior; por defecto usa `ariaLabel`. */
  mobileTitle?: string;
  className?: string;
}) {
  const {
    triggerId,
    listboxId,
    triggerRef,
    panelRef,
    open,
    mobileOpen,
    position,
    anchored,
    resolvedMobileTitle,
    choose,
    createAccount,
    toggle,
    dismissPanel,
    dismissMobile,
  } = useAccountSelect({
    ariaLabel,
    disabled,
    value,
    onChange,
    onCreateAccount,
    variant,
    mobileTitle,
  });
  const selected = accounts.find((account) => account.id === value);
  const selectedLabel = resolveAccountSelectLabel(accounts, value, emptyLabel);
  const showBalance = balances !== undefined;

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
          balanceMinor={balances?.[account.id]?.minor ?? 0}
          current={account.id === value}
          asOption
          compact
          reduced
          showBalance={showBalance}
          onSelect={choose}
        />
      ))}
      {createAccount ? (
        <Button variant="secondary" size="sm" className="mt-1 w-full" onClick={createAccount}>
          Nueva cuenta
        </Button>
      ) : null}
    </>
  );

  const headingTrigger =
    variant === 'heading' && heading ? (
      <h1 className={cn('w-full min-w-0 text-ui-28-bold text-text-primary', className)}>
        <button
          type="button"
          id={triggerId}
          ref={triggerRef}
          aria-haspopup="listbox"
          aria-expanded={open || mobileOpen}
          aria-controls={open || mobileOpen ? listboxId : undefined}
          data-value={value}
          onClick={toggle}
          className={cn(
            '-mx-2 inline-flex min-w-0 max-w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-0.5 text-left transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
            open && 'bg-surface-sunken',
          )}
        >
          {heading.icon ? <span className="inline-flex shrink-0">{heading.icon}</span> : null}
          <span className="min-w-0 break-words">{heading.title}</span>
          <IconChevronDown
            size={18}
            className={cn(
              'shrink-0 text-text-secondary transition-transform duration-fast motion-reduce:transition-none',
              open && 'rotate-180',
            )}
          />
        </button>
      </h1>
    ) : null;

  const trigger = headingTrigger ?? (
    <button
      type="button"
      id={triggerId}
      ref={triggerRef}
      role="combobox"
      aria-haspopup="listbox"
      aria-expanded={open || mobileOpen}
      aria-controls={open || mobileOpen ? listboxId : undefined}
      aria-label={ariaLabel}
      aria-required={required || undefined}
      aria-invalid={error ? true : undefined}
      aria-describedby={
        error ? `${triggerId}-error` : help ? `${triggerId}-help` : undefined
      }
      data-value={value}
      disabled={disabled}
      onClick={toggle}
      className={cn(
        variant === 'field'
          ? 'flex h-12 items-center justify-between gap-2 rounded-lg border border-border-subtle bg-surface-default px-3.5 text-left text-ui-14 text-text-primary transition-colors duration-fast focus-visible:border-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring'
          : variant === 'subtitle'
            ? 'flex items-center justify-between gap-1 text-left text-ui-13-semibold-tall text-text-primary transition-colors duration-fast hover:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring'
            : 'flex h-8 items-center justify-between gap-2 rounded-full border border-border-subtle bg-surface-default px-3 text-left text-ui-10-strong text-text-primary transition-colors duration-fast focus-visible:border-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
        error && 'border-status-danger focus-visible:border-status-danger',
        disabled && 'cursor-not-allowed opacity-60',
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
        <FieldShell id={triggerId} label={label} help={help} error={error} required={required}>
          {trigger}
        </FieldShell>
      ) : (
        trigger
      )}
      {open && anchored ? <FloatingScrim onDismiss={dismissPanel} /> : null}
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
        onClose={dismissMobile}
        title={resolvedMobileTitle}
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
