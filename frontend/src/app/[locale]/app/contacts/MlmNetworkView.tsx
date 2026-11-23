'use client';

import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { Users, Crown, CheckCircle2, Pencil, Loader2, Search, GitBranch } from 'lucide-react';

export interface MlmMemberItem {
  id: string;
  firstName: string | null;
  lastName: string | null;
  displayName: string;
  email: string | null;
  phone: string | null;
  mlmRole: 'PROSPECT' | 'FILLEUL' | 'ACTIF' | 'LEADER';
  sponsorId: string | null;
  stage: string;
  sponsor: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    email: string | null;
    phone: string | null;
  } | null;
  directReferralsCount: number;
  completedLessonsCount: number;
  createdAt: string;
}

interface NetworkApiResponse {
  ok: boolean;
  members: MlmMemberItem[];
  kpis: {
    totalTeam: number;
    activeCount: number;
    leaderCount: number;
    prospectCount: number;
  };
}

export function MlmNetworkView() {
  const [members, setMembers] = useState<MlmMemberItem[]>([]);
  const [kpis, setKpis] = useState({
    totalTeam: 0,
    activeCount: 0,
    leaderCount: 0,
    prospectCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');

  // Edit Member Modal State
  const [editingMember, setEditingMember] = useState<MlmMemberItem | null>(null);
  const [newRole, setNewRole] = useState<'PROSPECT' | 'FILLEUL' | 'ACTIF' | 'LEADER'>('FILLEUL');
  const [newSponsorId, setNewSponsorId] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchNetwork = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api<NetworkApiResponse>('/api/syncrolum/crm/network?includeProspects=true');
      if (res.ok) {
        setMembers(res.members);
        setKpis(res.kpis);
      }
    } catch (err) {
      console.error('[MlmNetworkView] Erreur fetch:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchNetwork();
  }, [fetchNetwork]);

  const openEditModal = (member: MlmMemberItem) => {
    setEditingMember(member);
    setNewRole(member.mlmRole);
    setNewSponsorId(member.sponsorId || '');
    setErrorMsg(null);
  };

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    setSaving(true);
    setErrorMsg(null);

    try {
      await api('/api/syncrolum/crm/network', {
        method: 'PATCH',
        body: {
          contactId: editingMember.id,
          mlmRole: newRole,
          sponsorId: newSponsorId || null,
        },
      });

      await fetchNetwork();
      setEditingMember(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur lors de la mise à jour.');
    } finally {
      setSaving(false);
    }
  };

  // Filtered members
  const filtered = (Array.isArray(members) ? members : []).filter((m) => {
    const matchesSearch =
      m.displayName.toLowerCase().includes(search.toLowerCase()) ||
      (m.email && m.email.toLowerCase().includes(search.toLowerCase())) ||
      (m.phone && m.phone.includes(search));
    const matchesRole = roleFilter === 'ALL' || m.mlmRole === roleFilter;
    return matchesSearch && matchesRole;
  });

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'LEADER':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-50 text-amber-700 border border-amber-200">
            <Crown className="w-3 h-3 text-amber-500" />
            <span>Leader</span>
          </span>
        );
      case 'ACTIF':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 text-emerald-500" />
            <span>Actif</span>
          </span>
        );
      case 'FILLEUL':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
            <Users className="w-3 h-3 text-blue-500" />
            <span>Filleul</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
            <span>Prospect</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
            Équipe Distributeurs
          </span>
          <span className="text-2xl font-black text-slate-900 mt-1 block">{kpis.totalTeam}</span>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
            Filleuls Actifs
          </span>
          <span className="text-2xl font-black text-emerald-600 mt-1 block">
            {kpis.activeCount}
          </span>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
            Leaders Réseau
          </span>
          <span className="text-2xl font-black text-amber-600 mt-1 block">{kpis.leaderCount}</span>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
            Prospects Qualifiés
          </span>
          <span className="text-2xl font-black text-blue-600 mt-1 block">{kpis.prospectCount}</span>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Rechercher par nom, email ou WhatsApp..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs font-bold text-slate-500 whitespace-nowrap">Statut MLM :</span>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white"
          >
            <option value="ALL">Tous les statuts</option>
            <option value="LEADER">Leaders</option>
            <option value="ACTIF">Filleuls Actifs</option>
            <option value="FILLEUL">Filleuls</option>
            <option value="PROSPECT">Prospects</option>
          </select>
        </div>
      </div>

      {/* Network Members Table */}
      {loading ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
          <Loader2 className="w-6 h-6 animate-spin text-teal-600 mx-auto" />
          <p className="text-xs text-slate-500 mt-2">Chargement du réseau de parrainage...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
          <p className="text-sm font-bold text-slate-800">
            Aucun membre trouvé dans cette sélection.
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Attribuez le rôle Filleul ou Actif à vos contacts pour construire votre arbre
            d&apos;équipe.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold">
              <tr>
                <th className="py-3.5 px-4">Distributeur</th>
                <th className="py-3.5 px-4">Statut MLM</th>
                <th className="py-3.5 px-4">Parrain Direct</th>
                <th className="py-3.5 px-4 text-center">Filleuls Directs</th>
                <th className="py-3.5 px-4 text-center">Plan 48h</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filtered.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-teal-100 text-teal-800 font-bold flex items-center justify-center text-xs shrink-0">
                        {m.displayName.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 block">{m.displayName}</span>
                        <span className="text-[11px] text-slate-500 font-mono">
                          {m.phone || m.email || 'Sans contact direct'}
                        </span>
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-4">{getRoleBadge(m.mlmRole)}</td>

                  <td className="py-3 px-4">
                    {m.sponsor ? (
                      <div className="flex items-center gap-1.5 text-slate-700">
                        <GitBranch className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                        <span>
                          {[m.sponsor.firstName, m.sponsor.lastName].filter(Boolean).join(' ') ||
                            m.sponsor.email ||
                            'Parrain'}
                        </span>
                      </div>
                    ) : (
                      <span className="text-slate-400 italic">Leader Racine</span>
                    )}
                  </td>

                  <td className="py-3 px-4 text-center">
                    <span className="inline-block px-2.5 py-1 rounded-lg bg-slate-100 font-black text-slate-800">
                      {m.directReferralsCount}
                    </span>
                  </td>

                  <td className="py-3 px-4 text-center">
                    <span className="text-[11px] text-slate-600 font-semibold">
                      {m.completedLessonsCount > 0 ? (
                        <span className="text-emerald-600 font-bold">
                          {m.completedLessonsCount} modules validés
                        </span>
                      ) : (
                        <span className="text-slate-400">Non démarré</span>
                      )}
                    </span>
                  </td>

                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => openEditModal(m)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-teal-50 hover:text-teal-600 font-bold text-xs transition-colors"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Modifier</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* EDIT MEMBER MODAL */}
      {editingMember && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div>
              <h3 className="text-lg font-black text-slate-900">
                Modifier le Parrainage & Statut MLM
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {editingMember.displayName} ({editingMember.email || editingMember.phone})
              </p>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSaveMember} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Statut Distributeur *
                </label>
                <select
                  value={newRole}
                  onChange={(e) =>
                    setNewRole(e.target.value as 'PROSPECT' | 'FILLEUL' | 'ACTIF' | 'LEADER')
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800"
                >
                  <option value="PROSPECT">Prospect (Non inscrit dans le réseau)</option>
                  <option value="FILLEUL">Filleul (Nouveau distributeur)</option>
                  <option value="ACTIF">Actif (A activé son pack ou validé son Plan 48h)</option>
                  <option value="LEADER">Leader (Gère une équipe et duplique)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Parrain Direct (Sponsor)
                </label>
                <select
                  value={newSponsorId}
                  onChange={(e) => setNewSponsorId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800"
                >
                  <option value="">Aucun parrain direct (Premier niveau / Racine)</option>
                  {members
                    .filter((other) => other.id !== editingMember.id)
                    .map((other) => (
                      <option key={other.id} value={other.id}>
                        {other.displayName} ({other.mlmRole})
                      </option>
                    ))}
                </select>
                <p className="text-[11px] text-slate-400 mt-1">
                  Anti-cycle actif : un distributeur ne peut pas être son propre parrain ni avoir un
                  de ses filleuls comme parrain.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:text-slate-800 text-xs font-bold"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-md disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Enregistrement...</span>
                    </>
                  ) : (
                    <span>Mettre à jour</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
