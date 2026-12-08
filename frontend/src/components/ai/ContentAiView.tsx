/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Sparkles,
  Layers,
  DollarSign,
  TrendingUp,
  Image as ImageIcon,
  FileText,
  Filter,
  Search,
  Plus,
  Loader2,
  CheckCircle2,
  Clock,
  ArrowRight,
  Bot,
  Mic,
  Copy,
  Check,
} from 'lucide-react';
import { api } from '@/lib/api';

export interface ContentGenerationLog {
  id: string;
  kind: 'TEXT' | 'IMAGE';
  sourceModule: string;
  promptSummary: string;
  outputPreview?: string | null;
  tokensOrVariations: number;
  costXof: number;
  createdAt: string;
}

export interface AgentTemplateItem {
  id: string;
  name: string;
  type: 'CONVERSATION' | 'VOICE';
  category: string;
  niche: string;
  description: string;
  suggestedRole: string;
  defaultPrompt: string;
  initialMessage: string;
  channels: string[];
}

interface ContentAiViewProps {
  onDeployTemplate?: (template: AgentTemplateItem) => void;
}

const MODULES_FILTER = [
  { id: 'ALL', label: 'Tous les modules' },
  { id: 'SOCIAL_PLANNER', label: 'Social Planner' },
  { id: 'BLOG', label: 'Articles de Blog' },
  { id: 'FUNNEL', label: 'Tunnels de Vente' },
  { id: 'WEBSITE', label: 'Sites Web' },
  { id: 'EMAIL', label: 'Email Marketing' },
  { id: 'CONVERSATION', label: 'Conversation AI' },
  { id: 'MEDIA', label: 'Médiathèque' },
];

