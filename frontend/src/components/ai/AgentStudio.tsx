'use client';

import React, { useState, useEffect } from 'react';
import {
  Bot,
  Plus,
  Save,
  Trash2,
  Sliders,
  FolderOpen,
  Wrench,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  Power,
  Shield,
  Layers,
} from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import {
  MLM_AGENT_TEMPLATES,
  type AgentTemplateConfig,
  type AgentRole,
} from '@/lib/syncrolum/ai/agent-templates';

export interface AgentRecord {
  id: string;
  name: string;
  role: string;
  modelProvider: 'openrouter' | 'google';
  modelId: string;
  systemPrompt: string;
  tone: string;
  ragThreshold: number;
  allowedTools: string[];
  isActive: boolean;
  folderAccess: {
    folderId: string;
    folder: {
      id: string;
      name: string;
    };
  }[];
  _count?: {
    usageLogs: number;
  };
}

export interface FolderRecord {
  id: string;
  name: string;
  _count?: {
    documents: number;
  };
}

const AVAILABLE_TOOLS = [
  { id: 'book_appointment', label: 'Prise de Rendez-vous', desc: 'Permet à l’agent de fixer un créneau dans le calendrier' },
  { id: 'apply_tag', label: 'Attribution de Tags CRM', desc: 'Permet de qualifier et segmenter le prospect' },
  { id: 'handover_to_human', label: 'Passage de relais Humain', desc: 'Met en pause l’IA et alerte le distributeur' },
  { id: 'create_lead', label: 'Création de Lead / Contact', desc: 'Enregistre de nouvelles coordonnées dans le CRM' },
];

