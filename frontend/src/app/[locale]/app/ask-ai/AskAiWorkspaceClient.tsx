'use client';

import React, { useState, useEffect, useRef } from 'react';
import { api } from '@/lib/api';
import {
  Sparkles,
  Plus,
  Send,
  Mic,
  MicOff,
  Copy,
  Check,
  Share2,
  Users,
  CreditCard,
  MessageSquare,
  Loader2,
  Clock,
  ArrowRight,
  Trash2,
  Bot,
  AlertCircle,
} from 'lucide-react';

interface PaymentActionData {
  orderId: string;
  paymentUrl: string;
  amountXof: number;
  formattedAmount: string;
  recipientName?: string;
  recipientPhone?: string;
  whatsappShareUrl: string;
  whatsappText: string;
}

interface ColdLeadsActionData {
  id: string;
  name: string;
  phone: string;
  daysInactive: number;
}

interface ActionData {
  type: 'PAYMENT_LINK' | 'COLD_LEADS' | 'GENERAL_ASSISTANCE' | 'CONFIRMATION_REQUIRED';
  paymentLink?: PaymentActionData;
  coldLeads?: ColdLeadsActionData[];
  suggestedFollowUp?: string;
  toolName?: string;
  summary?: string;
  pendingArgs?: Record<string, unknown>;
  confirmLabel?: string;
  cancelLabel?: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  actionData?: ActionData | null | undefined;
  createdAt: string;
}

interface ConversationItem {
  id: string;
  title: string;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
}

interface SpeechRecognitionEvent {
  results: Array<Array<{ transcript: string }>>;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: () => void;
  onresult: (event: SpeechRecognitionEvent) => void;
  onerror: () => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
}

