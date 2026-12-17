'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { AkariRepositories } from '@akari/data';
import { createContactInviteToken, generateContactCode, isContactCode } from '@akari/domain';
import { useToast } from '@akari/ui';
import { useCloud } from '../../components/cloud-provider';
import { useData } from '../../components/providers';
import { resolveProfileName } from '../../lib/profile';
import { useSettings } from '../../hooks';

type ContactCodeRequest = {
  code: string;
  promise: Promise<void>;
};

type ContactRepositories = Pick<AkariRepositories, 'settings'>;

const pendingCodes = new WeakMap<object, ContactCodeRequest>();

/**
 * Genera y persiste un código de contacto estable una sola vez por
 * repositorios, aunque dos superficies lo pidan a la vez.
 */
export function ensureContactCode(repositories: ContactRepositories): ContactCodeRequest {
  const existing = pendingCodes.get(repositories);
  if (existing) return existing;

  const code = generateContactCode();
  const promise = Promise.resolve()
    .then(() => repositories.settings.update({ contactCode: code }))
    .then(
      () => undefined,
      (error: unknown) => {
        pendingCodes.delete(repositories);
        throw error;
      },
    );
  const request = { code, promise };
  pendingCodes.set(repositories, request);
  return request;
}

/** Invitación propia compartida por Ajustes, Contactos y Grupos. */
export function useContactInvite() {
  const settings = useSettings();
  const cloud = useCloud();
  const { repositories } = useData();
  const { toast } = useToast();
  const repositoriesRef = useRef(repositories);
  repositoriesRef.current = repositories;
  const [pendingCode, setPendingCode] = useState<string | null>(null);

  const displayName =
    resolveProfileName({
      displayName: settings?.displayName,
      demoLoaded: settings?.demoLoaded,
      email: cloud.user?.email,
    }) || 'Mi cuenta';
  const storedCode =
    settings?.contactCode && isContactCode(settings.contactCode) ? settings.contactCode : null;
  const hasSettings = Boolean(settings);

  useEffect(() => {
    if (!hasSettings || storedCode) return;
    const request = ensureContactCode(repositoriesRef.current);
    setPendingCode(request.code);
    let active = true;
    void request.promise.catch(() => {
      if (!active) return;
      setPendingCode((current) => (current === request.code ? null : current));
    });
    return () => {
      active = false;
    };
  }, [hasSettings, storedCode]);

  const code = storedCode ?? pendingCode ?? '';
  const invite = code ? createContactInviteToken({ name: displayName, code }) : '';

  const copyInvite = useCallback(async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      toast({ title: 'Código copiado', tone: 'success' });
    } catch {
      toast({ title: 'No se ha podido copiar el código', tone: 'error' });
    }
  }, [code, toast]);

  return { displayName, code, invite, copyInvite };
}
