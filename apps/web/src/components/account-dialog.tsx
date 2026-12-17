'use client';

import { useRouter } from 'next/navigation';
import type { Account } from '@akari/domain';
import { Button, Icon, Modal } from '@akari/ui';
import { AccountForm } from './forms/account-form';

const FORM_ID = 'account-dialog-form';

export function AccountDialog({
  open,
  onClose,
  defaultCurrency,
  account,
  currentBalanceMinor,
  onDelete,
}: {
  open: boolean;
  onClose: () => void;
  defaultCurrency?: string;
  /** Cuenta que se edita; sin ella la modal crea una cuenta nueva. */
  account?: Account;
  /** Saldo actual a hoy que se precarga al editar. */
  currentBalanceMinor?: number;
  /** Acción destructiva disponible dentro de la edición. */
  onDelete?: () => void;
}) {
  const router = useRouter();
  const editing = Boolean(account);

  const saved = (savedAccount: Account) => {
    onClose();
    if (!editing) router.push(`/cuentas/${savedAccount.id}`);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Editar cuenta' : 'Nueva cuenta'}
      width="wide"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          {editing && onDelete ? (
            <button
              type="button"
              onClick={onDelete}
              className="inline-flex h-10 items-center gap-2 rounded-full px-4 text-ui-14-strong text-status-danger-text transition-colors duration-fast hover:bg-status-danger-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <Icon name="trash" size={16} />
              Eliminar cuenta
            </button>
          ) : (
            <span />
          )}
          <Button type="submit" form={FORM_ID}>
            {editing ? 'Guardar cambios' : 'Guardar cuenta'}
          </Button>
        </div>
      }
    >
      {open ? (
        <AccountForm
          formId={FORM_ID}
          showActions={false}
          framed={false}
          defaultCurrency={defaultCurrency}
          account={account}
          currentBalanceMinor={currentBalanceMinor}
          onCancel={onClose}
          onSaved={saved}
        />
      ) : null}
    </Modal>
  );
}
