'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { Link } from '@/i18n/navigation';
import {
  Share2,
  Copy,
  Check,
  Plus,
  GitBranch,
  Bot,
  Sparkles,
  Loader2,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Trash2,
  MessageCircle,
} from 'lucide-react';

export interface LeaderSnapshotItem {
  id: string;
  name: string;
  description: string | null;
  shareCode: string;
  isActive: boolean;
  includeFunnels: boolean;
  includeAgents: boolean;
  includeCourses: boolean;
  cloneCount: number;
  createdAt: string;
  updatedAt: string;
}

interface DuplicationClientProps {
  initialSnapshots: LeaderSnapshotItem[];
  orgSlug: string;
  orgName: string;
  availableAssets: {
    funnelsCount: number;
    agentsCount: number;
    coursesCount: number;
  };
}

export function DuplicationClient({
  initialSnapshots,
  orgSlug: _orgSlug,
  availableAssets,
}: DuplicationClientProps) {
  const [snapshots, setSnapshots] = useState<LeaderSnapshotItem[]>(initialSnapshots);
  const [activeTab, setActiveTab] = useState<'LEADER' | 'FILLEUL'>('FILLEUL');

  // Import State (Filleul)
  const [importCode, setImportCode] = useState('');
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<{
    sourceOrgName: string;
    summary: {
      clonedFunnels: number;
      clonedAgents: number;
      clonedFolders: number;
      clonedCourses: number;
    };
  } | null>(null);

  // Create Snapshot State (Leader)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [customShareCode, setCustomShareCode] = useState('');
  const [includeFunnels, setIncludeFunnels] = useState(true);
  const [includeAgents, setIncludeAgents] = useState(true);
  const [includeCourses, setIncludeCourses] = useState(true);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Copy feedback state
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  const handleShareWhatsApp = (s: LeaderSnapshotItem) => {
    const text = encodeURIComponent(
      `🚀 Salut ! Voici mon système complet de duplication sur Syncrolum (Tunnels + Closer IA WhatsApp) :\n\n` +
        `🔑 Code de duplication : *${s.shareCode}*\n\n` +
        `Connecte-toi sur ton espace https://app.syncrolum.com/app/duplication et colle ce code pour tout cloner en 1 clic !`,
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const handleToggleActive = async (s: LeaderSnapshotItem) => {
    try {
      const res = await api<{ ok: boolean; leaderSnapshot: LeaderSnapshotItem }>(
        `/api/syncrolum/snapshots/${s.id}`,
        {
          method: 'PATCH',
          body: { isActive: !s.isActive },
        },
      );
      setSnapshots((prev) =>
        prev.map((item) =>
          item.id === s.id ? { ...item, isActive: res.leaderSnapshot.isActive } : item,
        ),
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur');
    }
  };

  const handleDeleteSnapshot = async (id: string) => {
    if (!confirm('Supprimer définitivement ce code de duplication ?')) return;
    try {
      await api(`/api/syncrolum/snapshots/${id}`, { method: 'DELETE' });
      setSnapshots((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur');
    }
  };

  // Submit Snapshot Creation
  const handleCreateSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    setCreateError(null);

    try {
      const res = await api<{ ok: boolean; leaderSnapshot: LeaderSnapshotItem }>(
        '/api/syncrolum/snapshots',
        {
          method: 'POST',
          body: {
            isLeaderSnapshot: true,
            name: name.trim(),
            description: description.trim() || undefined,
            shareCode: customShareCode.trim() || undefined,
            includeFunnels,
            includeAgents,
            includeCourses,
          },
        },
      );

      setSnapshots((prev) => [res.leaderSnapshot, ...prev]);
      setIsCreateModalOpen(false);
      setName('');
      setDescription('');
      setCustomShareCode('');
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Erreur de création');
    } finally {
      setCreating(false);
    }
  };

  // Submit Duplication Import (Filleul)
  const handleImportSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importCode.trim()) return;
    setImporting(true);
    setImportError(null);
    setImportSuccess(null);

    try {
      const res = await api<{
        ok: true;
        snapshot: { sourceOrgName: string };
        summary: {
          clonedFunnels: number;
          clonedAgents: number;
          clonedFolders: number;
          clonedCourses: number;
        };
      }>('/api/syncrolum/snapshots/import', {
        method: 'POST',
        body: {
          shareCode: importCode.trim().toUpperCase(),
        },
      });

      setImportSuccess({
        sourceOrgName: res.snapshot.sourceOrgName,
        summary: res.summary,
      });
      setImportCode('');
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : 'Code introuvable ou erreur de duplication.',
      );
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto py-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <Share2 className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Duplication d&apos;Équipe (Effet Viral MLM)
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Dupliquez en 1 clic l&apos;intégralité des tunnels, Closer IA et formations de votre
            Leader, ou partagez votre propre système à vos filleuls.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex p-1 bg-slate-100 rounded-2xl border border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab('FILLEUL')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'FILLEUL'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Importer un Système (Filleul)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('LEADER')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'LEADER'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Partager mon Système (Leader)
          </button>
        </div>
      </div>

      {/* MODE FILLEUL : IMPORTER LE SYSTÈME */}
      {activeTab === 'FILLEUL' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-br from-indigo-900 via-indigo-800 to-slate-900 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
            <div className="max-w-2xl relative z-10 space-y-6">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur border border-white/20 text-xs font-semibold text-indigo-200">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Duplication Instantanée 1-Clic</span>
              </div>

              <h2 className="text-3xl font-black tracking-tight leading-tight">
                Installez la machine de vente de votre Parrain en 10 secondes.
              </h2>
              <p className="text-sm text-indigo-200 leading-relaxed">
                Entrez le code de duplication fourni par votre Leader. Syncrolum clone
                automatiquement ses tunnels de vente, connecte votre Closer IA WhatsApp pré-entraîné
                et installe vos modules de formation sans écraser vos données existantes.
              </p>

              {/* Form Input */}
              <form
                onSubmit={handleImportSnapshot}
                className="flex flex-col sm:flex-row gap-3 pt-2"
              >
                <input
                  type="text"
                  placeholder="Ex : SYNC-ABOU-48H"
                  value={importCode}
                  onChange={(e) => setImportCode(e.target.value)}
                  className="px-5 py-3.5 rounded-2xl bg-white/10 border border-white/20 text-white placeholder-indigo-300 font-mono text-base uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-amber-400 flex-1"
                />
                <button
                  type="submit"
                  disabled={importing || !importCode.trim()}
                  className="px-6 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {importing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Duplication en cours...</span>
                    </>
                  ) : (
                    <>
                      <span>Dupliquer le système en 1 clic</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {importError && (
                <div className="p-4 rounded-2xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs">
                  {importError}
                </div>
              )}
            </div>
          </div>

          {/* Success Banner */}
          {importSuccess && (
            <div className="bg-emerald-50 border-2 border-emerald-300 rounded-3xl p-6 shadow-sm space-y-4 animate-in fade-in zoom-in-95 duration-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-emerald-900">
                    Système dupliqué avec succès depuis l&apos;organisation «{' '}
                    {importSuccess.sourceOrgName} » !
                  </h3>
                  <p className="text-xs text-emerald-700">
                    Tous les éléments ont été copiés dans votre compte sous statut Brouillon pour
                    vous permettre de les personnaliser avant diffusion.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="bg-white p-3 rounded-2xl border border-emerald-200 text-center">
                  <span className="text-xs text-slate-500 font-medium block">Tunnels Clônés</span>
                  <span className="text-xl font-black text-slate-900">
                    {importSuccess.summary.clonedFunnels}
                  </span>
                </div>
                <div className="bg-white p-3 rounded-2xl border border-emerald-200 text-center">
                  <span className="text-xs text-slate-500 font-medium block">Agents Closer IA</span>
                  <span className="text-xl font-black text-slate-900">
                    {importSuccess.summary.clonedAgents}
                  </span>
                </div>
                <div className="bg-white p-3 rounded-2xl border border-emerald-200 text-center">
                  <span className="text-xs text-slate-500 font-medium block">Dossiers RAG</span>
                  <span className="text-xl font-black text-slate-900">
                    {importSuccess.summary.clonedFolders}
                  </span>
                </div>
                <div className="bg-white p-3 rounded-2xl border border-emerald-200 text-center">
                  <span className="text-xs text-slate-500 font-medium block">Formations</span>
                  <span className="text-xl font-black text-slate-900">
                    {importSuccess.summary.clonedCourses}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/app/funnels"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow flex items-center gap-1.5"
                >
                  <GitBranch className="w-3.5 h-3.5" />
                  <span>Voir mes Tunnels de Vente</span>
                </Link>
                <Link
                  href="/app/ai-agents"
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow flex items-center gap-1.5"
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span>Voir mes Agents IA</span>
                </Link>
              </div>
            </div>
          )}

          {/* Guarantee / Privacy Shield */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex items-start gap-4">
            <div className="p-3 rounded-2xl bg-amber-50 text-amber-600 shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                Protection Totale de la Vie Privée & Données
              </h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Le Snapshot de duplication ne clone <strong>jamais</strong> les contacts, ni les
                commandes, ni les numéros WhatsApp, ni le solde Wallet du Leader. Il réplique
                uniquement l&apos;infrastructure de vente (tunnels, structure de cours, prompts IA)
                pour que vous soyez immédiatement opérationnel.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* MODE LEADER : PARTAGER MON SYSTÈME */}
      {activeTab === 'LEADER' && (
        <div className="space-y-6">
          {/* Top KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm">
              <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">
                Tunnels Disponibles
              </span>
              <span className="text-2xl font-black text-slate-900 mt-1 block">
                {availableAssets.funnelsCount}
              </span>
            </div>
            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm">
              <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">
                Agents Closer IA
              </span>
              <span className="text-2xl font-black text-indigo-600 mt-1 block">
                {availableAssets.agentsCount}
              </span>
            </div>
            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm">
              <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">
                Formations Équipe
              </span>
              <span className="text-2xl font-black text-emerald-600 mt-1 block">
                {availableAssets.coursesCount}
              </span>
            </div>
            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm">
              <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">
                Duplications Filleuls
              </span>
              <span className="text-2xl font-black text-amber-600 mt-1 block">
                {snapshots.reduce((acc, s) => acc + s.cloneCount, 0)}
              </span>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Mes Codes de Duplication Actifs</h2>
              <p className="text-xs text-slate-500">
                Générez des codes à partager avec vos filleuls lors de leur intégration pour
                qu&apos;ils démarrent avec vos tunnels.
              </p>
            </div>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nouveau Code de Duplication</span>
            </button>
          </div>

          {/* List of Snapshots */}
          {snapshots.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 border border-slate-200 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                <Share2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Aucun code de duplication créé
                </h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                  Créez votre premier code Snapshot pour permettre à votre réseau de cloner votre
                  système en 1 clic.
                </p>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs"
              >
                Créer un code de duplication
              </button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {snapshots.map((s) => (
                <div
                  key={s.id}
                  className={`bg-white rounded-3xl border p-6 shadow-sm hover:shadow transition-all space-y-4 ${
                    s.isActive ? 'border-slate-200' : 'border-slate-200 opacity-60 bg-slate-50/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-extrabold text-slate-900 text-base">{s.name}</h3>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            s.isActive
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {s.isActive ? 'Actif' : 'Désactivé'}
                        </span>
                      </div>
                      {s.description && (
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2">{s.description}</p>
                      )}
                    </div>

                    <button
                      onClick={() => handleDeleteSnapshot(s.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Share Code Big Pill */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/90 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Code à partager
                      </span>
                      <span className="text-lg font-black text-indigo-700 font-mono tracking-wider">
                        {s.shareCode}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopyCode(s.shareCode)}
                        className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 font-bold text-xs transition-colors flex items-center gap-1"
                      >
                        {copiedCode === s.shareCode ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-600">Copié !</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copier</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleShareWhatsApp(s)}
                        className="p-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold transition-colors shadow-sm"
                        title="Partager sur WhatsApp"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Included Badges & Clone Count */}
                  <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                    <div className="flex flex-wrap gap-1.5">
                      {s.includeFunnels && (
                        <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                          Tunnels
                        </span>
                      )}
                      {s.includeAgents && (
                        <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 text-[10px] font-bold">
                          Closer IA
                        </span>
                      )}
                      {s.includeCourses && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                          Formations
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-slate-500 font-semibold text-[11px]">
                        <strong>{s.cloneCount}</strong> duplication{s.cloneCount > 1 ? 's' : ''}
                      </span>
                      <button
                        onClick={() => handleToggleActive(s)}
                        className="text-[11px] text-indigo-600 hover:underline font-bold ml-2"
                      >
                        {s.isActive ? 'Désactiver' : 'Activer'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CREATE SNAPSHOT MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-lg w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div>
              <h3 className="text-xl font-black text-slate-900">Nouveau Code de Duplication</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Générez un code sécurisé permettant à votre downline de cloner vos ressources de
                vente.
              </p>
            </div>

            {createError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateSnapshot} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Nom du système *
                </label>
                <input
                  type="text"
                  placeholder="Ex : Plan 48h Diamant - Élite"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Description / Instructions pour les filleuls
                </label>
                <textarea
                  placeholder="Ex : Tunnels de capture et Closer IA configuré pour le recrutement en Côte d'Ivoire et Sénégal."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Code Personnalisé (Optionnel)
                </label>
                <input
                  type="text"
                  placeholder="Ex : SYNC-ELITE-48H (laisser vide pour auto-générer)"
                  value={customShareCode}
                  onChange={(e) => setCustomShareCode(e.target.value.toUpperCase())}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <span className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                  Éléments Inclus dans le Clonage
                </span>

                <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={includeFunnels}
                    onChange={(e) => setIncludeFunnels(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">
                      Tunnels de Vente ({availableAssets.funnelsCount})
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Pages de capture, vente, bons de commande Mobile Money et upsells.
                    </span>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={includeAgents}
                    onChange={(e) => setIncludeAgents(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">
                      Closer IA & Base RAG ({availableAssets.agentsCount})
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Prompts de qualification, dossiers de documents et règles de closing.
                    </span>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={includeCourses}
                    onChange={(e) => setIncludeCourses(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">
                      Formations & Plan 48h ({availableAssets.coursesCount})
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Modules d&apos;onboarding et leçons vidéo pour vos nouveaux membres.
                    </span>
                  </div>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:text-slate-800 text-xs font-bold"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={creating || !name.trim()}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                >
                  {creating ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Génération...</span>
                    </>
                  ) : (
                    <span>Créer le Code de Duplication</span>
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
