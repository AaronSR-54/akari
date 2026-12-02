import { describe, expect, it } from 'vitest';
import { initialsFromName, resolveProfileName } from '@web/lib/profile';

describe('resolveProfileName', () => {
  it('usa el nombre guardado cuando no es el de la demo', () => {
    expect(resolveProfileName({ displayName: 'Ana', email: 'ana@example.com' })).toBe('Ana');
  });

  it('ignora el nombre de la demo fuera de la demo y cae al correo', () => {
    expect(resolveProfileName({ displayName: 'Marta', email: 'ana@example.com' })).toBe('ana');
  });

  it('conserva el nombre de la demo cuando la demo está cargada', () => {
    expect(
      resolveProfileName({ displayName: 'Marta', demoLoaded: true, email: 'ana@example.com' }),
    ).toBe('Marta');
  });

  it('usa el correo cuando no hay nombre guardado', () => {
    expect(resolveProfileName({ email: 'ana@example.com' })).toBe('ana');
  });

  it('devuelve una cadena vacía si no hay nombre ni correo', () => {
    expect(resolveProfileName({})).toBe('');
  });
});

describe('initialsFromName', () => {
  it('usa las iniciales de la demo', () => {
    expect(initialsFromName('Marta')).toBe('MR');
  });

  it('calcula iniciales de un nombre completo', () => {
    expect(initialsFromName('Ana López')).toBe('AL');
  });

  it('no reutiliza las iniciales de la demo sin nombre', () => {
    expect(initialsFromName('')).toBe('?');
  });
});
