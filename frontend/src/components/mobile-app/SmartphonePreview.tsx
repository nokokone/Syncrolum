'use client';

import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Kanban,
  Calendar,
  Star,
  Send,
  Clock,
  Sparkles,
  Signal,
  Wifi,
  Battery,
} from 'lucide-react';

interface SmartphonePreviewProps {
  brandName?: string | undefined;
  primaryColor?: string | undefined;
  iconUrl?: string | null | undefined;
  isCustomBrand?: boolean | undefined;
}

const SLIDES = [
  {
    id: 'conversations',
    title: 'Conversations & Messagerie',
    description: 'Centralisez WhatsApp, SMS, Email et Instagram dans une boîte de réception unique en déplacement.',
    icon: MessageSquare,
  },
  {
    id: 'pipelines',
    title: 'Pipelines & Opportunités',
    description: 'Déplacez vos deals d’un simple glissement et mettez à jour la valeur de vos opportunités en temps réel.',
    icon: Kanban,
  },
  {
    id: 'calendars',
    title: 'Calendriers & Rendez-vous',
    description: 'Consultez votre planning du jour, bloquez des créneaux et reprogrammez vos rendez-vous en 1 clic.',
    icon: Calendar,
  },
  {
    id: 'reputation',
    title: 'Avis & Réputation',
    description: 'Recevez des alertes instantanées pour chaque nouvel avis client et répondez avec l’assistant IA.',
    icon: Star,
  },
];

