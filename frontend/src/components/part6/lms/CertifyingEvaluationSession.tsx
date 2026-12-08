/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState, useEffect, useId } from 'react';
import {
  Clock,
  Award,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  FileText,
  RotateCcw,
  Sparkles,
  Lock,
  BookmarkCheck,
  Send,
  Building2,
  User,
  Hash,
} from 'lucide-react';
import type { QuizQuestion, LearnerEvaluationSession } from '@/types/part6';
import {
  MOCK_QUIZ_QUESTIONS,
  MOCK_LEARNER_SESSION,
  MOCK_CLINICAL_LOCATION_PART6,
} from '@/lib/part6/mock-data';

interface CertifyingEvaluationSessionProps {
  initialSession?: LearnerEvaluationSession;
  questions?: QuizQuestion[];
  onComplete?: (result: { scorePct: number; passed: boolean }) => void;
}

export function CertifyingEvaluationSession({
  initialSession = MOCK_LEARNER_SESSION,
  questions = MOCK_QUIZ_QUESTIONS,
  onComplete,
}: CertifyingEvaluationSessionProps) {
  const [session, setSession] = useState<LearnerEvaluationSession>(initialSession);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>(
    initialSession.answers || { q1: 'opt_1b' },
  );
  const [personalNotes, setPersonalNotes] = useState<Record<string, string>>({
    q1: 'Noter l’argument fiscal SYSCOHADA pour l’entretien avec le DAF de la polyclinique.',
  });
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    initialSession.remainingSeconds || 842,
  );
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(true);
  const [showFeedback, setShowFeedback] = useState<boolean>(false);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);

  const notesId = useId();

  // Décompte dynamique du timer (15 min)
  useEffect(() => {
    if (!isTimerRunning || remainingSeconds <= 0 || isCompleted) return;
    const interval = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleFinishExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isTimerRunning, remainingSeconds, isCompleted]);

  const fallbackQ: QuizQuestion = questions[0] ?? {
    id: 'q1',
    number: 1,
    title: 'Question par défaut',
    points: 10,
    type: 'CHOICE_SINGLE',
    isRequired: true,
    situationVerbatim: '',
    questionText: 'Énoncé par défaut',
    options: [],
    pedagogicalFeedback: '',
  };
  const currentQ: QuizQuestion = questions[currentIndex] ?? fallbackQ;
  const selectedOptId = selectedAnswers[currentQ.id];
  const progressPct = Math.round(((currentIndex + 1) / questions.length) * 100);

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleSelectOption = (optId: string) => {
    setSelectedAnswers((prev) => ({ ...prev, [currentQ.id]: optId }));
    setShowFeedback(false);
  };

  const handleValidateCurrent = () => {
    setShowFeedback(true);
  };

  const handleNext = () => {
    setShowFeedback(false);
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      handleFinishExam();
    }
  };

  const handlePrev = () => {
    setShowFeedback(false);
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  const handleFinishExam = () => {
    setIsTimerRunning(false);
    setIsCompleted(true);
    let totalScore = 0;
    let maxPoints = 0;
    questions.forEach((q) => {
      maxPoints += q.points;
      const ans = selectedAnswers[q.id];
      const correctOpt = q.options.find((o) => o.isCorrect);
      if (ans && correctOpt && ans === correctOpt.id) {
        totalScore += q.points;
      }
    });
    const finalPct = Math.round((totalScore / maxPoints) * 100);
    if (onComplete) {
      onComplete({ scorePct: finalPct, passed: finalPct >= session.passingThresholdPct });
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      {/* 1. BANDEAU DE CONTEXTE D'IMPERSONATION & STATUT eIDAS */}
      <div className="bg-white border border-border-subtle rounded-xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary-surface border border-primary/20 flex items-center justify-center text-primary">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-primary px-2 py-0.5 bg-primary-surface rounded-full">
                Sous-compte : {MOCK_CLINICAL_LOCATION_PART6.externalLocationId}
              </span>
              <span className="text-xs text-text-secondary font-medium">
                {MOCK_CLINICAL_LOCATION_PART6.name}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="font-semibold text-text-primary text-sm">
                Session Certifiante eIDAS & Qualiopi
              </span>
              <span className="text-xs text-text-tertiary">·</span>
              <span className="text-xs text-text-secondary font-mono">
                Réf: {session.qualioPiCertificateRef}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 flex-wrap">
          {/* Apprenant */}
          <div className="flex items-center gap-2 px-3 py-1.5 bg-surface-muted rounded-lg border border-border-subtle text-xs">
            <User className="w-4 h-4 text-text-tertiary" />
            <span className="text-text-secondary">Apprenant :</span>
            <strong className="text-text-primary">{session.learnerName}</strong>
            <span className="text-primary font-mono text-[11px] bg-primary/10 px-1.5 py-0.5 rounded">
              {session.learnerRef}
            </span>
          </div>

          {/* XP & Tentative */}
          <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 rounded-lg border border-emerald-200 text-xs text-emerald-800">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            <span>
              XP : <strong>+{session.currentXp} pts</strong>
            </span>
            <span className="text-emerald-300">|</span>
            <span>
              Tentative{' '}
              <strong>
                {session.attemptNumber}/{session.maxAttempts}
              </strong>
            </span>
          </div>

          {/* Chronomètre direct */}
          <div
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg border font-mono text-xs font-bold transition-colors ${
              remainingSeconds < 180
                ? 'bg-rose-50 border-rose-300 text-rose-700 animate-pulse'
                : 'bg-amber-50 border-amber-300 text-amber-800'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{formatTimer(remainingSeconds)}</span>
          </div>
        </div>
      </div>

      {/* 2. BARRE DE PROGRESSION GLOBALE */}
      <div className="bg-white border border-border-subtle rounded-xl p-4 shadow-sm">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-medium text-text-secondary">
            Question <strong>{currentIndex + 1}</strong> sur <strong>{questions.length}</strong> (
            {progressPct}% complété)
          </span>
          <div className="flex items-center gap-2">
            <span className="text-text-tertiary">Seuil de validation :</span>
            <span className="font-semibold text-primary">{session.passingThresholdPct}%</span>
            <span className="text-text-tertiary font-mono text-[11px]">
              (Sceau SHA-256 : {session.sha256Seal.slice(0, 10)}...)
            </span>
          </div>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden flex">
          <div
            className="bg-primary h-2.5 transition-all duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* 3. GRILLE PRINCIPALE (QUESTION ACTIVE + PANNEAU LATÉRAL) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* COLONNE GAUCHE (8/12) : QUESTION & OPTIONS */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-border-subtle rounded-xl p-6 shadow-sm space-y-6">
            {/* Header Question */}
            <div className="border-b border-border-subtle pb-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-primary-surface text-primary border border-primary/20">
                  <BookmarkCheck className="w-3.5 h-3.5" />
                  Question {currentQ.number} · {currentQ.points} Points
                </span>
                <span className="text-xs font-mono text-text-tertiary">
                  {currentQ.eidasRequirementLabel || 'Critère Qualiopi 3.2'}
                </span>
              </div>
              <h2 className="text-lg font-bold text-text-primary">{currentQ.title}</h2>
            </div>

            {/* Verbatim / Situation Cas Pratique */}
            {currentQ.situationVerbatim && (
              <div className="bg-slate-50 border-l-4 border-primary rounded-r-lg p-4 text-sm text-text-secondary italic">
                <div className="flex items-center gap-2 text-xs font-semibold text-primary uppercase not-italic mb-1">
                  <FileText className="w-3.5 h-3.5" />
                  Mise en situation clinique / Cas réel :
                </div>
                {currentQ.situationVerbatim}
              </div>
            )}

            {/* Question Text */}
            <p className="text-sm font-semibold text-text-primary leading-relaxed">
              {currentQ.questionText}
            </p>

            {/* Options Radio Cards */}
            <div className="space-y-3">
              {currentQ.options.map((option) => {
                const isSelected = selectedOptId === option.id;
                let cardStyle = 'border-border-subtle hover:border-slate-300 hover:bg-slate-50/50';
                if (isSelected) {
                  cardStyle = 'border-primary bg-primary-surface/40 shadow-sm ring-1 ring-primary';
                }
                if (showFeedback) {
                  if (option.isCorrect) {
                    cardStyle =
                      'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500 text-emerald-950';
                  } else if (isSelected && !option.isCorrect) {
                    cardStyle = 'border-rose-500 bg-rose-50/70 ring-1 ring-rose-500 text-rose-950';
                  }
                }

                return (
                  <div
                    key={option.id}
                    onClick={() => handleSelectOption(option.id)}
                    className={`p-4 rounded-xl border transition-all cursor-pointer flex items-start gap-4 ${cardStyle}`}
                  >
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 transition-colors ${
                        isSelected
                          ? 'bg-primary text-white'
                          : 'bg-slate-100 text-text-secondary border border-border-subtle'
                      }`}
                    >
                      {option.label}
                    </div>
                    <div className="flex-1 space-y-1">
                      <p className="text-sm leading-snug">{option.text}</p>
                      {option.roiValue && (
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-100/60 px-2 py-0.5 rounded">
                          <Sparkles className="w-3 h-3" />
                          Gain financier simulé :{' '}
                          {new Intl.NumberFormat('fr-FR').format(option.roiValue)} XOF
                        </div>
                      )}
                      {showFeedback && (
                        <p
                          className={`text-xs mt-2 pt-2 border-t font-medium ${
                            option.isCorrect
                              ? 'text-emerald-800 border-emerald-200'
                              : 'text-rose-700 border-rose-200'
                          }`}
                        >
                          {option.isCorrect ? '✓ ' : '✕ '} {option.feedback}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bloc Feedback Pédagogique Étendu Qualiopi */}
            {showFeedback && currentQ.pedagogicalFeedback && (
              <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-4 text-xs text-amber-900 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-amber-800">
                  <ShieldCheck className="w-4 h-4 text-amber-600" />
                  Débriefing Pédagogique & Référentiel SYSCOHADA :
                </div>
                <p className="leading-relaxed">{currentQ.pedagogicalFeedback}</p>
              </div>
            )}

            {/* Prise de notes personnelles de l'apprenant */}
            <div className="space-y-1.5 pt-2 border-t border-border-subtle">
              <label
                htmlFor={notesId}
                className="text-xs font-medium text-text-secondary flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5 text-text-tertiary" />
                Notes de réflexion personnelle (conservées dans le relevé d’évaluation) :
              </label>
              <textarea
                id={notesId}
                rows={2}
                value={personalNotes[currentQ.id] || ''}
                onChange={(e) =>
                  setPersonalNotes((prev) => ({ ...prev, [currentQ.id]: e.target.value }))
                }
                placeholder="Indiquez vos remarques ou points clés à retenir pour le grand oral..."
                className="w-full text-xs p-3 rounded-lg border border-border-subtle bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
              />
            </div>

            {/* Actions de navigation */}
            <div className="flex items-center justify-between pt-4 border-t border-border-subtle">
              <button
                type="button"
                onClick={handlePrev}
                disabled={currentIndex === 0}
                className="px-4 py-2 rounded-lg border border-border-subtle text-xs font-semibold text-text-secondary hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5"
              >
                <ChevronLeft className="w-4 h-4" />
                Question précédente
              </button>

              <div className="flex items-center gap-3">
                {!showFeedback && (
                  <button
                    type="button"
                    onClick={handleValidateCurrent}
                    disabled={!selectedOptId}
                    className="px-4 py-2 rounded-lg border border-primary/30 text-xs font-semibold text-primary hover:bg-primary-surface disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5"
                  >
                    Vérifier l&apos;arbitrage
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleNext}
                  className="px-5 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-sm flex items-center gap-1.5 transition-colors"
                >
                  {currentIndex === questions.length - 1 ? (
                    <>
                      <Send className="w-4 h-4" />
                      Finaliser l&apos;évaluation
                    </>
                  ) : (
                    <>
                      Question suivante
                      <ChevronRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* COLONNE DROITE (4/12) : MATRICE DE NAVIGATION & TRAÇABILITÉ eIDAS */}
        <div className="lg:col-span-4 space-y-6">
          {/* Matrice des Questions 1 à 8 */}
          <div className="bg-white border border-border-subtle rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <h3 className="text-sm font-bold text-text-primary flex items-center gap-2">
                <Hash className="w-4 h-4 text-primary" />
                Matrice des Questions ({questions.length})
              </h3>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                Qualiopi v2.4
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2.5">
              {questions.map((q, idx) => {
                const isCurrent = idx === currentIndex;
                const isAnswered = !!selectedAnswers[q.id];
                let btnClass =
                  'bg-slate-50 text-text-secondary border-border-subtle hover:bg-slate-100';
                if (isCurrent) {
                  btnClass =
                    'bg-primary text-white border-primary shadow-sm ring-2 ring-primary/20';
                } else if (isAnswered) {
                  btnClass = 'bg-emerald-50 text-emerald-800 border-emerald-300 font-semibold';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setShowFeedback(false);
                      setCurrentIndex(idx);
                    }}
                    className={`h-11 rounded-lg border text-xs font-mono font-medium flex flex-col items-center justify-center transition-all ${btnClass}`}
                  >
                    <span>Q{q.number}</span>
                    <span className="text-[10px] opacity-80">{q.points} pts</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 text-xs text-text-tertiary space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                <span>Question active en cours d&apos;examen</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span>Réponse enregistrée</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                <span>En attente de traitement</span>
              </div>
            </div>
          </div>

          {/* Volet de Conformité Réglementaire eIDAS & Audit */}
          <div className="bg-slate-50 border border-border-subtle rounded-xl p-5 space-y-3.5 text-xs">
            <div className="flex items-center gap-2 text-primary font-bold text-sm">
              <ShieldCheck className="w-4 h-4" />
              Garantie de Traçabilité eIDAS
            </div>

            <p className="text-text-secondary leading-relaxed">
              Toutes les interactions, changements de réponses et horodatages sont scellés par un
              jeton cryptographique conforme au règlement européen eIDAS et aux critères de contrôle
              Qualiopi.
            </p>

            <div className="space-y-2 pt-2 border-t border-border-subtle font-mono text-[11px] text-text-secondary">
              <div className="flex justify-between">
                <span className="text-text-tertiary">Session Token :</span>
                <span className="font-semibold text-text-primary">{session.eidasToken}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-tertiary">Horodatage :</span>
                <span>2026-11-27 10:14:02 UTC</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-tertiary">IP d&apos;Origine :</span>
                <span>185.190.22.41 (Abidjan)</span>
              </div>
              <div className="truncate">
                <span className="text-text-tertiary">Scellement SHA-256 :</span>
                <div className="text-[10px] text-primary truncate mt-0.5">{session.sha256Seal}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
