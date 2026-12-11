'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  RotateCcw,
  Bot,
  User,
  Zap,
  Activity,
  DollarSign,
  Clock,
  Layers,
  Sparkles,
  Search,
  Wrench,
  AlertTriangle,
  Loader2,
  FileText,
  ShieldCheck,
  ThumbsUp,
  ThumbsDown,
  Star,
} from 'lucide-react';
import { api } from '@/lib/api';

interface AgentItem {
  id: string;
  name: string;
  role: string;
  modelId: string;
  modelProvider: string;
  isActive: boolean;
  isPrimary?: boolean;
  executionMode?: 'AUTO_PILOT' | 'SUGGESTIVE' | 'OFF';
}

interface AnalyticsStats {
  period: string;
  totalCalls: number;
  totalCostXof: number;
  totalTokens: number;
  avgLatencyMs: number;
  activeAgents: number;
  totalAgents: number;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  feedback?: 'helpful' | 'unhelpful';
  xray?: {
    modelId: string;
    provider: string;
    tokens: number;
    billedCents: number;
    latencyMs: number;
    fallbackTriggered: boolean;
    sources: {
      id: string;
      documentTitle: string;
      content: string;
      score: number;
    }[];
    simulatedTools: {
      toolName?: string;
      name?: string;
      arguments?: unknown;
    }[];
  };
}

const SAMPLE_PROMPTS = [
  'Quel est le tarif du pack de démarrage et que contient-il ?',
  'Comment fonctionne le plan de rémunération pour les nouveaux filleuls ?',
  'Je souhaite prendre rendez-vous pour un échange de découverte.',
  'Bonjour, je voudrais parler à un conseiller humain.',
];

