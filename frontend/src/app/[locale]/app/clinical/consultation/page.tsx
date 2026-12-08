/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Heart,
  Activity,
  AlertTriangle,
  Clock,
  Shield,
  FileText,
  Printer,
  Share2,
  CheckCircle2,
  ArrowRight,
  User,
  Calendar,
  Thermometer,
  Droplet,
  ChevronRight,
  Send,
  Building2,
  Stethoscope,
  X,
  FileCheck,
  QrCode,
  AlertCircle,
  Eye,
  Lock,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { ClinicalConsultationCockpit } from '@/components/clinical/ClinicalConsultationCockpit';

export default function ClinicalConsultationPage() {
  const [viewMode, setViewMode] = useState<'cockpit' | 'form'>('cockpit');
  const [seconds, setSeconds] = useState(1458); // 24:18
  const [isRunning, setIsRunning] = useState(true);
  const [activeTab, setActiveTab] = useState<'observations' | 'ordonnance' | 'facturation'>(
    'observations',
  );
  const [showPrescriptionModal, setShowPrescriptionModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [allergyBlockAlert, setAllergyBlockAlert] = useState(false);
  const [drugInput, setDrugInput] = useState('');

  // ECG animation phase
  const [ecgPhase, setEcgPhase] = useState(0);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRunning) {
      interval = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRunning]);

  useEffect(() => {
    const ecgInterval = setInterval(() => {
      setEcgPhase((p) => (p + 1) % 100);
    }, 50);
    return () => clearInterval(ecgInterval);
  }, []);

  const formatTime = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleAddMedication = (med: string) => {
    if (
      med.toLowerCase().includes('amox') ||
      med.toLowerCase().includes('peni') ||
      med.toLowerCase().includes('péni') ||
      med.toLowerCase().includes('augmentin')
    ) {
      setAllergyBlockAlert(true);
      return;
    }
    setAllergyBlockAlert(false);
    showToast(`Médicament ajouté à l'ordonnance : ${med}`);
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-12">
      {/* 1. Bandeau Contextuel Sous-Compte */}
      <div className="bg-[#0B1320] text-slate-300 px-4 py-2 border-b border-slate-800 flex flex-wrap items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-semibold text-white">Mode aperçu Sous-Compte :</span>
          <span className="text-teal-300 font-medium">Clinique Médicale Abidjan Nord</span>
          <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-mono text-[11px] border border-slate-700">
            loc_abj_med_01
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/fr/app/clinical/pipeline"
            className="text-slate-300 hover:text-white transition flex items-center gap-1 font-medium"
          >
            <span>Kanban Soins</span>
            <ChevronRight className="h-3 w-3" />
          </Link>
          <span className="text-slate-600">|</span>
          <Link
            href="/fr/agency/sub-accounts"
            className="text-teal-400 hover:text-teal-300 font-semibold transition"
          >
            Revenir à l&apos;Espace Agence &rarr;
          </Link>
        </div>
      </div>

      {/* 2. Topbar Consultation */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-6 py-3.5 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700">
              <Stethoscope className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-slate-900 tracking-tight">
                  Cockpit de Consultation Clinique · Box 2
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide bg-emerald-50 text-emerald-700 border border-emerald-200">
                  En Direct
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Dr. Christian Yao (Médecine Générale & Diabétologie) · ID #DOC-ABJ-04
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Bascule Mode de Vue : Cockpit vs Formulaire */}
            <div className="flex items-center rounded-lg bg-slate-100 p-1 border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode('cockpit')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                  viewMode === 'cockpit'
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Activity className="h-3.5 w-3.5" />
                <span>Cockpit Télémétrie Live</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('form')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                  viewMode === 'form'
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Vue Formulaire</span>
              </button>
            </div>

            {viewMode === 'form' && (
              <>
                {/* Chronomètre direct */}
                <div className="flex items-center gap-2 bg-slate-100 border border-slate-200 px-3.5 py-1.5 rounded-lg text-slate-700 font-mono text-sm tabular-nums">
                  <Clock className="h-4 w-4 text-teal-600" />
                  <span className="font-bold">{formatTime(seconds)}</span>
                  <button
                    type="button"
                    onClick={() => setIsRunning(!isRunning)}
                    className="text-[10px] font-sans font-medium text-slate-500 hover:text-slate-800 underline ml-1"
                  >
                    {isRunning ? 'Pause' : 'Reprendre'}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPrescriptionModal(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-teal-600 bg-white text-teal-700 hover:bg-teal-50 px-3.5 py-2 text-xs font-semibold shadow-xs transition"
                >
                  <FileText className="h-4 w-4" />
                  <span>Ordonnance eIDAS</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsRunning(false);
                    showToast('Consultation terminée. Dossier télétransmis à Ascoma et archivé.');
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold shadow-xs transition"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Clôturer Consultation</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl border border-teal-500/30 flex items-center gap-3 text-xs">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-6 space-y-6">
        {viewMode === 'cockpit' ? (
          <ClinicalConsultationCockpit locationId="loc_abj_med_01" />
        ) : (
          <>
            {/* Alerte Allergie Bloquante Critique */}
            <div className="rounded-xl border-2 border-rose-500 bg-rose-50 p-4 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="h-9 w-9 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-widest text-rose-800">
                      Alerte Pharmacovigilance Majeure · Risque Choc Anaphylactique
                    </span>
                    <span className="text-[11px] font-bold bg-rose-200 text-rose-900 px-2 py-0.5 rounded">
                      Niveau d&apos;Urgence CIMU 2
                    </span>
                  </div>
                  <h2 className="text-sm font-bold text-rose-950 mt-1">
                    ALLERGIE SÉVÈRE AUX PÉNICILLINES & BÊTA-LACTAMINES (Antécédent d&apos;Oedème de
                    Quincke en 2021)
                  </h2>
                  <p className="text-xs text-rose-800 mt-0.5">
                    Moteur de sécurité actif : Prescription de toute forme d&apos;Amoxicilline,
                    Ampicilline, Augmentin ou céphalosporines de génération 1 strictement interdite
                    sur ce dossier.
                  </p>
                </div>
              </div>
            </div>

            {/* Fiche Patient & Télémétrie ECG */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Fiche Patient Moussa Touré */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-xl bg-teal-600 text-white font-bold flex items-center justify-center text-lg">
                        MT
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-slate-900 leading-tight">
                          Moussa Touré
                        </h3>
                        <p className="text-xs text-slate-500 font-mono mt-0.5">
                          PAT-2024-00892 · 52 ans (14/05/1972)
                        </p>
                      </div>
                    </div>
                    <Link
                      href="/fr/app/clinical/patients/PAT-2024-00892"
                      className="text-xs font-semibold text-teal-700 hover:text-teal-800 hover:underline flex items-center gap-1"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Dossier 360°</span>
                    </Link>
                  </div>

                  <div className="grid grid-cols-2 gap-3 py-4 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Téléphone WhatsApp</span>
                      <span className="font-semibold text-slate-800 font-mono">
                        +225 07 48 92 11 05
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Prise en Charge</span>
                      <span className="font-semibold text-teal-700">Ascoma Santé (80%)</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Ticket Modérateur</span>
                      <span className="font-semibold text-slate-800">20% à charge patient</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Pathologies de fond</span>
                      <span className="font-semibold text-slate-800">Diabète T2 · HTA Grade 1</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Statut Admission :</span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-ping" />
                    En Soins (Box 2)
                  </span>
                </div>
              </div>

              {/* Télémétrie ECG D2 Continue */}
              <div className="lg:col-span-2 bg-[#08121E] rounded-xl border border-slate-800 p-5 text-white shadow-md flex flex-col justify-between">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
                  <div className="flex items-center gap-2">
                    <Heart className="h-4 w-4 text-rose-500 animate-pulse" />
                    <span className="text-xs font-bold tracking-wider uppercase text-slate-300">
                      Télémétrie ECG Continue · Dérivation D2
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="text-emerald-400 font-mono font-bold flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                      Signal Synchrone (72 bpm)
                    </span>
                    <span className="text-slate-500 font-mono">Sensib: 10mm/mV · 25mm/s</span>
                  </div>
                </div>

                {/* Tracé ECG Animé SVG */}
                <div className="relative h-28 my-2 overflow-hidden bg-[#040910] rounded-lg border border-slate-800/60 p-2">
                  {/* Grille millimétrique d'arrière-plan */}
                  <div
                    className="absolute inset-0 opacity-15"
                    style={{
                      backgroundImage:
                        'linear-gradient(to right, #0D9488 1px, transparent 1px), linear-gradient(to bottom, #0D9488 1px, transparent 1px)',
                      backgroundSize: '16px 16px',
                    }}
                  />
                  <svg
                    className="w-full h-full relative z-10"
                    viewBox="0 0 800 100"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M 0 50 L 80 50 Q 90 40 100 50 L 130 50 L 140 20 L 150 90 L 160 50 L 190 50 Q 210 30 230 50 L 300 50 L 340 50 Q 350 40 360 50 L 390 50 L 400 20 L 410 90 L 420 50 L 450 50 Q 470 30 490 50 L 560 50 L 600 50 Q 610 40 620 50 L 650 50 L 660 20 L 670 90 L 680 50 L 710 50 Q 730 30 750 50 L 800 50"
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{
                        filter: 'drop-shadow(0 0 6px #10B981)',
                      }}
                    />
                  </svg>
                </div>

                {/* Constantes Vitales en Barres */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-3 border-t border-slate-800/80 text-center">
                  <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                    <span className="text-[10px] text-slate-400 block font-medium">
                      Fréquence Card.
                    </span>
                    <span className="text-base font-bold font-mono text-emerald-400 tabular-nums">
                      72 bpm
                    </span>
                  </div>
                  <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                    <span className="text-[10px] text-slate-400 block font-medium">
                      Pression Art.
                    </span>
                    <span className="text-base font-bold font-mono text-amber-400 tabular-nums">
                      145 / 92
                    </span>
                  </div>
                  <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                    <span className="text-[10px] text-slate-400 block font-medium">SpO2</span>
                    <span className="text-base font-bold font-mono text-teal-400 tabular-nums">
                      98 %
                    </span>
                  </div>
                  <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                    <span className="text-[10px] text-slate-400 block font-medium">
                      Température
                    </span>
                    <span className="text-base font-bold font-mono text-slate-200 tabular-nums">
                      37.1 °C
                    </span>
                  </div>
                  <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800 col-span-2 sm:col-span-1">
                    <span className="text-[10px] text-slate-400 block font-medium">
                      Glycémie Capill.
                    </span>
                    <span className="text-base font-bold font-mono text-rose-400 tabular-nums">
                      1.42 g/L
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Onglets de travail de consultation */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="flex border-b border-slate-200 px-6 pt-3 gap-6 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setActiveTab('observations')}
                  className={`pb-3 border-b-2 transition ${
                    activeTab === 'observations'
                      ? 'border-teal-600 text-teal-700'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Observations & Examen Clinique
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('ordonnance')}
                  className={`pb-3 border-b-2 transition ${
                    activeTab === 'ordonnance'
                      ? 'border-teal-600 text-teal-700'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Ordonnance Sécurisée (#ORD-2024-10492)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('facturation')}
                  className={`pb-3 border-b-2 transition ${
                    activeTab === 'facturation'
                      ? 'border-teal-600 text-teal-700'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Feuille de Soins & Règlements Ascoma
                </button>
              </div>

              <div className="p-6">
                {activeTab === 'observations' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Motif de Consultation & Anamnèse
                      </label>
                      <textarea
                        rows={3}
                        defaultValue="Patient de 52 ans suivi pour diabète de type 2 et HTA. Vient pour bilan semestriel et renouvellement d'ordonnance. Signale des céphalées occasionnelles matinales et une fatigue modérée."
                        className="w-full rounded-lg border border-slate-300 p-3 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Examen Physique & Cardiovasculaire
                        </label>
                        <textarea
                          rows={3}
                          defaultValue="Bruits du coeur réguliers, pas de souffle. Pouls périphériques bien perçus. Pas d'oedèmes des membres inférieurs. Rétinopathie de grade 1 stable."
                          className="w-full rounded-lg border border-slate-300 p-3 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Diagnostic & Conduite à Tenir (CIM-10)
                        </label>
                        <textarea
                          rows={3}
                          defaultValue="E11.9 — Diabète sucré de type 2 sans complication aiguë. I10 — Hypertension essentielle modérément équilibrée. Ajustement posologique Amlodipine."
                          className="w-full rounded-lg border border-slate-300 p-3 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'ordonnance' && (
                  <div className="space-y-4">
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-4">
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                            Prescription en cours (#ORD-2024-10492)
                          </h4>
                          <p className="text-[11px] text-slate-500">
                            Signature électronique certifiée eIDAS · Dr. Christian Yao
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={drugInput}
                            onChange={(e) => setDrugInput(e.target.value)}
                            placeholder="Rechercher médicament..."
                            className="h-8 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (drugInput) {
                                handleAddMedication(drugInput);
                                setDrugInput('');
                              }
                            }}
                            className="h-8 px-3 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition"
                          >
                            Ajouter
                          </button>
                        </div>
                      </div>

                      {allergyBlockAlert && (
                        <div className="mb-4 rounded-lg bg-rose-100 border border-rose-300 p-3 text-xs text-rose-900 flex items-center gap-2">
                          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                          <span>
                            <strong>Action Bloquée :</strong> Ce médicament appartient à la famille
                            des bêta-lactamines/pénicillines. Risque majeur de réaction allergique.
                            Utilisez plutôt un macrolide (ex. Azithromycine).
                          </span>
                        </div>
                      )}

                      <div className="space-y-2">
                        <div className="flex items-center justify-between bg-white p-3 rounded-lg border border-slate-200 text-xs">
                          <div>
                            <span className="font-bold text-slate-900">1. Metformine 1000 mg</span>
                            <span className="text-slate-500 block text-[11px]">
                              1 comprimé matin et soir au milieu des repas pendant 3 mois
                            </span>
                          </div>
                          <span className="font-mono text-emerald-700 font-bold">
                            Validé pharmacovigilance
                          </span>
                        </div>

                        <div className="flex items-center justify-between bg-white p-3 rounded-lg border border-slate-200 text-xs">
                          <div>
                            <span className="font-bold text-slate-900">2. Amlodipine 5 mg</span>
                            <span className="text-slate-500 block text-[11px]">
                              1 comprimé le matin au lever pendant 3 mois
                            </span>
                          </div>
                          <span className="font-mono text-emerald-700 font-bold">
                            Validé pharmacovigilance
                          </span>
                        </div>

                        <div className="flex items-center justify-between bg-white p-3 rounded-lg border border-slate-200 text-xs">
                          <div>
                            <span className="font-bold text-slate-900">3. Atorvastatine 20 mg</span>
                            <span className="text-slate-500 block text-[11px]">
                              1 comprimé le soir au coucher pendant 3 mois
                            </span>
                          </div>
                          <span className="font-mono text-emerald-700 font-bold">
                            Validé pharmacovigilance
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          showToast('Ordonnance imprimée avec signature électronique scellée')
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        <span>Imprimer & QR Pharmacie</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          showToast(
                            'Ordonnance transmise sur le numéro WhatsApp +225 07 48 92 11 05',
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold text-white shadow-xs"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Envoyer WhatsApp Patient</span>
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === 'facturation' && (
                  <div className="space-y-4 text-xs">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                        <span className="text-slate-500 block text-[11px]">
                          Total Actes Réalisés
                        </span>
                        <span className="text-xl font-bold font-mono text-slate-900 mt-1 block">
                          30 000 XOF
                        </span>
                        <span className="text-[11px] text-slate-400 mt-1 block">
                          Consultation Spécialiste (25k) + Glycémie rapide (5k)
                        </span>
                      </div>

                      <div className="p-4 rounded-xl border border-teal-200 bg-teal-50">
                        <span className="text-teal-800 block text-[11px] font-semibold">
                          Prise en Charge Ascoma (80%)
                        </span>
                        <span className="text-xl font-bold font-mono text-teal-800 mt-1 block">
                          24 000 XOF
                        </span>
                        <span className="text-[11px] text-teal-700 mt-1 block">
                          Accord préalable vérifié · Télétransmission validée
                        </span>
                      </div>

                      <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs">
                        <span className="text-slate-500 block text-[11px]">
                          Ticket Modérateur Patient (20%)
                        </span>
                        <span className="text-xl font-bold font-mono text-slate-900 mt-1 block">
                          6 000 XOF
                        </span>
                        <span className="text-[11px] text-emerald-600 font-semibold mt-1 block">
                          Encaissé via Wave CI (Réf #WAV-90142)
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </main>

      {/* Modal Ordonnance eIDAS */}
      {showPrescriptionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 text-slate-900 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-teal-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Ordonnance Médicale Sécurisée #ORD-2024-10492
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPrescriptionModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-2 font-mono">
              <div className="flex justify-between">
                <span className="text-slate-500">Praticien :</span>
                <span className="font-bold text-slate-800">
                  Dr. Christian Yao (Ordre CI #10492)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Patient :</span>
                <span className="font-bold text-slate-800">Moussa Touré (PAT-2024-00892)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Scellement Hash SHA-256 :</span>
                <span className="text-teal-700 truncate max-w-xs">
                  e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Horodatage eIDAS :</span>
                <span className="font-bold text-slate-800">24 Octobre 2024 · 10:48:12 GMT</span>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowPrescriptionModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Fermer
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowPrescriptionModal(false);
                  showToast('Archive probatoire ZIP et ordonnance scellée téléchargées.');
                }}
                className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition flex items-center gap-2"
              >
                <FileCheck className="h-4 w-4" />
                <span>Télécharger Archive ZIP Probatoire</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