export default function ContentAiView({ onDeployTemplate }: ContentAiViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<'generations' | 'templates'>('generations');

  // Logs & stats
  const [logs, setLogs] = useState<ContentGenerationLog[]>([]);
  const [kpis, setKpis] = useState({
    totalGenerations: 0,
    totalTokensOrImages: 0,
    totalCostXof: 0,
    dailyAverageXof: 0,
  });
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [selectedModule, setSelectedModule] = useState<string>('ALL');
  const [generationType, setGenerationType] = useState<'ALL' | 'TEXT' | 'IMAGE'>('ALL');

  // Templates
  const [templates, setTemplates] = useState<AgentTemplateItem[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [templateSearch, setTemplateSearch] = useState('');
  const [selectedChannelType, setSelectedChannelType] = useState<'ALL' | 'CONVERSATION' | 'VOICE'>(
    'ALL',
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Formulaire de génération rapide
  const [isGenerating, setIsGenerating] = useState(false);
  const [promptText, setPromptText] = useState('');
  const [kindToGenerate, setKindToGenerate] = useState<'TEXT' | 'IMAGE'>('TEXT');
  const [targetModule, setTargetModule] = useState('SOCIAL_PLANNER');
  const [generationFeedback, setGenerationFeedback] = useState<string | null>(null);

  // Fetch logs
  const fetchLogs = useCallback(async () => {
    try {
      setLoadingLogs(true);
      const res = await api<{
        ok: boolean;
        logs: ContentGenerationLog[];
        kpis: {
          totalGenerations: number;
          totalTokensOrImages: number;
          totalCostXof: number;
          dailyAverageXof: number;
        };
      }>('/api/syncrolum/ai-agents/content-ai');

      if (res.ok) {
        setLogs(res.logs || []);
        if (res.kpis) {
          setKpis(res.kpis);
        }
      }
    } catch (err) {
      console.error('Erreur chargement logs content-ai:', err);
    } finally {
      setLoadingLogs(false);
    }
  }, []);

  // Fetch templates
  const fetchTemplates = useCallback(async () => {
    try {
      setLoadingTemplates(true);
      const res = await api<{ ok: boolean; templates: AgentTemplateItem[] }>(
        '/api/syncrolum/ai-agents/templates',
      );
      if (res.ok) {
        setTemplates(res.templates || []);
      }
    } catch (err) {
      console.error('Erreur chargement templates:', err);
    } finally {
      setLoadingTemplates(false);
    }
  }, []);

  useEffect(() => {
    fetchLogs();
    fetchTemplates();
  }, [fetchLogs, fetchTemplates]);

  // Handle Quick Generation
  const handleQuickGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptText.trim()) return;

    try {
      setIsGenerating(true);
      setGenerationFeedback(null);
      const res = await api<{ ok: boolean; log: ContentGenerationLog }>(
        '/api/syncrolum/ai-agents/content-ai',
        {
          method: 'POST',
          body: JSON.stringify({
            kind: kindToGenerate,
            sourceModule: targetModule,
            promptSummary: promptText.trim().slice(0, 120),
            outputPreview:
              kindToGenerate === 'TEXT'
                ? `Exemple de contenu généré avec succès pour "${promptText.trim().slice(0, 40)}..."`
                : 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80',
            tokensOrVariations:
              kindToGenerate === 'TEXT' ? Math.floor(Math.random() * 400 + 100) : 1,
            costXof: kindToGenerate === 'TEXT' ? 12.5 : 45.0,
          }),
        },
      );

      if (res.ok && res.log) {
        setLogs((prev) => [res.log, ...prev]);
        setPromptText('');
        setGenerationFeedback('Génération réussie et journalisée dans Syncrolum.');
        setTimeout(() => setGenerationFeedback(null), 4000);
      }
    } catch (err) {
      console.error('Erreur lors de la génération:', err);
      setGenerationFeedback('Erreur lors de la génération de contenu.');
    } finally {
      setIsGenerating(false);
    }
  };

  const copyTemplatePrompt = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredLogs = logs.filter((item) => {
    if (selectedModule !== 'ALL' && item.sourceModule !== selectedModule) return false;
    if (generationType !== 'ALL' && item.kind !== generationType) return false;
    return true;
  });

  const filteredTemplates = (Array.isArray(templates) ? templates : []).filter((tpl) => {
    if (selectedChannelType !== 'ALL' && tpl.type !== selectedChannelType) return false;
    if (!templateSearch.trim()) return true;
    const q = templateSearch.toLowerCase();
    return (
      tpl.name.toLowerCase().includes(q) ||
      tpl.niche.toLowerCase().includes(q) ||
      tpl.category.toLowerCase().includes(q) ||
      tpl.description.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* En-tête et sous-onglets */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-gray-200">
        <div>
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-teal-600" />
            Content AI &amp; Catalogue de Modèles
          </h2>
          <p className="text-sm text-gray-500">
            Suivi des consommations IA texte/image à travers la suite Syncrolum et bibliothèque de
            modèles prêts à l&apos;emploi.
          </p>
        </div>

        {/* Boutons bascule sous-onglets */}
        <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-1">
          <button
            type="button"
            onClick={() => setActiveSubTab('generations')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition ${
              activeSubTab === 'generations'
                ? 'bg-white text-teal-800 shadow-sm border border-gray-200/50'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Suivi des Générations
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('templates')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition ${
              activeSubTab === 'templates'
                ? 'bg-white text-teal-800 shadow-sm border border-gray-200/50'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Catalogue de Modèles ({templates.length})
          </button>
        </div>
      </div>

      {/* SOUS-ONGLET 1 : GÉNÉRATIONS */}
      {activeSubTab === 'generations' && (
        <div className="space-y-6">
          {/* Cartes KPI */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Total Générations
                </span>
                <span className="rounded-lg bg-teal-50 p-2 text-teal-600">
                  <Layers className="h-5 w-5" />
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-gray-900">
                  {kpis.totalGenerations}
                </span>
                <span className="text-xs text-gray-500">requêtes</span>
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Volume (Tokens / Visuels)
                </span>
                <span className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
                  <Sparkles className="h-5 w-5" />
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-gray-900">
                  {kpis.totalTokensOrImages.toLocaleString('fr-FR')}
                </span>
                <span className="text-xs text-gray-500">unités</span>
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Coût Global Estimé
                </span>
                <span className="rounded-lg bg-amber-50 p-2 text-amber-600">
                  <DollarSign className="h-5 w-5" />
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-gray-900">
                  {kpis.totalCostXof.toLocaleString('fr-FR', {
                    maximumFractionDigits: 1,
                  })}
                </span>
                <span className="text-xs font-bold text-amber-700">FCFA</span>
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Moyenne Journalière
                </span>
                <span className="rounded-lg bg-sky-50 p-2 text-sky-600">
                  <TrendingUp className="h-5 w-5" />
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-gray-900">
                  {kpis.dailyAverageXof.toLocaleString('fr-FR', {
                    maximumFractionDigits: 1,
                  })}
                </span>
                <span className="text-xs font-bold text-sky-700">FCFA / j</span>
              </div>
            </div>
          </div>

          {/* Formulaire de test rapide / génération */}
          <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-5 shadow-sm">
            <h3 className="text-sm font-bold text-teal-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-600" />
              Générateur Express de Contenu Syncrolum
            </h3>
            <p className="text-xs text-teal-700 mt-1">
              Testez la génération assistée par IA pour alimenter vos modules marketing en direct.
            </p>

            <form onSubmit={handleQuickGenerate} className="mt-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Format de contenu
                  </label>
                  <select
                    value={kindToGenerate}
                    onChange={(e) => setKindToGenerate(e.target.value as 'TEXT' | 'IMAGE')}
                    className="w-full text-xs rounded-lg border border-gray-300 bg-white p-2 text-gray-900 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                  >
                    <option value="TEXT">Rédiger un Texte (Copywriting / Post / Email)</option>
                    <option value="IMAGE">Créer un Visuel (Image / Illustration)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Module de destination
                  </label>
                  <select
                    value={targetModule}
                    onChange={(e) => setTargetModule(e.target.value)}
                    className="w-full text-xs rounded-lg border border-gray-300 bg-white p-2 text-gray-900 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                  >
                    <option value="SOCIAL_PLANNER">Social Planner (Publications)</option>
                    <option value="EMAIL">Email Marketing (Campagnes &amp; Newsletters)</option>
                    <option value="BLOG">Article de Blog</option>
                    <option value="FUNNEL">Tunnel de Vente (Titres &amp; CTA)</option>
                    <option value="WEBSITE">Site Web</option>
                    <option value="CONVERSATION">Conversation AI</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Consigne ou Sujet
                  </label>
                  <input
                    type="text"
                    value={promptText}
                    onChange={(e) => setPromptText(e.target.value)}
                    placeholder="Ex: 3 accroches pour attirer des distributeurs ambitieux..."
                    className="w-full text-xs rounded-lg border border-gray-300 bg-white p-2 text-gray-900 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                {generationFeedback ? (
                  <span className="text-xs font-semibold text-teal-800 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-teal-600" />
                    {generationFeedback}
                  </span>
                ) : (
                  <span className="text-xs text-gray-500">
                    Coût unitaire estimé : {kindToGenerate === 'TEXT' ? '~12 XOF' : '~45 XOF'}
                  </span>
                )}

                <button
                  type="submit"
                  disabled={isGenerating || !promptText.trim()}
                  className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow hover:bg-teal-700 disabled:opacity-50 transition"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Génération en cours...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Générer maintenant
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Filtres d'historique */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-gray-500 flex items-center gap-1 mr-1">
                <Filter className="w-3.5 h-3.5" /> Filtrer :
              </span>
              <div className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5 text-xs">
                {(['ALL', 'TEXT', 'IMAGE'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setGenerationType(k)}
                    className={`px-2.5 py-1 rounded font-medium transition ${
                      generationType === k
                        ? 'bg-teal-600 text-white'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {k === 'ALL' ? 'Tous' : k === 'TEXT' ? 'Textes' : 'Images'}
                  </button>
                ))}
              </div>

              <select
                value={selectedModule}
                onChange={(e) => setSelectedModule(e.target.value)}
                className="text-xs rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-gray-700 focus:border-teal-500"
              >
                {MODULES_FILTER.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <span className="text-xs text-gray-500">
              {filteredLogs.length} génération(s) enregistrée(s)
            </span>
          </div>

          {/* Tableau des générations */}
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            {loadingLogs ? (
              <div className="p-8 text-center">
                <Loader2 className="mx-auto h-6 w-6 animate-spin text-teal-600" />
                <p className="mt-2 text-xs text-gray-500">Chargement de l&apos;historique...</p>
              </div>
            ) : filteredLogs.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <FileText className="mx-auto h-8 w-8 text-gray-400" />
                <p className="mt-2 text-sm font-semibold text-gray-800">
                  Aucune génération enregistrée pour ces filtres
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Lancez une génération ci-dessus ou via les modules Social Planner et Email.
                </p>
              </div>
            ) : (
              <table className="min-w-full divide-y divide-gray-200 text-left text-xs">
                <thead className="bg-gray-50 text-gray-500 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Format</th>
                    <th className="px-4 py-3">Module</th>
                    <th className="px-4 py-3">Prompt / Aperçu</th>
                    <th className="px-4 py-3 text-right">Volume</th>
                    <th className="px-4 py-3 text-right">Coût (XOF)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white text-gray-700">
                  {filteredLogs.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50/70 transition">
                      <td className="px-4 py-3 whitespace-nowrap text-gray-500 font-mono">
                        {new Date(item.createdAt).toLocaleDateString('fr-FR', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold text-[10px] ${
                            item.kind === 'IMAGE'
                              ? 'bg-teal-50 text-teal-700 border border-teal-200'
                              : 'bg-teal-50 text-teal-700 border border-teal-200'
                          }`}
                        >
                          {item.kind === 'IMAGE' ? (
                            <>
                              <ImageIcon className="w-3 h-3" /> Image
                            </>
                          ) : (
                            <>
                              <FileText className="w-3 h-3" /> Texte
                            </>
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-medium text-gray-900">
                        {item.sourceModule}
                      </td>
                      <td className="px-4 py-3 max-w-md">
                        <div className="font-medium text-gray-900 truncate">
                          {item.promptSummary}
                        </div>
                        {item.outputPreview && (
                          <div className="text-gray-500 truncate text-[11px] mt-0.5">
                            {item.outputPreview}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right font-mono text-gray-600">
                        {item.tokensOrVariations} {item.kind === 'IMAGE' ? 'var.' : 'tok.'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right font-bold text-teal-800">
                        {item.costXof.toFixed(1)} XOF
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* SOUS-ONGLET 2 : CATALOGUE DE MODÈLES D'AGENTS */}
      {activeSubTab === 'templates' && (
        <div className="space-y-6">
          {/* Barre de filtres et recherche */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5 text-xs">
                {(['ALL', 'CONVERSATION', 'VOICE'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSelectedChannelType(t)}
                    className={`px-3 py-1.5 rounded font-semibold transition flex items-center gap-1.5 ${
                      selectedChannelType === t
                        ? 'bg-teal-600 text-white shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {t === 'ALL' && <Layers className="w-3.5 h-3.5" />}
                    {t === 'CONVERSATION' && <Bot className="w-3.5 h-3.5" />}
                    {t === 'VOICE' && <Mic className="w-3.5 h-3.5" />}
                    {t === 'ALL'
                      ? 'Tous les modèles'
                      : t === 'CONVERSATION'
                        ? 'Conversation AI'
                        : 'Agents Vocaux'}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative min-w-[240px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Rechercher par niche, rôle ou mot-clé..."
                value={templateSearch}
                onChange={(e) => setTemplateSearch(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white py-1.5 pl-9 pr-3 text-xs text-gray-900 placeholder:text-gray-400 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
              />
            </div>
          </div>

          {/* Grille des templates */}
          {loadingTemplates ? (
            <div className="p-12 text-center">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-teal-600" />
              <p className="mt-2 text-xs text-gray-500">Chargement du catalogue...</p>
            </div>
          ) : filteredTemplates.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-12 text-center">
              <Bot className="mx-auto h-10 w-10 text-gray-400" />
              <p className="mt-3 text-sm font-semibold text-gray-800">Aucun modèle trouvé</p>
              <p className="mt-1 text-xs text-gray-500">
                Ajustez votre recherche ou sélectionnez un autre type de canal.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredTemplates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between"
                >
                  <div>
                    {/* Header carte */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                            tpl.type === 'VOICE'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-teal-50 text-teal-800 border border-teal-200'
                          }`}
                        >
                          {tpl.type === 'VOICE' ? (
                            <>
                              <Mic className="w-3 h-3 text-amber-600" /> Agent Vocal
                            </>
                          ) : (
                            <>
                              <Bot className="w-3 h-3 text-teal-600" /> Conversation AI
                            </>
                          )}
                        </span>
                        <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                          {tpl.category}
                        </span>
                      </div>
                    </div>

                    <h3 className="mt-3 text-base font-bold text-gray-900">{tpl.name}</h3>
                    <p className="text-xs font-semibold text-teal-700 mt-0.5">{tpl.niche}</p>
                    <p className="text-xs text-gray-600 mt-2 line-clamp-3">{tpl.description}</p>

                    {/* Aperçu Message d'accueil */}
                    <div className="mt-3 rounded-lg bg-gray-50 border border-gray-100 p-2.5 text-[11px] text-gray-700">
                      <span className="font-bold text-gray-800 block mb-0.5">
                        Message d&apos;accueil :
                      </span>
                      &ldquo;{tpl.initialMessage}&rdquo;
                    </div>

                    {/* Canaux supportés */}
                    <div className="mt-3 flex flex-wrap gap-1">
                      {tpl.channels.map((ch) => (
                        <span
                          key={ch}
                          className="px-2 py-0.5 text-[10px] font-medium bg-gray-100 text-gray-700 rounded-md"
                        >
                          {ch}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Actions bas de carte */}
                  <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => copyTemplatePrompt(tpl.id, tpl.defaultPrompt)}
                      className="inline-flex items-center gap-1 text-xs text-gray-600 hover:text-gray-900 font-medium py-1 px-2 rounded hover:bg-gray-100 transition"
                      title="Copier le prompt système"
                    >
                      {copiedId === tpl.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" /> Copié
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" /> Prompt
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeployTemplate?.(tpl)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-teal-700 transition cursor-pointer"
                    >
                      <span>Déployer ce modèle</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
