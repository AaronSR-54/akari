'use client';

import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  Banner,
  Button,
  Inline,
  SegmentedControl,
  SlidingTabs,
  Stack,
  TextField,
} from '@akari/ui';
import type { LocalDataChoice } from './cloud-provider';
import { useCloudAuthForm } from '../hooks/cloud/use-cloud-auth-form';

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="h-4.5 w-4.5 shrink-0">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 15.1 18.9 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.6 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
      />
    </svg>
  );
}

function AnimatedHeight({ children }: { children: ReactNode }) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | undefined>();

  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content || typeof ResizeObserver === 'undefined') return;
    const update = () => setHeight(content.getBoundingClientRect().height);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  return (
    // El relleno de 8 px por lado deja aire al anillo de foco; los márgenes
    // negativos lo compensan para que el bloque siga ocupando lo mismo.
    <div
      className="auth-height -mx-2 -my-2 overflow-hidden px-2 py-2"
      style={height === undefined ? undefined : { height: height + 16 }}
    >
      <div ref={contentRef}>{children}</div>
    </div>
  );
}

function LocalDataSelector({
  value,
  onChange,
  disabled = false,
}: {
  value: LocalDataChoice;
  onChange: (value: LocalDataChoice) => void;
  disabled?: boolean;
}) {
  return (
    <Stack gap={2}>
      <SegmentedControl
        ariaLabel="Qué hacer con los datos locales"
        options={[
          { value: 'sync', label: 'Sincronizar' },
          { value: 'discard', label: 'Usar los de la cuenta' },
        ]}
        value={value}
        onChange={onChange}
        disabled={disabled}
        size="md"
        fill
      />
      <p className="text-ui-10 text-text-tertiary">
        {value === 'sync'
          ? 'Se suben y se unen a los de tu cuenta.'
          : 'Se sustituyen por los de tu cuenta.'}
      </p>
    </Stack>
  );
}

export function CloudAuthForm({
  initialMode = 'signup',
  defaultName = '',
  submitFullWidth = false,
  onConnected,
  onCancel,
  onAccessIntent,
}: {
  initialMode?: 'signup' | 'signin';
  defaultName?: string;
  submitFullWidth?: boolean;
  onConnected?: () => void;
  onCancel?: () => void;
  onAccessIntent?: (intent: 'signin' | 'signup') => void;
}) {
  const {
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
  } = useCloudAuthForm({ initialMode, defaultName, onConnected, onAccessIntent });

  const feedback = (
    <>
      {message ? (
        <Banner tone="info" title="Confirmación pendiente">
          {message}
        </Banner>
      ) : null}
      {error ? (
        <Banner tone="error" title="No se ha podido continuar">
          {error}
        </Banner>
      ) : null}
    </>
  );

  const cancelAndSubmit = (
    <Inline className="mt-1 flex-wrap justify-end gap-2">
      {onCancel ? (
        <Button variant="tertiary" onClick={onCancel} disabled={busy}>
          Cancelar
        </Button>
      ) : null}
      <Button
        onClick={() => void submit()}
        loading={pending === 'submit'}
        className={submitFullWidth ? 'w-full' : undefined}
      >
        {mode === 'signup' ? 'Crear cuenta' : 'Entrar'}
      </Button>
    </Inline>
  );

  const googleButton = (
    <Button
      variant="secondary"
      className="w-full"
      icon={<GoogleMark />}
      onClick={() => void google(mode)}
      loading={pending === 'google'}
    >
      {mode === 'signup' ? 'Registrarse con Google' : 'Iniciar sesión con Google'}
    </Button>
  );

  const divider = (
    <div className="flex items-center gap-3 text-ui-10 text-text-tertiary">
      <span aria-hidden="true" className="h-px flex-1 bg-border-subtle" />
      o con tu correo
      <span aria-hidden="true" className="h-px flex-1 bg-border-subtle" />
    </div>
  );

  const signin =
    signinStep === 'credentials' ? (
      <Stack gap={3}>
        {googleButton}
        {divider}

        <TextField
          label="Email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
        />
        <TextField
          label="Contraseña"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          help="Mínimo 8 caracteres. Akari no la guarda."
          required
        />
        {feedback}
        {cancelAndSubmit}
      </Stack>
    ) : (
      <Stack gap={3}>
        <p className="text-ui-11 text-text-secondary">
          Este dispositivo tiene datos que no están en tu cuenta. ¿Quieres sincronizarlos?
        </p>
        <LocalDataSelector value={localDataChoice} onChange={setLocalDataChoice} disabled={busy} />
        {feedback}
        <Inline className="mt-1 flex-wrap justify-end gap-2">
          <Button
            variant="tertiary"
            onClick={backToCredentials}
            disabled={busy}
          >
            Volver
          </Button>
          <Button onClick={() => void continueWithLocalData()} loading={pending === 'local-data'}>
            Continuar
          </Button>
        </Inline>
      </Stack>
    );

  const signupEmail = (
    <Stack gap={3}>
      <TextField
        label="Email"
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        autoComplete="email"
        required
      />
      {feedback}
      <Button className="w-full" onClick={continueSignup} disabled={busy}>
        Continuar
      </Button>
    </Stack>
  );

  const signupPassword = (
    <Stack gap={3}>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={changeSignupEmail}
          className="text-ui-11-strong text-accent-strong underline-offset-4 hover:underline"
        >
          Cambiar email
        </button>
      </div>
      <TextField
        label="Contraseña"
        type="password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        autoComplete="new-password"
        help="Mínimo 8 caracteres. Akari no la guarda."
        required
      />
      <TextField
        label="Repite la contraseña"
        type="password"
        value={confirmPassword}
        onChange={(event) => setConfirmPassword(event.target.value)}
        autoComplete="new-password"
        required
      />
      {feedback}
      {cancelAndSubmit}
    </Stack>
  );

  const signup =
    signupStep === 'email' ? (
      <Stack gap={3}>
        {googleButton}
        {divider}
        {signupEmail}
      </Stack>
    ) : (
      <Stack gap={3}>{signupPassword}</Stack>
    );

  const body = mode === 'signin' ? signin : signup;

  return (
    <Stack gap={3}>
      <SlidingTabs
        ariaLabel="Acceso a la cuenta"
        options={[
          { value: 'signin', label: 'Iniciar sesión' },
          { value: 'signup', label: 'Crear cuenta' },
        ]}
        value={mode}
        onChange={switchMode}
      />

      <AnimatedHeight>
        <div
          key={`${mode}-${mode === 'signin' ? signinStep : signupStep}`}
          className="auth-swap"
          style={
            {
              '--auth-shift':
                swapDirection === 'right' ? 'var(--space-5)' : 'calc(var(--space-5) * -1)',
            } as CSSProperties
          }
        >
          {body}
        </div>
      </AnimatedHeight>
    </Stack>
  );
}
