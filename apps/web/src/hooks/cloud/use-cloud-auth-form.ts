'use client';

import { useState } from 'react';
import { useToast } from '@akari/ui';
import { useCloud, type LocalDataChoice } from '../../components/cloud-provider';
import {
  cloudAuthDisplayName,
  cloudAuthErrorMessage,
  switchCloudAuthMode,
  validateCloudAuthSubmit,
  validateCloudEmailStep,
  type CloudAuthMode,
  type CloudAuthPending,
  type CloudAuthSwap,
  type CloudPendingProvider,
  type CloudSigninStep,
  type CloudSignupStep,
} from '../../lib/cloud-auth';

export function useCloudAuthForm({
  initialMode = 'signup',
  defaultName = '',
  onConnected,
  onAccessIntent,
}: {
  initialMode?: CloudAuthMode;
  defaultName?: string;
  onConnected?: () => void;
  onAccessIntent?: (intent: 'signin' | 'signup') => void;
}) {
  const cloud = useCloud();
  const { toast } = useToast();
  const [mode, setMode] = useState<CloudAuthMode>(initialMode);
  const [signupStep, setSignupStep] = useState<CloudSignupStep>('email');
  const [signinStep, setSigninStep] = useState<CloudSigninStep>('credentials');
  const [pendingProvider, setPendingProvider] = useState<CloudPendingProvider>('email');
  const [swapDirection, setSwapDirection] = useState<CloudAuthSwap>('right');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localDataChoice, setLocalDataChoice] = useState<LocalDataChoice>('sync');
  const [error, setError] = useState<string | undefined>();
  const [message, setMessage] = useState<string | undefined>();
  const [pending, setPending] = useState<CloudAuthPending>(null);
  const busy = pending !== null;

  const switchMode = (next: string) => {
    const state = switchCloudAuthMode(next as CloudAuthMode);
    setMode(state.mode);
    setSignupStep(state.signupStep);
    setSigninStep(state.signinStep);
    setConfirmPassword(state.confirmPassword);
    setSwapDirection(state.swapDirection);
    setError(state.error);
    setMessage(state.message);
  };

  const continueSignup = () => {
    setError(undefined);
    setMessage(undefined);
    const emailError = validateCloudEmailStep(email);
    if (emailError) {
      setError(emailError);
      return;
    }
    setSignupStep('password');
    setSwapDirection('right');
  };

  const signInWithEmail = async (action: 'submit' | 'local-data' = 'submit') => {
    onAccessIntent?.('signin');
    setPending(action);
    try {
      await cloud.signIn(email.trim(), password, {
        localData: cloud.hasUnlinkedLocalData ? localDataChoice : undefined,
      });
      toast({ title: 'Sesión iniciada', description: 'Datos sincronizados.', tone: 'success' });
      onConnected?.();
    } catch (submitError) {
      setSigninStep('credentials');
      setError(
        cloudAuthErrorMessage(
          submitError,
          'No se ha podido completar la conexión. Inténtalo de nuevo.',
        ),
      );
    } finally {
      setPending(null);
    }
  };

  const submit = async () => {
    setError(undefined);
    setMessage(undefined);
    const validation = validateCloudAuthSubmit({
      mode,
      email,
      password,
      confirmPassword,
    });
    if (validation) {
      setError(validation);
      return;
    }

    if (mode === 'signin') {
      if (cloud.hasUnlinkedLocalData) {
        setPendingProvider('email');
        setSigninStep('local-data');
        setSwapDirection('right');
        return;
      }
      await signInWithEmail('submit');
      return;
    }

    setPending('submit');
    try {
      const displayName = cloudAuthDisplayName(defaultName, email);
      onAccessIntent?.('signup');
      const result = await cloud.signUp(email.trim(), password, displayName);
      if (result.needsConfirmation) {
        setMessage(
          'Te hemos enviado un correo para confirmar la cuenta. Cuando lo confirmes, vuelve a esta pantalla.',
        );
        toast({ title: 'Revisa tu correo', tone: 'info' });
        return;
      }
      toast({
        title: 'Cuenta creada',
        description: 'Tus datos se sincronizan con la nube.',
        tone: 'success',
      });
      onConnected?.();
    } catch (submitError) {
      setError(
        cloudAuthErrorMessage(
          submitError,
          'No se ha podido completar la conexión. Inténtalo de nuevo.',
        ),
      );
    } finally {
      setPending(null);
    }
  };

  const google = async (next: CloudAuthMode) => {
    if (next === 'signin' && cloud.hasUnlinkedLocalData && signinStep === 'credentials') {
      setError(undefined);
      setMessage(undefined);
      setPendingProvider('google');
      setSigninStep('local-data');
      setSwapDirection('right');
      return;
    }

    setError(undefined);
    setMessage(undefined);
    setPending('google');
    try {
      onAccessIntent?.(next);
      await cloud.signInWithGoogle(
        next,
        next === 'signin' && cloud.hasUnlinkedLocalData
          ? { localData: localDataChoice }
          : undefined,
      );
    } catch (googleError) {
      if (next === 'signin') setSigninStep('credentials');
      setError(
        cloudAuthErrorMessage(
          googleError,
          'No se ha podido abrir el acceso con Google.',
        ),
      );
    } finally {
      setPending(null);
    }
  };

  const continueWithLocalData = async () => {
    setError(undefined);
    setMessage(undefined);
    if (pendingProvider === 'google') {
      await google('signin');
      return;
    }
    await signInWithEmail();
  };

  const backToCredentials = () => {
    setSigninStep('credentials');
    setSwapDirection('left');
    setError(undefined);
    setMessage(undefined);
  };

  const changeSignupEmail = () => {
    setSignupStep('email');
    setSwapDirection('left');
  };

  return {
    cloud,
    mode,
    signupStep,
    signinStep,
    swapDirection,
    email,
    password,
    confirmPassword,
    localDataChoice,
    error,
    message,
    pending,
    busy,
    setEmail,
    setPassword,
    setConfirmPassword,
    setLocalDataChoice,
    switchMode,
    continueSignup,
    submit,
    google,
    continueWithLocalData,
    backToCredentials,
    changeSignupEmail,
  };
}
