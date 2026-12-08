'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { WorkspaceAccount } from '@/types/accountSwitcher';
import { ActiveSubAccount, SubAccountSector } from '@/types/workspace';
import { INITIAL_ACCOUNTS } from '@/data/accountsMockData';
import { SECTOR_LABELS } from '@/config/sectorPresets';

const STORAGE_KEY = 'syncrolum_active_account_id';
const COOKIE_KEY = 'syncrolum_active_account_id';

// Garantit un fallback non-undefined pour satisfaire noUncheckedIndexedAccess.
const DEFAULT_ACCOUNT: WorkspaceAccount =
  INITIAL_ACCOUNTS[0] ??
  ({
    id: 'ORG-MAIN-01',
    code: 'ORG-MAIN-01',
    name: 'Organisation Principale',
    level: 'agency',
    sector: 'standard',
    sectorLabel: 'Agence / Multi-comptes',
    timezone: 'GMT+0',
    isFavorite: true,
    lastUsedLabel: 'Actif',
    mlmEnabled: false,
  } as WorkspaceAccount);

export function isHealthcareSector(sector?: string | null): boolean {
  if (!sector) return false;
  const s = sector.toLowerCase().trim();
  return s === 'healthcare' || s === 'sante' || s === 'santé';
}

export interface WorkspaceContextValue {
  accounts: WorkspaceAccount[];
  activeAccount: WorkspaceAccount;
  activeSubAccount: ActiveSubAccount;
  isHealthcare: boolean;
  loading: boolean;
  setActiveAccount: (account: WorkspaceAccount) => void;
  selectAccountById: (accountId: string) => Promise<void>;
  reloadAccounts: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

interface WorkspaceProviderProps {
  children: ReactNode;
  initialAccountId?: string | null;
}

export function WorkspaceProvider({ children, initialAccountId }: WorkspaceProviderProps) {
  const [accounts, setAccounts] = useState<WorkspaceAccount[]>(INITIAL_ACCOUNTS);
  const [activeAccount, setActiveAccountState] = useState<WorkspaceAccount>(() => {
    const idToFind =
      initialAccountId ||
      (typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null);
    if (idToFind) {
      const found = INITIAL_ACCOUNTS.find((a) => a.id === idToFind || a.code === idToFind);
      if (found) return found;
    }
    // Par défaut, sélectionner un sous-compte standard universel (non-santé)
    return DEFAULT_ACCOUNT;
  });
  const [loading, setLoading] = useState<boolean>(true);

  // Mettre à jour le sous-compte actif et le synchroniser (localStorage, cookies, CustomEvent)
  const setActiveAccount = useCallback((account: WorkspaceAccount) => {
    setActiveAccountState(account);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, account.id);
        document.cookie = `${COOKIE_KEY}=${encodeURIComponent(account.id)}; path=/; max-age=31536000; SameSite=Lax`;
        window.dispatchEvent(new CustomEvent('syncrolum:account-changed', { detail: account }));
      }
    } catch {
      // Ignorer les restrictions de stockage si présentes
    }
  }, []);

  const selectAccountById = useCallback(
    async (accountId: string) => {
      const target = accounts.find((a) => a.id === accountId || a.code === accountId);
      if (target) {
        setActiveAccount(target);
        // Notifier l'API pour mettre à jour la date de dernière utilisation
        await fetch('/api/workspaces', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: target.id, touchLastUsed: true }),
        }).catch(() => null);
      }
    },
    [accounts, setActiveAccount],
  );

  const reloadAccounts = useCallback(async () => {
    try {
      const res = await fetch('/api/workspaces');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.accounts) && data.accounts.length > 0) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const mapped: WorkspaceAccount[] = data.accounts.map((a: any) => ({
            id: a.id || a.code,
            code: a.code || a.id,
            name: a.name,
            level: a.level || 'sub_account',
            sector: a.sector || 'standard',
            sectorLabel: SECTOR_LABELS[a.sector] || a.sector,
            timezone: a.timezone || 'GMT+0',
            mlmEnabled: Boolean(a.mlmEnabled),
            isFavorite: Boolean(a.isFavorite),
            lastUsedLabel: a.lastUsedLabel || 'Récemment',
          }));
          setAccounts(mapped);

          // Si un compte était mémorisé, le réactiver
          const storedId =
            initialAccountId ||
            (typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null);
          if (storedId) {
            const found = mapped.find((m) => m.id === storedId || m.code === storedId);
            if (found) {
              setActiveAccountState(found);
              return;
            }
          }
        }
      }
    } catch (err) {
      console.warn('Erreur lors du rechargement des workspaces:', err);
    } finally {
      setLoading(false);
    }
  }, [initialAccountId]);

  // Écouter les changements d'autres composants sur la page
  useEffect(() => {
    void reloadAccounts();

    const handleExternalChange = (e: Event) => {
      const customEvent = e as CustomEvent<WorkspaceAccount>;
      if (customEvent.detail && customEvent.detail.id !== activeAccount.id) {
        setActiveAccountState(customEvent.detail);
      }
    };

    window.addEventListener('syncrolum:account-changed', handleExternalChange);
    return () => {
      window.removeEventListener('syncrolum:account-changed', handleExternalChange);
    };
  }, [reloadAccounts, activeAccount.id]);

  const isHealthcare = isHealthcareSector(activeAccount?.sector);
  const activeSubAccount: ActiveSubAccount = {
    id: activeAccount.id,
    name: activeAccount.name,
    sector: (activeAccount.sector as SubAccountSector) || 'standard',
    mlmEnabled: Boolean(activeAccount.mlmEnabled),
  };

  const value: WorkspaceContextValue = {
    accounts,
    activeAccount,
    activeSubAccount,
    isHealthcare,
    loading,
    setActiveAccount,
    selectAccountById,
    reloadAccounts,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const context = useContext(WorkspaceContext);
  if (!context) {
    // Fallback gracieux si utilisé hors du Provider
    const fallback = DEFAULT_ACCOUNT;
    return {
      accounts: INITIAL_ACCOUNTS,
      activeAccount: fallback,
      activeSubAccount: {
        id: fallback.id,
        name: fallback.name,
        sector: (fallback.sector as SubAccountSector) || 'standard',
        mlmEnabled: Boolean(fallback.mlmEnabled),
      },
      isHealthcare: isHealthcareSector(fallback.sector),
      loading: false,
      setActiveAccount: () => {},
      selectAccountById: async () => {},
      reloadAccounts: async () => {},
    };
  }
  return context;
}