export function SmartphonePreview({
  brandName = 'Syncrolum Mobile',
  primaryColor = '#0D9488',
  iconUrl = null,
  isCustomBrand = false,
}: SmartphonePreviewProps) {
  const [currentSlide, setCurrentSlide] = useState(0);

  const prevSlide = () => {
    setCurrentSlide((curr) => (curr === 0 ? SLIDES.length - 1 : curr - 1));
  };

  const nextSlide = () => {
    setCurrentSlide((curr) => (curr === SLIDES.length - 1 ? 0 : curr + 1));
  };

  const slide = SLIDES[currentSlide] ?? SLIDES[0]!;

  return (
    <div className="flex flex-col items-center select-none">
      {/* Smartphone Outer Shell */}
      <div className="relative w-[280px] sm:w-[300px] h-[580px] rounded-[44px] bg-slate-900 p-3 shadow-2xl ring-1 ring-slate-800">
        {/* Dynamic Island / Notch */}
        <div className="absolute top-5 left-1/2 -translate-x-1/2 z-20 h-4 w-24 rounded-full bg-black flex items-center justify-end pr-2.5">
          <div className="h-2 w-2 rounded-full bg-teal-900/60 ring-1 ring-teal-500/40" />
        </div>

        {/* Smartphone Screen Inner */}
        <div className="relative h-full w-full rounded-[34px] bg-white overflow-hidden flex flex-col font-sans">
          {/* Status Bar */}
          <div className="h-8 bg-slate-50 flex items-center justify-between px-5 text-[10px] font-bold text-slate-800 pt-1">
            <span>09:41</span>
            <div className="flex items-center gap-1.5">
              <Signal className="h-3 w-3" />
              <Wifi className="h-3 w-3" />
              <Battery className="h-3.5 w-3.5" />
            </div>
          </div>

          {/* App Header */}
          <div
            className="px-4 py-2.5 text-white flex items-center justify-between shadow-xs"
            style={{ backgroundColor: primaryColor }}
          >
            <div className="flex items-center gap-2">
              {iconUrl ? (
                <img
                  src={iconUrl}
                  alt={brandName}
                  className="h-6 w-6 rounded-lg bg-white object-cover shadow-xs"
                />
              ) : (
                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20 text-[11px] font-black">
                  {brandName.slice(0, 1).toUpperCase()}
                </div>
              )}
              <span className="text-xs font-bold truncate max-w-[150px]">
                {brandName}
              </span>
            </div>

            {isCustomBrand && (
              <span className="rounded-full bg-white/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider">
                Marque Blanche
              </span>
            )}
          </div>

          {/* App Content Display based on Current Slide */}
          <div className="flex-1 overflow-hidden p-3 bg-slate-50 flex flex-col">
            {/* SLIDE 0 : CONVERSATIONS */}
            {currentSlide === 0 && (
              <div className="flex-1 flex flex-col justify-between space-y-2">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="text-xs font-bold text-slate-900">Boîte de réception</span>
                  <span className="text-[10px] font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full">
                    2 non lus
                  </span>
                </div>

                <div className="space-y-2 flex-1">
                  {/* Msg 1 */}
                  <div className="rounded-xl border border-teal-200 bg-white p-2.5 shadow-2xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">Dr. Aminata Touré</span>
                      <span className="text-[10px] text-slate-400">09:32</span>
                    </div>
                    <p className="text-[11px] text-slate-600 line-clamp-1">
                      Bonjour, j'aimerais confirmer mon rendez-vous de demain 14h.
                    </p>
                    <div className="flex items-center gap-1.5 pt-1">
                      <span className="rounded bg-teal-50 text-teal-700 text-[9px] font-bold px-1.5 py-0.5">
                        WhatsApp
                      </span>
                      <span className="rounded bg-emerald-50 text-emerald-700 text-[9px] font-bold px-1.5 py-0.5">
                        Lead Chaud
                      </span>
                    </div>
                  </div>

                  {/* Msg 2 */}
                  <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">Cabinet Horizon</span>
                      <span className="text-[10px] text-slate-400">Hier</span>
                    </div>
                    <p className="text-[11px] text-slate-500 line-clamp-1">
                      Merci pour le devis, nous validons la proposition.
                    </p>
                    <div className="flex items-center gap-1.5 pt-1">
                      <span className="rounded bg-slate-100 text-slate-600 text-[9px] font-bold px-1.5 py-0.5">
                        SMS
                      </span>
                    </div>
                  </div>
                </div>

                {/* Quick Reply Bar */}
                <div className="rounded-xl bg-white border border-slate-200 p-1.5 flex items-center gap-2">
                  <input
                    type="text"
                    disabled
                    placeholder="Répondre au lead..."
                    className="flex-1 text-[11px] bg-transparent border-0 px-2 text-slate-800 placeholder:text-slate-400 focus:outline-none"
                  />
                  <div
                    className="h-6 w-6 rounded-lg text-white flex items-center justify-center shadow-xs"
                    style={{ backgroundColor: primaryColor }}
                  >
                    <Send className="h-3 w-3" />
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 1 : PIPELINES & OPPORTUNITÉS */}
            {currentSlide === 1 && (
              <div className="flex-1 flex flex-col space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="text-xs font-bold text-slate-900">Pipeline Commercial</span>
                  <span className="text-[10px] font-bold text-teal-700">3 450 000 FCFA</span>
                </div>

                <div className="space-y-2">
                  <div className="rounded-lg bg-teal-50 border border-teal-200 p-2 text-slate-800 flex justify-between items-center text-[11px]">
                    <span className="font-bold">Nouveau Lead (4)</span>
                    <span className="font-semibold text-teal-800">1 200 000 F</span>
                  </div>

                  <div className="rounded-xl bg-white border border-slate-200 p-2.5 shadow-2xs space-y-1">
                    <div className="text-xs font-bold text-slate-900">Refonte Plateforme Web</div>
                    <div className="text-[10px] text-slate-500">Koffi & Associés</div>
                    <div className="flex items-center justify-between pt-1 text-[10px] font-semibold">
                      <span className="text-teal-700">750 000 FCFA</span>
                      <span className="text-slate-400">Mis à jour il y a 2h</span>
                    </div>
                  </div>

                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2 text-slate-800 flex justify-between items-center text-[11px]">
                    <span className="font-bold">Gagné (12)</span>
                    <span className="font-semibold text-emerald-800">8 900 000 F</span>
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 2 : CALENDRIER */}
            {currentSlide === 2 && (
              <div className="flex-1 flex flex-col space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="text-xs font-bold text-slate-900">Aujourd'hui, 24 Novembre</span>
                  <span className="text-[10px] text-teal-700 font-bold">3 RDV</span>
                </div>

                <div className="space-y-2">
                  <div className="rounded-xl border border-teal-200 bg-white p-2.5 shadow-2xs space-y-1">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-teal-700">
                      <Clock className="h-3 w-3" />
                      <span>10:30 - 11:15</span>
                    </div>
                    <div className="text-xs font-bold text-slate-900">Audit Prospect Express</div>
                    <div className="text-[10px] text-slate-500">Avec Marc Soro (Google Meet)</div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs space-y-1">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-600">
                      <Clock className="h-3 w-3" />
                      <span>14:00 - 14:30</span>
                    </div>
                    <div className="text-xs font-bold text-slate-900">Démonstration CRM Syncrolum</div>
                    <div className="text-[10px] text-slate-500">Avec Sarah Kouassi</div>
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 3 : REPUTATION */}
            {currentSlide === 3 && (
              <div className="flex-1 flex flex-col space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="text-xs font-bold text-slate-900">Avis & Témoignages</span>
                  <div className="flex items-center gap-1 text-[11px] font-bold text-amber-600">
                    <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                    <span>4.9 / 5</span>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">Yannick N’Goran</span>
                    <div className="flex text-amber-500">
                      {'★'.repeat(5)}
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600 italic">
                    « Équipe ultra réactive et plateforme complète. Nous avons doublé notre prise de rendez-vous en 3 semaines ! »
                  </p>
                  <div className="pt-1 flex items-center justify-between text-[10px]">
                    <span className="text-slate-400">Google Review</span>
                    <span className="text-teal-700 font-semibold inline-flex items-center gap-1">
                      <Sparkles className="h-2.5 w-2.5" />
                      Répondu par IA
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom App Navigation Bar */}
          <div className="h-12 border-t border-slate-200 bg-white grid grid-cols-4 items-center px-1">
            <button
              type="button"
              onClick={() => setCurrentSlide(0)}
              className={`flex flex-col items-center gap-0.5 text-[9px] font-bold ${
                currentSlide === 0 ? 'text-teal-700' : 'text-slate-400'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Messages</span>
            </button>
            <button
              type="button"
              onClick={() => setCurrentSlide(1)}
              className={`flex flex-col items-center gap-0.5 text-[9px] font-bold ${
                currentSlide === 1 ? 'text-teal-700' : 'text-slate-400'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" />
              <span>Pipelines</span>
            </button>
            <button
              type="button"
              onClick={() => setCurrentSlide(2)}
              className={`flex flex-col items-center gap-0.5 text-[9px] font-bold ${
                currentSlide === 2 ? 'text-teal-700' : 'text-slate-400'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>Agendas</span>
            </button>
            <button
              type="button"
              onClick={() => setCurrentSlide(3)}
              className={`flex flex-col items-center gap-0.5 text-[9px] font-bold ${
                currentSlide === 3 ? 'text-teal-700' : 'text-slate-400'
              }`}
            >
              <Star className="h-3.5 w-3.5" />
              <span>Avis</span>
            </button>
          </div>

          {/* Home Indicator bar */}
          <div className="h-4 bg-white flex justify-center items-center pb-1">
            <div className="h-1 w-24 rounded-full bg-slate-300" />
          </div>
        </div>
      </div>

      {/* Slide Navigation Controls */}
      <div className="mt-4 flex flex-col items-center gap-2 max-w-xs text-center">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={prevSlide}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 shadow-xs hover:bg-slate-50 transition"
            aria-label="Écran précédent"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-1.5">
            {SLIDES.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setCurrentSlide(i)}
                className={`h-2 rounded-full transition-all ${
                  currentSlide === i ? 'w-5 bg-teal-600' : 'w-2 bg-slate-300'
                }`}
                aria-label={`Aller au slide ${i + 1}`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={nextSlide}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 shadow-xs hover:bg-slate-50 transition"
            aria-label="Écran suivant"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div>
          <h4 className="text-xs font-bold text-slate-900">{slide.title}</h4>
          <p className="text-[11px] text-slate-500 leading-tight mt-0.5">
            {slide.description}
          </p>
        </div>
      </div>
    </div>
  );
}
