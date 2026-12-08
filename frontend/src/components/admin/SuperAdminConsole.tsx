/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  Building2,
  Users,
  Database,
  FileText,
  Search,
  CheckCircle2,
  SlidersHorizontal,
} from 'lucide-react';
import { BUTTON_CLASSES } from '@/config/syncrolumDesignSystem';
import { BrandButton } from '@/components/brand/BrandButton';
import { INITIAL_ACCOUNTS } from '@/data/accountsMockData';
import { WorkspaceAccount } from '@/types/accountSwitcher';

interface AuditEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
  status: 'Validé' | 'Surveillé';
}

const AUDIT_LOGS: AuditEntry[] = [
  {
    id: 'AUD-9041',
    actor: 'Koné Noko (Super Admin)',
    action: 'Création & standardisation sous-compte',
    target: 'Ferme Avicole & Élevage du Nord',
    timestamp: '27 Nov. 2026 • 19:40 GMT+0',
    status: 'Validé',
  },
  {
    id: 'AUD-9040',
    actor: 'Système Cache & Persistance',
    action: 'Synchronisation préfixe projet & base',
    target: 'syncrolum:workspaces:list:v1',
    timestamp: '27 Nov. 2026 • 19:12 GMT+0',
    status: 'Validé',
  },
  {
    id: 'AUD-9039',
    actor: 'Koné Noko (Super Admin)',
    action: 'Contrôle des options sectorielles',
    target: 'Santé & MLM (activation explicite)',
    timestamp: '27 Nov. 2026 • 18:55 GMT+0',
    status: 'Surveillé',
  },
];

