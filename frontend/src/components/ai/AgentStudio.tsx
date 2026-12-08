/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Bot,
  Plus,
  Save,
  Trash2,
  FolderOpen,
  Wrench,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  Shield,
  Layers,
  MessageSquare,
  Clock,
  Radio,
  Sliders,
  X,
  ArrowRight,
  ArrowLeft,
  Check,
  Star,
  Smartphone,
  PhoneCall,
  Bell,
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
  creationMode?: string;
  executionMode?: 'AUTO_PILOT' | 'SUGGESTIVE' | 'OFF';
  isPrimary?: boolean;
  channels?: string[];
  waitTimeSeconds?: number;
  initialMessage?: string | null;
  collectFieldsJson?: Record<string, boolean> | null;
  customGoalsJson?: Array<{ goal: string; skipIfFilled?: boolean }> | null;
  fallbackNotifyJson?: { email?: string; webhook?: string } | null;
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
  {
    id: 'book_appointment',
    label: 'Prise de Rendez-vous',
    desc: 'Permet à l’agent de fixer un créneau dans le calendrier',
  },
  {
    id: 'apply_tag',
    label: 'Attribution de Tags CRM',
    desc: 'Permet de qualifier et segmenter le prospect',
  },
  {
    id: 'handover_to_human',
    label: 'Passage de relais Humain',
    desc: 'Met en pause l’IA et alerte le distributeur',
  },
  {
    id: 'create_lead',
    label: 'Création de Lead / Contact',
    desc: 'Enregistre de nouvelles coordonnées dans le CRM',
  },
];

const AVAILABLE_CHANNELS = [
  { id: 'WHATSAPP', label: 'WhatsApp' },
  { id: 'CHAT', label: 'Live Chat (Widget Web)' },
  { id: 'SMS', label: 'SMS' },
  { id: 'EMAIL', label: 'Email entrant' },
];

interface AgentStudioProps {
  embedded?: boolean;
  preloadedTemplate?: any;
}

