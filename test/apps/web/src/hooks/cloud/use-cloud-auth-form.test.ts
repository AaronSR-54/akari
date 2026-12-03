import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  hasUnlinkedLocalData: false,
  signIn: vi.fn(),
  signUp: vi.fn(),
  signInWithGoogle: vi.fn(),
  toast: vi.fn(),
}));

vi.mock('@web/components/cloud-provider', () => ({
  useCloud: () => ({
    hasUnlinkedLocalData: mocks.hasUnlinkedLocalData,
    signIn: mocks.signIn,
    signUp: mocks.signUp,
    signInWithGoogle: mocks.signInWithGoogle,
  }),
}));

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast: mocks.toast }) };
});

import { useCloudAuthForm } from '@web/hooks/cloud/use-cloud-auth-form';

beforeEach(() => {
  mocks.hasUnlinkedLocalData = false;
  for (const fn of [mocks.signIn, mocks.signUp, mocks.signInWithGoogle, mocks.toast]) {
    fn.mockReset();
  }
  mocks.signIn.mockResolvedValue({ needsConfirmation: false });
  mocks.signUp.mockResolvedValue({ needsConfirmation: false });
  mocks.signInWithGoogle.mockResolvedValue(undefined);
});

describe('useCloudAuthForm', () => {
  it('valida el email antes de pasar a la contraseña', () => {
    const { result } = renderHook(() => useCloudAuthForm({}));

    act(() => result.current.setEmail('no-es-email'));
    act(() => result.current.continueSignup());
    expect(result.current.error).toBe('Escribe un email válido.');
    expect(result.current.signupStep).toBe('email');

    act(() => result.current.setEmail('ana@example.com'));
    act(() => result.current.continueSignup());
    expect(result.current.signupStep).toBe('password');
  });

  it('entra con email y avisa al conectar', async () => {
    const onConnected = vi.fn();
    const { result } = renderHook(() => useCloudAuthForm({ onConnected }));
    act(() => result.current.switchMode('signin'));
    act(() => {
      result.current.setEmail(' ana@example.com ');
      result.current.setPassword('password1');
    });

    await act(() => result.current.submit());

    expect(mocks.signIn).toHaveBeenCalledWith('ana@example.com', 'password1', {
      localData: undefined,
    });
    expect(mocks.toast).toHaveBeenCalledWith({
      title: 'Sesión iniciada',
      description: 'Datos sincronizados.',
      tone: 'success',
    });
    expect(onConnected).toHaveBeenCalled();
    expect(result.current.busy).toBe(false);
  });

  it('pregunta qué hacer con los datos locales antes de entrar', async () => {
    mocks.hasUnlinkedLocalData = true;
    const { result } = renderHook(() => useCloudAuthForm({}));
    act(() => result.current.switchMode('signin'));
    act(() => {
      result.current.setEmail('ana@example.com');
      result.current.setPassword('password1');
    });

    await act(() => result.current.submit());
    expect(result.current.signinStep).toBe('local-data');
    expect(mocks.signIn).not.toHaveBeenCalled();

    act(() => result.current.setLocalDataChoice('discard'));
    await act(() => result.current.continueWithLocalData());
    expect(mocks.signIn).toHaveBeenCalledWith('ana@example.com', 'password1', {
      localData: 'discard',
    });
  });

  it('crea la cuenta y pide confirmar el correo si hace falta', async () => {
    mocks.signUp.mockResolvedValue({ needsConfirmation: true });
    const onConnected = vi.fn();
    const { result } = renderHook(() =>
      useCloudAuthForm({ defaultName: 'Ana', onConnected }),
    );
    act(() => result.current.setEmail('ana@example.com'));
    act(() => result.current.continueSignup());
    act(() => {
      result.current.setPassword('password1');
      result.current.setConfirmPassword('password1');
    });

    await act(() => result.current.submit());

    expect(mocks.signUp).toHaveBeenCalledWith('ana@example.com', 'password1', 'Ana');
    expect(result.current.message).toContain('correo');
    expect(mocks.toast).toHaveBeenCalledWith({ title: 'Revisa tu correo', tone: 'info' });
    expect(onConnected).not.toHaveBeenCalled();
  });

  it('crea la cuenta y conecta si la sesión es inmediata', async () => {
    const onConnected = vi.fn();
    const { result } = renderHook(() => useCloudAuthForm({ onConnected }));
    act(() => result.current.setEmail('ana@example.com'));
    act(() => result.current.continueSignup());
    act(() => {
      result.current.setPassword('password1');
      result.current.setConfirmPassword('password1');
    });

    await act(() => result.current.submit());

    expect(mocks.toast).toHaveBeenCalledWith({
      title: 'Cuenta creada',
      description: 'Tus datos se sincronizan con la nube.',
      tone: 'success',
    });
    expect(onConnected).toHaveBeenCalled();
  });

  it('usa el email como nombre si no hay nombre por defecto', async () => {
    const { result } = renderHook(() => useCloudAuthForm({}));
    act(() => result.current.setEmail('ana@example.com'));
    act(() => result.current.continueSignup());
    act(() => {
      result.current.setPassword('password1');
      result.current.setConfirmPassword('password1');
    });

    await act(() => result.current.submit());
    expect(mocks.signUp).toHaveBeenCalledWith('ana@example.com', 'password1', 'ana');
  });

  it('resuelve el acceso con Google tras elegir el destino de los datos', async () => {
    mocks.hasUnlinkedLocalData = true;
    const { result } = renderHook(() => useCloudAuthForm({}));
    act(() => result.current.switchMode('signin'));
    act(() => {
      result.current.setEmail('ana@example.com');
      result.current.setPassword('password1');
    });

    await act(() => result.current.google('signin'));
    expect(result.current.signinStep).toBe('local-data');
    expect(mocks.signInWithGoogle).not.toHaveBeenCalled();

    await act(() => result.current.continueWithLocalData());
    expect(mocks.signInWithGoogle).toHaveBeenCalledWith('signin', { localData: 'sync' });
  });

  it('muestra el error del proveedor', async () => {
    mocks.signInWithGoogle.mockRejectedValue(new Error('Google no disponible'));
    const { result } = renderHook(() => useCloudAuthForm({}));
    act(() => result.current.switchMode('signin'));
    act(() => {
      result.current.setEmail('ana@example.com');
      result.current.setPassword('password1');
    });

    await act(() => result.current.google('signin'));

    expect(result.current.error).toBe('Google no disponible');
    expect(result.current.pending).toBeNull();
  });
});
