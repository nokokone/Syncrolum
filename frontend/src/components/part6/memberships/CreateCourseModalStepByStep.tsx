/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState } from 'react';
import {
  X,
  ChevronRight,
  ChevronLeft,
  CheckCircle,
  BookOpen,
  Layers,
  CreditCard,
  ShieldCheck,
  Plus,
  Trash2,
  Upload,
  Sparkles,
} from 'lucide-react';
import type { CourseItem, CourseLevel } from '@/types/part6';

interface CreateCourseModalStepByStepProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateCourse?: (course: CourseItem) => void;
}

export function CreateCourseModalStepByStep({
  isOpen,
  onClose,
  onCreateCourse,
}: CreateCourseModalStepByStepProps) {
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Form State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Santé & Clinique');
  const [level, setLevel] = useState<CourseLevel>('INTERMEDIAIRE');
  const [instructorName, setInstructorName] = useState('Dr. Amadou Kouassi');
  const [instructorTitle, setInstructorTitle] = useState('Chirurgien & Formateur Télémédecine');
  const [durationLabel, setDurationLabel] = useState('6 Semaines (18h)');
  const [modulesCount, setModulesCount] = useState<number>(4);
  const [priceXof, setPriceXof] = useState<number>(150000);
  const [billingModel, setBillingModel] = useState<'ONE_TIME' | 'INSTALLMENTS' | 'SUBSCRIPTION'>(
    'ONE_TIME',
  );
  const [isCertifyingEidas, setIsCertifyingEidas] = useState(true);
  const [passingThresholdPct, setPassingThresholdPct] = useState(80);

  if (!isOpen) return null;

  const handleFinish = () => {
    const newCourse: CourseItem = {
      id: `course_${Date.now()}`,
      title: title || 'Nouveau Parcours Certifiant',
      slug: (title || 'nouveau-parcours').toLowerCase().replace(/\s+/g, '-'),
      instructorName,
      instructorTitle,
      category,
      level,
      durationLabel,
      coverImageUrl:
        'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&auto=format&fit=crop&q=80',
      modulesCount,
      lessonsCount: modulesCount * 3,
      enrolledCount: 0,
      completionRatePct: 0,
      isCertifyingEidas,
      dripScheduleLabel: 'Délivrance Hebdomadaire (Drip J+7)',
      hasDedicatedCommunity: true,
      priceXof,
      priceEur: Math.round(priceXof / 655.957),
      status: 'ACTIVE',
    };
    if (onCreateCourse) onCreateCourse(newCourse);
    onClose();
  };

  const steps = [
    { num: 1, label: 'Général', icon: BookOpen },
    { num: 2, label: 'Modules & Leçons', icon: Layers },
    { num: 3, label: 'Tarifs & Dunning', icon: CreditCard },
    { num: 4, label: 'eIDAS & Qualiopi', icon: ShieldCheck },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-xl border border-border-subtle w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* En-tête Modale */}
        <div className="p-5 border-b border-border-subtle flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-text-primary">Créer un Parcours Certifiant</h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Étape {currentStep} sur 4 · Configuration complète du programme
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-text-tertiary hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Indicateur d'Étapes */}
        <div className="px-6 py-3 bg-slate-50 border-b border-border-subtle flex items-center justify-between">
          {steps.map((st, idx) => {
            const Icon = st.icon;
            const isCurrent = st.num === currentStep;
            const isDone = st.num < currentStep;
            return (
              <div key={st.num} className="flex items-center gap-2">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                    isDone
                      ? 'bg-emerald-600 text-white'
                      : isCurrent
                        ? 'bg-primary text-white ring-2 ring-primary/20'
                        : 'bg-slate-200 text-text-secondary'
                  }`}
                >
                  {isDone ? '✓' : st.num}
                </div>
                <span
                  className={`text-xs font-medium hidden sm:inline ${
                    isCurrent ? 'text-primary font-bold' : 'text-text-secondary'
                  }`}
                >
                  {st.label}
                </span>
                {idx < steps.length - 1 && <ChevronRight className="w-4 h-4 text-slate-300 ml-2" />}
              </div>
            );
          })}
        </div>

        {/* Contenu Déroulant */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {/* ÉTAPE 1 : GÉNÉRAL */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-secondary">
                  Intitulé du Parcours :
                </label>
                <input
                  type="text"
                  placeholder="Ex : Négociation & Arbitrage Budgétaire DAF Santé"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-border-subtle focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-text-secondary">
                    Catégorie Thématique :
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-border-subtle bg-white"
                  >
                    <option value="Santé & Clinique">Santé & Clinique</option>
                    <option value="Facturation & DGI">Facturation & DGI</option>
                    <option value="Médical & Téléconsultation">Médical & Téléconsultation</option>
                    <option value="Management">Management Hospitalier</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-text-secondary">
                    Niveau Recommandé :
                  </label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value as CourseLevel)}
                    className="w-full text-xs p-2.5 rounded-lg border border-border-subtle bg-white"
                  >
                    <option value="DEBUTANT">Débutant</option>
                    <option value="INTERMEDIAIRE">Intermédiaire</option>
                    <option value="AVANCE">Avancé</option>
                    <option value="EXPERT">Expert</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-text-secondary">
                    Formateur Principal :
                  </label>
                  <input
                    type="text"
                    value={instructorName}
                    onChange={(e) => setInstructorName(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-border-subtle"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-text-secondary">
                    Titre Professionnel :
                  </label>
                  <input
                    type="text"
                    value={instructorTitle}
                    onChange={(e) => setInstructorTitle(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-border-subtle"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ÉTAPE 2 : MODULES & LEÇONS */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-text-primary">
                  Structure modulaire ({modulesCount} modules prévus)
                </span>
                <button
                  type="button"
                  onClick={() => setModulesCount((p) => p + 1)}
                  className="px-2.5 py-1 rounded bg-primary-surface text-primary font-semibold text-xs flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Ajouter un module
                </button>
              </div>

              <div className="space-y-2.5">
                {Array.from({ length: modulesCount }).map((_, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-lg border border-border-subtle bg-slate-50 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded bg-primary text-white font-bold flex items-center justify-center text-[11px]">
                        {i + 1}
                      </span>
                      <span className="font-semibold text-text-primary">
                        Module {i + 1} :{' '}
                        {i === 0
                          ? 'Fondations & Cadre Réglementaire'
                          : i === 1
                            ? 'Arbitrage & Clôture DAF'
                            : `Perfectionnement ${i + 1}`}
                      </span>
                    </div>
                    <span className="text-text-tertiary">3 leçons · 1 quiz certifiant</span>
                  </div>
                ))}
              </div>

              <div className="space-y-1 pt-2">
                <label className="text-xs font-semibold text-text-secondary">
                  Mode de délivrance des contenus :
                </label>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <label className="p-3 border rounded-lg flex items-center gap-2 cursor-pointer bg-primary-surface/40 border-primary">
                    <input type="radio" name="drip" defaultChecked className="text-primary" />
                    <span>Délivrance Hebdomadaire (Drip J+7)</span>
                  </label>
                  <label className="p-3 border rounded-lg flex items-center gap-2 cursor-pointer border-border-subtle">
                    <input type="radio" name="drip" className="text-primary" />
                    <span>Accès Intégral Immédiat</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* ÉTAPE 3 : TARIFS & DUNNING */}
          {currentStep === 3 && (
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-secondary">
                  Modèle de Tarification Commerciale :
                </label>
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => setBillingModel('ONE_TIME')}
                    className={`p-3 rounded-lg border text-left ${
                      billingModel === 'ONE_TIME'
                        ? 'border-primary bg-primary-surface/40 font-bold text-primary ring-1 ring-primary'
                        : 'border-border-subtle'
                    }`}
                  >
                    <div>Paiement Unique</div>
                    <div className="text-[10px] text-text-tertiary font-normal">Accès à vie</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBillingModel('INSTALLMENTS')}
                    className={`p-3 rounded-lg border text-left ${
                      billingModel === 'INSTALLMENTS'
                        ? 'border-primary bg-primary-surface/40 font-bold text-primary ring-1 ring-primary'
                        : 'border-border-subtle'
                    }`}
                  >
                    <div>3x Sans Frais</div>
                    <div className="text-[10px] text-text-tertiary font-normal">
                      Échéancier Wave
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBillingModel('SUBSCRIPTION')}
                    className={`p-3 rounded-lg border text-left ${
                      billingModel === 'SUBSCRIPTION'
                        ? 'border-primary bg-primary-surface/40 font-bold text-primary ring-1 ring-primary'
                        : 'border-border-subtle'
                    }`}
                  >
                    <div>Abonnement Mensuel</div>
                    <div className="text-[10px] text-text-tertiary font-normal">Récurrent</div>
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-secondary">
                  Tarif de Référence (XOF) :
                </label>
                <input
                  type="number"
                  step="5000"
                  value={priceXof}
                  onChange={(e) => setPriceXof(Number(e.target.value) || 0)}
                  className="w-full text-xs p-2.5 rounded-lg border border-border-subtle font-mono font-bold"
                />
              </div>

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5" />
                  Politique de Recouvrement Automatique (Dunning)
                </div>
                <p className="text-[11px] leading-relaxed">
                  En cas d&apos;échec de prélèvement sur Wave ou carte : relance douce à J+0,
                  SMS/WhatsApp à J+2, suspension d&apos;accès à J+3 et clôture contentieux DGI à
                  J+5.
                </p>
              </div>
            </div>
          )}

          {/* ÉTAPE 4 : eIDAS & QUALIOPI */}
          {currentStep === 4 && (
            <div className="space-y-4">
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Certification Numérique eIDAS & Critère Qualiopi 3.2
                </div>
                <p className="text-xs text-emerald-900 leading-relaxed">
                  Activation du scellement cryptographique des évaluations avec horodatage certifié
                  et émission d&apos;attestation PDF officielle avec QR Code de vérification
                  DGI/Qualiopi.
                </p>
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-text-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isCertifyingEidas}
                    onChange={(e) => setIsCertifyingEidas(e.target.checked)}
                    className="w-4 h-4 text-primary rounded"
                  />
                  <span>Délivrer une attestation certifiée conforme eIDAS</span>
                </label>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-secondary">
                  Seuil minimal d&apos;obtention de la certification :
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="50"
                    max="100"
                    step="5"
                    value={passingThresholdPct}
                    onChange={(e) => setPassingThresholdPct(Number(e.target.value))}
                    className="flex-1"
                  />
                  <span className="w-12 text-center text-xs font-mono font-bold text-primary bg-primary-surface px-2 py-1 rounded">
                    {passingThresholdPct}%
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Pied de Modale Navigation */}
        <div className="p-4 bg-slate-50 border-t border-border-subtle flex items-center justify-between">
          <button
            type="button"
            disabled={currentStep === 1}
            onClick={() => setCurrentStep((p) => p - 1)}
            className="px-4 py-2 rounded-lg border border-border-subtle text-xs font-semibold text-text-secondary hover:bg-slate-100 disabled:opacity-40"
          >
            Précédent
          </button>

          {currentStep < 4 ? (
            <button
              type="button"
              onClick={() => setCurrentStep((p) => p + 1)}
              className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold flex items-center gap-1.5"
            >
              Suivant
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="px-5 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
            >
              <CheckCircle className="w-4 h-4" />
              Créer & Déployer le Parcours
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