export default function AgentStudio({ embedded = false, preloadedTemplate }: AgentStudioProps) {
  const [agents, setAgents] = useState<AgentRecord[]>([]);
  const [folders, setFolders] = useState<FolderRecord[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<AgentRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; message: string } | null>(
    null,
  );

  // Formulaire d'édition standard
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

  // Nouveaux champs CRM avancés Syncrolum V1
  const [creationMode, setCreationMode] = useState<'GUIDED_FORM' | 'PROMPT_BASED'>('GUIDED_FORM');
  const [executionMode, setExecutionMode] = useState<'AUTO_PILOT' | 'SUGGESTIVE' | 'OFF'>(
    'AUTO_PILOT',
  );
  const [isPrimary, setIsPrimary] = useState(false);
  const [channels, setChannels] = useState<string[]>(['WHATSAPP', 'CHAT']);
  const [waitTimeSeconds, setWaitTimeSeconds] = useState(3);
  const [initialMessage, setInitialMessage] = useState('');
  const [collectFields, setCollectFields] = useState<Record<string, boolean>>({
    name: true,
    email: true,
    phone: true,
    address: false,
    city: false,
  });
  const [customGoals, setCustomGoals] = useState<Array<{ goal: string; skipIfFilled?: boolean }>>(
    [],
  );
  const [newGoalInput, setNewGoalInput] = useState('');
  const [fallbackEmail, setFallbackEmail] = useState('');

  // Modale Assistant Guidé (3 étapes)
  const [isGuidedModalOpen, setIsGuidedModalOpen] = useState(false);
  const [guidedStep, setGuidedStep] = useState<1 | 2 | 3>(1);

  const fetchAgentsAndFolders = useCallback(async () => {
    try {
      setLoading(true);
      const [agentsRes, foldersRes] = await Promise.all([
        api<{ ok: boolean; agents: AgentRecord[] }>('/api/syncrolum/ai-agents/agents').catch(() =>
          api<{ ok: boolean; agents: AgentRecord[] }>('/api/syncrolum/ai/agents'),
        ),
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
  }, [selectedAgent]);

  useEffect(() => {
    fetchAgentsAndFolders();
  }, []);

  // Déploiement automatique si preloadedTemplate fourni
  useEffect(() => {
    if (preloadedTemplate) {
      initNewAgent(preloadedTemplate.suggestedRole || 'CLOSER');
      setName(preloadedTemplate.name || 'Agent Déployé');
      if (preloadedTemplate.defaultPrompt) setSystemPrompt(preloadedTemplate.defaultPrompt);
      if (preloadedTemplate.initialMessage) setInitialMessage(preloadedTemplate.initialMessage);
      if (preloadedTemplate.channels) setChannels(preloadedTemplate.channels);
    }
  }, [preloadedTemplate]);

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
    setFolderIds(agent.folderAccess?.map((fa) => fa.folderId) || []);
    setIsActive(agent.isActive);
    setCreationMode((agent.creationMode as any) || 'GUIDED_FORM');
    setExecutionMode(agent.executionMode || 'AUTO_PILOT');
    setIsPrimary(Boolean(agent.isPrimary));
    setChannels(agent.channels || ['WHATSAPP', 'CHAT']);
    setWaitTimeSeconds(agent.waitTimeSeconds ?? 3);
    setInitialMessage(agent.initialMessage || '');
    setCollectFields(
      agent.collectFieldsJson || {
        name: true,
        email: true,
        phone: true,
        address: false,
        city: false,
      },
    );
    setCustomGoals(agent.customGoalsJson || []);
    setFallbackEmail(agent.fallbackNotifyJson?.email || '');
    setFeedback(null);
  };

  const initNewAgent = (templateKey?: string) => {
    const tpl = MLM_AGENT_TEMPLATES.find((t) => t.key === templateKey || t.role === templateKey);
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
      setRole('CLOSER');
      setModelProvider('openrouter');
      setModelId('deepseek/deepseek-chat');
      setSystemPrompt('Tu es un assistant IA professionnel et courtois.');
      setTone('CHALEUREUX');
      setRagThreshold(0.35);
      setAllowedTools(['handover_to_human', 'book_appointment']);
    }
    setFolderIds([]);
    setIsActive(true);
    setExecutionMode('AUTO_PILOT');
    setIsPrimary(false);
    setChannels(['WHATSAPP', 'CHAT']);
    setWaitTimeSeconds(3);
    setInitialMessage('Bonjour ! Comment puis-je vous aider aujourd’hui ?');
    setCollectFields({
      name: true,
      email: true,
      phone: true,
      address: false,
      city: false,
    });
    setCustomGoals([]);
    setFallbackEmail('');
    setFeedback(null);
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const payload = {
      name,
      role,
      modelProvider,
      modelId,
      systemPrompt,
      tone,
      ragThreshold,
      allowedTools,
      isActive,
      creationMode,
      executionMode,
      isPrimary,
      channels,
      waitTimeSeconds,
      initialMessage: initialMessage.slice(0, 300),
      collectFieldsJson: collectFields,
      customGoalsJson: customGoals,
      fallbackNotifyJson: fallbackEmail ? { email: fallbackEmail } : null,
      folderIds,
    };

    try {
      if (selectedAgent) {
        // Mise à jour
        const res = await api<{ ok: boolean; agent: AgentRecord }>(
          `/api/syncrolum/ai-agents/agents/${selectedAgent.id}`,
          {
            method: 'PATCH',
            body: JSON.stringify(payload),
          },
        ).catch(() =>
          api<{ ok: boolean; agent: AgentRecord }>(`/api/syncrolum/ai/agents/${selectedAgent.id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          }),
        );

        if (res.ok) {
          setFeedback({ kind: 'success', message: 'Agent mis à jour avec succès.' });
          await fetchAgentsAndFolders();
          setSelectedAgent(res.agent);
          setIsGuidedModalOpen(false);
        }
      } else {
        // Création
        const res = await api<{ ok: boolean; agent: AgentRecord }>(
          '/api/syncrolum/ai-agents/agents',
          {
            method: 'POST',
            body: JSON.stringify(payload),
          },
        ).catch(() =>
          api<{ ok: boolean; agent: AgentRecord }>('/api/syncrolum/ai/agents', {
            method: 'POST',
            body: JSON.stringify(payload),
          }),
        );

        if (res.ok) {
          setFeedback({ kind: 'success', message: 'Nouvel agent créé avec succès.' });
          await fetchAgentsAndFolders();
          selectAgent(res.agent);
          setIsGuidedModalOpen(false);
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
      await api(`/api/syncrolum/ai-agents/agents/${selectedAgent.id}`, { method: 'DELETE' }).catch(
        () => api(`/api/syncrolum/ai/agents/${selectedAgent.id}`, { method: 'DELETE' }),
      );
      setSelectedAgent(null);
      await fetchAgentsAndFolders();
    } catch {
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

  const toggleChannel = (channelId: string) => {
    setChannels((prev) =>
      prev.includes(channelId) ? prev.filter((c) => c !== channelId) : [...prev, channelId],
    );
  };

  const addCustomGoal = () => {
    if (!newGoalInput.trim()) return;
    setCustomGoals((prev) => [...prev, { goal: newGoalInput.trim(), skipIfFilled: true }]);
    setNewGoalInput('');
  };

  const removeCustomGoal = (idx: number) => {
    setCustomGoals((prev) => prev.filter((_, i) => i !== idx));
  };

  return (
    <div className={`space-y-6 ${embedded ? '' : 'p-6 max-w-7xl mx-auto'}`}>
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Bot className="h-6 w-6 text-teal-600" />
            Studio d&apos;Agents IA — V2 Multi-Agents
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Configurez vos agents conversationnels spécialisés, leur statut principal, canaux et
            règles de collecte.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              initNewAgent();
              setIsGuidedModalOpen(true);
              setGuidedStep(1);
            }}
            className="flex items-center gap-2 px-3 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg shadow-sm transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>+ Nouvel Agent (Assistant Guidé)</span>
          </button>
        </div>
      </div>

      {/* Templates rapides MLM (8 Spécialisations Métier) */}
      <div className="bg-teal-50/50 border border-teal-200/60 rounded-xl p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-teal-900 flex items-center gap-1.5 mb-3">
          <Sparkles className="h-4 w-4 text-teal-600" /> Déployer rapidement depuis un Template MLM
          (8 Spécialisations Métier)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {MLM_AGENT_TEMPLATES.map((tpl) => (
            <button
              key={tpl.key}
              type="button"
              onClick={() => initNewAgent(tpl.key)}
              className="text-left p-3 rounded-lg bg-white border border-teal-100 shadow-xs hover:border-teal-400 hover:shadow-sm transition group flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className="text-sm font-bold text-gray-900 group-hover:text-teal-700">
                  {tpl.name}
                </div>
                <div className="text-xs text-gray-500 mt-1 line-clamp-2">{tpl.description}</div>
              </div>
              <div className="mt-3 flex items-center justify-between text-[10px]">
                <span className="font-semibold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-100">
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
              <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-teal-600" />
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
                        ? 'border-teal-600 bg-teal-50/50 shadow-xs'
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
                        {agent.isPrimary && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-extrabold bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded-full border border-amber-200">
                            <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                            Principal
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-gray-500 mt-1 flex items-center gap-2">
                        <span className="bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded text-[11px] font-mono">
                          {agent.role}
                        </span>
                        <span>•</span>
                        <span className="font-semibold text-[10px] text-teal-700">
                          {agent.executionMode === 'AUTO_PILOT'
                            ? 'Auto-Pilote'
                            : agent.executionMode === 'SUGGESTIVE'
                              ? 'Suggestif'
                              : 'Désactivé'}
                        </span>
                      </div>
                    </div>

                    <span className="text-[11px] font-medium text-gray-500 bg-gray-50 border border-gray-200 px-2 py-0.5 rounded">
                      {agent.folderAccess?.length || 0} dossier(s)
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Colonne formulaire d'édition complet */}
        <div className="lg:col-span-8">
          <form
            onSubmit={handleSave}
            className="bg-white border border-gray-200 rounded-xl p-6 shadow-xs space-y-6"
          >
            {/* Header du formulaire */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-gray-100 gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-gray-900 text-lg">
                    {selectedAgent
                      ? `Modifier l'agent : ${selectedAgent.name}`
                      : 'Créer un nouvel agent'}
                  </h3>
                  {isPrimary && (
                    <span className="text-xs bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                      Agent Principal (Routage Entrant)
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  Définissez l&apos;identité, le modèle de raisonnement, les canaux et les
                  habilitations.
                </p>
              </div>

              {/* Mode d'exécution & Actif */}
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1">
                  {(['AUTO_PILOT', 'SUGGESTIVE', 'OFF'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setExecutionMode(mode)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md transition cursor-pointer ${
                        executionMode === mode
                          ? mode === 'AUTO_PILOT'
                            ? 'bg-teal-600 text-white'
                            : mode === 'SUGGESTIVE'
                              ? 'bg-sky-600 text-white'
                              : 'bg-gray-700 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {mode === 'AUTO_PILOT' && '⚡ Auto'}
                      {mode === 'SUGGESTIVE' && '💡 Suggestif'}
                      {mode === 'OFF' && '⏸ Off'}
                    </button>
                  ))}
                </div>

                <label className="flex items-center gap-1.5 cursor-pointer border-l border-gray-200 pl-3">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-8 h-4.5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-teal-600 relative"></div>
                  <span className="text-xs font-semibold text-gray-700">
                    {isActive ? 'Actif' : 'Pause'}
                  </span>
                </label>
              </div>
            </div>

            {feedback && (
              <div
                className={`p-3 rounded-lg text-sm flex items-center gap-2 ${
                  feedback.kind === 'success'
                    ? 'bg-teal-50 text-teal-800 border border-teal-200'
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}
              >
                {feedback.kind === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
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
                  Nom de l&apos;Agent
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Closer WhatsApp MLM"
                  className="w-full text-sm rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Rôle Spécialisé
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full text-sm rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="CLOSER">CLOSER (Vente &amp; Closing Packs)</option>
                  <option value="COMMERCIAL">COMMERCIAL (Prospection active)</option>
                  <option value="SUPPORT">SUPPORT (SAV &amp; Service Client 24/7)</option>
                  <option value="RECRUITMENT">
                    RECRUITMENT (Recrutement Filleuls &amp; Réseau)
                  </option>
                  <option value="TRAINING">TRAINING (Coach Duplication Plan 48h)</option>
                  <option value="MARKETING">MARKETING (Studio Copywriter MLM)</option>
                  <option value="EXPERT">
                    EXPERT (Expert Produits &amp; Plan de Rémunération)
                  </option>
                  <option value="ASSISTANT">ASSISTANT (Assistant Personnel CRM)</option>
                </select>
              </div>
            </div>

            {/* Agent Principal & Canaux */}
            <div className="rounded-xl border border-gray-200 bg-gray-50/50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <label className="flex items-center gap-2 cursor-pointer font-bold text-xs text-gray-900">
                    <input
                      type="checkbox"
                      checked={isPrimary}
                      onChange={(e) => setIsPrimary(e.target.checked)}
                      className="rounded text-teal-600 focus:ring-teal-500 w-4 h-4"
                    />
                    <span>Définir comme Agent Principal (Primary)</span>
                  </label>
                  <p className="text-[11px] text-gray-500 ml-6">
                    L&apos;agent principal traite automatiquement les messages entrants non
                    assignés.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-gray-400" />
                  <span className="text-xs text-gray-600 font-medium">Délai réponse :</span>
                  <select
                    value={waitTimeSeconds}
                    onChange={(e) => setWaitTimeSeconds(Number(e.target.value))}
                    className="text-xs rounded border border-gray-300 bg-white px-2 py-1 text-gray-800"
                  >
                    <option value={0}>Immédiat (0s)</option>
                    <option value={3}>3 secondes</option>
                    <option value={5}>5 secondes</option>
                    <option value={10}>10 secondes</option>
                  </select>
                </div>
              </div>

              {/* Canaux de communication */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Canaux de communication activés
                </label>
                <div className="flex flex-wrap gap-2">
                  {AVAILABLE_CHANNELS.map((ch) => {
                    const active = channels.includes(ch.id);
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => toggleChannel(ch.id)}
                        className={`px-3 py-1 text-xs font-semibold rounded-lg border transition cursor-pointer flex items-center gap-1.5 ${
                          active
                            ? 'bg-teal-600 text-white border-teal-600'
                            : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                        {ch.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Message d'accueil */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-gray-700">
                    Message d&apos;accueil initial (max 300 car.)
                  </label>
                  <span className="text-[11px] font-mono text-gray-400">
                    {initialMessage.length} / 300
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={300}
                  value={initialMessage}
                  onChange={(e) => setInitialMessage(e.target.value)}
                  placeholder="Bonjour ! Comment puis-je vous aider aujourd'hui ?"
                  className="w-full text-xs rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-1 focus:ring-teal-500"
                />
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
                  className="w-full text-sm rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="openrouter">OpenRouter (DeepSeek, Claude, Llama...)</option>
                  <option value="google">Google GenAI (Gemini 1.5/2.0 Flash)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Modèle LLM</label>
                <input
                  type="text"
                  required
                  value={modelId}
                  onChange={(e) => setModelId(e.target.value)}
                  placeholder="deepseek/deepseek-chat, gemini-1.5-flash..."
                  className="w-full text-sm font-mono rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-teal-500"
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
                  className="w-full text-sm rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="CHALEUREUX">Chaleureux &amp; Encourageant</option>
                  <option value="PRO">Professionnel &amp; Formel</option>
                  <option value="DIRECT">Direct &amp; Orienté Action</option>
                  <option value="PEDAGOGUE">Pédagogue &amp; Structuré (Coach)</option>
                  <option value="CREATIF">Créatif &amp; Persuasif (Copywriter)</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-semibold text-gray-700">
                    Seuil de pertinence RAG
                  </label>
                  <span className="text-xs font-mono font-bold text-teal-700">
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
                  className="w-full accent-teal-600 cursor-pointer"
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
                className="w-full text-sm rounded-lg border border-gray-300 p-3 outline-none focus:ring-2 focus:ring-teal-500 leading-relaxed font-sans"
              />
            </div>

            {/* Collecte de champs contact & Objectifs Syncrolum V1 */}
            <div className="border border-gray-200 rounded-xl p-4 bg-gray-50/40 space-y-4">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-700 flex items-center gap-1.5 mb-2">
                  <MessageSquare className="w-4 h-4 text-teal-600" />
                  Collecte Automatique de Champs Contact
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {[
                    { id: 'name', label: 'Nom Complet' },
                    { id: 'email', label: 'Email' },
                    { id: 'phone', label: 'Téléphone' },
                    { id: 'city', label: 'Ville' },
                    { id: 'address', label: 'Adresse' },
                  ].map((f) => (
                    <label
                      key={f.id}
                      className="flex items-center gap-2 p-2 bg-white rounded-lg border border-gray-200 text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(collectFields[f.id])}
                        onChange={(e) =>
                          setCollectFields((prev) => ({ ...prev, [f.id]: e.target.checked }))
                        }
                        className="rounded text-teal-600 focus:ring-teal-500"
                      />
                      <span className="font-medium text-gray-800">{f.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Objectifs personnalisés */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Objectifs de conversation personnalisés
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newGoalInput}
                    onChange={(e) => setNewGoalInput(e.target.value)}
                    placeholder="Ex: Demander son budget d'investissement initial"
                    className="flex-1 text-xs rounded-lg border border-gray-300 px-3 py-1.5 outline-none focus:ring-1 focus:ring-teal-500"
                  />
                  <button
                    type="button"
                    onClick={addCustomGoal}
                    className="px-3 py-1.5 bg-teal-600 text-white text-xs font-semibold rounded-lg hover:bg-teal-700 cursor-pointer"
                  >
                    Ajouter
                  </button>
                </div>

                {customGoals.length > 0 && (
                  <div className="mt-2 space-y-1.5">
                    {customGoals.map((cg, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2 rounded-lg bg-white border border-gray-200 text-xs"
                      >
                        <span className="text-gray-800">• {cg.goal}</span>
                        <div className="flex items-center gap-3">
                          <span className="text-[10px] text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded">
                            Passer si déjà renseigné
                          </span>
                          <button
                            type="button"
                            onClick={() => removeCustomGoal(idx)}
                            className="text-gray-400 hover:text-rose-600 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Escalade Fallback */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1 flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-amber-600" />
                  Email de notification en cas de question inconnue
                </label>
                <input
                  type="email"
                  value={fallbackEmail}
                  onChange={(e) => setFallbackEmail(e.target.value)}
                  placeholder="contact@votre-domaine.com"
                  className="w-full text-xs rounded-lg border border-gray-300 px-3 py-1.5 outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>
            </div>

            {/* Cloisonnement Documentaire (Dossiers RAG autorisés) */}
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <FolderOpen className="h-4 w-4 text-teal-600" />
                <label className="text-xs font-bold uppercase tracking-wider text-gray-700">
                  Dossiers Documentaires Autorisés (Cloisonnement RAG)
                </label>
              </div>
              <p className="text-xs text-gray-500 mb-3">
                Cochez les dossiers que cet agent est autorisé à consulter. S&apos;il n&apos;en
                coche aucun, il n&apos;aura accès à aucune source privée.
              </p>

              {folders.length === 0 ? (
                <div className="text-xs text-gray-400 bg-gray-50 p-3 rounded-lg border border-gray-100">
                  Aucun dossier créé dans la Base de Connaissances. Créez-en un dans le premier
                  onglet.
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
                            ? 'bg-teal-50/60 border-teal-300 text-teal-900 font-semibold'
                            : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleFolder(f.id)}
                          className="rounded text-teal-600 focus:ring-teal-500"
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

            {/* Actions formulaire */}
            <div className="flex items-center justify-between pt-4 border-t border-gray-100">
              {selectedAgent ? (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={saving}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" /> Supprimer cet agent
                </button>
              ) : (
                <div />
              )}

              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg shadow-sm transition disabled:opacity-50 cursor-pointer"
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

      {/* MODALE ASSISTANT GUIDÉ (3 ÉTAPES) */}
      {isGuidedModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full border border-gray-200 shadow-2xl overflow-hidden">
            {/* Header modal */}
            <div className="flex items-center justify-between p-6 border-b border-gray-100 bg-gray-50/50">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-teal-600" />
                <h3 className="font-bold text-lg text-gray-900">
                  Assistant de Création d&apos;Agent (Étape {guidedStep}/3)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsGuidedModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Stepper bar */}
            <div className="grid grid-cols-3 border-b border-gray-100 text-xs font-semibold text-center">
              <div
                className={`py-3 border-b-2 ${
                  guidedStep === 1
                    ? 'border-teal-600 text-teal-700 bg-teal-50/30'
                    : 'border-transparent text-gray-500'
                }`}
              >
                1. Identité &amp; Rôle
              </div>
              <div
                className={`py-3 border-b-2 ${
                  guidedStep === 2
                    ? 'border-teal-600 text-teal-700 bg-teal-50/30'
                    : 'border-transparent text-gray-500'
                }`}
              >
                2. Canaux &amp; Accueil
              </div>
              <div
                className={`py-3 border-b-2 ${
                  guidedStep === 3
                    ? 'border-teal-600 text-teal-700 bg-teal-50/30'
                    : 'border-transparent text-gray-500'
                }`}
              >
                3. Objectifs &amp; Collecte
              </div>
            </div>

            {/* Corps selon étape */}
            <div className="p-6 space-y-4">
              {guidedStep === 1 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Nom de l&apos;agent
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex: Conseiller Bien-être & Closing"
                      className="w-full text-sm rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Spécialisation Métier
                    </label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="w-full text-sm rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-teal-500"
                    >
                      <option value="CLOSER">CLOSER (Vente &amp; Closing)</option>
                      <option value="COMMERCIAL">COMMERCIAL (Prospection)</option>
                      <option value="SUPPORT">SUPPORT (SAV 24/7)</option>
                      <option value="RECRUITMENT">RECRUITMENT (Recrutement Réseau)</option>
                      <option value="TRAINING">TRAINING (Duplication &amp; Coaching)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Tonalité
                    </label>
                    <select
                      value={tone}
                      onChange={(e) => setTone(e.target.value)}
                      className="w-full text-sm rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-teal-500"
                    >
                      <option value="CHALEUREUX">Chaleureux &amp; Empathique</option>
                      <option value="PRO">Professionnel &amp; Carré</option>
                      <option value="DIRECT">Direct &amp; Dynamique</option>
                    </select>
                  </div>
                </div>
              )}

              {guidedStep === 2 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-teal-50/50 border border-teal-100">
                    <label className="flex items-center gap-2 cursor-pointer font-bold text-xs text-gray-900">
                      <input
                        type="checkbox"
                        checked={isPrimary}
                        onChange={(e) => setIsPrimary(e.target.checked)}
                        className="rounded text-teal-600 focus:ring-teal-500"
                      />
                      <span>Définir comme Agent Principal pour les canaux ci-dessous</span>
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Canaux activés
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {AVAILABLE_CHANNELS.map((ch) => {
                        const active = channels.includes(ch.id);
                        return (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => toggleChannel(ch.id)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition cursor-pointer flex items-center gap-1.5 ${
                              active
                                ? 'bg-teal-600 text-white border-teal-600'
                                : 'bg-white text-gray-600 border-gray-300'
                            }`}
                          >
                            {active && <Check className="w-3.5 h-3.5" />}
                            {ch.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-gray-700">
                        Message d&apos;accueil automatique (max 300 car.)
                      </label>
                      <span className="text-[11px] font-mono text-gray-400">
                        {initialMessage.length} / 300
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      maxLength={300}
                      value={initialMessage}
                      onChange={(e) => setInitialMessage(e.target.value)}
                      placeholder="Ex: Bonjour ! Je suis votre conseiller digital. Comment puis-je vous accompagner ?"
                      className="w-full text-xs rounded-lg border border-gray-300 p-2.5 outline-none focus:ring-1 focus:ring-teal-500"
                    />
                  </div>
                </div>
              )}

              {guidedStep === 3 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Champs du prospect à collecter
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'name', label: 'Nom Complet' },
                        { id: 'email', label: 'Email' },
                        { id: 'phone', label: 'Téléphone WhatsApp' },
                        { id: 'city', label: 'Ville de résidence' },
                      ].map((f) => (
                        <label
                          key={f.id}
                          className="flex items-center gap-2 p-2 bg-white rounded-lg border border-gray-200 text-xs cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(collectFields[f.id])}
                            onChange={(e) =>
                              setCollectFields((prev) => ({ ...prev, [f.id]: e.target.checked }))
                            }
                            className="rounded text-teal-600 focus:ring-teal-500"
                          />
                          <span className="font-medium text-gray-800">{f.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Email de fallback en cas de question sans réponse
                    </label>
                    <input
                      type="email"
                      value={fallbackEmail}
                      onChange={(e) => setFallbackEmail(e.target.value)}
                      placeholder="support@votre-activite.com"
                      className="w-full text-xs rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-1 focus:ring-teal-500"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Footer stepper */}
            <div className="flex items-center justify-between p-6 border-t border-gray-100 bg-gray-50/50">
              {guidedStep > 1 ? (
                <button
                  type="button"
                  onClick={() => setGuidedStep((s) => (s - 1) as 1 | 2 | 3)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-700 hover:text-gray-900 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Précédent
                </button>
              ) : (
                <div />
              )}

              {guidedStep < 3 ? (
                <button
                  type="button"
                  onClick={() => setGuidedStep((s) => (s + 1) as 1 | 2 | 3)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 text-white text-xs font-bold rounded-lg hover:bg-teal-700 transition cursor-pointer"
                >
                  Suivant
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave()}
                  className="inline-flex items-center gap-1.5 px-5 py-2 bg-teal-600 text-white text-xs font-bold rounded-lg hover:bg-teal-700 transition disabled:opacity-50 cursor-pointer shadow"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  Finaliser et Activer l&apos;Agent
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
