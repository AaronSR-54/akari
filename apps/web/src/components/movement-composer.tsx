'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { usePathname } from 'next/navigation';
import { Icon, Modal, type IconName } from '@akari/ui';
import { useAccounts, useGroups, useOverview } from '../hooks';
import { GroupExpenseDialog } from './group-expense-dialog';
import { MovementDialog } from './movement-dialog';

type OpenOptions = { accountId?: string };
type MovementComposer = (options?: OpenOptions) => void;

const MovementComposerContext = createContext<MovementComposer | null>(null);

type Step = 'choice' | 'individual' | 'group';
type ComposerState = { open: boolean; step: Step; accountId?: string };

function ChoiceCard({
  icon,
  title,
  description,
  onClick,
}: {
  icon: IconName;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex min-h-touch-min flex-col items-start gap-2 rounded-xl border border-border-subtle bg-surface-raised p-4 text-left transition-colors duration-fast hover:border-border-strong hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
    >
      <span className="grid h-10 w-10 place-items-center rounded-full bg-surface-sunken text-text-secondary group-hover:text-text-primary">
        <Icon name={icon} size={20} />
      </span>
      <span className="text-ui-14-strong text-text-primary">{title}</span>
      <span className="text-ui-11 text-text-secondary">{description}</span>
    </button>
  );
}

export function MovementComposerProvider({ children }: { children: ReactNode }) {
  const accounts = useAccounts();
  const groups = useGroups();
  const overview = useOverview();
  const pathname = usePathname();
  const [state, setState] = useState<ComposerState>({ open: false, step: 'choice' });

  const open = useCallback<MovementComposer>((options) => {
    setState({ open: true, step: 'choice', accountId: options?.accountId });
  }, []);

  const choose = useCallback((step: Step) => {
    setState((current) => ({ ...current, step }));
  }, []);

  const close = useCallback(() => {
    setState({ open: false, step: 'choice' });
  }, []);

  useEffect(() => {
    setState((current) => (current.open ? { open: false, step: 'choice' } : current));
  }, [pathname]);

  const value = useMemo(() => open, [open]);

  return (
    <MovementComposerContext.Provider value={value}>
      {children}
      <Modal
        open={state.open && state.step === 'choice'}
        onClose={close}
        title="Añadir movimiento"
        height="content"
      >
        <div className="grid grid-cols-2 gap-3">
          <ChoiceCard
            icon="wallet"
            title="Movimiento individual"
            description="Un gasto o ingreso en una de tus cuentas."
            onClick={() => choose('individual')}
          />
          <ChoiceCard
            icon="users"
            title="Gasto grupal"
            description="Reparte un gasto entre los miembros de un grupo."
            onClick={() => choose('group')}
          />
        </div>
      </Modal>
      <MovementDialog
        accounts={accounts ?? []}
        defaultAccountId={state.accountId}
        open={state.open && state.step === 'individual'}
        onClose={close}
      />
      {state.open && state.step === 'group' ? (
        <GroupExpenseDialog
          groups={groups}
          accounts={accounts ?? []}
          balances={overview?.balancesByAccount}
          expense={null}
          open
          onClose={close}
        />
      ) : null}
    </MovementComposerContext.Provider>
  );
}

export function useMovementComposer(): MovementComposer {
  const open = useContext(MovementComposerContext);
  if (!open) throw new Error('useMovementComposer debe usarse dentro de MovementComposerProvider');
  return open;
}
