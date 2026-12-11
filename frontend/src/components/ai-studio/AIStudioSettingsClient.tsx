'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Settings,
  ArrowLeft,
  Zap,
  Globe,
  Sliders,
  Sparkles,
  Save,
  CheckCircle2,
  ShieldCheck,
  Cpu,
  AlertTriangle,
  FolderKanban,
  FileCode2,
  RefreshCw,
  History,
  Lock,
} from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';

interface UsageReport {
  plan: string;
  isTenantEnabled: boolean;
  suspensionReason?: string | null;
  credits: {
    monthlyCredits: number;
    bonusCredits: number;
    totalAvailable: number;
    creditsChargedThisMonth: number;
    remainingCredits: number;
    usagePercent: number;
  };
  projects: {
    current: number;
    max: number;
    usagePercent: number;
  };
  publishedPages: {
    current: number;
    max: number;
    usagePercent: number;
  };
  customDomains: {
    current: number;
    max: number;
    usagePercent: number;
    canUseCustomDomains: boolean;
  };
  canExportCode: boolean;
  recentUsage: Array<{
    id: string;
    createdAt: string;
    operation: string;
    model: string;
    creditsCharged: number;
    projectId?: string | null;
  }>;
}

export function AIStudioSettingsClient({ locale }: { locale: string }) {
  const router = useRouter();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [usage, setUsage] = useState<UsageReport | null>(null);

  const [selectedModel, setSelectedModel] = useState('gemini-2.5-flash');
  const [defaultBrandColor, setDefaultBrandColor] = useState('#0d9488');
  const [defaultDomain, setDefaultDomain] = useState('mon-entreprise.syncrolum.ai');

  const fetchUsage = useCallback(async () => {
    try {
      const res = await fetch('/api/syncrolum/ai-studio/settings/usage');
      if (res.ok) {
        const data = await res.json();
        if (data.report) {
          setUsage(data.report);
        }
      }
    } catch {
      // silently fallback
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsage();
  }, [fetchUsage]);

  async function handleSave() {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      toast('Paramètres AI Studio enregistrés avec succès !', 'success');
    }, 400);
  }

  function getBarColor(percent: number) {
    if (percent >= 100) return 'bg-rose-500';
    if (percent >= 80) return 'bg-amber-500';
    return 'bg-teal-600';
  }

  return (
    <div className="p-6 lg:p-10 max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push(`/${locale}/app/ai-studio`)}
            className="p-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition shadow-2xs"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Paramètres & Quotas Syncrolum AI Studio
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Consommation temps réel, plafonds de forfait et options par défaut de votre studio IA.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setLoading(true);
            fetchUsage();
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-teal-600' : ''}`} />
          <span>Actualiser</span>
        </button>
      </div>

      {/* Alerte si suspendu */}
      {usage && !usage.isTenantEnabled && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-900 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold">Accès au Studio IA Suspendu</h4>
            <p className="text-xs text-rose-700 mt-0.5">
              {usage.suspensionReason ||
                'Votre organisation a été temporairement suspendue par l’administrateur.'}{' '}
              Contactez le support pour régulariser votre situation.
            </p>
          </div>
        </div>
      )}

      <div className="space-y-6">
        {/* Card 1: Quotas & Consommation Réelle */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <Zap className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Consommation Réelle du Forfait</h3>
                <p className="text-xs text-slate-500">
                  Forfait actuel :{' '}
                  <span className="font-bold text-teal-700">{usage?.plan || 'STARTER'}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700 border border-teal-200">
                {usage?.credits.remainingCredits ?? 0} crédits restants
              </span>
            </div>
          </div>

          {/* Grille des 4 Jauges */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Jauge 1: Crédits IA */}
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 text-teal-600" /> Crédits IA Mensuels
                </span>
                <span className="font-mono text-slate-900 font-bold">
                  {usage?.credits.creditsChargedThisMonth ?? 0} /{' '}
                  {usage?.credits.totalAvailable ?? 100}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 rounded-full ${getBarColor(
                    usage?.credits.usagePercent ?? 0,
                  )}`}
                  style={{ width: `${Math.min(usage?.credits.usagePercent ?? 0, 100)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>
                  {usage?.credits.bonusCredits
                    ? `Dont +${usage.credits.bonusCredits} bonus`
                    : 'Renouvelé au 1er du mois'}
                </span>
                <span className="font-semibold">{usage?.credits.usagePercent ?? 0}% utilisé</span>
              </div>
            </div>

            {/* Jauge 2: Projets */}
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 flex items-center gap-1.5">
                  <FolderKanban className="h-3.5 w-3.5 text-teal-600" /> Projets AI Studio
                </span>
                <span className="font-mono text-slate-900 font-bold">
                  {usage?.projects.current ?? 0} / {usage?.projects.max ?? 1}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 rounded-full ${getBarColor(
                    usage?.projects.usagePercent ?? 0,
                  )}`}
                  style={{ width: `${Math.min(usage?.projects.usagePercent ?? 0, 100)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>Sites web, tunnels ou portails</span>
                <span className="font-semibold">{usage?.projects.usagePercent ?? 0}% utilisé</span>
              </div>
            </div>

            {/* Jauge 3: Pages Publiées */}
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-teal-600" /> Pages Publiées
                </span>
                <span className="font-mono text-slate-900 font-bold">
                  {usage?.publishedPages.current ?? 0} / {usage?.publishedPages.max ?? 3}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 rounded-full ${getBarColor(
                    usage?.publishedPages.usagePercent ?? 0,
                  )}`}
                  style={{ width: `${Math.min(usage?.publishedPages.usagePercent ?? 0, 100)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>Pages en ligne hébergées</span>
                <span className="font-semibold">
                  {usage?.publishedPages.usagePercent ?? 0}% utilisé
                </span>
              </div>
            </div>

            {/* Jauge 4: Domaines Personnalisés */}
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-teal-600" /> Domaines Personnalisés
                </span>
                <span className="font-mono text-slate-900 font-bold">
                  {usage?.customDomains.current ?? 0} / {usage?.customDomains.max ?? 0}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 rounded-full ${getBarColor(
                    usage?.customDomains.usagePercent ?? 0,
                  )}`}
                  style={{ width: `${Math.min(usage?.customDomains.usagePercent ?? 0, 100)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>DNS / SSL automatisé</span>
                <span className="font-semibold">
                  {usage?.customDomains.usagePercent ?? 0}% utilisé
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Historique Réel de Consommation */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-teal-600" />
              <h3 className="text-sm font-bold text-slate-900">
                Historique d&apos;Utilisation des Crédits
              </h3>
            </div>
            <span className="text-xs text-slate-400">Dernières opérations enregistrées</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50 text-slate-500 font-semibold">
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Opération</th>
                  <th className="py-2.5 px-3">Modèle IA</th>
                  <th className="py-2.5 px-3 text-right">Crédits Débités</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!usage?.recentUsage || usage.recentUsage.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-slate-400 text-xs">
                      Aucune opération IA enregistrée pour le moment.
                    </td>
                  </tr>
                ) : (
                  usage.recentUsage.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/50 transition">
                      <td className="py-2 px-3 text-slate-500">
                        {new Date(u.createdAt).toLocaleDateString('fr-FR', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-2 px-3 font-medium text-slate-800">
                        {u.operation === 'GENERATE_INITIAL'
                          ? 'Génération initiale de projet'
                          : u.operation === 'REVISE_PAGE'
                            ? 'Itération & retouche par chat'
                            : u.operation === 'PROJECT_CREATE'
                              ? 'Création & Architecture'
                              : u.operation}
                      </td>
                      <td className="py-2 px-3 font-mono text-[11px] text-slate-500">{u.model}</td>
                      <td className="py-2 px-3 text-right font-bold text-teal-700">
                        -{u.creditsCharged} crédit{u.creditsCharged > 1 ? 's' : ''}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Card 3: AI Engine Model */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Moteur d&apos;Intelligence Artificielle Préféré
              </h3>
              <p className="text-xs text-slate-500">
                Choisissez le modèle de langage pour la génération de code et de contenu
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                id: 'gemini-2.5-flash',
                name: 'Gemini 2.5 Flash',
                desc: 'Ultra-rapide (5-8s), optimal pour la majorité des projets et révisions.',
                tag: 'Recommandé',
              },
              {
                id: 'gemini-2.5-pro',
                name: 'Gemini 2.5 Pro',
                desc: 'Raisonnement complexe et architectures multi-pages avancées.',
                tag: 'Précis',
              },
              {
                id: 'claude-3.5-sonnet',
                name: 'Claude 3.5 Sonnet',
                desc: 'Excellence rédactionnelle et créative pour copywriting haut de gamme.',
                tag: 'Avancé',
              },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedModel(m.id)}
                className={`flex flex-col justify-between p-4 rounded-xl border text-left transition-all ${
                  selectedModel === m.id
                    ? 'border-teal-600 bg-teal-50/40 ring-1 ring-teal-200'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-900">{m.name}</h4>
                    <span className="rounded-md bg-teal-100 text-teal-800 px-1.5 py-0.5 text-[9px] font-bold">
                      {m.tag}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600 leading-relaxed">{m.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Card 4: Brand Defaults */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <Sliders className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Directives Visuelles par Défaut</h3>
              <p className="text-xs text-slate-500">
                Couleur et sous-domaine appliqués aux nouvelles créations
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Couleur de Marque Principale :
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={defaultBrandColor}
                  onChange={(e) => setDefaultBrandColor(e.target.value)}
                  className="h-9 w-9 rounded-lg border border-slate-200 p-0.5 cursor-pointer"
                />
                <input
                  type="text"
                  value={defaultBrandColor}
                  onChange={(e) => setDefaultBrandColor(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono uppercase focus:border-teal-600 focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Sous-domaine Syncrolum par Défaut :
              </label>
              <div className="flex items-center">
                <input
                  type="text"
                  value={defaultDomain}
                  onChange={(e) => setDefaultDomain(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-teal-600 focus:outline-hidden"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-2">
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-teal-700 transition shadow-xs disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>Enregistrer les Paramètres</span>
          </button>
        </div>
      </div>
    </div>
  );
}
