'use client';

import { useEffect, useState } from 'react';
import {
  addGroupMember,
  settleTransfer,
  updateGroupMemberAccount,
  updateGroupMemberIncome,
  updateGroupRole,
  type Member,
  type MemberRole,
} from '@akari/domain';
import { useToast } from '@akari/ui';
import {
  formatMemberIncomeInput,
  isInvalidMemberIncome,
  parseMemberIncome,
} from '../../lib/group-detail';
import { errorMessage } from '../../lib/format';
import { useData } from '../../components/providers';

/** Acciones de administración y liquidación de un grupo. */
export function useGroupDetailActions({
  groupId,
  adminId,
}: {
  groupId: string;
  adminId: string | undefined;
}) {
  const { repositories } = useData();
  const { toast } = useToast();

  const changeRole = async (memberId: string, role: MemberRole) => {
    if (!adminId) return;
    try {
      await updateGroupRole(repositories, groupId, memberId, role, adminId);
      toast({ title: 'Rol actualizado', tone: 'success' });
    } catch (error) {
      toast({
        title: 'No se ha podido cambiar el rol',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
    }
  };

  const changeMemberAccount = async (memberId: string, accountId: string) => {
    try {
      await updateGroupMemberAccount(repositories, groupId, memberId, accountId || null);
      toast({ title: 'Cuenta del miembro actualizada', tone: 'success' });
    } catch (error) {
      toast({
        title: 'No se ha podido vincular la cuenta',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
    }
  };

  const markSettled = async (transfer: {
    fromMemberId: string;
    toMemberId: string;
    amountMinor: number;
  }) => {
    try {
      await settleTransfer(repositories, { groupId, ...transfer });
      toast({ title: 'Transferencia saldada', tone: 'success' });
    } catch (error) {
      toast({
        title: 'No se ha podido saldar',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
    }
  };

  const addMember = async (name: string) => {
    try {
      await addGroupMember(repositories, groupId, { name });
      toast({ title: 'Miembro añadido', tone: 'success' });
    } catch (error) {
      toast({
        title: 'No se ha podido añadir el miembro',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
    }
  };

  return { changeRole, changeMemberAccount, markSettled, addMember };
}

/** Borrador y guardado del ingreso mensual de un miembro. */
export function useMemberIncome({
  groupId,
  member,
  currency,
}: {
  groupId: string;
  member: Member;
  currency: string;
}) {
  const { repositories } = useData();
  const { toast } = useToast();
  const initial = formatMemberIncomeInput(member.monthlyIncomeMinor);
  const [value, setValue] = useState(initial);

  useEffect(() => {
    setValue(initial);
  }, [initial]);

  const commit = async () => {
    const raw = value.trim();
    const minor = parseMemberIncome(raw, currency);
    if (isInvalidMemberIncome(raw, minor)) {
      toast({ title: 'Revisa el ingreso mensual', tone: 'error' });
      setValue(initial);
      return;
    }
    if ((minor ?? 0) === (member.monthlyIncomeMinor ?? 0)) return;
    try {
      await updateGroupMemberIncome(repositories, groupId, member.id, minor);
      toast({ title: 'Ingreso actualizado', tone: 'success' });
    } catch (error) {
      toast({
        title: 'No se ha podido guardar el ingreso',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
      setValue(initial);
    }
  };

  return { value, setValue, commit, initial };
}
