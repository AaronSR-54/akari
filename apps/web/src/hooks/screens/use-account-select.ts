'use client';

import { useEffect, useId, useRef, useState } from 'react';
import {
  MOBILE_MEDIA_QUERY,
  useAnchoredSelect,
  useFloatingPanel,
  useMediaQuery,
} from '@akari/ui';
import {
  accountSelectIds,
  resolveAccountSelectMobileTitle,
  shouldUseAnchoredPanel,
  type AccountSelectVariant,
} from '../../lib/account-select';

const MIN_PANEL_WIDTH = 320;
const MAX_PANEL_HEIGHT = 420;
const MAX_PANEL_WIDTH = 600;
const PANEL_VIEWPORT_MARGIN = 16;

export function useAccountSelect({
  ariaLabel,
  disabled,
  value,
  onChange,
  onCreateAccount,
  variant,
  mobileTitle,
}: {
  ariaLabel: string;
  disabled: boolean;
  value: string;
  onChange: (accountId: string) => void;
  onCreateAccount?: () => void;
  variant: AccountSelectVariant;
  mobileTitle?: string;
}) {
  const generated = useId();
  const { triggerId, listboxId } = accountSelectIds(generated);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const anchored = useAnchoredSelect();
  const isMobile = useMediaQuery(MOBILE_MEDIA_QUERY);

  const position = useFloatingPanel({
    open,
    anchorRef: triggerRef,
    panelRef,
    minWidth: MIN_PANEL_WIDTH,
    maxHeight: anchored ? Number.POSITIVE_INFINITY : MAX_PANEL_HEIGHT,
    expandWidth: anchored && isMobile && variant !== 'field',
    // El panel de un campo iguala el ancho del disparador; la pastilla puede crecer al contenido.
    fitContent: anchored && !isMobile && variant !== 'field',
    maxWidth: anchored ? MAX_PANEL_WIDTH : undefined,
    viewportMargin: anchored ? PANEL_VIEWPORT_MARGIN : undefined,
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

  const dismissPanel = () => setOpen(false);
  const dismissMobile = () => setMobileOpen(false);

  const choose = (accountId: string) => {
    setOpen(false);
    setMobileOpen(false);
    if (accountId !== value) onChange(accountId);
  };

  const createAccount = onCreateAccount
    ? () => {
        setOpen(false);
        setMobileOpen(false);
        onCreateAccount();
      }
    : undefined;

  const toggle = () => {
    if (disabled) return;
    const desktop =
      typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches;
    if (shouldUseAnchoredPanel({ desktop, anchored })) {
      setOpen((current) => !current);
      return;
    }
    setMobileOpen(true);
  };

  const resolvedMobileTitle = resolveAccountSelectMobileTitle({
    mobileTitle,
    variant,
    ariaLabel,
  });

  return {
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
  };
}
