'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useAskAi } from '@/contexts/AskAiContext';
import { useRouter } from '@/i18n/navigation';
import { api } from '@/lib/api';
import {
  Sparkles,
  X,
  Maximize2,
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

export function AskAiDrawer() {
  const { isDrawerOpen, closeDrawer, initialPrompt, clearInitialPrompt } = useAskAi();
  const router = useRouter();

  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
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

  // Handle incoming initial prompt
  useEffect(() => {
    if (isDrawerOpen && initialPrompt) {
      sendMessage(initialPrompt);
      clearInitialPrompt();
    }
  }, [isDrawerOpen, initialPrompt]);

  // Speech-to-Text Initialization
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

      recognition.onstart = () => {
        setIsRecording(true);
      };

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        const transcript = event.results[0]?.[0]?.transcript;
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };

      recognition.onerror = () => {
        setIsRecording(false);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsRecording(false);
    }
  };

  const startNewChat = () => {
    setMessages([]);
    setConversationId(null);
    setInput('');
  };

  const goToFullScreen = () => {
    closeDrawer();
    router.push('/app/ask-ai');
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
          conversationId: conversationId || undefined,
        },
      });

      if (res.conversationId && !conversationId) {
        setConversationId(res.conversationId);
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
          conversationId: conversationId || undefined,
          confirmAction: {
            toolName,
            args: pendingArgs,
          },
        },
      });

      if (res.conversationId && !conversationId) {
        setConversationId(res.conversationId);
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

  if (!isDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity duration-200"
        onClick={closeDrawer}
      />

      {/* Drawer Panel */}
      <aside className="relative w-full max-w-lg bg-white shadow-2xl flex flex-col h-full border-l border-slate-200 z-10 animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-white/80 backdrop-blur-md sticky top-0 z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-teal-600 to-emerald-600 text-white flex items-center justify-center shadow-sm shadow-teal-500/20">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-black text-sm text-slate-900">Ask AI</h3>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-blue-100 text-blue-700">
                  Copilote
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Assistant vocal & texte pour Leaders MLM</p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={startNewChat}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
              title="Nouvelle discussion"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              onClick={goToFullScreen}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
              title="Ouvrir en plein écran"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
            <button
              onClick={closeDrawer}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              title="Fermer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.length === 0 ? (
            <div className="py-8 text-center space-y-6">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto border border-blue-100 shadow-sm">
                <Sparkles className="w-8 h-8 animate-pulse" />
              </div>
              <div>
                <h4 className="text-base font-black text-slate-900">Que voulez-vous accomplir ?</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                  Pilotez votre activité par la voix ou le texte sans naviguer dans les menus.
                </p>
              </div>

              {/* Suggestions */}
              <div className="space-y-2 text-left">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1">
                  Actions rapides suggérées
                </span>
                <button
                  onClick={() =>
                    sendMessage('Crée un lien Mobile Money de 25 000 XOF pour Kouassi')
                  }
                  className="w-full p-3 rounded-xl border border-slate-200/80 hover:border-blue-400 hover:bg-blue-50/50 transition-all text-xs text-slate-700 flex items-center justify-between group cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <CreditCard className="w-4 h-4 text-emerald-600" />
                    <span>Lien Mobile Money de 25 000 XOF pour Kouassi</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600" />
                </button>

                <button
                  onClick={() =>
                    sendMessage('Relance mes prospects froids inactifs depuis 7 jours')
                  }
                  className="w-full p-3 rounded-xl border border-slate-200/80 hover:border-blue-400 hover:bg-blue-50/50 transition-all text-xs text-slate-700 flex items-center justify-between group cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <Users className="w-4 h-4 text-blue-600" />
                    <span>Relancer les prospects froids inactifs (&gt; 7j)</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600" />
                </button>

                <button
                  onClick={() =>
                    sendMessage(
                      'Rédige un script de closing WhatsApp percutant pour un prospect hésitant',
                    )
                  }
                  className="w-full p-3 rounded-xl border border-slate-200/80 hover:border-blue-400 hover:bg-blue-50/50 transition-all text-xs text-slate-700 flex items-center justify-between group cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <MessageSquare className="w-4 h-4 text-purple-600" />
                    <span>Script de closing WhatsApp pour prospect hésitant</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600" />
                </button>
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl p-3.5 text-xs ${
                    m.role === 'user'
                      ? 'bg-blue-600 text-white font-medium shadow-sm'
                      : 'bg-slate-100/90 text-slate-900 border border-slate-200/60 leading-relaxed'
                  }`}
                >
                  <div className="whitespace-pre-wrap">{m.content}</div>

                  {/* Payment Card Widget */}
                  {m.actionData?.paymentLink && (
                    <div className="mt-3.5 p-3.5 rounded-xl bg-white border border-emerald-200 shadow-xs space-y-2.5 text-slate-900">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                          <CreditCard className="w-3 h-3 text-emerald-600" />
                          <span>Paiement Prêt</span>
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">Bictorys</span>
                      </div>

                      <div className="flex items-baseline justify-between pt-0.5">
                        <span className="text-base font-black text-slate-900">
                          {m.actionData.paymentLink.formattedAmount}
                        </span>
                        <span className="text-xs font-semibold text-slate-600">
                          Pour {m.actionData.paymentLink.recipientName || 'Client'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500">
                        <span className="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700">Wave</span>
                        <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700">
                          Orange Money
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-yellow-50 text-yellow-800">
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
                          className="py-1.5 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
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
                          className="py-1.5 px-2.5 rounded-lg bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-[11px] flex items-center justify-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  )}

                  {/* Cold Leads Follow-Up Widget */}
                  {m.actionData?.coldLeads && m.actionData.coldLeads.length > 0 && (
                    <div className="mt-3.5 p-3.5 rounded-xl bg-white border border-blue-200 shadow-xs space-y-2.5 text-slate-900">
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
                            className="py-1.5 flex items-center justify-between text-xs"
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
                                copyToClipboard(m.actionData!.suggestedFollowUp!, `script-${m.id}`)
                              }
                              className="text-blue-600 hover:text-blue-700 flex items-center gap-0.5 cursor-pointer lowercase"
                            >
                              {copiedId === `script-${m.id}` ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                              <span>copier</span>
                            </button>
                          </div>
                          <p className="text-[11px] text-slate-600 italic bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                            &quot;{m.actionData.suggestedFollowUp}&quot;
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Garde-Fou P0 : Carte Interactive de Confirmation Humaine */}
                  {m.actionData?.type === 'CONFIRMATION_REQUIRED' && (
                    <div className="mt-3.5 p-4 rounded-2xl bg-amber-50/90 border border-amber-300 shadow-xs space-y-3 text-slate-900 animate-in fade-in zoom-in-95 duration-150">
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
            ))
          )}

          {isLoading && (
            <div className="flex items-center gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200/60 max-w-xs text-xs text-slate-600">
              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              <span>Ask AI analyse et exécute votre requête...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-4 border-t border-slate-100 bg-white sticky bottom-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2"
          >
            {/* Mic Button */}
            <button
              type="button"
              onClick={toggleSpeechRecognition}
              className={`p-2.5 rounded-xl border transition-all cursor-pointer shrink-0 ${
                isRecording
                  ? 'bg-rose-50 border-rose-500 text-rose-600 animate-pulse'
                  : 'border-slate-200 hover:bg-slate-50 text-slate-500'
              }`}
              title={isRecording ? 'Arrêter l’enregistrement' : 'Dicter vocalement'}
            >
              {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            {/* Input */}
            <input
              type="text"
              placeholder={
                isRecording ? 'Écoute en cours...' : 'Posez une question ou dictez une action...'
              }
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            {/* Send Button */}
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white font-bold transition-all cursor-pointer shadow-sm shadow-blue-500/20 shrink-0"
              title="Envoyer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </aside>
    </div>
  );
}