export function SuperAdminConsole() {
  const [section, setSection] = useState<'tenants' | 'security' | 'audit'>('tenants');
  const [accounts, setAccounts] = useState<WorkspaceAccount[]>(INITIAL_ACCOUNTS);
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return accounts;
    return accounts.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        a.sectorLabel.toLowerCase().includes(q),
    );
  }, [accounts, search]);

  const toggleMlmForAccount = (id: string) => {
    setAccounts((prev) =>
      prev.map((acc) => (acc.id === id ? { ...acc, mlmEnabled: !acc.mlmEnabled } : acc)),
    );
    setNotice('Option Marketing de Réseau mise à jour pour le sous-compte sélectionné.');
  };

  return (
    <div className="space-y-6">
      {/* En-tête institutionnel */}
      <div className="bg-white border border-[#E3DDD2] rounded-[16px] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#0B5D35]" />
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#0B5D35]">
              Gouvernance Plateforme • Super Admin
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[#0E1512]">
            Console Super Admin Syncrolum
          </h1>
          <p className="text-xs text-[#4A5550]">
            Supervision des organisations, sous-comptes multi-métiers, sécurité et journaux
            d&apos;audit.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex bg-[#F4F1EA] p-1 rounded-[10px] border border-[#E3DDD2] text-xs">
            <button
              type="button"
              onClick={() => setSection('tenants')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-colors ${
                section === 'tenants'
                  ? 'bg-[#0E1512] text-[#1FD67A] font-semibold'
                  : 'text-[#4A5550] hover:text-[#0E1512]'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Sous-comptes ({accounts.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSection('security')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-colors ${
                section === 'security'
                  ? 'bg-[#0E1512] text-[#1FD67A] font-semibold'
                  : 'text-[#4A5550] hover:text-[#0E1512]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Politiques & Accès</span>
            </button>
            <button
              type="button"
              onClick={() => setSection('audit')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-colors ${
                section === 'audit'
                  ? 'bg-[#0E1512] text-[#1FD67A] font-semibold'
                  : 'text-[#4A5550] hover:text-[#0E1512]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Journal d&apos;audit</span>
            </button>
          </div>

          <BrandButton
            variant="primary"
            size="sm"
            onClick={() => setNotice('Vérification de santé des services exécutée (100% nominal).')}
            className="flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Vérifier l&apos;état système</span>
          </BrandButton>
        </div>
      </div>

      {notice && (
        <div className="px-4 py-2.5 rounded-[12px] bg-[#1FD67A]/15 border border-[#1FD67A]/40 text-xs text-[#0E1512] flex items-center justify-between">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-semibold text-[#0B5D35]"
          >
            Fermer
          </button>
        </div>
      )}

      {/* KPIs de gouvernance */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E3DDD2] rounded-[16px] p-5 space-y-1.5 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
          <div className="flex items-center justify-between text-xs text-[#6E7A74]">
            <span>Espaces & sous-comptes</span>
            <Building2 className="w-4 h-4 text-[#0E1512]" />
          </div>
          <div className="text-2xl font-bold text-[#0E1512] tabular-nums">{accounts.length}</div>
          <span className="text-[11px] font-semibold text-[#0B5D35]">Tous opérationnels</span>
        </div>

        <div className="bg-white border border-[#E3DDD2] rounded-[16px] p-5 space-y-1.5 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
          <div className="flex items-center justify-between text-xs text-[#6E7A74]">
            <span>Comptes actifs</span>
            <Users className="w-4 h-4 text-[#0E1512]" />
          </div>
          <div className="text-2xl font-bold text-[#0E1512] tabular-nums">214</div>
          <span className="text-[11px] text-[#6E7A74]">Rôles & permissions vérifiés</span>
        </div>

        <div className="bg-white border border-[#E3DDD2] rounded-[16px] p-5 space-y-1.5 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
          <div className="flex items-center justify-between text-xs text-[#6E7A74]">
            <span>Persistance & Cache</span>
            <Database className="w-4 h-4 text-[#0E1512]" />
          </div>
          <div className="text-2xl font-bold text-[#0E1512] tabular-nums">99,98 %</div>
          <span className="text-[11px] font-mono text-[#0B5D35]">Préfixe isolé actif</span>
        </div>

        <div className="rounded-[16px] bg-[#0E1512] text-[#F4F1EA] border border-[#1F2B26] p-5 space-y-1.5 shadow-[0_18px_40px_-16px_rgba(14,21,18,0.28)]">
          <div className="flex items-center justify-between text-xs text-[#9AA6A0]">
            <span>Conformité & Contrôle</span>
            <ShieldCheck className="w-4 h-4 text-[#1FD67A]" />
          </div>
          <div className="text-2xl font-bold text-white tabular-nums">100 %</div>
          <span className="text-[11px] text-[#1FD67A]">Aucune dérive de contexte</span>
        </div>
      </div>

      {/* Section 1 : Sous-comptes */}
      {section === 'tenants' && (
        <div className="bg-white border border-[#E3DDD2] rounded-[16px] overflow-hidden shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
          <div className="px-5 py-4 border-b border-[#E3DDD2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#0E1512]">Répertoire des sous-comptes</h2>
              <p className="text-xs text-[#6E7A74]">
                Chaque sous-compte conserve son métier et ses modules optionnels propres.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#6E7A74] absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filtrer un sous-compte..."
                className="w-full h-8 ps-8 pe-3 rounded-[10px] border border-[#E3DDD2] bg-[#FAF8F4] text-xs text-[#0E1512] placeholder:text-[#6E7A74] focus:bg-white focus:outline-none focus:border-[#1FD67A]"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF8F4] text-[#6E7A74] uppercase text-[11px] border-b border-[#E3DDD2]">
                  <th className="py-3 px-5 font-semibold">Espace</th>
                  <th className="py-3 px-4 font-semibold">Code</th>
                  <th className="py-3 px-4 font-semibold">Métier</th>
                  <th className="py-3 px-4 font-semibold">Fuseau</th>
                  <th className="py-3 px-4 font-semibold">Module Réseau</th>
                  <th className="py-3 px-5 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3DDD2]/70">
                {filteredAccounts.map((acc) => (
                  <tr key={acc.id} className="hover:bg-[#FAF8F4] transition-colors">
                    <td className="py-3.5 px-5 font-semibold text-[#0E1512]">{acc.name}</td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-[#4A5550]">{acc.id}</td>
                    <td className="py-3.5 px-4 text-[#0E1512]">{acc.sectorLabel}</td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-[#6E7A74]">
                      {acc.timezone}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          acc.mlmEnabled
                            ? 'bg-[#1FD67A]/15 text-[#0B5D35]'
                            : 'bg-[#F4F1EA] text-[#6E7A74]'
                        }`}
                      >
                        {acc.mlmEnabled ? 'Activé' : 'Standard'}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <BrandButton
                        variant={acc.mlmEnabled ? 'danger' : 'secondary'}
                        size="sm"
                        onClick={() => toggleMlmForAccount(acc.id)}
                      >
                        {acc.mlmEnabled ? 'Désactiver Réseau' : 'Activer Réseau'}
                      </BrandButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Section 2 : Politiques & Accès */}
      {section === 'security' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-[#E3DDD2] rounded-[16px] p-5 space-y-4 text-xs shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
            <h2 className="text-sm font-bold text-[#0E1512]">
              Règles d&apos;isolation et d&apos;activation sectorielle
            </h2>
            <div className="p-3.5 rounded-[12px] bg-[#FAF8F4] border border-[#E3DDD2] space-y-1">
              <div className="font-semibold text-[#0E1512]">
                Neutralité multi-métiers par défaut
              </div>
              <p className="text-[#4A5550]">
                Les modules spécialisés (Santé ou Marketing de Réseau) ne sont exposés que sur les
                sous-comptes concernés.
              </p>
            </div>
            <div className="p-3.5 rounded-[12px] bg-[#FAF8F4] border border-[#E3DDD2] space-y-1">
              <div className="font-semibold text-[#0E1512]">Isolation des données et du cache</div>
              <p className="text-[#4A5550]">
                Chaque requête et clé de cache est rattachée à son identifiant et préfixe
                d&apos;espace.
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-[16px] bg-[#0E1512] text-[#F4F1EA] border border-[#1F2B26] p-5 space-y-3 text-xs shadow-[0_18px_40px_-16px_rgba(14,21,18,0.28)]">
            <span className="text-[11px] font-mono font-semibold text-[#1FD67A]">
              ÉTAT DE GOUVERNANCE
            </span>
            <h3 className="text-base font-bold text-white">Contrôle centralisé actif</h3>
            <p className="text-[#9AA6A0] leading-relaxed">
              Toutes les opérations d&apos;administration, de création de sous-compte et de
              modification de règles sont tracées dans le journal d&apos;audit.
            </p>
          </div>
        </div>
      )}

      {/* Section 3 : Journal d'audit */}
      {section === 'audit' && (
        <div className="bg-white border border-[#E3DDD2] rounded-[16px] overflow-hidden shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
          <div className="px-5 py-4 border-b border-[#E3DDD2]">
            <h2 className="text-sm font-bold text-[#0E1512]">Journal d&apos;audit système</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF8F4] text-[#6E7A74] uppercase text-[11px] border-b border-[#E3DDD2]">
                  <th className="py-3 px-5 font-semibold">Référence</th>
                  <th className="py-3 px-4 font-semibold">Acteur</th>
                  <th className="py-3 px-4 font-semibold">Opération</th>
                  <th className="py-3 px-4 font-semibold">Cible</th>
                  <th className="py-3 px-4 font-semibold">Horodatage</th>
                  <th className="py-3 px-5 font-semibold text-right">État</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3DDD2]/70">
                {AUDIT_LOGS.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[#FAF8F4] transition-colors">
                    <td className="py-3.5 px-5 font-mono text-[11px] font-semibold text-[#0E1512]">
                      {entry.id}
                    </td>
                    <td className="py-3.5 px-4 text-[#0E1512]">{entry.actor}</td>
                    <td className="py-3.5 px-4 text-[#4A5550]">{entry.action}</td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-[#0E1512]">
                      {entry.target}
                    </td>
                    <td className="py-3.5 px-4 text-[#6E7A74]">{entry.timestamp}</td>
                    <td className="py-3.5 px-5 text-right">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#1FD67A]/15 text-[#0B5D35]">
                        {entry.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
