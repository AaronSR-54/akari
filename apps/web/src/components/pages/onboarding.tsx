'use client';

import { Banner, Button, Icon, Logo, PageContainer } from '@akari/ui';
import { useOnboarding } from '../../hooks/screens/use-onboarding';
import { useOnboardingLayout } from '../../hooks/screens/use-onboarding-layout';
import { OnboardingBanksStep } from '../onboarding-banks-step';
import { OnboardingCloudStep } from '../onboarding-cloud-step';
import { OnboardingCurrencyStep } from '../onboarding-currency-step';
import { OnboardingIncomeStep } from '../onboarding-income-step';
import { OnboardingNameStep } from '../onboarding-name-step';
import { OnboardingStepper } from '../onboarding-stepper';

export function OnboardingScreen() {
  const onboarding = useOnboarding();
  const { contentRef, asideRef, contentHeight, asideHeight } = useOnboardingLayout({
    step: onboarding.step,
    error: onboarding.error,
  });
  const stepBusy = onboarding.busy === 'step';

  return (
    <main className="min-h-screen bg-surface-canvas">
      <PageContainer className="flex min-h-screen max-w-6xl flex-col py-8 sm:py-10">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <Logo format="expanded" size="XL" />
          <Button variant="tertiary" size="sm" onClick={() => void onboarding.finish()}>
            Omitir el asistente
          </Button>
        </header>

        <div className="mt-8">
          <OnboardingStepper step={onboarding.step} />
        </div>

        <div className="mt-8 grid flex-1 gap-8 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-12">
          <aside className="lg:pt-2">
            <div className="flex items-center gap-3 lg:block">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-strong lg:h-16 lg:w-16">
                <Icon name={onboarding.meta.icon} size={20} />
              </span>
              <div className="min-w-0 lg:mt-5">
                <p className="text-ui-10 uppercase tracking-overline-wide text-accent-strong">
                  Paso {onboarding.stepIndex + 1} de {onboarding.totalSteps}
                </p>
                <h1 className="text-ui-20-bold text-text-primary lg:text-ui-32-bold">
                  {onboarding.meta.title}
                </h1>
              </div>
            </div>
            <div
              className="mt-3 overflow-hidden transition-[height] duration-slow ease-out motion-reduce:transition-none lg:mt-4"
              style={{ height: asideHeight }}
            >
              <p ref={asideRef} className="text-ui-12 text-text-secondary lg:text-ui-13">
                {onboarding.meta.description}
              </p>
            </div>
            {onboarding.step === 'name' && !onboarding.hasCloudUser ? (
              <Button
                variant="tertiary"
                size="sm"
                className="mt-4"
                onClick={() => void onboarding.startDemo()}
                loading={onboarding.busy === 'demo'}
                disabled={!onboarding.ready || Boolean(onboarding.error)}
              >
                Ver con datos de ejemplo
              </Button>
            ) : null}
            <p className="mt-4 text-ui-10 text-text-tertiary">
              Tus datos se guardan cifrados en este dispositivo con una clave automática. La nube
              es opcional; si la conectas, Supabase recibe las filas en claro porque aún no hay
              cifrado de extremo a extremo.
            </p>
          </aside>

          <section className="min-w-0">
            {onboarding.error ? (
              <Banner tone="error" title="Almacenamiento no disponible">
                {onboarding.error}
              </Banner>
            ) : null}

            <div
              className="overflow-hidden rounded-xl border border-border-subtle bg-surface-default transition-[height] duration-slow ease-out motion-reduce:transition-none"
              style={{ height: contentHeight }}
            >
              <div ref={contentRef} key={onboarding.step} className="min-w-0 p-6">
                {onboarding.step === 'name' ? (
                  <OnboardingNameStep
                    name={onboarding.nameDraft}
                    error={onboarding.profileError}
                    busy={stepBusy}
                    disabled={!onboarding.ready || Boolean(onboarding.error)}
                    onChange={onboarding.changeName}
                    onContinue={() => void onboarding.continueStep()}
                  />
                ) : null}

                {onboarding.step === 'currency' ? (
                  <OnboardingCurrencyStep
                    currency={onboarding.currencyDraft}
                    busy={stepBusy}
                    onChange={onboarding.setCurrencyDraft}
                    onBack={() => onboarding.setStep('name')}
                    onContinue={() => void onboarding.continueStep()}
                  />
                ) : null}

                {onboarding.step === 'income' ? (
                  <OnboardingIncomeStep
                    incomeDay={onboarding.incomeDayDraft}
                    error={onboarding.profileError}
                    busy={stepBusy}
                    onChange={onboarding.setIncomeDayDraft}
                    onBack={() => onboarding.setStep('currency')}
                    onSkip={() => void onboarding.skipIncome()}
                    onContinue={() => void onboarding.continueStep()}
                  />
                ) : null}

                {onboarding.step === 'banks' ? (
                  <OnboardingBanksStep
                    busy={stepBusy}
                    onBack={() => onboarding.setStep('income')}
                    onSkip={() => void onboarding.finish()}
                    onContinue={() => void onboarding.continueStep()}
                  />
                ) : null}

                {onboarding.step === 'cloud' ? (
                  <OnboardingCloudStep
                    defaultName={onboarding.nameDraft}
                    busy={onboarding.busy === 'finish'}
                    onBack={() => onboarding.setStep('banks')}
                    onSkip={() => void onboarding.finish()}
                    onFinish={() => void onboarding.finish()}
                  />
                ) : null}
              </div>
            </div>
          </section>
        </div>
      </PageContainer>
    </main>
  );
}
