export type VaultErrorCode =
  | 'weak-passcode'
  | 'invalid-key'
  | 'tampered'
  | 'locked'
  | 'invalid-backup';

/** Error uniforme de la bóveda: no distingue entre causa ni revela datos. */
export class VaultError extends Error {
  readonly code: VaultErrorCode;

  constructor(code: VaultErrorCode, message: string) {
    super(message);
    this.name = 'VaultError';
    this.code = code;
  }
}

export function invalidKeyError(): VaultError {
  return new VaultError('invalid-key', 'No se ha podido desbloquear el espacio local');
}
