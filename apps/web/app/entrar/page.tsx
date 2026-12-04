import type { Metadata } from 'next';
import { LoginScreen } from '../../src/components/pages/login';
import { VaultGate } from '../../src/components/vault-gate';

export const metadata: Metadata = { title: 'Entrar' };

export default function LoginPage() {
  return (
    <VaultGate>
      <LoginScreen />
    </VaultGate>
  );
}
