'use client';

import { useCallback, useState } from 'react';
import {
  createContact,
  deleteContact,
  isContactCode,
  normalizeContactCode,
  parseContactInvite,
  type Contact,
  type ContactSource,
} from '@akari/domain';
import { useToast } from '@akari/ui';
import { useData } from '../../components/providers';
import { errorMessage } from '../../lib/format';
import { useContacts } from '../data/contacts';
import { useContactInvite } from './use-contact-invite';

export function useContactsManager() {
  const contacts = useContacts();
  const { repositories } = useData();
  const { toast } = useToast();
  const { displayName, code, invite, copyInvite } = useContactInvite();
  const [codeInput, setCodeInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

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