export default function AgentPlayground({ embedded = false }: { embedded?: boolean }) {
  const [agents, setAgents] = useState<AgentItem[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState<string>('');
  const [analytics, setAnalytics] = useState<AnalyticsStats | null>(null);
  const [loadingAgents, setLoadingAgents] = useState(true);

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [activeXrayMessage, setActiveXrayMessage] = useState<ChatMessage | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function init() {
      try {
        setLoadingAgents(true);
        const [agentsRes, analyticsRes] = await Promise.all([
          api<{ ok: boolean; agents: AgentItem[] }>('/api/syncrolum/ai-agents/agents').catch(() =>
            api<{ ok: boolean; agents: AgentItem[] }>('/api/syncrolum/ai/agents'),
          ),
          api<{ ok: boolean; stats: AnalyticsStats }>('/api/syncrolum/ai/analytics'),
        ]);

        if (agentsRes.ok && agentsRes.agents.length > 0) {
          setAgents(agentsRes.agents);
          const firstActive = agentsRes.agents.find((a) => a.isActive) || agentsRes.agents[0];
          if (firstActive) {
            setSelectedAgentId(firstActive.id);
          }
        }

        if (analyticsRes.ok) {
          setAnalytics(analyticsRes.stats);
        }
      } catch (err) {
        console.error('Erreur chargement données playground', err);
      } finally {
        setLoadingAgents(false);
      }
    }
    init();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || !selectedAgentId || sending) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const res = await api<{
        ok: boolean;
        reply: string;
        sources: { id: string; documentTitle: string; content: string; score: number }[];
        simulatedTools: { toolName?: string; name?: string; arguments?: unknown }[];
        usage: {
          modelId: string;
          provider: string;
          tokens: number;
          billedCents: number;
          latencyMs: number;
          fallbackTriggered: boolean;
        };
      }>('/api/syncrolum/ai/playground', {
        method: 'POST',
        body: JSON.stringify({
          agentId: selectedAgentId,
          message: text,
        }),
      });

      if (res.ok) {
        const assistantMsg: ChatMessage = {
          id: `bot-${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          xray: {
            modelId: res.usage.modelId,
            provider: res.usage.provider,
            tokens: res.usage.tokens,
            billedCents: res.usage.billedCents,
            latencyMs: res.usage.latencyMs,
            fallbackTriggered: res.usage.fallbackTriggered,
            sources: res.sources,
            simulatedTools: res.simulatedTools,
          },
        };

        setMessages((prev) => [...prev, assistantMsg]);
        setActiveXrayMessage(assistantMsg);
      }
    } catch (err) {
      console.error('Erreur test playground', err);
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content:
          "⚠️ Erreur lors de l'exécution de la simulation. Vérifiez la configuration de l'agent ou les clés API.",
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setSending(false);
    }
  };

  const handleFeedback = (messageId: string, feedback: 'helpful' | 'unhelpful') => {
    setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, feedback } : m)));
  };

  const clearChat = () => {
    setMessages([]);
    setActiveXrayMessage(null);
  };

  const selectedAgent = agents.find((a) => a.id === selectedAgentId);

  return (
    <div className={`space-y-6 ${embedded ? '' : 'p-6 max-w-7xl mx-auto'}`}>
      {/* 4 Cartes KPI d'Analytics & Supervision */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Coût IA (30 j)</span>
            <DollarSign className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-gray-900">
            {analytics ? `${analytics.totalCostXof.toLocaleString()} XOF` : '0 XOF'}
          </div>
          <div className="text-[11px] text-gray-400 mt-1">Rebilling atomique sécurisé</div>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Requêtes Exécutées
            </span>
            <Activity className="h-4 w-4 text-teal-600" />
          </div>
          <div className="text-2xl font-bold text-gray-900">
            {analytics ? analytics.totalCalls.toLocaleString() : '0'}
          </div>
          <div className="text-[11px] text-gray-400 mt-1">
            {analytics ? `${analytics.totalTokens.toLocaleString()} tokens traités` : '0 tokens'}
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Latence Moyenne</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-gray-900">
            {analytics ? `${analytics.avgLatencyMs} ms` : '0 ms'}
          </div>
          <div className="text-[11px] text-gray-400 mt-1">Embeddings + Inférence</div>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Agents Actifs</span>
            <Bot className="h-4 w-4 text-teal-700" />
          </div>
          <div className="text-2xl font-bold text-gray-900">
            {analytics
              ? `${analytics.activeAgents} / ${analytics.totalAgents}`
              : `${agents.length}`}
          </div>
          <div className="text-[11px] text-gray-400 mt-1">Opérationnels en production</div>
        </div>
      </div>

      {/* Barre de contrôle du Playground */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-gray-200 rounded-xl p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-teal-600" />
            <span className="text-sm font-bold text-gray-800">Agent à simuler :</span>
          </div>

          {loadingAgents ? (
            <div className="text-xs text-gray-400 flex items-center gap-1">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-600" /> Chargement...
            </div>
          ) : (
            <select
              value={selectedAgentId}
              onChange={(e) => setSelectedAgentId(e.target.value)}
              className="text-sm font-semibold rounded-lg border border-gray-300 px-3 py-1.5 bg-gray-50 text-gray-900 outline-none focus:ring-2 focus:ring-teal-500"
            >
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.role} • {a.modelId})
                </option>
              ))}
            </select>
          )}

          {selectedAgent && (
            <div className="flex items-center gap-1.5">
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                  selectedAgent.isActive
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-gray-100 text-gray-600 border border-gray-200'
                }`}
              >
                {selectedAgent.isActive ? 'En Ligne' : 'En Pause'}
              </span>

              {selectedAgent.isPrimary && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 px-1.5 py-0.5 rounded">
                  <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                  Principal
                </span>
              )}

              {selectedAgent.executionMode && (
                <span className="text-[10px] font-semibold text-teal-700 bg-teal-50 border border-teal-200 px-1.5 py-0.5 rounded">
                  {selectedAgent.executionMode === 'AUTO_PILOT'
                    ? '⚡ Auto-Pilote'
                    : selectedAgent.executionMode === 'SUGGESTIVE'
                      ? '💡 Suggestif'
                      : 'Off'}
                </span>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={clearChat}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Réinitialiser le test
        </button>
      </div>

      {/* Workbench Double Colonne : Chat à gauche, Inspecteur X-Ray à droite */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Colonne de gauche : Chat de simulation */}
        <div className="lg:col-span-7 bg-white border border-gray-200 rounded-xl shadow-xs flex flex-col h-[600px]">
          {/* Entête du chat */}
          <div className="p-3.5 border-b border-gray-100 flex items-center justify-between text-xs text-gray-500">
            <span className="flex items-center gap-1.5 font-semibold text-gray-700">
              <Sparkles className="h-3.5 w-3.5 text-teal-600" />
              Bac à sable de test (Dry Run — aucun SMS/WhatsApp réel envoyé)
            </span>
            <span className="bg-teal-50 text-teal-700 px-2 py-0.5 rounded text-[10px] font-mono border border-teal-100">
              dryRun: true
            </span>
          </div>

          {/* Corps des messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-gray-400">
                <Bot className="h-10 w-10 text-gray-300 mb-2" />
                <p className="text-sm font-semibold text-gray-700">Laboratoire prêt</p>
                <p className="text-xs text-gray-500 max-w-sm mt-1">
                  Posez une question ou cliquez sur une suggestion pour tester en direct le
                  raisonnement, le RAG et les actions de l&apos;agent.
                </p>

                {/* Suggestions de questions rapides */}
                <div className="mt-6 flex flex-col gap-2 w-full max-w-md">
                  {SAMPLE_PROMPTS.map((prompt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSend(prompt)}
                      className="text-left text-xs bg-gray-50 hover:bg-teal-50/60 hover:text-teal-800 border border-gray-200 p-2.5 rounded-lg transition cursor-pointer"
                    >
                      💡 {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => {
                const isUser = m.role === 'user';
                return (
                  <div
                    key={m.id}
                    onClick={() => m.xray && setActiveXrayMessage(m)}
                    className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'} ${
                      m.xray ? 'cursor-pointer group' : ''
                    }`}
                  >
                    {!isUser && (
                      <div className="h-8 w-8 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
                        <Bot className="h-4 w-4" />
                      </div>
                    )}

                    <div
                      className={`max-w-[80%] rounded-2xl p-3.5 text-sm shadow-xs ${
                        isUser
                          ? 'bg-teal-600 text-white rounded-br-none'
                          : 'bg-gray-50 border border-gray-200 text-gray-900 rounded-bl-none group-hover:border-teal-300'
                      }`}
                    >
                      <div className="whitespace-pre-wrap leading-relaxed">{m.content}</div>

                      <div
                        className={`text-[10px] mt-2 flex items-center justify-between gap-2 ${
                          isUser ? 'text-teal-100' : 'text-gray-400'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span>{m.createdAt}</span>
                          {m.xray && (
                            <span className="bg-teal-100 text-teal-800 px-1.5 py-0.5 rounded font-mono text-[9px] group-hover:bg-teal-200">
                              Inspecter X-Ray 🔍
                            </span>
                          )}
                        </div>

                        {/* Feedback qualité pour les réponses du bot */}
                        {!isUser && (
                          <div className="flex items-center gap-1.5 ml-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleFeedback(m.id, 'helpful');
                              }}
                              className={`p-1 rounded hover:bg-gray-200 transition cursor-pointer ${
                                m.feedback === 'helpful'
                                  ? 'text-emerald-600 bg-emerald-50'
                                  : 'text-gray-400'
                              }`}
                              title="Réponse utile"
                            >
                              <ThumbsUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleFeedback(m.id, 'unhelpful');
                              }}
                              className={`p-1 rounded hover:bg-gray-200 transition cursor-pointer ${
                                m.feedback === 'unhelpful'
                                  ? 'text-rose-600 bg-rose-50'
                                  : 'text-gray-400'
                              }`}
                              title="Réponse pas utile"
                            >
                              <ThumbsDown className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {isUser && (
                      <div className="h-8 w-8 rounded-full bg-gray-200 text-gray-700 flex items-center justify-center shrink-0">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {sending && (
              <div className="flex gap-3 items-center text-xs text-gray-400">
                <div className="h-8 w-8 rounded-full bg-teal-50 text-teal-600 flex items-center justify-center">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
                <span>L&apos;agent consulte la base de connaissances et formule sa réponse...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Formulaire de saisie */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 border-t border-gray-100 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Écrivez un message de simulation..."
              disabled={sending || !selectedAgentId}
              className="flex-1 text-sm rounded-lg border border-gray-300 px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-teal-500 disabled:bg-gray-100"
            />
            <button
              type="submit"
              disabled={sending || !input.trim() || !selectedAgentId}
              className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-semibold text-sm transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </form>
        </div>

        {/* Colonne de droite : Inspecteur X-Ray */}
        <div className="lg:col-span-5 bg-white border border-gray-200 rounded-xl shadow-xs flex flex-col h-[600px] overflow-hidden">
          <div className="p-3.5 border-b border-gray-100 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
              <Search className="h-4 w-4 text-teal-600" />
              Inspecteur X-Ray (Diagnostic en direct)
            </span>
            {activeXrayMessage && (
              <span className="text-[10px] text-gray-400">
                Message de {activeXrayMessage.createdAt}
              </span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-5">
            {!activeXrayMessage?.xray ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-gray-400">
                <Search className="h-8 w-8 text-gray-300 mb-2" />
                <p className="text-xs font-semibold text-gray-700">Aucun diagnostic sélectionné</p>
                <p className="text-[11px] text-gray-500 max-w-xs mt-1">
                  Envoyez un message dans le chat pour voir les sources RAG exactes consultées, les
                  outils CRM déclenchés et la télémétrie de coût.
                </p>
              </div>
            ) : (
              <>
                {/* 1. Métriques d'inférence */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                    Télémétrie d&apos;Exécution
                  </h4>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-gray-50 p-2 rounded-lg border border-gray-100">
                      <span className="text-gray-400 block text-[10px]">Modèle Sollicité</span>
                      <span className="font-mono font-semibold text-gray-800 truncate block">
                        {activeXrayMessage.xray.modelId}
                      </span>
                    </div>

                    <div className="bg-gray-50 p-2 rounded-lg border border-gray-100">
                      <span className="text-gray-400 block text-[10px]">Fournisseur</span>
                      <span className="font-semibold text-gray-800 uppercase text-[11px]">
                        {activeXrayMessage.xray.provider}
                      </span>
                    </div>

                    <div className="bg-gray-50 p-2 rounded-lg border border-gray-100">
                      <span className="text-gray-400 block text-[10px]">Temps de Réponse</span>
                      <span className="font-mono font-semibold text-emerald-700">
                        {activeXrayMessage.xray.latencyMs} ms
                      </span>
                    </div>

                    <div className="bg-gray-50 p-2 rounded-lg border border-gray-100">
                      <span className="text-gray-400 block text-[10px]">Tokens / Coût</span>
                      <span className="font-mono font-semibold text-gray-800">
                        {activeXrayMessage.xray.tokens} tok • {activeXrayMessage.xray.billedCents}{' '}
                        cts
                      </span>
                    </div>
                  </div>

                  {activeXrayMessage.xray.fallbackTriggered && (
                    <div className="mt-2 p-2 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-xs flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                      <span>Routage de secours activé (Fallback automatique).</span>
                    </div>
                  )}
                </div>

                {/* 2. Citations et Sources RAG */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2 flex items-center justify-between">
                    <span>Sources RAG Retrouvées ({activeXrayMessage.xray.sources.length})</span>
                    <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
                  </h4>

                  {activeXrayMessage.xray.sources.length === 0 ? (
                    <div className="text-xs text-gray-400 bg-gray-50 p-3 rounded-lg border border-gray-100 italic">
                      Aucune source n&apos;a atteint le seuil de pertinence pour cette requête.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {activeXrayMessage.xray.sources.map((s, idx) => (
                        <div
                          key={s.id || idx}
                          className="bg-teal-50/50 border border-teal-200/70 rounded-lg p-2.5 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-teal-950 flex items-center gap-1">
                              <FileText className="h-3.5 w-3.5 text-teal-600" />
                              {s.documentTitle}
                            </span>
                            <span className="text-[10px] font-mono bg-teal-100 text-teal-800 px-1.5 py-0.5 rounded font-bold">
                              {(s.score * 100).toFixed(0)}% Match
                            </span>
                          </div>
                          <div className="text-gray-600 text-[11px] line-clamp-3 italic bg-white/70 p-1.5 rounded">
                            &quot;{s.content}&quot;
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3. Actions & Outils CRM Simulés */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2 flex items-center gap-1">
                    <Wrench className="h-3.5 w-3.5 text-emerald-600" />
                    Outils &amp; Actions CRM Simulés ({activeXrayMessage.xray.simulatedTools.length}
                    )
                  </h4>

                  {activeXrayMessage.xray.simulatedTools.length === 0 ? (
                    <div className="text-xs text-gray-400 bg-gray-50 p-3 rounded-lg border border-gray-100 italic">
                      Aucun appel d&apos;outil CRM déclenché pour ce message.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {activeXrayMessage.xray.simulatedTools.map((tool, idx) => {
                        const toolName = tool.toolName || tool.name || 'action';
                        return (
                          <div
                            key={idx}
                            className="bg-emerald-50/40 border border-emerald-200 rounded-lg p-2.5 text-xs"
                          >
                            <span className="font-mono font-bold text-emerald-800 block">
                              ⚙️ {toolName}()
                            </span>
                            {tool.arguments ? (
                              <pre className="mt-1 text-[10px] font-mono bg-white p-1.5 rounded border border-emerald-100 text-gray-700 overflow-x-auto">
                                {JSON.stringify(tool.arguments, null, 2)}
                              </pre>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
