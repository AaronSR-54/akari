export type InstallPlatform = 'ios' | 'android' | 'desktop' | 'native' | 'unknown';
export type InstallState = 'prompt' | 'ios' | 'installed' | 'native' | 'unsupported';
export type InstallOutcome = 'accepted' | 'dismissed' | 'unavailable';

export type PlatformInput = {
  native: boolean;
  userAgent: string;
  platform: string;
  maxTouchPoints?: number;
};

export function isIosDevice({
  userAgent,
  platform,
  maxTouchPoints = 0,
}: Omit<PlatformInput, 'native'>): boolean {
  return (
    /iPad|iPhone|iPod/.test(userAgent) || (platform === 'MacIntel' && maxTouchPoints > 1)
  );
}

export function detectInstallPlatform({
  native,
  userAgent,
  platform,
  maxTouchPoints,
}: PlatformInput): InstallPlatform {
  if (native) return 'native';
  if (!userAgent) return 'unknown';
  if (isIosDevice({ userAgent, platform, maxTouchPoints })) return 'ios';
  if (/Android/i.test(userAgent)) return 'android';
  return 'desktop';
}

export function isStandaloneDisplay({
  matchMediaMatches,
  navigatorStandalone,
}: {
  matchMediaMatches: boolean;
  navigatorStandalone?: boolean;
}): boolean {
  return Boolean(matchMediaMatches) || navigatorStandalone === true;
}

export function resolveInstallState({
  canPrompt,
  isStandalone,
  isNative,
  platform,
}: {
  canPrompt: boolean;
  isStandalone: boolean;
  isNative: boolean;
  platform: InstallPlatform;
}): InstallState {
  if (isNative) return 'native';
  if (isStandalone) return 'installed';
  if (canPrompt) return 'prompt';
  if (platform === 'ios') return 'ios';
  return 'unsupported';
}
