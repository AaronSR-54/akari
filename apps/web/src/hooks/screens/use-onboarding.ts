'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { updateProfilePreferences, type ProfilePreferencesInput } from '@akari/domain';
import { useToast } from '@akari/ui';
import {
  ONBOARDING_STEPS,
  ONBOARDING_STEP_META,
  onboardingStepIndex,
  parseIncomeDayDraft,
  type OnboardingStep,
} from '../../lib/onboarding';
import { clearSignupOnboarding, hasSignupOnboarding } from '../../lib/access-intent';
import { defaultProfile } from '../../lib/profile';
import { storageErrorMessage } from '../../lib/storage-error';
import { useCloud } from '../../components/cloud-provider';
import { useData } from '../../components/providers';
import { useDemoDataLoader } from './use-demo-data';
import { useSettings } from '../data/settings';

/** Estado y efectos del asistente de bienvenida. */
export function useOnboarding() {
  const router = useRouter();
  const { repositories, ready, error } = useData();
  const loadDemo = useDemoDataLoader();
  const settings = useSettings();
  const cloud = useCloud();
  const { toast } = useToast();

  const [step, setStep] = useState<OnboardingStep>('name');
  const [busy, setBusy] = useState<'step' | 'demo' | 'finish' | null>(null);
  const [nameDraft, setNameDraft] = useState<string>(defaultProfile.displayName);
  const [currencyDraft, setCurrencyDraft] = useState('EUR');
  const [incomeDayDraft, setIncomeDayDraft] = useState('');
  const [profileError, setProfileError] = useState<string | undefined>();
  const initialised = useRef(false);
  const nameTouched = useRef(false);
  const redirected = useRef(false);
  const fromSignup = useRef(false);

  useEffect(() => {
    // Si el asistente viene de crear la cuenta en la ruta de acceso, la sesión
    // activa no debe saltárselo: es parte del alta.
    fromSignup.current = hasSignupOnboarding();
  }, []);

  useEffect(() => {
    if (initialised.current || !settings) return;
    initialised.current = true;
    // Si la persona ya ha escrito antes de que termine de cargar IndexedDB,
    // no pisamos su nombre con el valor guardado.
    if (!nameTouched.current) {
      setNameDraft(settings.displayName ?? defaultProfile.displayName);
    }
    setCurrencyDraft(settings.primaryCurrency ?? 'EUR');
    setIncomeDayDraft(settings.primaryIncomeDay == null ? '' : String(settings.primaryIncomeDay));
  }, [settings]);

  useEffect(() => {
    if (!settings || redirected.current) return;
    if (settings.onboardingCompleted) {
      redirected.current = true;
      clearSignupOnboarding();
      router.replace('/');
      return;
    }
    if (!cloud.user) return;
    if (fromSignup.current) return;
    // Con una sesión de nube activa, el asistente ya no aporta nada: la cuenta
    // existe y sus datos vienen de Supabase. Lo damos por completado y vamos al
    // resumen para no rebotar entre ambas pantallas.
    redirected.current = true;
    void repositories.settings
      .update({ onboardingCompleted: true })
      .catch(() => undefined)
      .then(() => router.replace('/'));
  }, [settings, cloud.user, repositories, router]);

  const changeName = useCallback((value: string) => {
    nameTouched.current = true;
    setNameDraft(value);
  }, []);

  const savePreferences = useCallback(
    async (patch: ProfilePreferencesInput): Promise<boolean> => {
      setProfileError(undefined);
      try {
        await updateProfilePreferences(repositories, patch);
        return true;
      } catch (saveError) {
        const message =
          saveError instanceof Error ? saveError.message : 'No se ha podido guardar el perfil.';
        setProfileError(message);
        toast({ title: 'Revisa tus datos', description: message, tone: 'error' });
        return false;
      }
    },
    [repositories, toast],
  );

  const finish = async (markCompleted = true) => {
    setBusy('finish');
    try {
      if (markCompleted) {
        await repositories.settings.update({ onboardingCompleted: true });
      }
      if (!cloud.user) cloud.startTemporarySession();
      clearSignupOnboarding();
      router.replace('/');
    } catch (finishError) {
      toast({
        title: 'No se ha podido terminar',
        description: storageErrorMessage(finishError),
        tone: 'error',
      });
      setBusy(null);
    }
  };

  const continueStep = async () => {
    setBusy('step');
    let saved = true;

    if (step === 'name') {
      saved = await savePreferences({ displayName: nameDraft });
      if (saved) setStep('currency');
    } else if (step === 'currency') {
      saved = await savePreferences({ primaryCurrency: currencyDraft });
      if (saved) setStep('income');
    } else if (step === 'income') {
      saved = await savePreferences({ primaryIncomeDay: parseIncomeDayDraft(incomeDayDraft) });
      if (saved) setStep('banks');
    } else if (step === 'banks') {
      setStep('cloud');
    }

    setBusy(null);
  };

  const skipIncome = async () => {
    setBusy('step');
    const saved = await savePreferences({ primaryIncomeDay: null });
    setBusy(null);
    if (saved) setStep('banks');
  };

  const startDemo = async () => {
    if (cloud.user) {
      toast({ title: 'Desconecta la cuenta para cargar ejemplos', tone: 'info' });
      return;
    }
    setBusy('demo');
    try {
      const saved = await savePreferences({
        displayName: nameDraft,
        primaryCurrency: currencyDraft,
        primaryIncomeDay: parseIncomeDayDraft(incomeDayDraft),
      });
      if (!saved) {
        setBusy(null);
        return;
      }
      await loadDemo();
      await updateProfilePreferences(repositories, {
        displayName: nameDraft,
        primaryCurrency: currencyDraft,
        primaryIncomeDay: parseIncomeDayDraft(incomeDayDraft),
      });
      toast({ title: 'Datos de ejemplo cargados', tone: 'success' });
      if (!cloud.user) cloud.startTemporarySession();
      router.replace('/');
    } catch (startError) {
      toast({
        title: 'No se han podido cargar los datos',
        description: storageErrorMessage(startError),
        tone: 'error',
      });
      setBusy(null);
    }
  };

  return {
    step,
    meta: ONBOARDING_STEP_META[step],
    stepIndex: onboardingStepIndex(step),
    totalSteps: ONBOARDING_STEPS.length,
    busy,
    profileError,
    nameDraft,
    changeName,
    currencyDraft,
    setCurrencyDraft,
    incomeDayDraft,
    setIncomeDayDraft,
    ready,
    error,
    hasCloudUser: Boolean(cloud.user),
    setStep,
    finish,
    continueStep,
    skipIncome,
    startDemo,
  };
}
