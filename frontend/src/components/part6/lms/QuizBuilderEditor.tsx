/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  MoveUp,
  MoveDown,
  Save,
  Rocket,
  ShieldCheck,
  CheckCircle,
  AlertTriangle,
  HelpCircle,
  FileText,
  Sliders,
  Hash,
  Eye,
  CheckCircle2,
  Copy,
  Layers,
} from 'lucide-react';
import type { QuizQuestion, QuizConfig, QuizQuestionType } from '@/types/part6';
import { MOCK_QUIZ_CONFIG, MOCK_QUIZ_QUESTIONS } from '@/lib/part6/mock-data';

interface QuizBuilderEditorProps {
  initialConfig?: QuizConfig;
  initialQuestions?: QuizQuestion[];
  onDeploy?: (updatedConfig: QuizConfig, updatedQuestions: QuizQuestion[]) => void;
}

export function QuizBuilderEditor({
  initialConfig = MOCK_QUIZ_CONFIG,
  initialQuestions = MOCK_QUIZ_QUESTIONS,
  onDeploy,
}: QuizBuilderEditorProps) {
  const [config, setConfig] = useState<QuizConfig>(initialConfig);
  const [questions, setQuestions] = useState<QuizQuestion[]>(initialQuestions);
  const [activeQuestionId, setActiveQuestionId] = useState<string>(initialQuestions[0]?.id || 'q1');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  const fallbackQ: QuizQuestion = questions[0] ?? {
    id: 'q1',
    number: 1,
    title: 'Question 1',
    points: 10,
    type: 'CHOICE_SINGLE',
    isRequired: true,
    situationVerbatim: '',
    questionText: '',
    options: [],
    pedagogicalFeedback: '',
  };

  const activeQuestion: QuizQuestion =
    questions.find((q) => q.id === activeQuestionId) ?? fallbackQ;

  const questionTypes: { value: QuizQuestionType; label: string }[] = [
    { value: 'CHOICE_SINGLE', label: 'Choix Unique (QCM Standard)' },
    { value: 'CHOICE_MULTIPLE', label: 'Choix Multiple (Plusieurs Réponses)' },
    { value: 'VIDEO_CASE', label: 'Étude de Cas Vidéo' },
    { value: 'NUMERIC_ROI', label: 'Calcul Numérique & Rentabilité ROI' },
    { value: 'TRUE_FALSE', label: 'Vrai ou Faux' },
    { value: 'BRANCHING_SCENARIO', label: 'Scénario à Embranchements' },
  ];

  const handleUpdateActiveQuestion = (patch: Partial<QuizQuestion>) => {
    setQuestions((prev) => prev.map((q) => (q.id === activeQuestion.id ? { ...q, ...patch } : q)));
  };

  const handleUpdateOption = (
    optIndex: number,
    field: 'text' | 'feedback' | 'isCorrect' | 'roiValue',
    value: string | boolean | number,
  ) => {
    const currentOpt = activeQuestion.options[optIndex];
    if (!currentOpt) return;
    const updatedOptions = [...activeQuestion.options];
    if (field === 'isCorrect' && activeQuestion.type === 'CHOICE_SINGLE') {
      // Un seul choix correct
      updatedOptions.forEach((opt, idx) => {
        opt.isCorrect = idx === optIndex;
      });
    } else {
      updatedOptions[optIndex] = {
        ...currentOpt,
        [field]: value,
      };
    }
    handleUpdateActiveQuestion({ options: updatedOptions });
  };

  const handleMoveQuestion = (index: number, direction: 'UP' | 'DOWN') => {
    if (
      (direction === 'UP' && index === 0) ||
      (direction === 'DOWN' && index === questions.length - 1)
    ) {
      return;
    }
    const targetIdx = direction === 'UP' ? index - 1 : index + 1;
    const itemA = questions[index];
    const itemB = questions[targetIdx];
    if (!itemA || !itemB) return;

    const reordered = [...questions];
    reordered[index] = itemB;
    reordered[targetIdx] = itemA;

    // Recalculer les numéros
    const renumbered = reordered.map((q, idx) => ({ ...q, number: idx + 1 }));
    setQuestions(renumbered);
  };

  const handleAddQuestion = () => {
    const newNum = questions.length + 1;
    const newQ: QuizQuestion = {
      id: `q_${Date.now()}`,
      number: newNum,
      title: `Nouvelle Question ${newNum}`,
      points: 10,
      type: 'CHOICE_SINGLE',
      isRequired: true,
      situationVerbatim: '',
      questionText: 'Énoncez ici la problématique ou la question à résoudre...',
      options: [
        {
          id: `opt_${Date.now()}_a`,
          label: 'A',
          text: 'Option A',
          isCorrect: true,
          feedback: 'Bonne réponse !',
        },
        {
          id: `opt_${Date.now()}_b`,
          label: 'B',
          text: 'Option B',
          isCorrect: false,
          feedback: 'Mauvaise réponse.',
        },
      ],
      pedagogicalFeedback:
        '{{feedback.pedagogique}} : Explication détaillée des concepts sous-jacents.',
      eidasRequirementLabel: 'Certification Qualiopi Criterium 3.2',
    };
    setQuestions((prev) => [...prev, newQ]);
    setActiveQuestionId(newQ.id);
  };

  const handleDeleteQuestion = (id: string) => {
    if (questions.length <= 1) return;
    const filtered = questions.filter((q) => q.id !== id);
    const renumbered = filtered.map((q, idx) => ({ ...q, number: idx + 1 }));
    setQuestions(renumbered);
    if (activeQuestionId === id && renumbered[0]) {
      setActiveQuestionId(renumbered[0].id);
    }
  };

  const handleDeployProduction = () => {
    setIsSaving(true);
    setTimeout(() => {
      // Générer une empreinte SHA-256 factice
      const newHash = Array.from({ length: 64 }, () =>
        Math.floor(Math.random() * 16).toString(16),
      ).join('');
      const updatedConfig: QuizConfig = {
        ...config,
        status: 'DEPLOYED_PRODUCTION',
        questionsCount: questions.length,
        maxPoints: questions.reduce((sum, q) => sum + q.points, 0),
        sha256Hash: newHash,
      };
      setConfig(updatedConfig);
      setIsSaving(false);
      setSaveSuccessMsg('Quiz déployé en production avec scellement SHA-256 !');
      setTimeout(() => setSaveSuccessMsg(null), 4000);
      if (onDeploy) onDeploy(updatedConfig, questions);
    }, 800);
  };

  const totalPoints = questions.reduce((acc, q) => acc + q.points, 0);

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      {/* 1. EN-TÊTE CONFIGURATION & DÉPLOIEMENT */}
      <div className="bg-white border border-border-subtle rounded-xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-bold text-text-primary">
              Éditeur de Quiz Certifiant Qualiopi & eIDAS
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-primary/10 text-primary border border-primary/20">
              {config.version}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                config.status === 'DEPLOYED_PRODUCTION'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border border-amber-200'
              }`}
            >
              {config.status === 'DEPLOYED_PRODUCTION' ? '✓ En Production' : 'Brouillon'}
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs text-text-secondary flex-wrap">
            <span>
              Total : <strong>{questions.length} questions</strong> ({totalPoints} points)
            </span>
            <span>·</span>
            <span>
              Seuil de validation : <strong>{config.passingThresholdPct}%</strong>
            </span>
            <span>·</span>
            <span>
              Durée maximale : <strong>{config.durationMinutes} minutes</strong>
            </span>
            <span>·</span>
            <span className="font-mono text-text-tertiary">
              SHA-256 : {config.sha256Hash.slice(0, 16)}...
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleAddQuestion}
            className="px-3.5 py-2 rounded-lg border border-border-subtle text-xs font-semibold text-text-secondary hover:bg-slate-50 flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4 text-primary" />
            Ajouter une question
          </button>

          <button
            type="button"
            onClick={handleDeployProduction}
            disabled={isSaving}
            className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-sm flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <Rocket className="w-4 h-4" />
            {isSaving ? 'Scellement...' : 'Déployer en Production (SHA-256)'}
          </button>
        </div>
      </div>

      {saveSuccessMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          {saveSuccessMsg}
        </div>
      )}

      {/* 2. ÉDITEUR PRINCIPAL : GRILLE LISTE QUESTIONS + FORMULAIRE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* COLONNE GAUCHE (4/12) : LISTE RÉORDONNABLE DES QUESTIONS */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-text-tertiary px-1">
            <span>Ordre des Questions ({questions.length})</span>
            <span>Barème</span>
          </div>

          <div className="space-y-2">
            {questions.map((q, idx) => {
              const isActive = q.id === activeQuestion.id;
              return (
                <div
                  key={q.id}
                  onClick={() => setActiveQuestionId(q.id)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                    isActive
                      ? 'border-primary bg-primary-surface/50 shadow-sm ring-1 ring-primary'
                      : 'border-border-subtle bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-md bg-slate-100 text-text-secondary font-mono text-xs font-bold flex items-center justify-center shrink-0">
                      {q.number}
                    </span>
                    <div className="truncate">
                      <p className="text-xs font-semibold text-text-primary truncate">{q.title}</p>
                      <span className="text-[11px] text-text-tertiary">
                        {q.options.length} options · {q.type.replace('_', ' ')}
                      </span>
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-1 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="text-xs font-semibold font-mono text-primary bg-primary/10 px-2 py-0.5 rounded mr-1">
                      {q.points} pt{q.points > 1 ? 's' : ''}
                    </span>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveQuestion(idx, 'UP')}
                      className="p-1 text-text-tertiary hover:text-text-primary disabled:opacity-20"
                      title="Monter"
                    >
                      <MoveUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === questions.length - 1}
                      onClick={() => handleMoveQuestion(idx, 'DOWN')}
                      className="p-1 text-text-tertiary hover:text-text-primary disabled:opacity-20"
                      title="Descendre"
                    >
                      <MoveDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={questions.length <= 1}
                      onClick={() => handleDeleteQuestion(q.id)}
                      className="p-1 text-rose-500 hover:text-rose-700 disabled:opacity-20"
                      title="Supprimer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* COLONNE DROITE (8/12) : FORMULAIRE D'ÉDITION DE LA QUESTION ACTIVE */}
        <div className="lg:col-span-8 bg-white border border-border-subtle rounded-xl p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-border-subtle pb-4">
            <div>
              <span className="text-xs font-semibold text-primary uppercase">
                Paramétrage de la Question {activeQuestion.number}
              </span>
              <h2 className="text-base font-bold text-text-primary mt-0.5">
                {activeQuestion.title}
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 text-xs text-text-secondary">
                <Hash className="w-4 h-4 text-text-tertiary" />
                <span>Points :</span>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={activeQuestion.points}
                  onChange={(e) =>
                    handleUpdateActiveQuestion({ points: Number(e.target.value) || 1 })
                  }
                  className="w-16 px-2 py-1 border border-border-subtle rounded-md text-xs font-mono font-bold text-center"
                />
              </div>
            </div>
          </div>

          {/* Intitulé & Type */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-text-secondary">
                Titre court de la question :
              </label>
              <input
                type="text"
                value={activeQuestion.title}
                onChange={(e) => handleUpdateActiveQuestion({ title: e.target.value })}
                className="w-full text-xs p-2.5 rounded-lg border border-border-subtle focus:ring-1 focus:ring-primary focus:border-primary"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-text-secondary">
                Type d&apos;interaction :
              </label>
              <select
                value={activeQuestion.type}
                onChange={(e) =>
                  handleUpdateActiveQuestion({ type: e.target.value as QuizQuestionType })
                }
                className="w-full text-xs p-2.5 rounded-lg border border-border-subtle bg-white focus:ring-1 focus:ring-primary focus:border-primary"
              >
                {questionTypes.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Verbatim Situation */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-text-tertiary" />
              Mise en situation clinique ou Verbatim (optionnel) :
            </label>
            <textarea
              rows={3}
              value={activeQuestion.situationVerbatim || ''}
              onChange={(e) => handleUpdateActiveQuestion({ situationVerbatim: e.target.value })}
              placeholder="Ex: Le Directeur Administratif et Financier (DAF) refuse votre offre logicielle..."
              className="w-full text-xs p-3 rounded-lg border border-border-subtle bg-slate-50 focus:bg-white focus:ring-1 focus:ring-primary focus:border-primary"
            />
          </div>

          {/* Énoncé Précis de la Question */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-text-secondary">
              Énoncé complet de la question posée à l&apos;apprenant :
            </label>
            <textarea
              rows={2}
              value={activeQuestion.questionText}
              onChange={(e) => handleUpdateActiveQuestion({ questionText: e.target.value })}
              className="w-full text-xs p-3 rounded-lg border border-border-subtle focus:ring-1 focus:ring-primary focus:border-primary font-medium"
            />
          </div>

          {/* Options de réponse avec scoring et feedback */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-text-secondary border-b border-border-subtle pb-2">
              <span>Options de Réponse ({activeQuestion.options.length})</span>
              <span className="text-[11px] text-text-tertiary">
                Cochez la bonne réponse pour le calcul du score automatique
              </span>
            </div>

            {activeQuestion.options.map((option, optIdx) => (
              <div
                key={option.id}
                className="p-3.5 rounded-xl border border-border-subtle bg-slate-50/50 space-y-2.5"
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name={`correct_${activeQuestion.id}`}
                    checked={option.isCorrect}
                    onChange={() => handleUpdateOption(optIdx, 'isCorrect', true)}
                    className="w-4 h-4 text-primary focus:ring-primary"
                    title="Définir comme bonne réponse"
                  />
                  <span className="w-6 h-6 rounded-full bg-white border border-border-subtle font-bold text-xs flex items-center justify-center">
                    {option.label}
                  </span>
                  <input
                    type="text"
                    value={option.text}
                    onChange={(e) => handleUpdateOption(optIdx, 'text', e.target.value)}
                    placeholder={`Texte de l'option ${option.label}`}
                    className="flex-1 text-xs p-2 rounded-lg border border-border-subtle bg-white focus:ring-1 focus:ring-primary"
                  />
                  {option.isCorrect && (
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800">
                      Bonne réponse
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pl-9">
                  <div className="md:col-span-8">
                    <input
                      type="text"
                      value={option.feedback}
                      onChange={(e) => handleUpdateOption(optIdx, 'feedback', e.target.value)}
                      placeholder="Feedback immédiat affiché à l'apprenant pour cette option..."
                      className="w-full text-xs p-1.5 rounded border border-border-subtle bg-white text-text-secondary"
                    />
                  </div>
                  <div className="md:col-span-4">
                    <input
                      type="number"
                      value={option.roiValue || ''}
                      onChange={(e) =>
                        handleUpdateOption(optIdx, 'roiValue', Number(e.target.value) || 0)
                      }
                      placeholder="Gain ROI XOF (optionnel)"
                      className="w-full text-xs p-1.5 rounded border border-border-subtle bg-white font-mono text-emerald-700"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Débriefing Pédagogique Étendu & Qualiopi */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-border-subtle">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                Explication globale `&#123;&#123;feedback.pedagogique&#125;&#125;` :
              </label>
              <textarea
                rows={3}
                value={activeQuestion.pedagogicalFeedback}
                onChange={(e) =>
                  handleUpdateActiveQuestion({ pedagogicalFeedback: e.target.value })
                }
                className="w-full text-xs p-2.5 rounded-lg border border-border-subtle bg-slate-50 focus:bg-white focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-secondary">
                  Exigence Qualiopi / eIDAS :
                </label>
                <input
                  type="text"
                  value={activeQuestion.eidasRequirementLabel || ''}
                  onChange={(e) =>
                    handleUpdateActiveQuestion({ eidasRequirementLabel: e.target.value })
                  }
                  className="w-full text-xs p-2 rounded-lg border border-border-subtle"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-secondary">
                  Référence Mémo / Fiche réflexe :
                </label>
                <input
                  type="text"
                  value={activeQuestion.memoRef || ''}
                  onChange={(e) => handleUpdateActiveQuestion({ memoRef: e.target.value })}
                  className="w-full text-xs p-2 rounded-lg border border-border-subtle font-mono"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
