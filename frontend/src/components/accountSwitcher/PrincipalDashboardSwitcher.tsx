'use client';

import React, { useEffect, useState } from 'react';
import { INITIAL_ACCOUNTS } from '@/data/accountsMockData';
import { SECTOR_LABELS } from '@/config/sectorPresets';
import { CreateSubAccountInput, WorkspaceAccount } from '@/types/accountSwitcher';
import { BUTTON_CLASSES } from '@/config/syncrolumDesignSystem';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { AccountSwitcherDropdown } from './AccountSwitcherDropdown';
import { CreateSubAccountModal } from './CreateSubAccountModal';

interface PrincipalDashboardSwitcherProps {
  onActiveAccountChange?: (account: WorkspaceAccount) => void;
}

export function PrincipalDashboardSwitcher({
  onActiveAccountChange,
}: PrincipalDashboardSwitcherProps = {}) {
  const workspace = useWorkspace();
  const [localAccounts, setLocalAccounts] = useState<WorkspaceAccount[]>(
    workspace?.accounts?.length ? workspace.accounts : INITIAL_ACCOUNTS,
  );
  const [localActiveAccount, setLocalActiveAccount] = useState<WorkspaceAccount>(
    workspace?.activeAccount ?? INITIAL_ACCOUNTS[0],
  );
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Synchronisation avec WorkspaceContext
  useEffect(() => {
    if (workspace?.accounts?.length) {
      setLocalAccounts(workspace.accounts);
    }
    if (workspace?.activeAccount) {
      setLocalActiveAccount(workspace.activeAccount);
    }
  }, [workspace?.accounts, workspace?.activeAccount]);

  const handleSelectAccount = async (account: WorkspaceAccount) => {
    setLocalActiveAccount(account);
    workspace?.setActiveAccount(account);
    onActiveAccountChange?.(account);
    setStatusNotice(
      `Sous-compte actif : ${account.name} (${account.sectorLabel || account.sector}).`,
    );

    await fetch('/api/workspaces', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: account.id, touchLastUsed: true }),
    }).catch(() => null);
  };

  const handleToggleFavorite = async (accountId: string) => {
    const target = localAccounts.find((a) => a.id === accountId);
    if (!target) return;
    const nextFav = !target.isFavorite;

    setLocalAccounts((prev) =>
      prev.map((acc) => (acc.id === accountId ? { ...acc, isFavorite: nextFav } : acc)),
    );

    await fetch('/api/workspaces', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: accountId, isFavorite: nextFav }),
    }).catch(() => null);
  };

  const handleCreateSubAccount = async (input: CreateSubAccountInput) => {
    const fallbackAccount: WorkspaceAccount = {
      id: `SUB-${Math.floor(1000 + Math.random() * 8999)}`,
      name: input.name,
      level: 'sub_account',
      sector: input.sector,
      sectorLabel: SECTOR_LABELS[input.sector] || input.sector,
      timezone: input.timezone,
      mlmEnabled: input.mlmEnabled,
      isFavorite: input.setAsFavorite,
      lastUsedLabel: 'À l’instant',
    };

    try {
      const res = await fetch('/api/workspaces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const json = res.ok ? await res.json() : null;
      const createdAccount: WorkspaceAccount = json?.account
        ? {
            ...json.account,
            id: json.account.code ?? json.account.id,
            sectorLabel: SECTOR_LABELS[input.sector] || input.sector,
          }
        : fallbackAccount;

      setLocalAccounts((prev) => [createdAccount, ...prev]);
      setLocalActiveAccount(createdAccount);
      workspace?.setActiveAccount(createdAccount);
      void workspace?.reloadAccounts();
      onActiveAccountChange?.(createdAccount);
      setStatusNotice(
        `Sous-compte « ${createdAccount.name} » (${createdAccount.sectorLabel}) créé et activé.`,
      );
    } catch {
      setLocalAccounts((prev) => [fallbackAccount, ...prev]);
      setLocalActiveAccount(fallbackAccount);
      workspace?.setActiveAccount(fallbackAccount);
      onActiveAccountChange?.(fallbackAccount);
      setStatusNotice(
        `Sous-compte « ${fallbackAccount.name} » (${fallbackAccount.sectorLabel}) créé localement.`,
      );
    }
  };

  return (
    <div className="space-y-2">
      <div className="bg-white border border-[#E3DDD2] rounded-xl px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
        <AccountSwitcherDropdown
          accounts={localAccounts}
          activeAccount={localActiveAccount}
          onSelectAccount={handleSelectAccount}
          onToggleFavorite={handleToggleFavorite}
          onOpenCreateModal={() => setIsCreateModalOpen(true)}
        />

        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          className={`${BUTTON_CLASSES.primary} h-9 px-3.5 text-xs shrink-0 self-start md:self-auto`}
        >
          + Créer un sous-compte
        </button>

        <CreateSubAccountModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onCreate={handleCreateSubAccount}
        />
      </div>

      {statusNotice && (
        <div className="px-3.5 py-2 rounded-lg bg-[#1FD67A]/15 border border-[#1FD67A]/40 text-xs text-[#0E1512] flex items-center justify-between animate-in fade-in">
          <span>{statusNotice}</span>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            className="font-semibold text-[#0B5D35] hover:text-[#0E1512] ml-2"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
