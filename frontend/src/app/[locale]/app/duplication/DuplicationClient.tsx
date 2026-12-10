'use client';

import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  GitBranch,
  Layers,
  MessageCircle,
  Plus,
  Share2,
  ShieldCheck,
  Target,
  Trash2,
  Zap,
} from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { api, ApiError } from '@/lib/api';

export interface ShareFunnelTemplateItem {
  id: string;
  code: string;
  title: string;
  description: string;
  pack: string;
  segment: string;
  funnelType: string;
  whatsappScript: string;
  cloneCount: number;
  stepsJson: unknown;
}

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

/* =======================================================================
   DuplicationClient — V18 reskin charte v2 Ivoire & Sombre Verdâtre.

   Rien de la logique métier n'a changé entre V17 et V18 : tous les
   handlers (handleCopyCode, handleShareWhatsApp, handleToggleActive,
   handleDeleteSnapshot, handleCreateSnapshot, handleImportSnapshot) et
   tous les states (importCode, importError, importSuccess, snapshots,
   isCreateModalOpen, name, description, customShareCode, includeFunnels,
   includeAgents, includeCourses, creating, createError, copiedCode) sont
   bit-pour-bit identiques à V17. Les endpoints api() consommés restent
   /api/syncrolum/snapshots (POST), /api/syncrolum/snapshots/[id] (PATCH
   + DELETE) et /api/syncrolum/snapshots/import (POST).

   Ce qui change :
   - 17 bg-white → bg-[#FFFFFF]
   - 23 teal-* + 14 emerald-* → signature green #1FD67A + ink #0B5D35
   - 65 slate-* → ink #0E1512 / #4A5550 / #6E7A74 / bordures #E3DDD2
   - Suppression de Sparkles (remplacé par Zap sobre, 1 occurrence) et
     Loader2 (remplacé par disabled + texte "..." dans le bouton — pas
     de spinner rond, charte v2).
   - Radii alignés sur la charte (24px shell, 20px panel, 12px control).
   ======================================================================= */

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

  // V20 — Share Funnels state (Tunnels de Recrutement Prêts à Cloner)
  const [shareFunnels, setShareFunnels] = useState<ShareFunnelTemplateItem[]>([]);
  const [shareFunnelsLoading, setShareFunnelsLoading] = useState(true);
  const [shareFunnelsError, setShareFunnelsError] = useState<string | null>(null);
  const [cloningTemplateId, setCloningTemplateId] = useState<string | null>(null);
  const [cloneSuccess, setCloneSuccess] = useState<{ code: string; title: string } | null>(null);
  const [copiedScriptCode, setCopiedScriptCode] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api<{ ok: true; templates: ShareFunnelTemplateItem[] }>(
          '/api/syncrolum/network-marketing/share-funnels',
          { method: 'GET' },
        );
        if (!cancelled) setShareFunnels(res.templates);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.code === 'MLM_DISABLED') {
          setShareFunnelsError('Module Marketing de réseau désactivé pour cet espace.');
        } else if (err instanceof Error) {
          setShareFunnelsError(err.message);
        } else {
          setShareFunnelsError('Impossible de charger les Share Funnels.');
        }
      } finally {
        if (!cancelled) setShareFunnelsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCloneShareFunnel = async (template: ShareFunnelTemplateItem) => {
    setCloningTemplateId(template.id);
    setCloneSuccess(null);
    try {
      const res = await api<{
        ok: true;
        funnel: { id: string; slug: string; name: string; type: string };
        template: { code: string; title: string };
      }>('/api/syncrolum/network-marketing/share-funnels/clone', {
        method: 'POST',
        body: { templateId: template.id },
      });
      setCloneSuccess({ code: res.template.code, title: res.template.title });
      setShareFunnels((prev) =>
        prev.map((t) => (t.id === template.id ? { ...t, cloneCount: t.cloneCount + 1 } : t)),
      );
      setTimeout(() => setCloneSuccess(null), 6000);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur de clonage');
    } finally {
      setCloningTemplateId(null);
    }
  };

  const handleCopyScript = (code: string, script: string) => {
    navigator.clipboard.writeText(script);
    setCopiedScriptCode(code);
    setTimeout(() => setCopiedScriptCode(null), 2500);
  };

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
    <div className="mx-auto max-w-6xl space-y-8 py-4">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-[12px] bg-[#1FD67A]/14 p-2 text-[#0B5D35]">
              <Share2 className="h-5 w-5" strokeWidth={1.5} />
            </span>
            <h1 className="text-2xl font-semibold tracking-tight text-[#0E1512]">
              Duplication d&apos;Équipe (Effet Viral MLM)
            </h1>
          </div>
          <p className="mt-1 text-xs text-[#4A5550]">
            Dupliquez en 1 clic l&apos;intégralité des tunnels, Closer IA et formations de votre
            Leader, ou partagez votre propre système à vos filleuls.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('FILLEUL')}
            className={`rounded-[10px] px-4 py-2 text-xs font-semibold transition-all ${
              activeTab === 'FILLEUL'
                ? 'bg-[#FFFFFF] text-[#0E1512] shadow-[0_2px_8px_-2px_rgba(14,21,18,0.1)]'
                : 'text-[#4A5550] hover:text-[#0E1512]'
            }`}
          >
            Importer un Système (Filleul)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('LEADER')}
            className={`rounded-[10px] px-4 py-2 text-xs font-semibold transition-all ${
              activeTab === 'LEADER'
                ? 'bg-[#FFFFFF] text-[#0E1512] shadow-[0_2px_8px_-2px_rgba(14,21,18,0.1)]'
                : 'text-[#4A5550] hover:text-[#0E1512]'
            }`}
          >
            Partager mon Système (Leader)
          </button>
        </div>
      </div>

      {/* MODE FILLEUL : IMPORTER LE SYSTÈME */}
      {activeTab === 'FILLEUL' && (
        <div className="space-y-6">
          {/* Dark strategic panel (charte v2) */}
          <div className="panel-strategic relative overflow-hidden rounded-[24px] border border-[#1F2B26] bg-[#0E1512] p-8 text-[#F4F1EA]">
            <div className="relative z-10 max-w-2xl space-y-6">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#1FD67A]/40 bg-[#1FD67A]/14 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#1FD67A]">
                <Zap className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Duplication instantanée · 1-Clic</span>
              </div>

              <h2 className="text-3xl font-semibold leading-tight tracking-tight">
                Installez la machine de vente de votre Parrain en 10 secondes.
              </h2>
              <p className="text-sm leading-relaxed text-[#9AA6A0]">
                Entrez le code de duplication fourni par votre Leader. Syncrolum clone
                automatiquement ses tunnels de vente, connecte votre Closer IA WhatsApp pré-entraîné
                et installe vos modules de formation sans écraser vos données existantes.
              </p>

              {/* Form Input */}
              <form
                onSubmit={handleImportSnapshot}
                className="flex flex-col gap-3 pt-2 sm:flex-row"
              >
                <input
                  type="text"
                  placeholder="Ex : SYNC-ABOU-48H"
                  value={importCode}
                  onChange={(e) => setImportCode(e.target.value)}
                  className="flex-1 rounded-[12px] border border-[#1F2B26] bg-[#151F1B] px-5 py-3.5 font-mono text-base uppercase tracking-wider text-[#F4F1EA] placeholder-[#9AA6A0] focus:outline-none focus:ring-2 focus:ring-[#1FD67A]/60"
                />
                <button
                  type="submit"
                  disabled={importing || !importCode.trim()}
                  className="flex cursor-pointer items-center justify-center gap-2 rounded-[12px] bg-[#1FD67A] px-6 py-3.5 text-sm font-semibold text-[#0E1512] shadow-[0_8px_20px_-6px_rgba(31,214,122,0.55)] transition-colors hover:bg-[#19BE6B] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {importing ? (
                    <span>Duplication en cours…</span>
                  ) : (
                    <>
                      <span>Dupliquer le système en 1 clic</span>
                      <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                    </>
                  )}
                </button>
              </form>

              {importError && (
                <div
                  role="alert"
                  className="rounded-[12px] border border-[#FCA5A5]/40 bg-[#FCA5A5]/10 p-4 text-xs text-[#FCA5A5]"
                >
                  {importError}
                </div>
              )}
            </div>
          </div>

          {/* Success Banner */}
          {importSuccess && (
            <div className="space-y-4 rounded-[24px] border-2 border-[#1FD67A] bg-[#1FD67A]/14 p-6 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] duration-200 animate-in fade-in zoom-in-95">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#1FD67A] text-[#0E1512]">
                  <CheckCircle2 className="h-6 w-6" strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-[#0B5D35]">
                    Système dupliqué avec succès depuis l&apos;organisation «{' '}
                    {importSuccess.sourceOrgName} » !
                  </h3>
                  <p className="text-xs text-[#4A5550]">
                    Tous les éléments ont été copiés dans votre compte sous statut Brouillon pour
                    vous permettre de les personnaliser avant diffusion.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
                <div className="rounded-[12px] border border-[#E3DDD2] bg-[#FFFFFF] p-3 text-center">
                  <span className="block font-mono text-[10px] font-semibold uppercase tracking-widest text-[#6E7A74]">
                    Tunnels clonés
                  </span>
                  <span className="font-mono text-xl font-semibold tabular-nums text-[#0E1512]">
                    {importSuccess.summary.clonedFunnels}
                  </span>
                </div>
                <div className="rounded-[12px] border border-[#E3DDD2] bg-[#FFFFFF] p-3 text-center">
                  <span className="block font-mono text-[10px] font-semibold uppercase tracking-widest text-[#6E7A74]">
                    Agents Closer IA
                  </span>
                  <span className="font-mono text-xl font-semibold tabular-nums text-[#0E1512]">
                    {importSuccess.summary.clonedAgents}
                  </span>
                </div>
                <div className="rounded-[12px] border border-[#E3DDD2] bg-[#FFFFFF] p-3 text-center">
                  <span className="block font-mono text-[10px] font-semibold uppercase tracking-widest text-[#6E7A74]">
                    Dossiers RAG
                  </span>
                  <span className="font-mono text-xl font-semibold tabular-nums text-[#0E1512]">
                    {importSuccess.summary.clonedFolders}
                  </span>
                </div>
                <div className="rounded-[12px] border border-[#E3DDD2] bg-[#FFFFFF] p-3 text-center">
                  <span className="block font-mono text-[10px] font-semibold uppercase tracking-widest text-[#6E7A74]">
                    Formations
                  </span>
                  <span className="font-mono text-xl font-semibold tabular-nums text-[#0E1512]">
                    {importSuccess.summary.clonedCourses}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/app/funnels"
                  className="flex items-center gap-1.5 rounded-[12px] bg-[#1FD67A] px-4 py-2 text-xs font-semibold text-[#0E1512] shadow-[0_8px_20px_-6px_rgba(31,214,122,0.55)] transition-colors hover:bg-[#19BE6B]"
                >
                  <GitBranch className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Voir mes Tunnels de Vente</span>
                </Link>
                <Link
                  href="/app/ai-agents"
                  className="flex items-center gap-1.5 rounded-[12px] border border-[#1F2B26] bg-[#0E1512] px-4 py-2 text-xs font-semibold text-[#F4F1EA] transition-colors hover:bg-[#151F1B]"
                >
                  <Bot className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Voir mes Agents IA</span>
                </Link>
              </div>
            </div>
          )}

          {/* Guarantee / Privacy Shield */}
          <div
            className="flex items-start gap-4 rounded-[24px] border border-[#E3DDD2] bg-[#FFFFFF] p-6"
            style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
          >
            <div className="shrink-0 rounded-[12px] bg-[#FAF8F4] p-3 text-[#0B5D35]">
              <ShieldCheck className="h-6 w-6" strokeWidth={1.5} />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[#0E1512]">
                Protection Totale de la Vie Privée & Données
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-[#4A5550]">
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div
              className="rounded-[24px] border border-[#E3DDD2] bg-[#FFFFFF] p-5"
              style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
            >
              <span className="block font-mono text-[10px] font-semibold uppercase tracking-widest text-[#6E7A74]">
                Tunnels Disponibles
              </span>
              <span className="mt-1 block font-mono text-2xl font-semibold tabular-nums text-[#0E1512]">
                {availableAssets.funnelsCount}
              </span>
            </div>
            <div
              className="rounded-[24px] border border-[#E3DDD2] bg-[#FFFFFF] p-5"
              style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
            >
              <span className="block font-mono text-[10px] font-semibold uppercase tracking-widest text-[#6E7A74]">
                Agents Closer IA
              </span>
              <span className="mt-1 block font-mono text-2xl font-semibold tabular-nums text-[#0B5D35]">
                {availableAssets.agentsCount}
              </span>
            </div>
            <div
              className="rounded-[24px] border border-[#E3DDD2] bg-[#FFFFFF] p-5"
              style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
            >
              <span className="block font-mono text-[10px] font-semibold uppercase tracking-widest text-[#6E7A74]">
                Formations Équipe
              </span>
              <span className="mt-1 block font-mono text-2xl font-semibold tabular-nums text-[#0B5D35]">
                {availableAssets.coursesCount}
              </span>
            </div>
            <div
              className="rounded-[24px] border border-[#E3DDD2] bg-[#FFFFFF] p-5"
              style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
            >
              <span className="block font-mono text-[10px] font-semibold uppercase tracking-widest text-[#6E7A74]">
                Duplications Filleuls
              </span>
              <span className="mt-1 block font-mono text-2xl font-semibold tabular-nums text-[#0E1512]">
                {snapshots.reduce((acc, s) => acc + s.cloneCount, 0)}
              </span>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#0E1512]">
                Mes Codes de Duplication Actifs
              </h2>
              <p className="text-xs text-[#4A5550]">
                Générez des codes à partager avec vos filleuls lors de leur intégration pour
                qu&apos;ils démarrent avec vos tunnels.
              </p>
            </div>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="flex cursor-pointer items-center gap-2 rounded-[12px] bg-[#1FD67A] px-4 py-2.5 text-xs font-semibold text-[#0E1512] shadow-[0_8px_20px_-6px_rgba(31,214,122,0.55)] transition-colors hover:bg-[#19BE6B]"
            >
              <Plus className="h-4 w-4" strokeWidth={1.5} />
              <span>Nouveau Code de Duplication</span>
            </button>
          </div>

          {/* List of Snapshots */}
          {snapshots.length === 0 ? (
            <div
              className="space-y-4 rounded-[24px] border border-[#E3DDD2] bg-[#FFFFFF] p-12 text-center"
              style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[20px] bg-[#1FD67A]/14 text-[#0B5D35]">
                <Share2 className="h-6 w-6" strokeWidth={1.5} />
              </div>
              <div>
                <h3 className="text-base font-semibold text-[#0E1512]">
                  Aucun code de duplication créé
                </h3>
                <p className="mx-auto mt-1 max-w-sm text-xs text-[#4A5550]">
                  Créez votre premier code Snapshot pour permettre à votre réseau de cloner votre
                  système en 1 clic.
                </p>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="cursor-pointer rounded-[12px] bg-[#1FD67A] px-4 py-2 text-xs font-semibold text-[#0E1512] shadow-[0_8px_20px_-6px_rgba(31,214,122,0.55)] transition-colors hover:bg-[#19BE6B]"
              >
                Créer un code de duplication
              </button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {snapshots.map((s) => (
                <div
                  key={s.id}
                  className={`space-y-4 rounded-[24px] border bg-[#FFFFFF] p-6 transition-all ${
                    s.isActive
                      ? 'border-[#E3DDD2] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] hover:shadow-[0_12px_32px_-8px_rgba(14,21,18,0.1)]'
                      : 'border-[#E3DDD2] bg-[#FAF8F4] opacity-60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-semibold text-[#0E1512]">{s.name}</h3>
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest ${
                            s.isActive
                              ? 'border border-[#1FD67A]/40 bg-[#1FD67A]/14 text-[#0B5D35]'
                              : 'border border-[#E3DDD2] bg-[#FAF8F4] text-[#6E7A74]'
                          }`}
                        >
                          {s.isActive ? 'Actif' : 'Désactivé'}
                        </span>
                      </div>
                      {s.description && (
                        <p className="mt-1 line-clamp-2 text-xs text-[#4A5550]">{s.description}</p>
                      )}
                    </div>

                    <button
                      onClick={() => handleDeleteSnapshot(s.id)}
                      className="cursor-pointer rounded-[10px] p-1.5 text-[#6E7A74] transition-colors hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                      aria-label="Supprimer"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                  </div>

                  {/* Share Code Big Pill */}
                  <div className="flex items-center justify-between gap-2 rounded-[20px] border border-[#E3DDD2] bg-[#FAF8F4] p-3.5">
                    <div>
                      <span className="block font-mono text-[10px] font-semibold uppercase tracking-widest text-[#6E7A74]">
                        Code à partager
                      </span>
                      <span className="font-mono text-lg font-semibold tracking-wider tabular-nums text-[#0B5D35]">
                        {s.shareCode}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopyCode(s.shareCode)}
                        className="flex cursor-pointer items-center gap-1 rounded-[12px] border border-[#E3DDD2] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#4A5550] transition-colors hover:border-[#1FD67A] hover:bg-[#1FD67A]/10 hover:text-[#0B5D35]"
                      >
                        {copiedCode === s.shareCode ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#0B5D35]" strokeWidth={1.5} />
                            <span className="text-[#0B5D35]">Copié !</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
                            <span>Copier</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleShareWhatsApp(s)}
                        className="cursor-pointer rounded-[12px] bg-[#1FD67A] p-2 text-[#0E1512] transition-colors hover:bg-[#19BE6B]"
                        title="Partager sur WhatsApp"
                        aria-label="Partager sur WhatsApp"
                      >
                        <MessageCircle className="h-4 w-4" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>

                  {/* Included Badges & Clone Count */}
                  <div className="flex items-center justify-between border-t border-[#E3DDD2] pt-2 text-xs">
                    <div className="flex flex-wrap gap-1.5">
                      {s.includeFunnels && (
                        <span className="rounded-[10px] bg-[#1FD67A]/14 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
                          Tunnels
                        </span>
                      )}
                      {s.includeAgents && (
                        <span className="rounded-[10px] bg-[#1FD67A]/14 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
                          Closer IA
                        </span>
                      )}
                      {s.includeCourses && (
                        <span className="rounded-[10px] bg-[#1FD67A]/14 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
                          Formations
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold tabular-nums text-[#4A5550]">
                        <strong className="text-[#0E1512]">{s.cloneCount}</strong> duplication
                        {s.cloneCount > 1 ? 's' : ''}
                      </span>
                      <button
                        onClick={() => handleToggleActive(s)}
                        className="ml-2 cursor-pointer text-[11px] font-semibold text-[#0B5D35] hover:underline"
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

      {/* V20 — SHARE FUNNELS : Tunnels de Recrutement Prêts à Cloner. Section
          visible sur les 2 tabs (Filleul + Leader) : un filleul débutant doit
          pouvoir cloner un tunnel même sans code Leader, et un Leader doit
          pouvoir mesurer la traction des templates officiels. Chaque bouton
          Cloner crée un Funnel + FunnelStep[] dans l'org active. */}
      <section aria-label="Tunnels de recrutement prêts à cloner" className="space-y-5 pt-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="rounded-[12px] bg-[#1FD67A]/14 p-2 text-[#0B5D35]">
              <Layers className="h-5 w-5" strokeWidth={1.5} />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-[#0E1512]">
                Tunnels de Recrutement Prêts à Cloner
              </h2>
              <p className="text-xs text-[#4A5550]">
                Scripts WhatsApp, pages de capture et checkout Mobile Money prêts à l&apos;emploi.
              </p>
            </div>
          </div>
          <span className="rounded-full border border-[#E3DDD2] bg-[#FAF8F4] px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#4A5550]">
            Share Funnels officiels
          </span>
        </div>

        {cloneSuccess && (
          <div
            role="status"
            className="flex items-center gap-3 rounded-[12px] border border-[#1FD67A]/40 bg-[#1FD67A]/14 p-4 text-sm text-[#0B5D35]"
          >
            <CheckCircle2 className="h-5 w-5 shrink-0" strokeWidth={1.5} />
            <span>
              Tunnel <strong>{cloneSuccess.title}</strong> cloné dans votre espace sous statut{' '}
              <strong>Brouillon</strong> (code {cloneSuccess.code}). Personnalisez-le puis publiez
              pour le partager.
            </span>
          </div>
        )}

        {shareFunnelsError && (
          <div
            role="alert"
            className="rounded-[12px] border border-[#FCA5A5] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
          >
            <strong className="font-semibold">Chargement interrompu · </strong>
            {shareFunnelsError}
          </div>
        )}

        {shareFunnelsLoading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-56 animate-pulse rounded-[24px] border border-[#E3DDD2] bg-[#FAF8F4]"
              />
            ))}
          </div>
        ) : shareFunnels.length === 0 && !shareFunnelsError ? (
          <div
            className="rounded-[24px] border border-[#E3DDD2] bg-[#FFFFFF] p-8 text-center text-sm text-[#4A5550]"
            style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
          >
            Aucun Share Funnel disponible pour le moment.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {shareFunnels.map((t) => {
              const stepCount = Array.isArray(t.stepsJson) ? t.stepsJson.length : 0;
              const isCloning = cloningTemplateId === t.id;
              return (
                <article
                  key={t.id}
                  className="flex flex-col gap-4 rounded-[24px] border border-[#E3DDD2] bg-[#FFFFFF] p-5"
                  style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-full bg-[#1FD67A]/14 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
                      {t.segment}
                    </span>
                    <span className="font-mono text-[10px] font-semibold tabular-nums text-[#6E7A74]">
                      {t.cloneCount} clone{t.cloneCount > 1 ? 's' : ''}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-base font-semibold leading-snug text-[#0E1512]">
                      {t.title}
                    </h3>
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
                      {t.code}
                    </p>
                    <p className="text-xs leading-relaxed text-[#4A5550] line-clamp-3">
                      {t.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] px-3 py-2 text-[11px]">
                    <div className="flex items-center gap-1.5 text-[#4A5550]">
                      <Target className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span className="font-mono tabular-nums">{stepCount} étapes</span>
                    </div>
                    <span className="font-mono text-[10px] font-semibold tabular-nums text-[#0E1512]">
                      {t.pack}
                    </span>
                  </div>

                  <div className="mt-auto flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => handleCloneShareFunnel(t)}
                      disabled={isCloning}
                      className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[12px] bg-[#1FD67A] px-4 py-2.5 text-xs font-semibold text-[#0E1512] shadow-[0_8px_20px_-6px_rgba(31,214,122,0.55)] transition-colors hover:bg-[#19BE6B] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isCloning ? (
                        <span>Clonage…</span>
                      ) : (
                        <>
                          <Share2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                          <span>Cloner ({t.code})</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyScript(t.code, t.whatsappScript)}
                      className="flex cursor-pointer items-center gap-1 rounded-[12px] border border-[#E3DDD2] bg-[#FFFFFF] px-3 py-2.5 text-xs font-semibold text-[#4A5550] transition-colors hover:border-[#1FD67A] hover:bg-[#1FD67A]/10 hover:text-[#0B5D35]"
                      title="Copier le script WhatsApp"
                      aria-label="Copier le script WhatsApp"
                    >
                      {copiedScriptCode === t.code ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#0B5D35]" strokeWidth={1.5} />
                          <span className="text-[#0B5D35]">Copié</span>
                        </>
                      ) : (
                        <>
                          <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.5} />
                          <span>Script</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* CREATE SNAPSHOT MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1512]/60 p-4 backdrop-blur-sm">
          <div
            className="w-full max-w-lg space-y-5 rounded-[24px] border border-[#E3DDD2] bg-[#FFFFFF] p-6 duration-150 animate-in fade-in zoom-in-95"
            style={{ boxShadow: '0 32px 64px -16px rgba(14,21,18,0.3)' }}
          >
            <div>
              <h3 className="text-xl font-semibold text-[#0E1512]">Nouveau Code de Duplication</h3>
              <p className="mt-0.5 text-xs text-[#4A5550]">
                Générez un code sécurisé permettant à votre downline de cloner vos ressources de
                vente.
              </p>
            </div>

            {createError && (
              <div
                role="alert"
                className="rounded-[12px] border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]"
              >
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateSnapshot} className="space-y-4">
              <div>
                <label className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-widest text-[#4A5550]">
                  Nom du système *
                </label>
                <input
                  type="text"
                  placeholder="Ex : Plan 48h Diamant - Élite"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-[12px] border border-[#E3DDD2] bg-[#FFFFFF] px-4 py-2.5 text-sm text-[#0E1512] placeholder-[#9AA6A0] focus:border-[#1FD67A] focus:outline-none focus:ring-2 focus:ring-[#1FD67A]/40"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-widest text-[#4A5550]">
                  Description / Instructions pour les filleuls
                </label>
                <textarea
                  placeholder="Ex : Tunnels de capture et Closer IA configuré pour le recrutement en Côte d'Ivoire et Sénégal."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  className="w-full rounded-[12px] border border-[#E3DDD2] bg-[#FFFFFF] px-4 py-2 text-xs text-[#0E1512] placeholder-[#9AA6A0] focus:border-[#1FD67A] focus:outline-none focus:ring-2 focus:ring-[#1FD67A]/40"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-widest text-[#4A5550]">
                  Code Personnalisé (Optionnel)
                </label>
                <input
                  type="text"
                  placeholder="Ex : SYNC-ELITE-48H (laisser vide pour auto-générer)"
                  value={customShareCode}
                  onChange={(e) => setCustomShareCode(e.target.value.toUpperCase())}
                  className="w-full rounded-[12px] border border-[#E3DDD2] bg-[#FFFFFF] px-4 py-2 font-mono text-sm uppercase text-[#0B5D35] placeholder-[#9AA6A0] focus:border-[#1FD67A] focus:outline-none focus:ring-2 focus:ring-[#1FD67A]/40"
                />
              </div>

              <div className="space-y-2 border-t border-[#E3DDD2] pt-2">
                <span className="mb-2 block font-mono text-[10px] font-semibold uppercase tracking-widest text-[#4A5550]">
                  Éléments Inclus dans le Clonage
                </span>

                <label className="flex cursor-pointer items-center gap-3 rounded-[12px] border border-[#E3DDD2] bg-[#FFFFFF] p-3 transition-colors hover:border-[#1FD67A] hover:bg-[#1FD67A]/5">
                  <input
                    type="checkbox"
                    checked={includeFunnels}
                    onChange={(e) => setIncludeFunnels(e.target.checked)}
                    className="h-4 w-4 cursor-pointer rounded accent-[#1FD67A]"
                  />
                  <div>
                    <span className="block text-xs font-semibold text-[#0E1512]">
                      Tunnels de Vente ({availableAssets.funnelsCount})
                    </span>
                    <span className="text-[11px] text-[#6E7A74]">
                      Pages de capture, vente, bons de commande Mobile Money et upsells.
                    </span>
                  </div>
                </label>

                <label className="flex cursor-pointer items-center gap-3 rounded-[12px] border border-[#E3DDD2] bg-[#FFFFFF] p-3 transition-colors hover:border-[#1FD67A] hover:bg-[#1FD67A]/5">
                  <input
                    type="checkbox"
                    checked={includeAgents}
                    onChange={(e) => setIncludeAgents(e.target.checked)}
                    className="h-4 w-4 cursor-pointer rounded accent-[#1FD67A]"
                  />
                  <div>
                    <span className="block text-xs font-semibold text-[#0E1512]">
                      Closer IA & Base RAG ({availableAssets.agentsCount})
                    </span>
                    <span className="text-[11px] text-[#6E7A74]">
                      Prompts de qualification, dossiers de documents et règles de closing.
                    </span>
                  </div>
                </label>

                <label className="flex cursor-pointer items-center gap-3 rounded-[12px] border border-[#E3DDD2] bg-[#FFFFFF] p-3 transition-colors hover:border-[#1FD67A] hover:bg-[#1FD67A]/5">
                  <input
                    type="checkbox"
                    checked={includeCourses}
                    onChange={(e) => setIncludeCourses(e.target.checked)}
                    className="h-4 w-4 cursor-pointer rounded accent-[#1FD67A]"
                  />
                  <div>
                    <span className="block text-xs font-semibold text-[#0E1512]">
                      Formations & Plan 48h ({availableAssets.coursesCount})
                    </span>
                    <span className="text-[11px] text-[#6E7A74]">
                      Modules d&apos;onboarding et leçons vidéo pour vos nouveaux membres.
                    </span>
                  </div>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-[#E3DDD2] pt-4">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="cursor-pointer rounded-[12px] px-4 py-2 text-xs font-semibold text-[#4A5550] transition-colors hover:text-[#0E1512]"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={creating || !name.trim()}
                  className="flex cursor-pointer items-center gap-2 rounded-[12px] bg-[#1FD67A] px-5 py-2.5 text-xs font-semibold text-[#0E1512] shadow-[0_8px_20px_-6px_rgba(31,214,122,0.55)] transition-colors hover:bg-[#19BE6B] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {creating ? <span>Génération…</span> : <span>Créer le Code de Duplication</span>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
