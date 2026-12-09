import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Group, Member } from '@akari/domain';

const addGroupMember = vi.hoisted(() => vi.fn());
const updateGroupRole = vi.hoisted(() => vi.fn());
const updateGroupMemberAccount = vi.hoisted(() => vi.fn());
const updateGroupMemberIncome = vi.hoisted(() => vi.fn());
const settleTransfer = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => vi.fn());

vi.mock('@web/components/providers', () => ({
  useData: () => ({
    repositories: {
      groups: { update: vi.fn() },
    },
  }),
}));

vi.mock('@akari/domain', async () => {
  const actual = await vi.importActual<typeof import('@akari/domain')>('@akari/domain');
  return {
    ...actual,
    addGroupMember,
    updateGroupRole,
    updateGroupMemberAccount,
    updateGroupMemberIncome,
    settleTransfer,
  };
});

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast }) };
});

import { useGroupDetailActions, useMemberIncome } from '@web/hooks/screens/use-group-detail-actions';

const member: Member = {
  id: 'member-1',
  name: 'Ana',
  role: 'editor',
  monthlyIncomeMinor: 150000,
};

const group: Group = {
  id: 'group-1',
  name: 'Piso',
  currency: 'EUR',
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-01T00:00:00.000Z',
  members: [member],
};

beforeEach(() => {
  addGroupMember.mockReset();
  addGroupMember.mockResolvedValue(undefined);
  updateGroupRole.mockReset();
  updateGroupRole.mockResolvedValue(undefined);
  updateGroupMemberAccount.mockReset();
  updateGroupMemberAccount.mockResolvedValue(undefined);
  updateGroupMemberIncome.mockReset();
  updateGroupMemberIncome.mockResolvedValue(undefined);
  settleTransfer.mockReset();
  settleTransfer.mockResolvedValue(undefined);
  toast.mockReset();
});

describe('acciones del grupo', () => {
  it('cambia el rol solo si hay administrador', async () => {
    const { result } = renderHook(() =>
      useGroupDetailActions({ groupId: group.id, adminId: 'admin-1' }),
    );
    await act(() => result.current.changeRole(member.id, 'admin'));
    expect(updateGroupRole).toHaveBeenCalledWith(
      expect.anything(),
      group.id,
      member.id,
      'admin',
      'admin-1',
    );

    const withoutAdmin = renderHook(() =>
      useGroupDetailActions({ groupId: group.id, adminId: undefined }),
    );
    await act(() => withoutAdmin.result.current.changeRole(member.id, 'admin'));
    expect(updateGroupRole).toHaveBeenCalledTimes(1);
  });

  it('vincula la cuenta y salda la transferencia', async () => {
    const { result } = renderHook(() =>
      useGroupDetailActions({ groupId: group.id, adminId: 'admin-1' }),
    );
    await act(() => result.current.changeMemberAccount(member.id, 'acc-1'));
    expect(updateGroupMemberAccount).toHaveBeenCalledWith(
      expect.anything(),
      group.id,
      member.id,
      'acc-1',
    );

    await act(() =>
      result.current.markSettled({
        fromMemberId: 'a',
        toMemberId: 'b',
        amountMinor: 1200,
      }),
    );
    expect(settleTransfer).toHaveBeenCalledWith(expect.anything(), {
      groupId: group.id,
      fromMemberId: 'a',
      toMemberId: 'b',
      amountMinor: 1200,
    });
  });

  it('añade un miembro y avisa', async () => {
    const { result } = renderHook(() =>
      useGroupDetailActions({ groupId: group.id, adminId: 'admin-1' }),
    );
    await act(() => result.current.addMember('Eva'));
    expect(addGroupMember).toHaveBeenCalledWith(expect.anything(), group.id, { name: 'Eva' });
    expect(toast).toHaveBeenCalledWith({ title: 'Miembro añadido', tone: 'success' });
  });
});

describe('ingreso del miembro', () => {
  it('guarda el importe y avisa si no es válido', async () => {
    const { result } = renderHook(() =>
      useMemberIncome({ groupId: group.id, member, currency: group.currency }),
    );

    act(() => result.current.setValue('2500'));
    await act(() => result.current.commit());
    expect(updateGroupMemberIncome).toHaveBeenCalledWith(
      expect.anything(),
      group.id,
      member.id,
      250000,
    );

    act(() => result.current.setValue('0'));
    await act(() => result.current.commit());
    expect(toast).toHaveBeenCalledWith({ title: 'Revisa el ingreso mensual', tone: 'error' });
    await waitFor(() => expect(result.current.value).toBe('1.500,00'));
  });
});
