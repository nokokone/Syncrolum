'use client';

import { useState, useRef, useEffect } from 'react';
import {
  Wand2,
  Send,
  Sparkles,
  Bot,
  User,
  Info,
  Clock,
  Loader2,
  CheckCircle2,
  HelpCircle,
  Zap,
} from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: string;
  metadata?: any;
};

const PROMPT_SUGGESTIONS = [
  'Ajouter une section FAQ avec 4 questions fréquentes dépliables.',
  'Intégrer les moyens de paiement Wave et Orange Money en FCFA.',
  'Ajouter un formulaire de capture email & WhatsApp avec bouton vert.',
  'Renforcer la preuve sociale avec 3 témoignages clients notés 5 étoiles.',
  'Optimiser l’espacement et la lisibilité pour les téléphones mobiles.',
];

export function AIStudioChatPanel({
  projectId,
  conversationId,
  initialMessages,
  onProjectUpdated,
}: {
  projectId: string;
  conversationId: string;
  initialMessages: ChatMessage[];
  onProjectUpdated: (updatedProject: any) => void;
}) {
  const { toast } = useToast();
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages || []);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages(initialMessages || []);
  }, [initialMessages]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isSending]);

  async function handleSendMessage(textToSend?: string) {
    const text = (textToSend || input).trim();
    if (!text || isSending) return;

    setInput('');
    setIsSending(true);

    // Optimistic user message
    const tempUserMsg: ChatMessage = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content: text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      const res = await api<{
        success: boolean;
        reply: string;
        assistantMessage: ChatMessage;
        project: any;
      }>(`/api/syncrolum/ai-studio/projects/${projectId}/chat`, {
        method: 'POST',
        body: { message: text },
      });

      if (res?.assistantMessage) {
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== tempUserMsg.id),
          tempUserMsg,
          res.assistantMessage,
        ]);
      }
      if (res?.project) {
        onProjectUpdated(res.project);
        toast('Retouche IA appliquée avec succès !', 'success');
      }
    } catch {
      toast('Erreur lors de la communication avec l’IA. Réessayez.', 'error');
    } finally {
      setIsSending(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSendMessage();
    }
  }

  return (
    <div className="flex h-full flex-col bg-white border-r border-slate-200 w-full sm:w-80 md:w-96 shrink-0">
      {/* Chat Header */}
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 bg-slate-50/50">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-600 text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-900">Copilote IA Studio</h3>
            <p className="text-[10px] text-teal-700 font-medium">Gemini 2.5 • Actif</p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-800 border border-teal-200">
          <Zap className="h-3 w-3 text-amber-500" />
          <span>1 Crédit</span>
        </span>
      </div>

      {/* Messages Scroll Area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3.5 scrollbar-thin">
        {messages.map((m) => {
          const isUser = m.role === 'user';
          const isSystem = m.role === 'system';

          if (isSystem) {
            return (
              <div
                key={m.id}
                className="flex items-center gap-2 rounded-xl bg-slate-100/80 px-3 py-2 text-[11px] text-slate-600 border border-slate-200/60"
              >
                <Info className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                <span>{m.content}</span>
              </div>
            );
          }

          return (
            <div
              key={m.id}
              className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                  isUser
                    ? 'bg-slate-800 text-white'
                    : 'bg-teal-600 text-white shadow-2xs'
                }`}
              >
                {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
              </div>

              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs ${
                  isUser
                    ? 'bg-teal-600 text-white rounded-tr-none'
                    : 'bg-slate-50 border border-slate-200 text-slate-800 rounded-tl-none'
                }`}
              >
                <p className="whitespace-pre-wrap">{m.content}</p>
                <span
                  className={`mt-1 block text-[9px] ${
                    isUser ? 'text-teal-100 text-right' : 'text-slate-400'
                  }`}
                >
                  {new Date(m.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            </div>
          );
        })}

        {isSending && (
          <div className="flex items-start gap-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-600 text-white">
              <Bot className="h-4 w-4" />
            </div>
            <div className="rounded-2xl rounded-tl-none border border-teal-200 bg-teal-50/50 px-3.5 py-2.5 text-xs text-teal-900 flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-600" />
              <span>Génération et retouche du code en cours...</span>
            </div>
          </div>
        )}
      </div>

      {/* Suggestions Pills Bar */}
      <div className="border-t border-slate-100 p-2 bg-slate-50/40">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1 mb-1.5">
          Suggestions de retouches :
        </p>
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {PROMPT_SUGGESTIONS.map((s, idx) => (
            <button
              key={idx}
              type="button"
              disabled={isSending}
              onClick={() => handleSendMessage(s)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-slate-700 hover:border-teal-400 hover:bg-teal-50/50 hover:text-teal-800 whitespace-nowrap transition disabled:opacity-50"
            >
              <Sparkles className="h-2.5 w-2.5 text-teal-600" />
              <span>{s.slice(0, 35)}...</span>
            </button>
          ))}
        </div>
      </div>

      {/* Input Area */}
      <div className="border-t border-slate-200 p-3 bg-white">
        <div className="relative rounded-xl border border-slate-200 focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-100 transition-all">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isSending}
            rows={2}
            placeholder="Demandez une modification (ex: 'Passe le bouton en vert', 'Ajoute 3 avis clients')..."
            className="w-full resize-none border-0 bg-transparent px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0"
          />

          <div className="flex items-center justify-between border-t border-slate-100 px-2 py-1.5 bg-slate-50/50 rounded-b-xl">
            <span className="text-[10px] text-slate-400">Entrée pour envoyer</span>
            <button
              type="button"
              disabled={isSending || !input.trim()}
              onClick={() => handleSendMessage()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1 text-xs font-bold text-white hover:bg-teal-700 disabled:opacity-50 transition shadow-2xs"
            >
              <span>Envoyer</span>
              <Send className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
