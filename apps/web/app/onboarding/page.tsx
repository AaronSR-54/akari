import type { Metadata } from 'next';
import { OnboardingScreen } from '../../src/components/pages/onboarding';
import { VaultGate } from '../../src/components/vault-gate';

export const metadata: Metadata = { title: 'Primeros pasos' };

export default function OnboardingPage() {
  return (
    <VaultGate>
      <OnboardingScreen />
    </VaultGate>
  );
}
