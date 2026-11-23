'use client';

import { useState, useEffect } from 'react';
import {
  Layers,
  Plus,
  ArrowUpRight,
  Share2,
  Download,
  Trash2,
  CheckCircle2,
  Search,
  X,
  Loader2,
  Building2,
  Sliders,
  Check,
  AlertCircle,
} from 'lucide-react';

export default function AgencySnapshotsPage() {
  const [activeTab, setActiveTab] = useState<'OWN' | 'IMPORTED' | 'SHARED' | 'TEMPLATE'>('OWN');
  const [snapshots, setSnapshots] = useState<any[]>([]);
  const [subAccounts, setSubAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal: Create Snapshot
  const [createOpen, setCreateOpen] = useState(false);
  const [createStep, setCreateStep] = useState<1 | 2 | 3>(1);
  const [createForm, setCreateForm] = useState({
    name: '',
    sourceOrganizationId: '',
    industry: 'Marketing & Vente',
    selectedAssets: ['pipelines', 'forms', 'customFields', 'triggerLinks', 'snippets'],
  });
  const [creating, setCreating] = useState(false);

  // Modal: Deploy Snapshot
  const [deployOpen, setDeployOpen] = useState(false);
  const [deployStep, setDeployStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedSnapshot, setSelectedSnapshot] = useState<any>(null);
  const [targetOrgIds, setTargetOrgIds] = useState<string[]>([]);
  const [conflictStrategy, setConflictStrategy] = useState<'OVERWRITE' | 'SKIP'>('OVERWRITE');
  const [deploying, setDeploying] = useState(false);
  const [deploySuccess, setDeploySuccess] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const [snapsRes, subsRes] = await Promise.all([
        fetch(`/api/syncrolum/agency/snapshots?category=${activeTab}`),
        fetch('/api/syncrolum/agency/sub-accounts'),
      ]);

      if (snapsRes.ok) {
        const json = await snapsRes.json();
        setSnapshots(json.snapshots || []);
      }
      if (subsRes.ok) {
        const json = await subsRes.json();
        setSubAccounts(json.subAccounts || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [activeTab]);

  async function handleCreateSnapshot(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch('/api/syncrolum/agency/snapshots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: createForm.name,
          sourceOrganizationId: createForm.sourceOrganizationId,
          industry: createForm.industry,
          category: 'OWN',
        }),
      });
      if (res.ok) {
        setCreateOpen(false);
        setCreateStep(1);
        loadData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setCreating(false);
    }
  }

  async function handleDeploySnapshot() {
    if (!selectedSnapshot || targetOrgIds.length === 0) return;
    setDeploying(true);
    try {
      const res = await fetch(`/api/syncrolum/agency/snapshots/${selectedSnapshot.id}/deploy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetOrganizationIds: targetOrgIds,
          selectedAssets: ['all'],
          conflictStrategy,
          mode: 'EXECUTE',
        }),
      });
      if (res.ok) {
        setDeploySuccess(true);
        setTimeout(() => {
          setDeployOpen(false);
          setDeployStep(1);
          setDeploySuccess(false);
          setTargetOrgIds([]);
        }, 1500);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setDeploying(false);
    }
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Gestionnaire de Snapshots & Modèles
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Capturez des configurations complètes de sous-comptes et déployez-les en masse sans écraser les données sensibles.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setCreateOpen(true);
            setCreateStep(1);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-teal-700 transition"
        >
          <Plus className="h-4 w-4" />
          + Créer un Snapshot
        </button>
      </div>

      {/* 4 Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-1 text-xs">
        {[
          { key: 'OWN', label: 'Mes Snapshots' },
          { key: 'IMPORTED', label: 'Snapshots Importés' },
          { key: 'SHARED', label: 'Snapshots Partagés' },
          { key: 'TEMPLATE', label: 'Modèles Officiels' },
        ].map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key as any)}
              className={`px-4 py-2 font-medium border-b-2 transition ${
                isActive
                  ? 'border-teal-600 text-teal-700 font-bold bg-teal-50/50 rounded-t-lg'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Table List */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        {loading ? (
          <div className="flex h-64 items-center justify-center text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin text-teal-600 mr-2" />
            <span className="text-xs">Chargement des snapshots...</span>
          </div>
        ) : snapshots.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Layers className="h-10 w-10 text-slate-300 mx-auto" />
            <h3 className="text-xs font-bold text-slate-800">Aucun snapshot dans cette catégorie</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Créez votre premier modèle d'agence pour cloner rapidement vos meilleures configurations.
            </p>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
            >
              <Plus className="h-3.5 w-3.5" /> Créer maintenant
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Nom du Snapshot</th>
                  <th className="py-3 px-4">Secteur</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4">Version</th>
                  <th className="py-3 px-4">Déploiements</th>
                  <th className="py-3 px-4">Date de création</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {snapshots.map((snap) => (
                  <tr key={snap.id} className="hover:bg-slate-50 transition">
                    <td className="py-3.5 px-4 font-bold text-slate-900 flex items-center gap-2">
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-teal-700 border border-teal-200">
                        <Layers className="h-3.5 w-3.5" />
                      </div>
                      <span>{snap.name}</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{snap.industry || 'Multi-activités'}</td>
                    <td className="py-3.5 px-4 text-slate-600">{snap.sourceOrganizationName}</td>
                    <td className="py-3.5 px-4">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                        v{snap.version}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 font-medium">{snap.deploymentsCount} fois</td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {new Date(snap.createdAt).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSnapshot(snap);
                          setDeployOpen(true);
                          setDeployStep(1);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700 hover:bg-teal-100 border border-teal-200"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" />
                        Déployer
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Creation Wizard Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-sm font-bold text-slate-900">
                Assistant de Capture de Snapshot (Étape {createStep}/3)
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSnapshot} className="p-6 space-y-4">
              {createStep === 1 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nom du Snapshot *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Template Agence Immobilière Pro"
                      value={createForm.name}
                      onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Sous-compte source à capturer *
                    </label>
                    <select
                      required
                      value={createForm.sourceOrganizationId}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, sourceOrganizationId: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                    >
                      <option value="">Sélectionnez un sous-compte source</option>
                      {subAccounts.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.city || 'Sans ville'})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Secteur d'activité
                    </label>
                    <input
                      type="text"
                      value={createForm.industry}
                      onChange={(e) => setCreateForm({ ...createForm, industry: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                    />
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      disabled={!createForm.name || !createForm.sourceOrganizationId}
                      onClick={() => setCreateStep(2)}
                      className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                    >
                      Analyser les actifs →
                    </button>
                  </div>
                </div>
              )}

              {createStep === 2 && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4 text-center">
                    <CheckCircle2 className="h-8 w-8 text-teal-600 mx-auto mb-2" />
                    <h3 className="text-xs font-bold text-teal-900">
                      Sous-compte prêt pour la capture
                    </h3>
                    <p className="text-[11px] text-teal-700 mt-1">
                      Les pipelines, formulaires, champs personnalisés et déclencheurs sont identifiés.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-700">
                      Actifs à inclure dans la capture :
                    </label>
                    {['Pipelines & Étapes', 'Formulaires & Sondages', 'Champs personnalisés', 'Déclencheurs & Snippets'].map(
                      (item) => (
                        <label key={item} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input type="checkbox" defaultChecked className="rounded text-teal-600" />
                          <span>{item}</span>
                        </label>
                      )
                    )}
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setCreateStep(1)}
                      className="text-xs text-slate-500 hover:underline"
                    >
                      ← Retour
                    </button>
                    <button
                      type="submit"
                      disabled={creating}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                    >
                      {creating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Capturer & Créer le Snapshot
                    </button>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* Deployment Modal */}
      {deployOpen && selectedSnapshot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Déploiement : {selectedSnapshot.name}
                </h2>
                <p className="text-[11px] text-slate-500">
                  Sélectionnez les sous-comptes cibles et la politique de conflit.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeployOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Target Sub-accounts selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Sous-comptes cibles ({targetOrgIds.length} sélectionnés) :
                </label>
                <div className="max-h-48 overflow-y-auto space-y-1 rounded-xl border border-slate-200 p-2">
                  {subAccounts.map((s) => {
                    const isChecked = targetOrgIds.includes(s.id);
                    return (
                      <label
                        key={s.id}
                        className={`flex items-center justify-between rounded-lg p-2 text-xs cursor-pointer transition ${
                          isChecked ? 'bg-teal-50 text-teal-900 font-semibold' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setTargetOrgIds([...targetOrgIds, s.id]);
                              } else {
                                setTargetOrgIds(targetOrgIds.filter((id) => id !== s.id));
                              }
                            }}
                            className="rounded text-teal-600"
                          />
                          <span>{s.name}</span>
                        </div>
                        <span className="text-[10px] text-slate-400">{s.city}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Conflict Strategy */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  En cas de collision d'actifs :
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setConflictStrategy('OVERWRITE')}
                    className={`rounded-lg border p-2 text-center transition ${
                      conflictStrategy === 'OVERWRITE'
                        ? 'border-teal-500 bg-teal-50 text-teal-800 font-bold'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    Écraser (Overwrite)
                  </button>
                  <button
                    type="button"
                    onClick={() => setConflictStrategy('SKIP')}
                    className={`rounded-lg border p-2 text-center transition ${
                      conflictStrategy === 'SKIP'
                        ? 'border-teal-500 bg-teal-50 text-teal-800 font-bold'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    Ignorer (Skip)
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                {deploySuccess ? (
                  <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                    <Check className="h-4 w-4" /> Déploiement réussi avec succès !
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-400">
                    Isolation multi-tenant préservée.
                  </span>
                )}

                <button
                  type="button"
                  disabled={deploying || targetOrgIds.length === 0}
                  onClick={handleDeploySnapshot}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50 shadow-sm"
                >
                  {deploying && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Exécuter le Déploiement
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
