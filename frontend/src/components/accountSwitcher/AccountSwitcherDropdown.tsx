'use client';

import React, { useMemo, useState } from 'react';
import { WorkspaceAccount } from '@/types/accountSwitcher';

interface AccountSwitcherDropdownProps {
  accounts: WorkspaceAccount[];
  activeAccount: WorkspaceAccount;
  onSelectAccount: (account: WorkspaceAccount) => void;
  onToggleFavorite: (accountId: string) => void;
  onOpenCreateModal: () => void;
}

export function AccountSwitcherDropdown({
  accounts,
  activeAccount,
  onSelectAccount,
  onToggleFavorite,
  onOpenCreateModal,
}: AccountSwitcherDropdownProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? accounts.filter(
          (acc) =>
            acc.name.toLowerCase().includes(q) ||
            acc.id.toLowerCase().includes(q) ||
            acc.sectorLabel.toLowerCase().includes(q),
        )
      : accounts;

    return [...list].sort((a, b) => Number(Boolean(b.isFavorite)) - Number(Boolean(a.isFavorite)));
  }, [accounts, query]);

  const favorites = useMemo(
    () => accounts.filter((acc) => acc.isFavorite && acc.id !== activeAccount.id).slice(0, 3),
    [accounts, activeAccount.id],
  );

  return (
    <div className="relative">
      {/* Bouton principal + accès express aux favoris */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="h-9 px-3 rounded-[10px] bg-white border border-[#E3DDD2] hover:border-[#1FD67A] text-left flex items-center gap-2.5 shadow-2xs transition-colors"
        >
          <span className="w-2 h-2 rounded-full bg-[#1FD67A] shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#0E1512] truncate max-w-[200px]">
              {activeAccount.name}
            </div>
            <div className="text-[10px] font-mono text-[#6E7A74] leading-none">
              {activeAccount.id} • {activeAccount.sectorLabel}
            </div>
          </div>
          <span className="text-xs text-[#6E7A74]">▾</span>
        </button>

        {/* Raccourcis de bascule directe (1 clic) */}
        {favorites.map((fav) => (
          <button
            key={fav.id}
            type="button"
            onClick={() => onSelectAccount(fav)}
            title={`Basculer vers ${fav.name} (${fav.sectorLabel})`}
            className="hidden xl:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[10px] bg-[#FAF8F4] hover:bg-[#1FD67A]/15 hover:text-[#0B5D35] border border-[#E3DDD2] hover:border-[#1FD67A]/40 text-[11px] font-medium text-[#4A5550] transition-colors"
          >
            <span className="truncate max-w-[130px]">{fav.name}</span>
          </button>
        ))}
      </div>

      {/* Menu déroulant de bascule rapide */}
      {open && (
        <div className="absolute start-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-[#E3DDD2] shadow-[0_18px_40px_-16px_rgba(14,21,18,0.28)] z-50 p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#6E7A74]">
              Basculer de compte / sous-compte
            </span>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenCreateModal();
              }}
              className="text-[11px] font-semibold text-[#0B5D35] hover:text-[#1FD67A] hover:underline"
            >
              + Nouveau sous-compte
            </button>
          </div>

          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrer par nom, ID ou métier..."
            autoFocus
            className="w-full h-8 px-2.5 rounded-lg bg-[#FAF8F4] border border-[#E3DDD2] text-xs text-[#0E1512] focus:bg-white focus:outline-none focus:border-[#1FD67A]"
          />

          <div className="max-h-64 overflow-y-auto divide-y divide-[#E3DDD2]/60">
            {filtered.map((acc) => {
              const isCurrent = acc.id === activeAccount.id;
              return (
                <div
                  key={acc.id}
                  className={`py-2 px-2.5 rounded-lg flex items-center justify-between gap-2 text-xs transition-colors ${
                    isCurrent ? 'bg-[#1FD67A]/15' : 'hover:bg-[#FAF8F4]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectAccount(acc);
                      setOpen(false);
                    }}
                    className="flex-1 text-left min-w-0"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-[#0E1512] truncate">{acc.name}</span>
                      {isCurrent && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#0E1512] text-[#1FD67A]">
                          Actif
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#6E7A74] truncate">
                      {acc.sectorLabel} • <span className="font-mono">{acc.id}</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleFavorite(acc.id)}
                    title={acc.isFavorite ? 'Retirer des favoris' : 'Épingler en favori'}
                    className={`p-1 rounded text-sm ${
                      acc.isFavorite ? 'text-amber-500' : 'text-slate-300 hover:text-slate-500'
                    }`}
                  >
                    {acc.isFavorite ? '★' : '☆'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
