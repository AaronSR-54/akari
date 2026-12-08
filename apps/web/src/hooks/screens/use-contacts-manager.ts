'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createContact,
  createContactInviteToken,
  deleteContact,
  generateContactCode,
  isContactCode,
  normalizeContactCode,
  parseContactInvite,
  type Contact,
  type ContactSource,
} from '@akari/domain';
import { useToast } from '@akari/ui';
import { useCloud } from '../../components/cloud-provider';
import { useData } from '../../components/providers';
import { errorMessage } from '../../lib/format';
import { resolveProfileName } from '../../lib/profile';
import { useContacts } from '../data/contacts';
import { useSettings } from '../data/settings';

export function useContactsManager() {
  const contacts = useContacts();
  const settings = useSettings();
  const cloud = useCloud();
  const { repositories } = useData();
  const { toast } = useToast();
  const [codeInput, setCodeInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const generatedCode = useRef<string | null>(null);

  const displayName =
    resolveProfileName({
      displayName: settings?.displayName,
      demoLoaded: settings?.demoLoaded,
      email: cloud.user?.email,
    }) || 'Mi cuenta';
  const storedCode =
    settings?.contactCode && isContactCode(settings.contactCode) ? settings.contactCode : null;
  const code = storedCode ?? generatedCode.current ?? '';

  useEffect(() => {
    if (!settings) return;
    if (settings.contactCode && isContactCode(settings.contactCode)) return;
    if (generatedCode.current) return;
    const next = generateContactCode();
    generatedCode.current = next;
    void repositories.settings.update({ contactCode: next }).catch(() => {
      generatedCode.current = null;
    });
  }, [settings, repositories]);

  const invite = code ? createContactInviteToken({ name: displayName, code }) : '';

  const add = useCallback(
    async (input: { code: string }, source: ContactSource) => {
      const parsed = parseContactInvite(input.code);
      const inviteCode = parsed?.code ?? normalizeContactCode(input.code);

      if (!isContactCode(inviteCode)) {
        setError('El código debe tener 8 dígitos, por ejemplo 1234-5678.');
        return false;
      }

      setAdding(true);
      setError(null);
      try {
        const contact = await createContact(repositories, {
          name: parsed?.name,
          inviteCode,
          source,
        });
        setCodeInput('');
        toast({ title: `${contact.name} añadido`, tone: 'success' });
        return true;
      } catch (addError) {
        setError(errorMessage(addError, 'No se ha podido añadir el contacto'));
        return false;
      } finally {
        setAdding(false);
      }
    },
    [repositories, toast],
  );

  const addFromInput = useCallback(() => add({ code: codeInput }, 'code'), [add, codeInput]);

  const remove = useCallback(
    async (contact: Contact) => {
      try {
        await deleteContact(repositories, contact.id);
        toast({
          title: `${contact.name} eliminado`,
          tone: 'success',
          actionLabel: 'Deshacer',
          onAction: () => {
            void repositories.contacts.put(contact);
          },
        });
      } catch (removeError) {
        toast({
          title: errorMessage(removeError, 'No se ha podido eliminar el contacto'),
          tone: 'error',
        });
      }
    },
    [repositories, toast],
  );

  const copyInvite = useCallback(async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      toast({ title: 'Código copiado', tone: 'success' });
    } catch {
      toast({ title: 'No se ha podido copiar el código', tone: 'error' });
    }
  }, [code, toast]);

  return {
    contacts,
    displayName,
    code,
    invite,
    codeInput,
    setCodeInput,
    error,
    setError,
    adding,
    add,
    addFromInput,
    remove,
    copyInvite,
  };
}
