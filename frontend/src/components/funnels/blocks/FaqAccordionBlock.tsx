'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface FaqItem {
  question: string;
  answer: string;
}

export interface FaqAccordionBlockProps {
  title?: string | undefined;
  subtitle?: string | undefined;
  items?: FaqItem[] | undefined;
  defaultOpenIndex?: number | undefined;
}

const DEFAULT_FAQ: FaqItem[] = [
  {
    question: 'Comment s’effectue le règlement par Wave ou Orange Money ?',
    answer:
      'Il vous suffit de sélectionner « Mobile Money » sur la page de commande, de renseigner votre numéro puis de valider l’invite USSD ou l’application sur votre téléphone. Le paiement est instantané et vous recevez immédiatement votre lien d’accès.',
  },
  {
    question: 'Puis-je suivre la formation sur mon smartphone ?',
    answer:
      'Oui, 100% de la plateforme est conçue en mobile-first. Les vidéos sont compressées pour une lecture fluide en 3G/4G, et vous pouvez télécharger les supports PDF en un clic.',
  },
  {
    question: 'Que se passe-t-il si je ne suis pas satisfait ?',
    answer:
      'Vous bénéficiez d’une garantie inconditionnelle « Satisfait ou Remboursé » de 14 jours. Un simple message WhatsApp à notre équipe et vous êtes intégralement remboursé sur votre compte Wave ou Orange Money.',
  },
  {
    question: 'Comment mes filleuls accèdent-ils à la formation ?',
    answer:
      'Dès que vous inscrivez un filleul depuis votre tableau de bord, il reçoit automatiquement son lien magique direct WhatsApp personnel. Aucune création de mot de passe compliquée.',
  },
];

export function FaqAccordionBlock({
  title = 'Foire Aux Questions',
  subtitle = 'Toutes les réponses à vos interrogations avant de valider votre commande.',
  items = DEFAULT_FAQ,
  defaultOpenIndex = 0,
}: FaqAccordionBlockProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(defaultOpenIndex);

  const toggle = (index: number) => {
    setOpenIndex((prev) => (prev === index ? null : index));
  };

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          {title}
        </h2>
        {subtitle && <p className="text-xs sm:text-sm text-slate-600">{subtitle}</p>}
      </div>

      <div className="space-y-3">
        {items.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-sm transition-all"
            >
              <button
                type="button"
                onClick={() => toggle(idx)}
                className="w-full p-5 text-left flex items-center justify-between gap-4 font-bold text-slate-900 text-sm sm:text-base hover:text-indigo-600 transition-colors cursor-pointer"
              >
                <span>{item.question}</span>
                <ChevronDown
                  className={`w-5 h-5 text-slate-400 shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-indigo-600' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="px-5 pb-5 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3 animate-in fade-in duration-150">
                  {item.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
