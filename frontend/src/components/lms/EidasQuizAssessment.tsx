'use client';

import React, { useEffect, useState } from 'react';
import { QUIZ_CASE_2_6 } from '@/data/lmsMockData';

interface EidasQuizAssessmentProps {
  onBackToCourse?: () => void;
}

export function EidasQuizAssessment({ onBackToCourse }: EidasQuizAssessmentProps) {
  const [selectedOption, setSelectedOption] = useState<string>('B');
  const [notes, setNotes] = useState<string>('');
  const [remainingSeconds, setRemainingSeconds] = useState<number>(14 * 60 + 42);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [submittedFeedback, setSubmittedFeedback] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const minutes = Math.floor(remainingSeconds / 60)
    .toString()
    .padStart(2, '0');
  const seconds = (remainingSeconds % 60).toString().padStart(2, '0');

  const activeChoice = QUIZ_CASE_2_6.options.find((opt) => opt.id === selectedOption);

  const handleValidateStep = () => {
    if (!activeChoice) return;
    setSubmittedFeedback(activeChoice.feedback);
    if (currentQuestionIndex < 7) {
      setCurrentQuestionIndex((prev) => prev + 1);
    }
  };

  return (
    <div className="space-y-5">
      {/* Barre d'état de session d'évaluation */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-3 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToCourse}
            className="text-xs font-medium text-slate-600 hover:text-slate-900 flex items-center gap-1.5"
          >
            <span>←</span>
            <span>Retour au programme</span>
          </button>
          <span className="text-slate-300">|</span>
          <span className="text-xs font-semibold text-slate-900 truncate">
            Module 2 : Négociation Grands Comptes
          </span>
        </div>

        {/* Progression segmentée 8 questions */}
        <div className="flex flex-col gap-1.5 w-full md:w-72">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-900">
              Question {currentQuestionIndex + 1} sur 8
            </span>
            <span className="text-slate-500 tabular-nums">
              {(((currentQuestionIndex + 1) / 8) * 100).toFixed(1)}% validé
            </span>
          </div>
          <div className="grid grid-cols-8 gap-1.5">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className={`h-1.5 rounded-full transition-colors ${
                  idx <= currentQuestionIndex ? 'bg-[#00685f]' : 'bg-slate-200'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Chronomètre & XP */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1.5 bg-slate-100 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold text-slate-900 tabular-nums">
            <span>⏱</span>
            <span>
              {minutes}:{seconds}
            </span>
            <span className="font-sans font-normal text-slate-500">restantes</span>
          </div>
          <div className="bg-[#F0FDFA] text-[#00685f] px-2.5 py-1.5 rounded-lg text-xs font-semibold tabular-nums">
            +75 XP
          </div>
          <div className="hidden xl:flex flex-col text-right leading-tight">
            <span className="text-xs font-semibold text-slate-900">Aminata Bamba</span>
            <span className="text-[10px] font-mono text-slate-500">MEM-89201</span>
          </div>
        </div>
      </div>

      {/* Grille Principale : Cas pratique + Panneau Qualiopi/eIDAS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-5">
          {/* En-tête du cas pratique */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 relative overflow-hidden shadow-xs">
            <div className="absolute top-0 start-0 bottom-0 w-1 bg-[#00685f]" />
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="px-2.5 py-0.5 rounded text-[11px] font-semibold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                ✓ Évaluation certifiante eIDAS
              </span>
              <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-600">
                Chronométré (15 min max)
              </span>
              <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-600">
                Coeff. 3 • Module Négociation
              </span>
            </div>

            <h2 className="text-lg font-bold text-slate-900">{QUIZ_CASE_2_6.title}</h2>
            <p className="text-xs text-slate-600 mt-1">
              Appliquez la matrice de réfutation haute valeur et l&apos;arbitrage financier face aux
              décideurs C-Level.
            </p>

            {/* Encadré Verbatim */}
            <div className="mt-4 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold uppercase tracking-wider text-slate-500">
                  Mise en situation réelle • Transcription Verbatim
                </span>
                <span className="font-mono bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-600">
                  {QUIZ_CASE_2_6.sectorContext}
                </span>
              </div>
              <blockquote className="text-sm text-slate-800 italic ps-3 border-s-2 border-[#00685f] leading-relaxed">
                {QUIZ_CASE_2_6.verbatimScenario}
              </blockquote>
            </div>

            <p className="mt-4 text-xs text-slate-600">{QUIZ_CASE_2_6.instruction}</p>
          </div>

          {/* Options interactives */}
          <div className="space-y-3" role="radiogroup">
            {QUIZ_CASE_2_6.options.map((opt) => {
              const isSelected = selectedOption === opt.id;
              return (
                <label
                  key={opt.id}
                  onClick={() => setSelectedOption(opt.id)}
                  className={`block cursor-pointer rounded-xl p-5 border transition-all ${
                    isSelected
                      ? 'bg-[#F0FDFA] border-[#00685f] shadow-xs'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <input
                      type="radio"
                      name="closing_strategy"
                      checked={isSelected}
                      onChange={() => setSelectedOption(opt.id)}
                      className="mt-1 accent-[#00685f]"
                    />
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-sm font-semibold ${
                              isSelected ? 'text-[#00685f]' : 'text-slate-900'
                            }`}
                          >
                            {opt.label}
                          </span>
                          {isSelected && (
                            <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-white text-[#00685f] border border-teal-200">
                              ✓ Votre choix
                            </span>
                          )}
                        </div>
                        <span
                          className={`text-xs px-2 py-0.5 rounded ${
                            opt.id === 'C'
                              ? 'bg-red-50 text-red-700'
                              : isSelected
                                ? 'bg-white text-[#00685f] font-medium'
                                : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {opt.tag}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed">{opt.text}</p>
                      {opt.hint && isSelected && (
                        <p className="text-xs text-[#00685f] pt-1 font-medium">{opt.hint}</p>
                      )}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>

          {submittedFeedback && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
              <strong>Retour pédagogique immédiat :</strong> {submittedFeedback}
            </div>
          )}

          {/* Notes de réflexion personnelle */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <label htmlFor="defense-notes" className="text-xs font-semibold text-slate-900">
                Notes de réflexion personnelle & arguments clés (Optionnel)
              </label>
              <span className="text-[11px] text-slate-500">
                Conservé pour le débriefing individuel
              </span>
            </div>
            <textarea
              id="defense-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Exemple : Rappeler au DAF le coût journalier d'un dossier patient rejeté vs la redevance mensuelle Syncrolum..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#00685f]"
            />
          </div>

          {/* Barre d'actions */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-slate-600">
              <strong className="text-slate-900">Tentative 1 sur 3 autorisées</strong> • Seuil
              d&apos;obtention : <strong className="text-slate-900">80%</strong> (6/8 réponses)
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium"
              >
                Mettre en pause
              </button>
              <button
                type="button"
                onClick={handleValidateStep}
                className="px-5 py-2 rounded-lg bg-[#00685f] hover:bg-[#0F766E] text-white text-xs font-semibold shadow-xs"
              >
                Valider et passer à la Question {Math.min(currentQuestionIndex + 2, 8)} →
              </button>
            </div>
          </div>
        </div>

        {/* Colonne latérale : Rappel méthodologique & Traçabilité eIDAS */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">Rappel Méthodologique</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {QUIZ_CASE_2_6.masterExplanation}
            </p>
            <div className="bg-slate-50 rounded-lg p-3 space-y-1.5 text-xs text-slate-700">
              <p>Règle #1 : Ne jamais négocier avant d&apos;avoir qualifié l&apos;alternative.</p>
              <p>Règle #2 : Isoler le budget pour vérifier l&apos;adhésion technique.</p>
              <p>Règle #3 : Convertir les économies en jours de recouvrement.</p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5 text-xs text-slate-600">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Audit & Traçabilité
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>
            <p>
              Conformité <strong>Qualiopi Critère 4</strong> : Traçabilité des acquis et assiduité
              en direct.
            </p>
            <p>Scellement SHA-256 horodaté généré automatiquement à la soumission finale.</p>
            <p>
              Token apprenant :{' '}
              <code className="font-mono text-[11px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-900">
                eIDAS-FR-2024-89201-B
              </code>
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-slate-900">Sommaire du Quiz</h4>
              <span className="text-xs text-slate-500">{currentQuestionIndex + 1} / 8</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {Array.from({ length: 8 }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCurrentQuestionIndex(idx)}
                  className={`h-9 rounded-lg text-xs font-semibold transition-colors ${
                    idx === currentQuestionIndex
                      ? 'bg-[#00685f] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Q{idx + 1}
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
