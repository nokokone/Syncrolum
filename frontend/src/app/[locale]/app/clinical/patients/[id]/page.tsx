/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  User,
  Heart,
  Activity,
  AlertTriangle,
  FileText,
  Calendar,
  Clock,
  ChevronRight,
  Shield,
  Copy,
  CheckCircle2,
  FileCheck,
  Stethoscope,
  X,
  Code,
  Building2,
  Phone,
  Mail,
  MapPin,
  Pill,
  Download,
} from 'lucide-react';

export default function PatientProfile360Page() {
  const params = useParams();
  const patientId = (params?.id as string) || 'PAT-2024-00892';

  const [activeTab, setActiveTab] = useState<
    'apercu' | 'historique' | 'traitements' | 'examens' | 'factures' | 'fhir'
  >('apercu');
  const [showFhirModal, setShowFhirModal] = useState(false);
  const [copied, setCopied] = useState(false);

  // FHIR R4 Resource Bundle mock
  const fhirBundle = {
    resourceType: 'Bundle',
    id: `bundle-patient-${patientId.toLowerCase()}`,
    type: 'collection',
    timestamp: new Date().toISOString(),
    meta: {
      profile: ['http://hl7.org/fhir/StructureDefinition/Bundle'],
      security: [
        {
          system: 'http://terminology.hl7.org/CodeSystem/v3-Confidentiality',
          code: 'R',
          display: 'Restricted (HDS / BCEAO Compliant)',
        },
      ],
    },
    entry: [
      {
        fullUrl: `urn:uuid:patient-${patientId}`,
        resource: {
          resourceType: 'Patient',
          id: patientId,
          identifier: [
            { system: 'https://syncrolum.com/patients', value: patientId },
            { system: 'urn:oid:2.16.840.1.113883.4.1', value: 'CI-NNI-1972-05-14-892' },
          ],
          active: true,
          name: [{ use: 'official', family: 'Touré', given: ['Moussa'] }],
          gender: 'male',
          birthDate: '1972-05-14',
          telecom: [
            { system: 'phone', value: '+225 07 48 92 11 05', use: 'mobile' },
            { system: 'email', value: 'moussa.toure@abidjan-business.ci' },
          ],
          address: [
            {
              line: ['Cocody Riviera Palmeraie, Villa 412'],
              city: 'Abidjan',
              country: 'Côte d’Ivoire',
            },
          ],
        },
      },
      {
        fullUrl: 'urn:uuid:allergy-01',
        resource: {
          resourceType: 'AllergyIntolerance',
          id: 'allergy-penicillin',
          clinicalStatus: { coding: [{ code: 'active' }] },
          verificationStatus: { coding: [{ code: 'confirmed' }] },
          type: 'allergy',
          category: ['medication'],
          criticality: 'high',
          code: {
            coding: [
              {
                system: 'http://snomed.info/sct',
                code: '764146007',
                display: 'Penicillin allergy',
              },
            ],
            text: 'Allergie sévère aux Pénicillines et Bêta-lactamines',
          },
          patient: { reference: `Patient/${patientId}` },
        },
      },
      {
        fullUrl: 'urn:uuid:condition-01',
        resource: {
          resourceType: 'Condition',
          id: 'condition-diabetes',
          clinicalStatus: { coding: [{ code: 'active' }] },
          verificationStatus: { coding: [{ code: 'confirmed' }] },
          code: {
            coding: [
              {
                system: 'http://hl7.org/fhir/sid/icd-10',
                code: 'E11.9',
                display: 'Type 2 diabetes mellitus',
              },
            ],
          },
          subject: { reference: `Patient/${patientId}` },
        },
      },
    ],
  };

  const handleCopyFhir = () => {
    navigator.clipboard.writeText(JSON.stringify(fhirBundle, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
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
            <span>Retour Pipeline Soins</span>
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

      {/* 2. En-tête Dossier 360 */}
      <div className="bg-white border-b border-slate-200 px-6 py-6 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="h-16 w-16 rounded-2xl bg-teal-600 text-white font-extrabold flex items-center justify-center text-2xl shadow-sm shrink-0">
              MT
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  Moussa Touré
                </h1>
                <span className="bg-teal-50 text-teal-800 text-xs font-mono font-bold px-2.5 py-0.5 rounded-full border border-teal-200">
                  {patientId}
                </span>
                <span className="bg-emerald-50 text-emerald-800 text-[11px] font-bold px-2 py-0.5 rounded-full border border-emerald-200">
                  Dossier Actif
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-4 flex-wrap">
                <span>Né le 14 Mai 1972 (52 ans)</span>
                <span>•</span>
                <span>Abidjan Cocody</span>
                <span>•</span>
                <span className="font-mono">+225 07 48 92 11 05</span>
                <span>•</span>
                <span className="text-teal-700 font-semibold">Ascoma Santé (N° ASC-89104)</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => setShowFhirModal(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-teal-600 bg-white text-teal-700 hover:bg-teal-50 px-3.5 py-2 text-xs font-semibold shadow-xs transition"
            >
              <Code className="h-4 w-4" />
              <span>Inspecteur JSON HL7 FHIR R4</span>
            </button>

            <Link
              href="/fr/app/clinical/consultation"
              className="inline-flex items-center gap-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold shadow-xs transition"
            >
              <Stethoscope className="h-4 w-4" />
              <span>Ouvrir Cockpit Consultation</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Tabs & Details */}
      <main className="max-w-7xl mx-auto px-6 py-6 space-y-6">
        {/* Alerte Allergie Bloquante */}
        <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
            <div className="text-xs">
              <span className="font-extrabold uppercase text-rose-900 block tracking-wide">
                Allergie Majeure Recensée · Pharmacovigilance eIDAS
              </span>
              <span className="text-rose-800">
                Pénicillines & Bêta-lactamines (Oedème de Quincke en 2021). Blocage actif sur le
                module d&apos;ordonnances.
              </span>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded bg-rose-200 text-rose-900 text-[10px] font-extrabold uppercase shrink-0">
            Alerte Critique
          </span>
        </div>

        {/* Navigation Onglets */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="flex border-b border-slate-200 px-6 pt-3 gap-6 text-xs font-semibold overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('apercu')}
              className={`pb-3 border-b-2 transition whitespace-nowrap ${
                activeTab === 'apercu'
                  ? 'border-teal-600 text-teal-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Aperçu & Biométrie
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('historique')}
              className={`pb-3 border-b-2 transition whitespace-nowrap ${
                activeTab === 'historique'
                  ? 'border-teal-600 text-teal-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Historique Consultations (6)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('traitements')}
              className={`pb-3 border-b-2 transition whitespace-nowrap ${
                activeTab === 'traitements'
                  ? 'border-teal-600 text-teal-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Traitements & Ordonnances
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('examens')}
              className={`pb-3 border-b-2 transition whitespace-nowrap ${
                activeTab === 'examens'
                  ? 'border-teal-600 text-teal-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Examens Biologiques & ECG
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('factures')}
              className={`pb-3 border-b-2 transition whitespace-nowrap ${
                activeTab === 'factures'
                  ? 'border-teal-600 text-teal-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Factures & Assurances Ascoma
            </button>
          </div>

          <div className="p-6">
            {activeTab === 'apercu' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Biométrie & Profil Physique
                  </h3>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Taille :</span>
                      <span className="font-bold text-slate-800">178 cm</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Poids :</span>
                      <span className="font-bold text-slate-800">90 kg</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Indice de Masse Corp. (IMC) :</span>
                      <span className="font-bold font-mono text-amber-700">
                        28.4 (Surpoids modéré)
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Groupe Sanguin :</span>
                      <span className="font-bold text-slate-800">O+ (Rhésus Positif)</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Pathologies Chroniques
                  </h3>
                  <div className="space-y-2 text-xs">
                    <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                      <span className="font-bold text-slate-900 block">Diabète de Type 2</span>
                      <span className="text-[11px] text-slate-500">
                        Diagnostiqué en 2018 · Traitement oral Metformine
                      </span>
                    </div>
                    <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                      <span className="font-bold text-slate-900 block">
                        Hypertension Artérielle (HTA)
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Grade 1 sous Amlodipine · PA cible &lt; 140/90
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Contact d&apos;Urgence
                  </h3>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Nom :</span>
                      <span className="font-bold text-slate-800">Awa Touré (Épouse)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Téléphone :</span>
                      <span className="font-bold font-mono text-slate-800">
                        +225 05 12 34 56 78
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Médecin Référent :</span>
                      <span className="font-bold text-teal-700">Dr. Christian Yao</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'historique' && (
              <div className="space-y-3 text-xs">
                <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">
                      Consultation Médecine Générale & Diabétologie
                    </span>
                    <span className="font-mono text-slate-400">
                      24 Octobre 2024 (Aujourd&apos;hui)
                    </span>
                  </div>
                  <p className="text-slate-600">
                    Bilan semestriel, ECG D2 72 bpm régulier, ajustement posologique. Ordonnance
                    #ORD-2024-10492 émise.
                  </p>
                  <span className="text-[11px] text-teal-700 font-semibold block">
                    Praticien : Dr. Christian Yao (Box 2)
                  </span>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">
                      Bilan Biologique Sanguin & Glycémie à Jeun
                    </span>
                    <span className="font-mono text-slate-400">12 Avril 2024</span>
                  </div>
                  <p className="text-slate-600">
                    HbA1c mesurée à 7.4%. Fonction rénale normale (Clairance 88 ml/min).
                  </p>
                  <span className="text-[11px] text-teal-700 font-semibold block">
                    Laboratoire Central Abidjan
                  </span>
                </div>
              </div>
            )}

            {activeTab === 'traitements' && (
              <div className="space-y-3 text-xs">
                <div className="p-4 rounded-xl border border-slate-200 bg-white flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-900 block text-sm">
                      Metformine 1000 mg
                    </span>
                    <span className="text-slate-500 text-[11px]">
                      1 comprimé matin et soir au milieu des repas
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 text-[11px] font-bold border border-emerald-200">
                    Actif · 3 mois
                  </span>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-white flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-900 block text-sm">Amlodipine 5 mg</span>
                    <span className="text-slate-500 text-[11px]">
                      1 comprimé le matin au réveil
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 text-[11px] font-bold border border-emerald-200">
                    Actif · 3 mois
                  </span>
                </div>
              </div>
            )}

            {activeTab === 'examens' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-900">Électrocardiogramme D2</span>
                    <span className="font-mono text-[11px] text-slate-400">24/10/2024</span>
                  </div>
                  <p className="text-slate-600 text-[11px]">
                    Rythme sinusal régulier à 72 bpm. Intervalle PR normal. Pas de trouble de la
                    repolarisation.
                  </p>
                  <span className="text-emerald-700 font-bold block text-[11px]">Normal</span>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-900">Glycémie Capillaire & HbA1c</span>
                    <span className="font-mono text-[11px] text-slate-400">24/10/2024</span>
                  </div>
                  <p className="text-slate-600 text-[11px]">
                    Glycémie : 1.42 g/L · HbA1c estimée : 7.2% (Objectif &lt; 7.0%).
                  </p>
                  <span className="text-amber-700 font-bold block text-[11px]">À surveiller</span>
                </div>
              </div>
            )}

            {activeTab === 'factures' && (
              <div className="space-y-3 text-xs">
                <div className="p-4 rounded-xl border border-slate-200 bg-white flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-900 block">Facture #FAC-2024-00892</span>
                    <span className="text-[11px] text-slate-500">
                      Consultation Spécialiste & ECG D2 (Total 30 000 XOF)
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-bold text-slate-900 block">
                      Ticket : 6 000 XOF (Payé Wave)
                    </span>
                    <span className="text-[11px] text-teal-700 font-semibold">
                      Ascoma (80%) : 24 000 XOF télétransmis
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Modale Inspecteur JSON HL7 FHIR R4 */}
      {showFhirModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-3xl rounded-2xl bg-[#08121E] text-slate-200 p-6 shadow-2xl border border-slate-800 space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Code className="h-5 w-5 text-teal-400" />
                <h3 className="text-base font-bold text-white">
                  Inspecteur JSON · Ressource HL7 FHIR R4
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-950 text-teal-400 border border-teal-800">
                  Conforme FHIR R4 & HDS
                </span>
                <button
                  type="button"
                  onClick={() => setShowFhirModal(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={handleCopyFhir}
                className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-teal-300 font-semibold border border-slate-700 transition"
              >
                {copied ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copied ? 'Copié !' : 'Copier JSON'}</span>
              </button>

              <pre className="max-h-[460px] overflow-y-auto p-4 rounded-xl bg-[#040910] border border-slate-800 font-mono text-[11px] text-teal-300 leading-relaxed">
                {JSON.stringify(fhirBundle, null, 2)}
              </pre>
            </div>

            <div className="pt-2 flex justify-between items-center text-xs text-slate-400">
              <span>Interopérabilité certifiée pour dossiers régionaux & Ascoma Santé</span>
              <button
                type="button"
                onClick={() => setShowFhirModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 text-white font-semibold hover:bg-slate-700"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