export function AskAiWorkspaceClient({
  initialConversations,
  orgSlug: _orgSlug,
}: {
  initialConversations: ConversationItem[];
  orgSlug: string;
}) {
  const [conversations, setConversations] = useState<ConversationItem[]>(initialConversations);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    initialConversations[0]?.id || null,
  );
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Load conversation messages when activeConversationId changes
  useEffect(() => {
    if (!activeConversationId) {
      setMessages([]);
      return;
    }

    const loadConversation = async () => {
      try {
        const res = await api<{
          ok: boolean;
          messages: Message[];
        }>(`/api/syncrolum/ask-ai/conversations/${activeConversationId}`);
        setMessages(res.messages || []);
      } catch (err) {
        console.error('Failed to load conversation messages:', err);
      }
    };

    loadConversation();
  }, [activeConversationId]);

  const toggleSpeechRecognition = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: new () => BrowserSpeechRecognition })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => BrowserSpeechRecognition })
        .webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert('La reconnaissance vocale n’est pas supportée sur ce navigateur.');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'fr-FR';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => setIsRecording(true);
      recognition.onresult = (event: SpeechRecognitionEvent) => {
        const transcript = event.results[0]?.[0]?.transcript;
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      recognition.onerror = () => setIsRecording(false);
      recognition.onend = () => setIsRecording(false);

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsRecording(false);
    }
  };

  const startNewChat = () => {
    setActiveConversationId(null);
    setMessages([]);
    setInput('');
  };

  const deleteConversation = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Supprimer cette discussion ?')) return;
    try {
      await api(`/api/syncrolum/ask-ai/conversations/${id}`, { method: 'DELETE' });
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConversationId === id) {
        startNewChat();
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur de suppression');
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const sendMessage = async (promptText?: string) => {
    const textToSend = promptText || input;
    if (!textToSend.trim() || isLoading) return;

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: textToSend.trim(),
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const res = await api<{
        ok: boolean;
        conversationId: string;
        assistantMessage: Message;
      }>('/api/syncrolum/ask-ai/chat', {
        method: 'POST',
        body: {
          prompt: userMsg.content,
          conversationId: activeConversationId || undefined,
        },
      });

      if (!activeConversationId && res.conversationId) {
        setActiveConversationId(res.conversationId);
        // Refresh conversation list
        setConversations((prev) => [
          {
            id: res.conversationId,
            title: userMsg.content.slice(0, 35) + (userMsg.content.length > 35 ? '...' : ''),
            messageCount: 2,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          ...prev,
        ]);
      }

      setMessages((prev) => [...prev, res.assistantMessage]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: `Désolé, une erreur est survenue : ${err instanceof Error ? err.message : 'Erreur inconnue'}. Réessayez.`,
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmAction = async (toolName: string, pendingArgs: Record<string, unknown>) => {
    setIsLoading(true);
    try {
      const res = await api<{
        ok: boolean;
        conversationId: string;
        replyText: string;
        actionData?: ActionData;
        assistantMessage?: Message;
      }>('/api/syncrolum/ask-ai/chat', {
        method: 'POST',
        body: {
          conversationId: activeConversationId || undefined,
          confirmAction: {
            toolName,
            args: pendingArgs,
          },
        },
      });

      if (res.conversationId && !activeConversationId) {
        setActiveConversationId(res.conversationId);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `confirm-user-${Date.now()}`,
          role: 'user',
          content: 'Approuver l’action',
          createdAt: new Date().toISOString(),
        },
        res.assistantMessage || {
          id: `confirm-asst-${Date.now()}`,
          role: 'assistant',
          content: res.replyText,
          actionData: res.actionData || null,
          createdAt: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur lors de la confirmation');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelAction = () => {
    setMessages((prev) => [
      ...prev,
      {
        id: `cancel-user-${Date.now()}`,
        role: 'user',
        content: 'Annuler',
        createdAt: new Date().toISOString(),
      },
      {
        id: `cancel-asst-${Date.now()}`,
        role: 'assistant',
        content: '❌ Action annulée par l’utilisateur. Aucune modification n’a été effectuée.',
        createdAt: new Date().toISOString(),
      },
    ]);
  };

  return (
    <div className="flex h-[calc(100vh-5rem)] bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
      {/* Sidebar: Historique */}
      <aside className="w-80 border-r border-slate-200 bg-slate-50/60 flex flex-col">
        <div className="p-4 border-b border-slate-200/80 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <h2 className="font-black text-sm text-slate-900">Ask AI Copilote</h2>
          </div>

          <button
            onClick={startNewChat}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-white text-slate-600 hover:text-blue-600 transition-all cursor-pointer"
            title="Nouvelle discussion"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Conversation list */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {conversations.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400">
              Aucune discussion enregistrée
            </div>
          ) : (
            conversations.map((c) => (
              <div
                key={c.id}
                onClick={() => setActiveConversationId(c.id)}
                className={`flex items-center justify-between p-3 rounded-xl text-xs font-semibold cursor-pointer transition-all group ${
                  activeConversationId === c.id
                    ? 'bg-white text-blue-600 shadow-xs border border-slate-200/80'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <Bot className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-blue-600" />
                  <span className="truncate">{c.title}</span>
                </div>

                <button
                  onClick={(e) => deleteConversation(c.id, e)}
                  className="p-1 text-slate-400 hover:text-rose-600 opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Supprimer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col bg-white">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.length === 0 ? (
            <div className="max-w-xl mx-auto py-12 text-center space-y-6">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto border border-blue-100 shadow-sm">
                <Sparkles className="w-8 h-8 animate-pulse" />
              </div>

              <div>
                <h3 className="text-xl font-black text-slate-900">
                  Comment puis-je vous aider aujourd&apos;hui ?
                </h3>
                <p className="text-xs text-slate-500 mt-1.5 max-w-sm mx-auto">
                  Pilotez votre CRM, encaissez vos prospects via Mobile Money ou rédigez vos
                  séquences WhatsApp d&apos;un simple prompt.
                </p>
              </div>

              {/* Suggestions */}
              <div className="grid gap-3 text-left pt-2">
                <button
                  onClick={() =>
                    sendMessage('Crée un lien Mobile Money de 25 000 XOF pour Kouassi')
                  }
                  className="p-4 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 transition-all text-xs text-slate-700 flex items-center justify-between group cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="font-bold text-slate-900 block">
                        Lien Mobile Money de 25 000 XOF pour Kouassi
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Wave, Orange Money & MTN MoMo en 10 secondes
                      </span>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600" />
                </button>

                <button
                  onClick={() =>
                    sendMessage('Relance mes prospects froids inactifs depuis 7 jours')
                  }
                  className="p-4 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 transition-all text-xs text-slate-700 flex items-center justify-between group cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
                      <Users className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="font-bold text-slate-900 block">
                        Relancer les prospects froids inactifs
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Détection automatique des contacts sans interaction récente
                      </span>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600" />
                </button>

                <button
                  onClick={() =>
                    sendMessage(
                      'Rédige un script de closing WhatsApp percutant pour un prospect hésitant',
                    )
                  }
                  className="p-4 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 transition-all text-xs text-slate-700 flex items-center justify-between group cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-purple-50 text-purple-600">
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="font-bold text-slate-900 block">
                        Script de closing WhatsApp
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Traitement des objections et appel à l&apos;action direct
                      </span>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600" />
                </button>
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto w-full space-y-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl p-4 text-xs ${
                      m.role === 'user'
                        ? 'bg-blue-600 text-white font-medium shadow-sm'
                        : 'bg-slate-100/90 text-slate-900 border border-slate-200/60 leading-relaxed'
                    }`}
                  >
                    <div className="whitespace-pre-wrap">{m.content}</div>

                    {/* Payment Card Widget */}
                    {m.actionData?.paymentLink && (
                      <div className="mt-4 p-4 rounded-xl bg-white border border-emerald-200 shadow-xs space-y-3 text-slate-900">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                            <CreditCard className="w-3 h-3 text-emerald-600" />
                            <span>Paiement Prêt</span>
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">Bictorys</span>
                        </div>

                        <div className="flex items-baseline justify-between pt-0.5">
                          <span className="text-lg font-black text-slate-900">
                            {m.actionData.paymentLink.formattedAmount}
                          </span>
                          <span className="text-xs font-semibold text-slate-600">
                            Pour {m.actionData.paymentLink.recipientName || 'Client'}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500">
                          <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700">Wave</span>
                          <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700">
                            Orange Money
                          </span>
                          <span className="px-2 py-0.5 rounded bg-yellow-50 text-yellow-800">
                            MTN MoMo
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <button
                            onClick={() =>
                              copyToClipboard(
                                m.actionData!.paymentLink!.paymentUrl,
                                `pay-${m.actionData!.paymentLink!.orderId}`,
                              )
                            }
                            className="py-2 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            {copiedId === `pay-${m.actionData.paymentLink.orderId}` ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-600">Copié !</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5 text-slate-400" />
                                <span>Copier le lien</span>
                              </>
                            )}
                          </button>

                          <a
                            href={m.actionData.paymentLink.whatsappShareUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="py-2 px-3 rounded-lg bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        </div>
                      </div>
                    )}

                    {/* Cold Leads Follow-Up Widget */}
                    {m.actionData?.coldLeads && m.actionData.coldLeads.length > 0 && (
                      <div className="mt-4 p-4 rounded-xl bg-white border border-blue-200 shadow-xs space-y-3 text-slate-900">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">
                            <Users className="w-3 h-3 text-blue-600" />
                            <span>Prospects à Relancer</span>
                          </span>
                          <span className="text-[10px] text-slate-500 font-bold">
                            {m.actionData.coldLeads.length} identifiés
                          </span>
                        </div>

                        <div className="divide-y divide-slate-100">
                          {m.actionData.coldLeads.map((lead) => (
                            <div
                              key={lead.id}
                              className="py-2 flex items-center justify-between text-xs"
                            >
                              <span className="font-bold text-slate-800">{lead.name}</span>
                              <span className="text-[10px] text-rose-600 font-semibold flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {lead.daysInactive}j inactif
                              </span>
                            </div>
                          ))}
                        </div>

                        {m.actionData.suggestedFollowUp && (
                          <div className="pt-2 border-t border-slate-100 space-y-1.5">
                            <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase">
                              <span>Script conseillé</span>
                              <button
                                onClick={() =>
                                  copyToClipboard(
                                    m.actionData!.suggestedFollowUp!,
                                    `script-${m.id}`,
                                  )
                                }
                                className="text-blue-600 hover:text-blue-700 flex items-center gap-0.5 cursor-pointer lowercase"
                              >
                                {copiedId === `script-${m.id}` ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                                <span>copier</span>
                              </button>
                            </div>
                            <p className="text-[11px] text-slate-600 italic bg-slate-50 p-3 rounded-lg border border-slate-100">
                              &quot;{m.actionData.suggestedFollowUp}&quot;
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Garde-Fou P0 : Carte Interactive de Confirmation Humaine */}
                    {m.actionData?.type === 'CONFIRMATION_REQUIRED' && (
                      <div className="mt-4 p-4 rounded-2xl bg-amber-50/90 border border-amber-300 shadow-xs space-y-3 text-slate-900 animate-in fade-in zoom-in-95 duration-150">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-900 bg-amber-200/70 px-2.5 py-0.5 rounded-full">
                            <AlertCircle className="w-3.5 h-3.5 text-amber-700" />
                            <span>Confirmation Humaine Requise</span>
                          </span>
                          <span className="text-[10px] font-mono text-amber-800/80 font-bold">
                            Garde-Fou P0
                          </span>
                        </div>

                        <p className="text-xs font-semibold text-slate-800 leading-relaxed">
                          {m.actionData.summary || 'Veuillez confirmer cette opération.'}
                        </p>

                        <div className="flex items-center gap-2 pt-1">
                          <button
                            onClick={() =>
                              handleConfirmAction(
                                m.actionData!.toolName!,
                                m.actionData!.pendingArgs || {},
                              )
                            }
                            disabled={isLoading}
                            className="flex-1 py-2 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-sm shadow-amber-600/20 transition-all cursor-pointer disabled:opacity-50"
                          >
                            <Check className="w-4 h-4" />
                            <span>{m.actionData.confirmLabel || 'Approuver'}</span>
                          </button>
                          <button
                            onClick={handleCancelAction}
                            disabled={isLoading}
                            className="py-2 px-3 rounded-xl border border-slate-300 hover:bg-white text-slate-600 font-bold text-xs transition-all cursor-pointer"
                          >
                            <span>{m.actionData.cancelLabel || 'Annuler'}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1 px-1">
                    {new Date(m.createdAt).toLocaleTimeString('fr-FR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              ))}

              {isLoading && (
                <div className="flex items-center gap-2 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/60 max-w-xs text-xs text-slate-600">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                  <span>Ask AI analyse et exécute votre requête...</span>
                </div>
              )}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-4 border-t border-slate-200 bg-white">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="max-w-3xl mx-auto flex items-center gap-2"
          >
            <button
              type="button"
              onClick={toggleSpeechRecognition}
              className={`p-3 rounded-xl border transition-all cursor-pointer shrink-0 ${
                isRecording
                  ? 'bg-rose-50 border-rose-500 text-rose-600 animate-pulse'
                  : 'border-slate-200 hover:bg-slate-50 text-slate-500'
              }`}
              title={isRecording ? 'Arrêter l’enregistrement' : 'Dicter vocalement'}
            >
              {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <input
              type="text"
              placeholder={
                isRecording ? 'Écoute en cours...' : 'Posez une question ou dictez une action...'
              }
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 px-4 py-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="p-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white font-bold transition-all cursor-pointer shadow-sm shadow-blue-500/20 shrink-0"
              title="Envoyer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
