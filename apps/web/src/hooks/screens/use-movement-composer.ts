'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { usePathname } from 'next/navigation';

export type MovementComposerOptions = { accountId?: string };
export type MovementComposer = (options?: MovementComposerOptions) => void;
export type MovementComposerStep = 'choice' | 'individual' | 'group';

type ComposerState = { open: boolean; step: MovementComposerStep; accountId?: string };

export const MovementComposerContext = createContext<MovementComposer | null>(null);

export function useMovementComposer(): MovementComposer {
  const open = useContext(MovementComposerContext);
  if (!open) throw new Error('useMovementComposer debe usarse dentro de MovementComposerProvider');
  return open;
}

export function useMovementComposerState() {
  const pathname = usePathname();
  const [state, setState] = useState<ComposerState>({ open: false, step: 'choice' });

  const open = useCallback<MovementComposer>((options) => {
    setState({ open: true, step: 'choice', accountId: options?.accountId });
  }, []);

  const choose = useCallback((step: MovementComposerStep) => {
    setState((current) => ({ ...current, step }));
  }, []);

  const close = useCallback(() => {
    setState({ open: false, step: 'choice' });
  }, []);

  useEffect(() => {
    setState((current) => (current.open ? { open: false, step: 'choice' } : current));
  }, [pathname]);

  const value = useMemo(() => open, [open]);

  return { state, value, choose, close };
}
