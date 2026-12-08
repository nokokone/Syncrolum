/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState } from 'react';
import { FlaskConical, MessageSquare, Check, Sparkles, Send, ShieldAlert } from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { BUTTON_CLASSES } from '@/config/syncrolumDesignSystem';

interface LabFeature {
  id: string;
  title: string;
  description: string;
  versionBadge: string;
  enabled: boolean;
  category: 'IA & Automatisation' | 'CRM & Recherche' | 'Performances';
}

const INITIAL_LABS: LabFeature[] = [
  {
    id: 'ai-multimodal-studio',
    title: 'Studio IA Multimodal v2',
    description:
      'Éditeur conversationnel avec support direct audio, visuels haute résolution et génération structurée.',
    versionBadge: 'Bêta 2.4',
    enabled: true,
    category: 'IA & Automatisation',
  },
  {
    id: 'vector-semantic-search',
    title: 'Recherche Vectorielle Sémantique CRM',
    description:
      'Indexation sémantique des notes, conversations et historiques de deals pour retrouver un profil par intention.',
    versionBadge: 'Alpha Expérimentale',
    enabled: false,
    category: 'CRM & Recherche',
  },
  {
    id: 'multi-branch-sequences',
    title: 'Orchestrateur de Séquences Multi-Chemins',
    description:
      'Arborescences conditionnelles avancées avec tests A/B/n et points de décision instantanés.',
    versionBadge: 'Bêta 1.8',
    enabled: true,
    category: 'IA & Automatisation',
  },
  {
    id: 'high-freq-telemetry',
    title: 'Télémétrie & Analytics Haute Fréquence',
    description:
      'Diffusion temps réel des interactions sociales et métriques d’engagement via WebSockets natifs.',
    versionBadge: 'Aperçu Développeur',
    enabled: false,
    category: 'Performances',
  },
];

export function LabsSettingsClient() {
  const { toast } = useToast();
  const [features, setFeatures] = useState<LabFeature[]>(INITIAL_LABS);
  const [feedbackFeature, setFeedbackFeature] = useState<LabFeature | null>(null);
  const [feedbackText, setFeedbackText] = useState('');

  const handleToggle = (id: string, current: boolean, title: string) => {
    const nextState = !current;
    setFeatures(features.map((f) => (f.id === id ? { ...f, enabled: nextState } : f)));
    toast(
      `Fonctionnalité « ${title} » ${nextState ? 'activée' : 'désactivée'}.`,
      nextState ? 'success' : 'info',
    );
  };

  const handleSendFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim() || !feedbackFeature) return;

    toast(`Merci pour votre retour sur « ${feedbackFeature.title} » !`, 'success');
    setFeedbackText('');
    setFeedbackFeature(null);
  };

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="pb-4 border-b border-[#E3DDD2]">
        <h1 className="text-xl font-bold text-[#0E1512] flex items-center gap-2">
          <FlaskConical className="w-5 h-5 text-[#0B5D35]" />
          <span>Labs — Fonctionnalités Expérimentales</span>
        </h1>
        <p className="text-xs text-[#6E7A74] mt-0.5">
          Activez les modules en avant-première sur votre sous-compte et participez à l’amélioration
          continue de Syncrolum OS.
        </p>
      </div>

      {/* Avertissement Labs */}
      <div className="p-4 rounded-[14px] bg-[#FAF8F4] border border-[#E3DDD2] flex items-start gap-3 text-xs">
        <Sparkles className="w-4 h-4 text-[#0B5D35] flex-shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <div className="font-bold text-[#0E1512]">À propos des fonctionnalités Labs</div>
          <p className="text-[#4A5550]">
            Ces fonctionnalités sont en cours de déploiement progressif. Elles sont stables pour un
            usage quotidien mais peuvent évoluer ou faire l’objet de mises à jour fréquentes sans
            préavis.
          </p>
        </div>
      </div>

      {/* Liste des fonctionnalités */}
      <div className="space-y-4">
        {features.map((feat) => (
          <div
            key={feat.id}
            className="p-5 bg-white border border-[#E3DDD2] rounded-[16px] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs hover:border-[#0E1512]/30 transition-colors"
          >
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-[#0E1512]">{feat.title}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[#FAF8F4] border border-[#E3DDD2] text-[#0B5D35]">
                  {feat.versionBadge}
                </span>
                <span className="text-[11px] text-[#6E7A74] hidden md:inline">
                  • {feat.category}
                </span>
              </div>
              <p className="text-[#4A5550]">{feat.description}</p>
            </div>

            <div className="flex items-center gap-3 self-end sm:self-center">
              <button
                type="button"
                onClick={() => setFeedbackFeature(feat)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-[#E3DDD2] text-[#0E1512] hover:bg-[#FAF8F4] font-medium text-xs transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#6E7A74]" />
                <span>Donner un avis</span>
              </button>

              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={feat.enabled}
                  onChange={() => handleToggle(feat.id, feat.enabled, feat.title)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-[#E3DDD2] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#0E1512]" />
              </label>
            </div>
          </div>
        ))}
      </div>

      {/* Modal Feedback */}
      {feedbackFeature && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-[#E3DDD2] rounded-[20px] max-w-md w-full p-6 space-y-4 shadow-2xl text-xs">
            <h2 className="text-base font-bold text-[#0E1512]">
              Retour d’expérience • {feedbackFeature.title}
            </h2>
            <form onSubmit={handleSendFeedback} className="space-y-4">
              <div className="space-y-1">
                <label className="block font-semibold text-[#0E1512]">
                  Partagez vos impressions ou vos suggestions d’amélioration
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Ce qui fonctionne bien, ce qui manque ou vos idées d’optimisation..."
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  className="w-full p-3 rounded-[10px] bg-[#FAF8F4] border border-[#E3DDD2] text-[#0E1512] focus:outline-none focus:border-[#0E1512]"
                />
              </div>

              <div className="pt-3 border-t border-[#E3DDD2] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFeedbackFeature(null)}
                  className={`${BUTTON_CLASSES.secondary} h-9 px-4 text-xs`}
                >
                  Annuler
                </button>
                <button type="submit" className={`${BUTTON_CLASSES.primary} h-9 px-4 text-xs`}>
                  <Send className="w-3.5 h-3.5" />
                  <span>Envoyer mon retour</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
