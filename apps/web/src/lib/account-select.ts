import type { Account } from '@akari/domain';

export type AccountSelectVariant = 'heading' | 'pill' | 'subtitle' | 'field';

export function accountSelectIds(generated: string) {
  const triggerId = `account-select-${generated}`;
  return { triggerId, listboxId: `${triggerId}-listbox` };
}

export function resolveAccountSelectLabel(
  accounts: Account[],
  value: string,
  emptyLabel: string,
): string {
  return accounts.find((account) => account.id === value)?.name ?? emptyLabel;
}

export function resolveAccountSelectMobileTitle({
  mobileTitle,
  variant,
  ariaLabel,
}: {
  mobileTitle?: string;
  variant: AccountSelectVariant;
  ariaLabel: string;
}): string {
  return mobileTitle ?? (variant === 'heading' ? 'Cambiar de cuenta' : ariaLabel);
}

export function shouldUseAnchoredPanel({
  desktop,
  anchored,
}: {
  desktop: boolean;
  anchored: boolean;
}): boolean {
  return desktop || anchored;
}
