/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  Plus,
  Users,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Stethoscope,
  ChevronRight,
  Search,
  Filter,
  DollarSign,
  Heart,
  MoreVertical,
  X,
  FileText,
  UserPlus,
  ArrowRight,
  ShieldCheck,
  Building2,
} from 'lucide-react';

interface PatientCard {
  id: string;
  name: string;
  code: string;
  age: number;
  cimu: 1 | 2 | 3 | 4 | 5;
  motif: string;
  waitTime: string;
  insurance: string;
  box?: string;
  doctor?: string;
  amount?: string;
}

interface PipelineColumns {
  triage: PatientCard[];
  attente: PatientCard[];
  soins: PatientCard[];
  sortie: PatientCard[];
  termine: PatientCard[];
}

export default function ClinicalPipelinePage() {
  const [showTriageModal, setShowTriageModal] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Form state for Triage modal
  const [triageForm, setTriageForm] = useState({
    name: '',
    age: '',
    gender: 'M',
    phone: '+225 ',
    motif: '',
    cimu: '3',
    ta: '120/80',
    fc: '75',
    spo2: '98',
    temp: '37.0',
    insurance: 'Ascoma Santé (80%)',
  });

  const [columns, setColumns] = useState<PipelineColumns>({
    triage: [
      {
        id: 'p-1',
        name: 'Kouassi Kouamé',
        code: 'PAT-2024-00895',
        age: 38,
        cimu: 2,
        motif: 'Douleur thoracique aiguë atypique',
        waitTime: '4 min',
        insurance: 'Ascoma Santé (80%)',
      },
      {
        id: 'p-2',
        name: 'Fatou Diallo',
        code: 'PAT-2024-00896',
        age: 26,
        cimu: 3,
        motif: 'Accès fébrile avec frissons',
        waitTime: '12 min',
        insurance: 'MUGEF-CI (70%)',
      },
      {
        id: 'p-3',
        name: 'Jean-Marc Bamba',
        code: 'PAT-2024-00897',
        age: 64,
        cimu: 4,
        motif: 'Renouvellement traitement HTA',
        waitTime: '18 min',
        insurance: 'Sans assurance (100% direct)',
      },
    ],
    attente: [
      {
        id: 'p-4',
        name: 'Aïssata Traoré',
        code: 'PAT-2024-00891',
        age: 45,
        cimu: 3,
        motif: 'Contrôle bilan diabète semestriel',
        waitTime: '22 min',
        insurance: 'Ascoma Santé (80%)',
      },
      {
        id: 'p-5',
        name: 'Alassane Ouattara Jr.',
        code: 'PAT-2024-00893',
        age: 19,
        cimu: 4,
        motif: 'Entorse cheville droite au sport',
        waitTime: '15 min',
        insurance: 'Allianz CI (80%)',
      },
    ],
    soins: [
      {
        id: 'p-6',
        name: 'Moussa Touré',
        code: 'PAT-2024-00892',
        age: 52,
        cimu: 2,
        motif: 'Diabète T2 · HTA · Bilan & ECG D2',
        waitTime: 'En cours',
        insurance: 'Ascoma Santé (80%)',
        box: 'Box 2 (Dr. C. Yao)',
        doctor: 'Dr. Christian Yao',
      },
      {
        id: 'p-7',
        name: 'Clarisse Gnahoré',
        code: 'PAT-2024-00890',
        age: 34,
        cimu: 3,
        motif: 'Suture plaie avant-bras gauche',
        waitTime: 'En cours',
        insurance: 'AXA Assurances (80%)',
        box: 'Box 1 Soins',
        doctor: 'Dr. K. Noko',
      },
    ],
    sortie: [
      {
        id: 'p-8',
        name: 'Béatrice Konan',
        code: 'PAT-2024-00888',
        age: 41,
        cimu: 4,
        motif: 'Consultation pédiatrique enfant',
        waitTime: 'Terminé',
        insurance: 'Ascoma Santé (80%)',
        amount: '25 000 XOF (Ticket modérateur 5 000 XOF)',
      },
      {
        id: 'p-9',
        name: 'Marc Akossi',
        code: 'PAT-2024-00889',
        age: 59,
        cimu: 3,
        motif: 'Électrocardiogramme & Bilan lipidique',
        waitTime: 'Terminé',
        insurance: 'Sunu Assurances (80%)',
        amount: '45 000 XOF (Ticket modérateur 9 000 XOF)',
      },
    ],
    termine: [
      {
        id: 'p-10',
        name: 'Yao N’Dri',
        code: 'PAT-2024-00875',
        age: 49,
        cimu: 4,
        motif: 'Consultation générale & ordonnance',
        waitTime: 'Archivé',
        insurance: 'Ascoma Santé (80%)',
        amount: '25 000 XOF réglé (Wave)',
      },
      {
        id: 'p-11',
        name: 'Aminata Sissoko',
        code: 'PAT-2024-00876',
        age: 32,
        cimu: 5,
        motif: 'Certificat médical aptitude',
        waitTime: 'Archivé',
        insurance: 'Direct Espèces',
        amount: '15 000 XOF réglé',
      },
    ],
  });

  const getCimuBadge = (level: number) => {
    switch (level) {
      case 1:
        return { label: 'CIMU 1 · Vital Immédiat', color: 'bg-rose-600 text-white' };
      case 2:
        return {
          label: 'CIMU 2 · Très Urgent',
          color: 'bg-rose-100 text-rose-800 border-rose-300',
        };
      case 3:
        return { label: 'CIMU 3 · Urgent', color: 'bg-amber-100 text-amber-900 border-amber-300' };
      case 4:
        return {
          label: 'CIMU 4 · Moins Urgent',
          color: 'bg-emerald-100 text-emerald-900 border-emerald-300',
        };
      case 5:
      default:
        return {
          label: 'CIMU 5 · Non Urgent',
          color: 'bg-slate-100 text-slate-800 border-slate-300',
        };
    }
  };

  const handleCreateAdmission = (e: React.FormEvent) => {
    e.preventDefault();
    const newCard: PatientCard = {
      id: `p-${Date.now()}`,
      name: triageForm.name || 'Nouveau Patient',
      code: `PAT-2024-${Math.floor(10000 + Math.random() * 90000)}`,
      age: parseInt(triageForm.age, 10) || 30,
      cimu: (parseInt(triageForm.cimu, 10) as any) || 3,
      motif: triageForm.motif || 'Admission urgente',
      waitTime: '0 min',
      insurance: triageForm.insurance,
    };

    setColumns((prev) => ({
      ...prev,
      triage: [newCard, ...prev.triage],
    }));

    setShowTriageModal(false);
    setToastMsg(`Patient ${newCard.name} admis et orienté vers le sas de triage.`);
    setTimeout(() => setToastMsg(null), 4000);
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
            href="/fr/app/clinical/consultation"
            className="text-slate-300 hover:text-white transition flex items-center gap-1 font-medium"
          >
            <span>Cockpit Consultation</span>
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

      {/* 2. Topbar Pipeline Soins */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                Pipeline des Consultations & Soins
              </h1>
              <span className="bg-teal-50 text-teal-800 font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-teal-200">
                pipe_soins_live
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Suivi en temps réel des flux patients, triage CIMU 1-5, box de consultation et
              télétransmissions Ascoma
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowTriageModal(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold shadow-xs transition"
            >
              <UserPlus className="h-4 w-4" />
              <span>Nouvelle Admission & Triage</span>
            </button>
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl border border-teal-500/30 flex items-center gap-3 text-xs">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="text-slate-400 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main KPIs & Kanban */}
      <main className="max-w-7xl mx-auto px-6 py-6 space-y-6">
        {/* 4 Cartes KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <span className="text-slate-500 text-xs block font-medium">
              Patients reçus aujourd&apos;hui
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">25</span>
              <span className="text-[11px] text-emerald-600 font-semibold">+6 vs hier</span>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <span className="text-slate-500 text-xs block font-medium">
              Temps d&apos;attente moyen
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                14 min
              </span>
              <span className="text-[11px] text-teal-600 font-semibold">Objectif &lt; 20m</span>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <span className="text-slate-500 text-xs block font-medium">Actes facturés ce jour</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                840 000 XOF
              </span>
              <span className="text-[11px] text-emerald-600 font-semibold">100% rapproché</span>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <span className="text-slate-500 text-xs block font-medium">
              Télétransmissions Ascoma
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold font-mono text-emerald-600 tabular-nums">
                100 %
              </span>
              <span className="text-[11px] text-slate-400 font-medium">Zéro rejet</span>
            </div>
          </div>
        </div>

        {/* Kanban 5 colonnes */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-start">
          {/* Colonne 1 : Triage & Entrée */}
          <div className="bg-slate-100/80 rounded-xl p-3 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                <h3 className="text-xs font-bold text-slate-800">Triage & Entrée</h3>
              </div>
              <span className="text-[11px] font-bold text-slate-500 font-mono">
                {columns.triage.length}
              </span>
            </div>

            <div className="space-y-2.5">
              {columns.triage.map((p) => {
                const cimu = getCimuBadge(p.cimu);
                return (
                  <div
                    key={p.id}
                    className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:border-teal-500 transition space-y-2"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="font-bold text-xs text-slate-900 block leading-tight">
                          {p.name}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {p.code} · {p.age} ans
                        </span>
                      </div>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase border ${cimu.color}`}
                      >
                        {cimu.label}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-600 line-clamp-2">{p.motif}</p>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3 text-slate-400" />
                        <span>Attente : {p.waitTime}</span>
                      </span>
                      <span className="font-medium text-teal-700">{p.insurance}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Colonne 2 : Salle d'Attente */}
          <div className="bg-slate-100/80 rounded-xl p-3 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                <h3 className="text-xs font-bold text-slate-800">Salle d&apos;Attente</h3>
              </div>
              <span className="text-[11px] font-bold text-slate-500 font-mono">
                {columns.attente.length}
              </span>
            </div>

            <div className="space-y-2.5">
              {columns.attente.map((p) => {
                const cimu = getCimuBadge(p.cimu);
                return (
                  <div
                    key={p.id}
                    className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:border-teal-500 transition space-y-2"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="font-bold text-xs text-slate-900 block leading-tight">
                          {p.name}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {p.code} · {p.age} ans
                        </span>
                      </div>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase border ${cimu.color}`}
                      >
                        CIMU {p.cimu}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-600 line-clamp-2">{p.motif}</p>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
                      <span className="flex items-center gap-1 font-mono text-amber-700 font-bold">
                        <Clock className="h-3 w-3" />
                        <span>{p.waitTime}</span>
                      </span>
                      <span className="text-slate-600">{p.insurance}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Colonne 3 : En Soins / Box */}
          <div className="bg-teal-50/60 rounded-xl p-3 border border-teal-200 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-teal-200">
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-teal-600 animate-pulse" />
                <h3 className="text-xs font-bold text-teal-900">En Soins / Box</h3>
              </div>
              <span className="text-[11px] font-bold text-teal-800 font-mono">
                {columns.soins.length}
              </span>
            </div>

            <div className="space-y-2.5">
              {columns.soins.map((p) => (
                <div
                  key={p.id}
                  className="bg-white p-3.5 rounded-lg border-2 border-teal-500 shadow-sm space-y-2.5"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-extrabold text-xs text-slate-900 block leading-tight">
                        {p.name}
                      </span>
                      <span className="text-[10px] text-teal-700 font-bold font-mono">{p.box}</span>
                    </div>
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-teal-100 text-teal-800 border border-teal-300">
                      Actif
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-700 font-medium">{p.motif}</p>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <Link
                      href="/fr/app/clinical/consultation"
                      className="text-xs font-bold text-teal-700 hover:text-teal-800 flex items-center gap-1"
                    >
                      <Stethoscope className="h-3.5 w-3.5" />
                      <span>Ouvrir Cockpit &rarr;</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Colonne 4 : Guichet Facturation / Sortie */}
          <div className="bg-slate-100/80 rounded-xl p-3 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-blue-500" />
                <h3 className="text-xs font-bold text-slate-800">Facturation & Sortie</h3>
              </div>
              <span className="text-[11px] font-bold text-slate-500 font-mono">
                {columns.sortie.length}
              </span>
            </div>

            <div className="space-y-2.5">
              {columns.sortie.map((p) => (
                <div
                  key={p.id}
                  className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs space-y-2"
                >
                  <div>
                    <span className="font-bold text-xs text-slate-900 block leading-tight">
                      {p.name}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">{p.code}</span>
                  </div>

                  <p className="text-[11px] text-slate-600">{p.motif}</p>

                  <div className="p-2 bg-slate-50 rounded border border-slate-100 text-[10px]">
                    <span className="text-slate-500 block">Montant :</span>
                    <span className="font-bold font-mono text-slate-900 block">{p.amount}</span>
                  </div>

                  <Link
                    href="/fr/app/clinical/cash-closure"
                    className="block text-center w-full py-1.5 rounded bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold transition"
                  >
                    Encaisser & Clôturer
                  </Link>
                </div>
              ))}
            </div>
          </div>

          {/* Colonne 5 : Facturé & Terminé */}
          <div className="bg-slate-100/80 rounded-xl p-3 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <h3 className="text-xs font-bold text-slate-800">Facturé & Archivé</h3>
              </div>
              <span className="text-[11px] font-bold text-slate-500 font-mono">
                {columns.termine.length}
              </span>
            </div>

            <div className="space-y-2.5">
              {columns.termine.map((p) => (
                <div
                  key={p.id}
                  className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs opacity-90 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-800">{p.name}</span>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  </div>
                  <span className="text-[10px] text-emerald-700 font-mono font-medium block">
                    {p.amount}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Modale Nouvelle Admission & Enregistrement Triage CIMU 1-5 */}
      {showTriageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 text-slate-900 space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-teal-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Nouvelle Admission & Triage CIMU 1-5
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowTriageModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAdmission} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nom & Prénoms du Patient *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Bakayoko Souleymane"
                    value={triageForm.name}
                    onChange={(e) => setTriageForm({ ...triageForm, name: e.target.value })}
                    className="w-full h-8 px-3 rounded-lg border border-slate-300 text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Téléphone WhatsApp (+225) *
                  </label>
                  <input
                    type="text"
                    required
                    value={triageForm.phone}
                    onChange={(e) => setTriageForm({ ...triageForm, phone: e.target.value })}
                    className="w-full h-8 px-3 rounded-lg border border-slate-300 text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Âge</label>
                  <input
                    type="number"
                    placeholder="Ex: 42"
                    value={triageForm.age}
                    onChange={(e) => setTriageForm({ ...triageForm, age: e.target.value })}
                    className="w-full h-8 px-3 rounded-lg border border-slate-300 text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Genre</label>
                  <select
                    value={triageForm.gender}
                    onChange={(e) => setTriageForm({ ...triageForm, gender: e.target.value })}
                    className="w-full h-8 px-2 rounded-lg border border-slate-300 text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="M">Masculin (M)</option>
                    <option value="F">Féminin (F)</option>
                  </select>
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <label className="block font-bold text-slate-700 mb-1">
                    Niveau d&apos;Urgence CIMU *
                  </label>
                  <select
                    value={triageForm.cimu}
                    onChange={(e) => setTriageForm({ ...triageForm, cimu: e.target.value })}
                    className="w-full h-8 px-2 rounded-lg border border-teal-600 bg-teal-50 font-bold text-teal-900 focus:outline-none"
                  >
                    <option value="1">1 — Vital Immédiat (Rouge)</option>
                    <option value="2">2 — Très Urgent (Orange)</option>
                    <option value="3">3 — Urgent (Jaune)</option>
                    <option value="4">4 — Moins Urgent (Vert)</option>
                    <option value="5">5 — Non Urgent (Bleu)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Motif Principal de Consultation *
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Décrivez les symptômes et le motif d'admission..."
                  value={triageForm.motif}
                  onChange={(e) => setTriageForm({ ...triageForm, motif: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              {/* Constantes de Triage */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="block font-bold text-slate-700 text-[11px] mb-2 uppercase tracking-wider">
                  Constantes Vitales de Triage
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Pression Art.</span>
                    <input
                      type="text"
                      value={triageForm.ta}
                      onChange={(e) => setTriageForm({ ...triageForm, ta: e.target.value })}
                      className="w-full h-7 px-2 rounded border border-slate-300 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Fréq. Card.</span>
                    <input
                      type="text"
                      value={triageForm.fc}
                      onChange={(e) => setTriageForm({ ...triageForm, fc: e.target.value })}
                      className="w-full h-7 px-2 rounded border border-slate-300 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">SpO2 (%)</span>
                    <input
                      type="text"
                      value={triageForm.spo2}
                      onChange={(e) => setTriageForm({ ...triageForm, spo2: e.target.value })}
                      className="w-full h-7 px-2 rounded border border-slate-300 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Température</span>
                    <input
                      type="text"
                      value={triageForm.temp}
                      onChange={(e) => setTriageForm({ ...triageForm, temp: e.target.value })}
                      className="w-full h-7 px-2 rounded border border-slate-300 text-xs font-mono"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Assurance / Tiers-Payant
                </label>
                <select
                  value={triageForm.insurance}
                  onChange={(e) => setTriageForm({ ...triageForm, insurance: e.target.value })}
                  className="w-full h-8 px-2 rounded-lg border border-slate-300 text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  <option value="Ascoma Santé (80%)">Ascoma Santé (80%)</option>
                  <option value="MUGEF-CI (70%)">MUGEF-CI (70%)</option>
                  <option value="Allianz CI (80%)">Allianz CI (80%)</option>
                  <option value="AXA Assurances (80%)">AXA Assurances (80%)</option>
                  <option value="Sans assurance (100% direct)">Sans assurance (100% direct)</option>
                </select>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowTriageModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold transition flex items-center gap-2"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Confirmer l&apos;Admission</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
