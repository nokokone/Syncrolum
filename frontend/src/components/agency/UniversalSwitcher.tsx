'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  Building2,
  Shield,
  ChevronDown,
  Search,
  Check,
  Plus,
  ArrowRightLeft,
  Loader2,
  ExternalLink,
} from 'lucide-react';

interface SubAccountItem {
  id: string;
  name: string;
  slug: string;
  city?: string;
  status: string;
  accountType: string;
}

interface UniversalSwitcherProps {
  currentMode: 'AGENCY' | 'SUB_ACCOUNT';
  activeOrgName?: string;
}

export function UniversalSwitcher({ currentMode, activeOrgName }: UniversalSwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [subAccounts, setSubAccounts] = useState<SubAccountItem[]>([]);
  const [search, setSearch] = useState('');
  const [switching, setSwitching] = useState<string | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  // Load sub-accounts
  useEffect(() => {
    if (!open) return;
    let isMounted = true;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch('/api/syncrolum/agency/sub-accounts?showAgencyOwn=true');
        if (res.ok) {
          const data = await res.json();
          if (isMounted) setSubAccounts(data.subAccounts || []);
        }
      } catch (err) {
        console.error('Failed to load sub-accounts for switcher', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    load();
    return () => {
      isMounted = false;
    };
  }, [open]);

  // Handle outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open]);

  async function handleSwitch(target: 'AGENCY' | 'SUB_ACCOUNT', subAccountId?: string) {
    setSwitching(subAccountId || target);
    try {
      const res = await fetch('/api/syncrolum/agency/context/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target, subAccountId }),
      });
      if (res.ok) {
        const data = await res.json();
        setOpen(false);
        if (data.redirectUrl) {
          window.location.href = data.redirectUrl;
        } else {
          window.location.reload();
        }
      }
    } catch (err) {
      console.error('Failed to switch context', err);
    } finally {
      setSwitching(null);
    }
  }

  const filteredSubs = subAccounts.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      (s.city && s.city.toLowerCase().includes(search.toLowerCase())),
  );

  return (
    <div className="relative w-full" ref={popoverRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2.5 text-left shadow-sm transition hover:border-teal-400 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-teal-500/20"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
              currentMode === 'AGENCY'
                ? 'bg-gradient-to-br from-teal-600 to-teal-700 text-white shadow-sm'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            }`}
          >
            {currentMode === 'AGENCY' ? (
              <Shield className="h-4 w-4" />
            ) : (
              <Building2 className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-xs font-semibold text-slate-900">
                {currentMode === 'AGENCY'
                  ? 'Vue Agence — Syncrolum'
                  : activeOrgName || 'Sous-Compte Client'}
              </span>
            </div>
            <p className="truncate text-[10px] text-slate-500">
              {currentMode === 'AGENCY' ? 'Console Direction & SaaS' : 'Espace Opérationnel'}
            </p>
          </div>
        </div>
        <ChevronDown
          className={`h-4 w-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-1.5 w-72 rounded-xl border border-slate-200 bg-white p-2 shadow-xl animate-in fade-in zoom-in-95">
          {/* Action Switch to Agency if currently in Sub-Account */}
          {currentMode === 'SUB_ACCOUNT' ? (
            <button
              type="button"
              onClick={() => handleSwitch('AGENCY')}
              disabled={switching === 'AGENCY'}
              className="flex w-full items-center justify-between rounded-lg bg-teal-50 px-3 py-2 text-xs font-medium text-teal-800 transition hover:bg-teal-100 mb-2 border border-teal-200"
            >
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-teal-600" />
                <span>Basculer vers la Vue Agence</span>
              </div>
              {switching === 'AGENCY' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-600" />
              ) : (
                <ArrowRightLeft className="h-3.5 w-3.5 text-teal-600" />
              )}
            </button>
          ) : (
            <div className="flex items-center justify-between px-2 py-1 mb-1 border-b border-slate-100 pb-2">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Mes Sous-Comptes
              </span>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  router.push('/fr/agency/sub-accounts?create=true');
                }}
                className="flex items-center gap-1 text-[11px] font-medium text-teal-600 hover:text-teal-700"
              >
                <Plus className="h-3 w-3" /> Nouveau
              </button>
            </div>
          )}

          {/* Search Bar */}
          <div className="relative mb-2">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher un sous-compte..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none"
              autoFocus
            />
          </div>

          {/* Sub-Accounts List */}
          <div className="max-h-56 overflow-y-auto space-y-1">
            {loading ? (
              <div className="flex items-center justify-center py-4 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-teal-600 mr-2" />
                Chargement...
              </div>
            ) : filteredSubs.length === 0 ? (
              <p className="py-3 text-center text-xs text-slate-500">
                {search ? 'Aucun sous-compte trouvé' : 'Aucun sous-compte créé'}
              </p>
            ) : (
              filteredSubs.map((sub) => {
                const isActive = activeOrgName === sub.name;
                const isItemSwitching = switching === sub.id;

                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => handleSwitch('SUB_ACCOUNT', sub.id)}
                    disabled={isItemSwitching}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition ${
                      isActive
                        ? 'bg-teal-50 font-medium text-teal-900 border border-teal-200'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <div
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded ${
                          sub.accountType === 'AGENCY_OWN'
                            ? 'bg-teal-100 text-teal-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <Building2 className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-medium">{sub.name}</p>
                        <p className="truncate text-[10px] text-slate-400">
                          {sub.city || 'Sans ville'} •{' '}
                          {sub.status === 'ACTIVE' ? 'Actif' : 'En pause'}
                        </p>
                      </div>
                    </div>

                    {isItemSwitching ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-600 shrink-0" />
                    ) : isActive ? (
                      <Check className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
