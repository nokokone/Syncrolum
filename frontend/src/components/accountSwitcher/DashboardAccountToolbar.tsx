'use client';

import React, { useEffect, useState } from 'react';
import { INITIAL_ACCOUNTS } from '@/data/accountsMockData';
import { SECTOR_LABELS } from '@/config/sectorPresets';
import { CreateSubAccountInput, WorkspaceAccount } from '@/types/accountSwitcher';
import { BUTTON_CLASSES } from '@/config/syncrolumDesignSystem';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { AccountSwitcherDropdown } from './AccountSwitcherDropdown';
import { CreateSubAccountModal } from './CreateSubAccountModal';

interface DashboardAccountToolbarProps {
  onAccountChanged?: (account: WorkspaceAccount) => void;
}

export function DashboardAccountToolbar({ onAccountChanged }: DashboardAccountToolbarProps) {
  const workspace = useWorkspace();
  const [accounts, setAccounts] = useState<WorkspaceAccount[]>(
    workspace?.accounts?.length ? workspace.accounts : INITIAL_ACCOUNTS,
  );
  const [activeAccount, setActiveAccount] = useState<WorkspaceAccount>(
    workspace?.activeAccount ?? INITIAL_ACCOUNTS[0],
  );
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  useEffect(() => {
    if (workspace?.accounts?.length) {
      setAccounts(workspace.accounts);
    }
    if (workspace?.activeAccount) {
      setActiveAccount(workspace.activeAccount);
    }
  }, [workspace?.accounts, workspace?.activeAccount]);

  const handleSelectAccount = (account: WorkspaceAccount) => {
    setActiveAccount(account);
    workspace?.setActiveAccount?.(account);
    onAccountChanged?.(account);
  };

  const handleToggleFavorite = (accountId: string) => {
    setAccounts((prev) =>
      prev.map((acc) => (acc.id === accountId ? { ...acc, isFavorite: !acc.isFavorite } : acc)),
    );
  };

  const handleCreateSubAccount = (input: CreateSubAccountInput) => {
    const newSub: WorkspaceAccount = {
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

    setAccounts((prev) => [newSub, ...prev]);
    setActiveAccount(newSub);
    workspace?.setActiveAccount?.(newSub);
    onAccountChanged?.(newSub);
  };

  return (
    <div className="bg-white border border-[#E3DDD2] rounded-xl px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
      <AccountSwitcherDropdown
        accounts={accounts}
        activeAccount={activeAccount}
        onSelectAccount={handleSelectAccount}
        onToggleFavorite={handleToggleFavorite}
        onOpenCreateModal={() => setIsCreateOpen(true)}
      />

      <button
        type="button"
        onClick={() => setIsCreateOpen(true)}
        className={`${BUTTON_CLASSES.primary} h-9 px-3.5 text-xs shrink-0 self-start md:self-auto`}
      >
        + Créer un sous-compte
      </button>

      <CreateSubAccountModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreate={handleCreateSubAccount}
      />
    </div>
  );
}
