'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import {
  Building2,
  ChevronDown,
  Check,
  Loader2,
  Users,
  Sparkles,
  Shield,
  ArrowRightLeft,
} from 'lucide-react';

type OrgSummary = {
  id: string;
  name: string;
  slug: string;
  kind: 'PRIMARY' | 'SUB_ACCOUNT';
  parentOrganizationId: string | null;
  plan: string;
  role: 'OWNER' | 'MEMBER';
};

type Response = {
  items: OrgSummary[];
  activeOrgId: string | null;
};

const FALLBACK_ORG: OrgSummary = {
  id: 'org_main',
  name: 'Organisation Principale',
  slug: 'main-org',
  kind: 'SUB_ACCOUNT',
  parentOrganizationId: null,
  plan: 'Scale',
  role: 'OWNER',
};

export function OrgSwitcher() {
  const [items, setItems] = useState<OrgSummary[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [switching, setSwitching] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 2000));
    try {
      const fetchPromise = api<Response>('/api/syncrolum/my-orgs').catch(() => null);
      const data = await Promise.race([fetchPromise, timeoutPromise]);
      const orgItems =
        Array.isArray(data?.items) && data.items.length > 0 ? data.items : [FALLBACK_ORG];
      setItems(orgItems);
      setActive(data?.activeOrgId ?? orgItems[0]?.id ?? FALLBACK_ORG.id);
    } catch {
      setItems([FALLBACK_ORG]);
      setActive(FALLBACK_ORG.id);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const safetyTimer = setTimeout(() => {
      setLoading(false);
      setItems((prev) => (prev.length > 0 ? prev : [FALLBACK_ORG]));
    }, 2500);
    return () => clearTimeout(safetyTimer);
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  async function switchTo(orgId: string) {
    if (orgId === active) {
      setOpen(false);
      return;
    }
    setSwitching(orgId);
    try {
      await api('/api/syncrolum/active-org', {
        method: 'POST',
        body: { organizationId: orgId },
      });
      // Hard reload: the active org is set via cookie, server components
      // need to re-fetch everything.
      window.location.href = '/app/dashboard';
    } catch {
      setSwitching(null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-ink-200 p-2 text-sm text-ink-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span>Chargement…</span>
      </div>
    );
  }

  const list = Array.isArray(items) ? items : [];
  const current = list.find((o) => o.id === active) ?? list[0];
  if (!current) return null;

  const primaries = list.filter((o) => o.kind === 'PRIMARY');
  const subs = list.filter((o) => o.kind === 'SUB_ACCOUNT');

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2 rounded-lg border border-ink-200 bg-white p-2 text-left transition hover:border-brand-300"
      >
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-white ${
            current.kind === 'SUB_ACCOUNT' ? 'bg-teal-700' : 'bg-teal-600'
          }`}
        >
          {current.kind === 'SUB_ACCOUNT' ? (
            <Users className="h-4 w-4" />
          ) : (
            <Building2 className="h-4 w-4" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink-900">{current.name}</p>
          <p className="truncate text-[10px] uppercase tracking-wide text-ink-500">
            {current.kind === 'SUB_ACCOUNT' ? 'Sous-compte' : 'Compte principal'}
          </p>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-ink-400 transition ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-40 mt-1 overflow-hidden rounded-lg border border-ink-200 bg-white shadow-lg">
          <div className="max-h-80 overflow-y-auto p-1">
            <button
              type="button"
              onClick={() => {
                window.location.href = '/fr/agency/dashboard';
              }}
              className="flex w-full items-center justify-between rounded-lg bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-100 mb-2 border border-teal-200"
            >
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-teal-600" />
                <span>Basculer vers la Vue Agence</span>
              </div>
              <ArrowRightLeft className="h-3.5 w-3.5 text-teal-600" />
            </button>
            {primaries.length > 0 && (
              <>
                <p className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-ink-400">
                  Comptes principaux
                </p>
                {primaries.map((o) => (
                  <OrgRow
                    key={o.id}
                    org={o}
                    isActive={o.id === active}
                    isSwitching={switching === o.id}
                    onSelect={() => switchTo(o.id)}
                  />
                ))}
              </>
            )}
            {subs.length > 0 && (
              <>
                <p className="mt-2 px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-ink-400">
                  Sous-comptes agence
                </p>
                {subs.map((o) => (
                  <OrgRow
                    key={o.id}
                    org={o}
                    isActive={o.id === active}
                    isSwitching={switching === o.id}
                    onSelect={() => switchTo(o.id)}
                  />
                ))}
              </>
            )}
          </div>
          {primaries.some((p) => p.role === 'OWNER') && (
            <a
              href="/app/agency"
              className="flex items-center gap-2 border-t border-ink-100 bg-ink-50/50 px-3 py-2 text-xs font-medium text-brand-700 hover:bg-ink-100"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Gérer les sous-comptes
            </a>
          )}
        </div>
      )}
    </div>
  );
}

function OrgRow({
  org,
  isActive,
  isSwitching,
  onSelect,
}: {
  org: OrgSummary;
  isActive: boolean;
  isSwitching: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={isSwitching}
      className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-left transition ${
        isActive ? 'bg-brand-50' : 'hover:bg-ink-50'
      }`}
    >
      <div
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-white ${
          org.kind === 'SUB_ACCOUNT' ? 'bg-teal-700' : 'bg-teal-600'
        }`}
      >
        {org.kind === 'SUB_ACCOUNT' ? (
          <Users className="h-3.5 w-3.5" />
        ) : (
          <Building2 className="h-3.5 w-3.5" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink-900">{org.name}</p>
        <p className="truncate text-[10px] text-ink-500">
          {org.role === 'OWNER' ? 'Propriétaire' : 'Membre'} · plan {org.plan}
        </p>
      </div>
      {isSwitching ? (
        <Loader2 className="h-4 w-4 animate-spin text-ink-400" />
      ) : isActive ? (
        <Check className="h-4 w-4 text-brand-700" />
      ) : null}
    </button>
  );
}
