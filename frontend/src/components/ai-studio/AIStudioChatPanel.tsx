'use client';

import { useState, useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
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
  Layers,
  Palette,
  Play,
  RotateCcw,
  Paperclip,
} from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';

export type ChatMode = 'PLAN' | 'EDIT' | 'DISCUSS';

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: string;
  metadata?: any;
  actionType?: string;
};

const PROMPT_SUGGESTIONS = [
  'Ajouter une section FAQ avec 4 questions fréquentes dépliables.',
  'Intégrer les moyens de paiement Wave et Orange Money en FCFA.',
  'Ajouter un formulaire de capture email & WhatsApp avec bouton vert.',
  'Renforcer la preuve sociale avec 3 témoignages clients notés 5 étoiles.',
  'Optimiser l’espacement et la lisibilité pour les téléphones mobiles.',
];

export interface AIStudioChatPanelHandle {
  setPromptAndFocus: (promptText: string) => void;
  triggerGeneration: () => void;
}

export const AIStudioChatPanel = forwardRef<
  AIStudioChatPanelHandle,
  {
    projectId: string;
    conversationId?: string;
    initialMessages?: ChatMessage[];
    projectDesignDna?: any;
    onProjectUpdated: (updatedProject: any) => void;
  }
>(function AIStudioChatPanel(
  { projectId, initialMessages = [], projectDesignDna, onProjectUpdated },
  ref,
) {
  const { toast } = useToast();
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<ChatMode>('EDIT');
  const [isSending, setIsSending] = useState(false);
  const [generationStep, setGenerationStep] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useImperativeHandle(ref, () => ({
    setPromptAndFocus(text: string) {
      setInput(text);
      setMode('EDIT');
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 50);
    },
    triggerGeneration() {
      void handleFullGenerate();
    },
  }));

  useEffect(() => {
    if (initialMessages && initialMessages.length > 0) {
      setMessages(initialMessages);
    }
  }, [initialMessages]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isSending, generationStep]);

  // Déclenchement de la génération complète avec progression par étapes
  async function handleFullGenerate(customPrompt?: string) {
    if (isSending) return;
    setIsSending(true);
    setGenerationStep(1); // Étape 1 : Planification

    const userPrompt = customPrompt || input.trim();
    if (userPrompt) {
      setMessages((prev) => [
        ...prev,
        {
          id: `temp-${Date.now()}`,
          role: 'user',
          content: userPrompt,
          createdAt: new Date().toISOString(),
        },
      ]);
      setInput('');
    }

    try {
      // Étape 2 simulée pour l'utilisateur
      const stepTimer1 = setTimeout(() => setGenerationStep(2), 600);
      const stepTimer2 = setTimeout(() => setGenerationStep(3), 1200);

      const res = await api<{
        success: boolean;
        summary: string;
        project: any;
        pagesCount: number;
        filesCount: number;
      }>(`/api/syncrolum/ai-studio/projects/${projectId}/generate`, {
        method: 'POST',
        body: {
          prompt: userPrompt || undefined,
          mode: 'EDIT',
          designDna: projectDesignDna,
        },
      });

      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      setGenerationStep(4); // Sauvegarde version

      if (res?.project) {
        onProjectUpdated(res.project);
        setMessages((prev) => [
          ...prev,
          {
            id: `assistant-${Date.now()}`,
            role: 'assistant',
            content: res.summary || 'Projet généré et mis à jour avec succès.',
            createdAt: new Date().toISOString(),
            actionType: 'GENERATE_PROJECT',
            metadata: {
              pagesCount: res.pagesCount,
              filesCount: res.filesCount,
            },
          },
        ]);
        toast('Aperçu mis à jour avec succès !', 'success');
      }
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la génération du projet.', 'error');
    } finally {
      setTimeout(() => {
        setGenerationStep(null);
        setIsSending(false);
      }, 500);
    }
  }

  async function handleSendMessage(textToSend?: string) {
    const text = (textToSend || input).trim();
    if (!text || isSending) return;

    // Si on est en mode EDIT ou qu'on demande une génération, router vers handleFullGenerate
    if (mode === 'EDIT') {
      return handleFullGenerate(text);
    }

    setInput('');
    setIsSending(true);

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
        reply?: string;
        assistantMessage?: ChatMessage;
        project?: any;
      }>(`/api/syncrolum/ai-studio/projects/${projectId}/chat`, {
        method: 'POST',
        body: { message: text, mode },
      });

      if (res?.assistantMessage) {
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== tempUserMsg.id),
          tempUserMsg,
          res.assistantMessage!,
        ]);
      }
      if (res?.project) {
        onProjectUpdated(res.project);
      }
    } catch {
      toast('Erreur de communication avec le copilote IA.', 'error');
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
    <div className="flex h-full flex-col bg-white border-r border-slate-200 w-full sm:w-80 md:w-96 shrink-0 shadow-xs">
      {/* En-tête du Chat */}
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 bg-slate-50">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-600 text-white shadow-xs">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-900">Copilote AI Studio</h3>
            <p className="text-[10px] text-teal-700 font-medium">Orchestration & Générateur</p>
          </div>
        </div>

        {/* Sélecteur de Mode (Planifier / Édition / Discuter) */}
        <div className="flex items-center rounded-lg border border-slate-200 bg-white p-0.5">
          <button
            type="button"
            onClick={() => setMode('EDIT')}
            className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition-all ${
              mode === 'EDIT' ? 'bg-teal-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Édition
          </button>
          <button
            type="button"
            onClick={() => setMode('PLAN')}
            className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition-all ${
              mode === 'PLAN' ? 'bg-teal-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Planifier
          </button>
          <button
            type="button"
            onClick={() => setMode('DISCUSS')}
            className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition-all ${
              mode === 'DISCUSS' ? 'bg-teal-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Discuter
          </button>
        </div>
      </div>

      {/* Barre de progression par étapes lors de la génération */}
      {generationStep !== null && (
        <div className="bg-teal-50 border-b border-teal-200 p-3 text-xs text-teal-950">
          <div className="flex items-center justify-between font-bold text-[11px] mb-1.5">
            <span className="flex items-center gap-1.5">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-600" />
              Génération du projet en cours...
            </span>
            <span className="text-teal-700">{generationStep * 25} %</span>
          </div>
          <div className="w-full bg-teal-200 rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-teal-600 h-1.5 rounded-full transition-all duration-300"
              style={{ width: `${generationStep * 25}%` }}
            />
          </div>
          <div className="mt-2 text-[10px] text-teal-800 space-y-0.5">
            <div className={generationStep >= 1 ? 'font-bold text-teal-900' : 'opacity-60'}>
              ✓ 1. Analyse & Planification de l'architecture
            </div>
            <div className={generationStep >= 2 ? 'font-bold text-teal-900' : 'opacity-60'}>
              {generationStep >= 2 ? '✓' : '•'} 2. Création des pages & blocs modulaires
            </div>
            <div className={generationStep >= 3 ? 'font-bold text-teal-900' : 'opacity-60'}>
              {generationStep >= 3 ? '✓' : '•'} 3. Assemblage Sandbox & Design DNA
            </div>
            <div className={generationStep >= 4 ? 'font-bold text-teal-900' : 'opacity-60'}>
              {generationStep >= 4 ? '✓' : '•'} 4. Sauvegarde de version & Aperçu live prêt
            </div>
          </div>
        </div>
      )}

      {/* Messages Scroll Area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3.5 scrollbar-thin">
        {messages.map((m) => {
          const isUser = m.role === 'user';
          const isAssistant = m.role === 'assistant';

          return (
            <div
              key={m.id}
              className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                  isUser ? 'bg-slate-800 text-white' : 'bg-teal-600 text-white shadow-2xs'
                }`}
              >
                {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
              </div>

              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs ${
                  isUser
                    ? 'bg-teal-600 text-white rounded-tr-none'
                    : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none'
                }`}
              >
                <p className="whitespace-pre-wrap">{m.content}</p>

                {/* Métadonnées de génération éventuelles */}
                {m.metadata && (m.metadata.pagesCount || m.metadata.filesCount) && (
                  <div className="mt-2 pt-2 border-t border-slate-100 flex items-center gap-2 text-[10px] text-teal-700 font-semibold">
                    <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                    <span>
                      {m.metadata.pagesCount} page(s) • {m.metadata.filesCount} fichier(s) générés
                    </span>
                  </div>
                )}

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

        {isSending && generationStep === null && (
          <div className="flex items-start gap-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-600 text-white">
              <Bot className="h-4 w-4" />
            </div>
            <div className="rounded-2xl rounded-tl-none border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs text-teal-900 flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-600" />
              <span>Génération en cours...</span>
            </div>
          </div>
        )}
      </div>

      {/* Suggestions de Prompts Rapides */}
      <div className="border-t border-slate-100 p-2 bg-slate-50">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1 mb-1.5">
          Suggestions :
        </p>
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {PROMPT_SUGGESTIONS.map((s, idx) => (
            <button
              key={idx}
              type="button"
              disabled={isSending}
              onClick={() => handleSendMessage(s)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-slate-700 hover:border-teal-400 hover:bg-teal-50 hover:text-teal-800 whitespace-nowrap transition disabled:opacity-50"
            >
              <Sparkles className="h-2.5 w-2.5 text-teal-600" />
              <span>{s.slice(0, 35)}...</span>
            </button>
          ))}
        </div>
      </div>

      {/* Zone de Saisie & Actions */}
      <div className="border-t border-slate-200 p-3 bg-white">
        <div className="relative rounded-xl border border-slate-200 bg-slate-50 focus-within:border-teal-500 focus-within:bg-white focus-within:ring-1 focus-within:ring-teal-500 transition-all">
          <textarea
            ref={textareaRef}
            rows={3}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isSending}
            placeholder={
              mode === 'EDIT'
                ? 'Décrivez une modification (ex: Ajoute 3 témoignages, change la couleur...)'
                : mode === 'PLAN'
                  ? 'Planifier l’architecture et les pages du projet...'
                  : 'Posez une question stratégique au copilote...'
            }
            className="w-full resize-none bg-transparent p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:opacity-50"
          />

          <div className="flex items-center justify-between border-t border-slate-100 px-2.5 py-1.5 bg-slate-50/50 rounded-b-xl">
            <span className="text-[10px] text-slate-400 font-medium">
              {mode === 'EDIT' ? 'Mode Édition • 1 crédit' : 'Mode Conseil • 0 crédit'}
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleSendMessage()}
                disabled={!input.trim() || isSending}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-600 text-white shadow-2xs hover:bg-teal-700 transition disabled:opacity-40"
              >
                {isSending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