export default function AgentStudio({ embedded = false }: { embedded?: boolean }) {
  const [agents, setAgents] = useState<AgentRecord[]>([]);
  const [folders, setFolders] = useState<FolderRecord[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<AgentRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  // Formulaire d'édition
  const [name, setName] = useState('');
  const [role, setRole] = useState('CLOSER');
  const [modelProvider, setModelProvider] = useState<'openrouter' | 'google'>('openrouter');
  const [modelId, setModelId] = useState('deepseek/deepseek-chat');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [tone, setTone] = useState('CHALEUREUX');
  const [ragThreshold, setRagThreshold] = useState(0.35);
  const [allowedTools, setAllowedTools] = useState<string[]>([]);
  const [folderIds, setFolderIds] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);

  const fetchAgentsAndFolders = async () => {
    try {
      setLoading(true);
      const [agentsRes, foldersRes] = await Promise.all([
        api<{ ok: boolean; agents: AgentRecord[] }>('/api/syncrolum/ai/agents'),
        api<{ ok: boolean; folders: FolderRecord[] }>('/api/syncrolum/ai/folders'),
      ]);

      if (agentsRes.ok) {
        setAgents(agentsRes.agents);
        if (agentsRes.agents.length > 0 && !selectedAgent) {
          selectAgent(agentsRes.agents[0]!);
        }
      }
      if (foldersRes.ok) {
        setFolders(foldersRes.folders);
      }
    } catch (err) {
      console.error('Erreur chargement agents/dossiers', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgentsAndFolders();
  }, []);

  const selectAgent = (agent: AgentRecord) => {
    setSelectedAgent(agent);
    setName(agent.name);
    setRole(agent.role);
    setModelProvider(agent.modelProvider);
    setModelId(agent.modelId);
    setSystemPrompt(agent.systemPrompt);
    setTone(agent.tone);
    setRagThreshold(agent.ragThreshold);
    setAllowedTools(agent.allowedTools || []);
    setFolderIds(agent.folderAccess.map((fa) => fa.folderId));
    setIsActive(agent.isActive);
    setFeedback(null);
  };

  const initNewAgent = (templateKey?: string) => {
    const tpl = MLM_AGENT_TEMPLATES.find(
      (t) => t.key === templateKey || t.role === templateKey,
    );
    setSelectedAgent(null);
    if (tpl) {
      setName(tpl.name);
      setRole(tpl.role);
      setModelProvider(tpl.modelProvider);
      setModelId(tpl.modelId);
      setSystemPrompt(tpl.systemPrompt);
      setTone(tpl.tone);
      setRagThreshold(tpl.ragThreshold);
      setAllowedTools(tpl.allowedTools);
    } else {
      setName('Nouvel Agent IA');
      setRole('ASSISTANT');
      setModelProvider('openrouter');
      setModelId('deepseek/deepseek-chat');
      setSystemPrompt('Tu es un assistant IA professionnel et courtois.');
      setTone('CHALEUREUX');
      setRagThreshold(0.35);
      setAllowedTools(['handover_to_human']);
    }
    setFolderIds([]);
    setIsActive(true);
    setFeedback(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      if (selectedAgent) {
        // Mise à jour
        const res = await api<{ ok: boolean; agent: AgentRecord }>(
          `/api/syncrolum/ai/agents/${selectedAgent.id}`,
          {
            method: 'PATCH',
            body: JSON.stringify({
              name,
              role,
              modelProvider,
              modelId,
              systemPrompt,
              tone,
              ragThreshold,
              allowedTools,
              isActive,
              folderIds,
            }),
          },
        );
        if (res.ok) {
          setFeedback({ kind: 'success', message: 'Agent mis à jour avec succès.' });
          await fetchAgentsAndFolders();
          setSelectedAgent(res.agent);
        }
      } else {
        // Création
        const res = await api<{ ok: boolean; agent: AgentRecord }>(
          '/api/syncrolum/ai/agents',
          {
            method: 'POST',
            body: JSON.stringify({
              name,
              role,
              modelProvider,
              modelId,
              systemPrompt,
              tone,
              ragThreshold,
              allowedTools,
              isActive,
              folderIds,
            }),
          },
        );
        if (res.ok) {
          setFeedback({ kind: 'success', message: 'Nouvel agent créé avec succès.' });
          await fetchAgentsAndFolders();
          selectAgent(res.agent);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : 'Erreur lors de l’enregistrement.';
      setFeedback({ kind: 'error', message: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedAgent) return;
    if (!confirm(`Confirmez-vous la suppression de l'agent "${selectedAgent.name}" ?`)) return;

    try {
      setSaving(true);
      await api(`/api/syncrolum/ai/agents/${selectedAgent.id}`, { method: 'DELETE' });
      setSelectedAgent(null);
      await fetchAgentsAndFolders();
    } catch (err) {
      alert('Impossible de supprimer cet agent.');
    } finally {
      setSaving(false);
    }
  };

  const toggleTool = (toolId: string) => {
    setAllowedTools((prev) =>
      prev.includes(toolId) ? prev.filter((t) => t !== toolId) : [...prev, toolId],
    );
  };

  const toggleFolder = (folderId: string) => {
    setFolderIds((prev) =>
      prev.includes(folderId) ? prev.filter((id) => id !== folderId) : [...prev, folderId],
    );
  };

  return (
    <div className={`space-y-6 ${embedded ? '' : 'p-6 max-w-7xl mx-auto'}`}>
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Bot className="h-6 w-6 text-blue-600" />
            Studio d'Agents IA — V2 Multi-Agents
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Configurez vos agents spécialisés, associez leurs modèles de langage et cloisonnez leurs accès documentaires.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => initNewAgent()}
            className="flex items-center gap-2 px-3 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition"
          >
            <Plus className="h-4 w-4" /> Nouvel Agent
          </button>
        </div>
      </div>

      {/* Templates rapides MLM */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-xl p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-blue-800 flex items-center gap-1.5 mb-3">
          <Sparkles className="h-4 w-4 text-blue-600" /> Déployer rapidement depuis un Template MLM (8 Spécialisations Métier)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {MLM_AGENT_TEMPLATES.map((tpl) => (
            <button
              key={tpl.key}
              type="button"
              onClick={() => initNewAgent(tpl.key)}
              className="text-left p-3 rounded-lg bg-white border border-blue-200/60 shadow-xs hover:border-blue-400 hover:shadow-sm transition group flex flex-col justify-between"
            >
              <div>
                <div className="text-sm font-bold text-gray-900 group-hover:text-blue-600">
                  {tpl.name}
                </div>
                <div className="text-xs text-gray-500 mt-1 line-clamp-2">{tpl.description}</div>
              </div>
              <div className="mt-3 flex items-center justify-between text-[10px]">
                <span className="font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                  {tpl.role}
                </span>
                <span className="font-mono text-gray-400 truncate max-w-[120px]">
                  {tpl.modelId.replace('google/', '').replace('anthropic/', '')}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Disposition principale : Liste d'agents à gauche + Éditeur à droite */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Colonne latérale des agents */}
        <div className="lg:col-span-4 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-gray-500">
            Agents Actifs ({agents.length})
          </div>

          {loading ? (
            <div className="p-8 text-center text-gray-400">
              <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
              Chargement des agents...
            </div>
          ) : agents.length === 0 ? (
            <div className="p-6 text-center border-2 border-dashed border-gray-200 rounded-xl text-gray-400 text-sm">
              Aucun agent configuré. Cliquez sur un template ou &quot;Nouvel Agent&quot;.
            </div>
          ) : (
            <div className="space-y-2">
              {agents.map((agent) => {
                const isSelected = selectedAgent?.id === agent.id;
                return (
                  <div
                    key={agent.id}
                    onClick={() => selectAgent(agent)}
                    className={`p-4 rounded-xl border cursor-pointer transition flex items-center justify-between ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/40 shadow-xs'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            agent.isActive ? 'bg-emerald-500' : 'bg-gray-300'
                          }`}
                        />
                        <span className="font-semibold text-sm text-gray-900 truncate">
                          {agent.name}
                        </span>
                      </div>
                      <div className="text-xs text-gray-500 mt-1 flex items-center gap-2">
                        <span className="bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded text-[11px] font-mono">
                          {agent.role}
                        </span>
                        <span>•</span>
                        <span className="truncate max-w-[120px]">{agent.modelId}</span>
                      </div>
                    </div>

                    <span className="text-[11px] font-medium text-gray-400 bg-gray-50 border border-gray-100 px-2 py-0.5 rounded">
                      {agent.folderAccess.length} dossier{agent.folderAccess.length > 1 ? 's' : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Colonne formulaire d'édition */}
        <div className="lg:col-span-8">
          <form
            onSubmit={handleSave}
            className="bg-white border border-gray-200 rounded-xl p-6 shadow-xs space-y-6"
          >
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div>
                <h3 className="font-bold text-gray-900 text-lg">
                  {selectedAgent ? `Modifier l'agent : ${selectedAgent.name}` : 'Créer un nouvel agent'}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Définissez l'identité, le modèle de raisonnement et les habilitations.
                </p>
              </div>

              {/* Interrupteur Actif / Pause */}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600 relative"></div>
                <span className="text-xs font-semibold text-gray-700">
                  {isActive ? 'Actif' : 'En pause'}
                </span>
              </label>
            </div>

            {feedback && (
              <div
                className={`p-3 rounded-lg text-sm flex items-center gap-2 ${
                  feedback.kind === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}
              >
                {feedback.kind === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                )}
                <span>{feedback.message}</span>
              </div>
            )}

            {/* Informations de base */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Nom de l'Agent
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Closer WhatsApp MLM"
                  className="w-full text-sm rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Rôle Spécialisé
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full text-sm rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="CLOSER">CLOSER (Vente & Closing Packs)</option>
                  <option value="COMMERCIAL">COMMERCIAL (Prospection active)</option>
                  <option value="SUPPORT">SUPPORT (SAV & Service Client 24/7)</option>
                  <option value="RECRUITMENT">RECRUITMENT (Recrutement Filleuls & Réseau)</option>
                  <option value="TRAINING">TRAINING (Coach Duplication Plan 48h)</option>
                  <option value="MARKETING">MARKETING (Studio Copywriter MLM)</option>
                  <option value="EXPERT">EXPERT (Expert Produits & Plan de Rémunération)</option>
                  <option value="ASSISTANT">ASSISTANT (Assistant Personnel CRM)</option>
                </select>
              </div>
            </div>

            {/* Fournisseur & Modèle LLM */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Fournisseur LLM
                </label>
                <select
                  value={modelProvider}
                  onChange={(e) => {
                    const p = e.target.value as 'openrouter' | 'google';
                    setModelProvider(p);
                    if (p === 'google') setModelId('gemini-1.5-flash');
                    else setModelId('deepseek/deepseek-chat');
                  }}
                  className="w-full text-sm rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="openrouter">OpenRouter (DeepSeek, Claude, Llama...)</option>
                  <option value="google">Google GenAI (Gemini 1.5/2.0 Flash)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Modèle LLM
                </label>
                <input
                  type="text"
                  required
                  value={modelId}
                  onChange={(e) => setModelId(e.target.value)}
                  placeholder="deepseek/deepseek-chat, gemini-1.5-flash..."
                  className="w-full text-sm font-mono rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Ton & Seuil RAG */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Tonalité de communication
                </label>
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="w-full text-sm rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="CHALEUREUX">Chaleureux & Encourageant</option>
                  <option value="PRO">Professionnel & Formel</option>
                  <option value="DIRECT">Direct & Orienté Action</option>
                  <option value="PEDAGOGUE">Pédagogue & Structuré (Coach)</option>
                  <option value="CREATIF">Créatif & Persuasif (Copywriter)</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-semibold text-gray-700">
                    Seuil de pertinence RAG
                  </label>
                  <span className="text-xs font-mono font-bold text-blue-600">
                    {ragThreshold.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="0.8"
                  step="0.05"
                  value={ragThreshold}
                  onChange={(e) => setRagThreshold(parseFloat(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <span className="text-[11px] text-gray-400">
                  Plus le seuil est élevé, plus le RAG est sélectif sur les sources.
                </span>
              </div>
            </div>

            {/* Instructions Système */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Instructions Système (Prompt Maître)
              </label>
              <textarea
                rows={4}
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                placeholder="Précisez le rôle, le cadre d'intervention, la méthode de vente ou les règles strictes..."
                className="w-full text-sm rounded-lg border border-gray-300 p-3 outline-none focus:ring-2 focus:ring-blue-500 leading-relaxed font-sans"
              />
            </div>

            {/* Cloisonnement Documentaire (Dossiers RAG autorisés) */}
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <FolderOpen className="h-4 w-4 text-purple-600" />
                <label className="text-xs font-bold uppercase tracking-wider text-gray-700">
                  Dossiers Documentaires Autorisés (Cloisonnement)
                </label>
              </div>
              <p className="text-xs text-gray-500 mb-3">
                Cochez les dossiers que cet agent est autorisé à consulter. S'il n'en coche aucun, il n'aura accès à aucune source privée.
              </p>

              {folders.length === 0 ? (
                <div className="text-xs text-gray-400 bg-gray-50 p-3 rounded-lg border border-gray-100">
                  Aucun dossier créé dans la Base de Connaissances. Créez-en un dans le premier onglet.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {folders.map((f) => {
                    const checked = folderIds.includes(f.id);
                    return (
                      <label
                        key={f.id}
                        className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer text-xs transition ${
                          checked
                            ? 'bg-purple-50/50 border-purple-300 text-purple-900 font-semibold'
                            : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleFolder(f.id)}
                          className="rounded text-purple-600 focus:ring-purple-500"
                        />
                        <span className="truncate">{f.name}</span>
                        {f._count && (
                          <span className="ml-auto text-[10px] text-gray-400">
                            {f._count.documents} docs
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Outils CRM Autorisés */}
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <Wrench className="h-4 w-4 text-emerald-600" />
                <label className="text-xs font-bold uppercase tracking-wider text-gray-700">
                  Outils CRM &amp; Function Calling Autorisés
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {AVAILABLE_TOOLS.map((tool) => {
                  const checked = allowedTools.includes(tool.id);
                  return (
                    <label
                      key={tool.id}
                      className={`flex flex-col p-2.5 rounded-lg border cursor-pointer text-xs transition ${
                        checked
                          ? 'bg-emerald-50/50 border-emerald-300 text-emerald-900 font-semibold'
                          : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleTool(tool.id)}
                          className="rounded text-emerald-600 focus:ring-emerald-500"
                        />
                        <span>{tool.label}</span>
                      </div>
                      <span className="text-[11px] text-gray-500 font-normal mt-1 pl-5">
                        {tool.desc}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Boutons d'action */}
            <div className="flex items-center justify-between pt-4 border-t border-gray-100">
              {selectedAgent ? (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={saving}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 rounded-lg transition"
                >
                  <Trash2 className="h-4 w-4" /> Supprimer cet agent
                </button>
              ) : (
                <div />
              )}

              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {selectedAgent ? 'Enregistrer les modifications' : 'Créer cet Agent'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
