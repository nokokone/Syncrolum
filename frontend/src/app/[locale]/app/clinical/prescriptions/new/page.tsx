/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Shield,
  FileCheck,
  AlertTriangle,
  CheckCircle2,
  Printer,
  Share2,
  Download,
  Search,
  Plus,
  Trash2,
  Lock,
  ChevronRight,
  Send,
  Building2,
  AlertCircle,
  FileText,
  User,
  QrCode,
  X,
} from 'lucide-react';

interface PrescriptionItem {
  id: string;
  name: string;
  dosage: string;
  posology: string;
  duration: string;
  isBlocked?: boolean;
}

export default function NewPrescriptionPage() {
  const [patientName] = useState('Moussa Touré');
  const [patientCode] = useState('PAT-2024-00892');
  const [searchTerm, setSearchTerm] = useState('');
  const [blockedAlert, setBlockedAlert] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showSealModal, setShowSealModal] = useState(false);

  const [items, setItems] = useState<PrescriptionItem[]>([
    {
      id: 'item-1',
      name: 'Metformine 1000 mg',
      dosage: '1000 mg',
      posology: '1 comprimé matin et soir au milieu des repas',
      duration: '3 mois',
    },
    {
      id: 'item-2',
      name: 'Amlodipine 5 mg',
      dosage: '5 mg',
      posology: '1 comprimé le matin au lever',
      duration: '3 mois',
    },
  ]);

  const handleAddDrug = (drugName: string) => {
    const lower = drugName.toLowerCase();
    // Pharmacovigilance Rule: Allergy to Penicillin / Beta-lactams
    if (
      lower.includes('amox') ||
      lower.includes('peni') ||
      lower.includes('péni') ||
      lower.includes('augmentin') ||
      lower.includes('clavul')
    ) {
      setBlockedAlert(
        `Action bloquée par le moteur de pharmacovigilance : ${drugName} appartient à la famille des pénicillines/bêta-lactamines. Antécédent d'œdème de Quincke chez M. Moussa Touré. Prescription strictement contre-indiquée. Suggestion alternative : Azithromycine 500mg ou Clarithromycine.`,
      );
      return;
    }

    setBlockedAlert(null);
    const newItem: PrescriptionItem = {
      id: `med-${Date.now()}`,
      name: drugName,
      dosage: 'Dosage standard',
      posology: '1 comprimé par jour',
      duration: '1 mois',
    };
    setItems((prev) => [...prev, newItem]);
    setSearchTerm('');
    showToast(`Médicament ajouté : ${drugName}`);
  };

  const handleRemove = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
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
            href="/fr/app/clinical/consultation"
            className="text-slate-300 hover:text-white transition flex items-center gap-1 font-medium"
          >
            <span>Retour Cockpit</span>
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

      {/* 2. Topbar */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 shadow-xs">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                Émission d&apos;Ordonnance Sécurisée eIDAS
              </h1>
              <span className="bg-teal-50 text-teal-800 font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-teal-200">
                #ORD-2024-10492
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Praticien : Dr. Christian Yao (Ordre des Médecins CI #10492) · Scellement
              cryptographique SHA-256
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowSealModal(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold shadow-xs transition"
            >
              <FileCheck className="h-4 w-4" />
              <span>Signer & Sceller eIDAS</span>
            </button>
          </div>
        </div>
      </div>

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
      <main className="max-w-5xl mx-auto px-6 py-6 space-y-6">
        {/* Alerte Pharmacovigilance Majeure */}
        <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 shadow-xs">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <span className="font-extrabold uppercase text-rose-900 tracking-wider block">
                Moteur de Contrôle Pharmacovigilance Actif
              </span>
              <p className="text-rose-800">
                Dossier Patient : <strong>{patientName}</strong> ({patientCode}) — Allergie avérée
                aux <strong>Pénicillines & Bêta-lactamines</strong>. Toute tentative d&apos;ajout
                d&apos;Amoxicilline ou dérivés déclenchera un blocage strict avec traçabilité dans
                le journal d&apos;audit.
              </p>
            </div>
          </div>
        </div>

        {/* Blocage Interactif si déclenché */}
        {blockedAlert && (
          <div className="rounded-xl border-2 border-rose-500 bg-rose-100 p-4 shadow-sm flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-rose-700 shrink-0 mt-0.5" />
            <div className="text-xs text-rose-950 flex-1">
              <span className="font-bold block text-sm">PRESCRIPTION REJETÉE</span>
              <p className="mt-1 leading-relaxed">{blockedAlert}</p>
            </div>
            <button
              type="button"
              onClick={() => setBlockedAlert(null)}
              className="text-rose-700 hover:text-rose-950"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Formulaire de recherche et d'ajout de molécules */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Recherche de Spécialités & Posologies
          </h2>
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Ex: Metformine, Amlodipine, Amoxicilline (test blocage), Azithromycine..."
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-300 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (searchTerm.trim()) handleAddDrug(searchTerm.trim());
              }}
              className="h-9 px-4 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition flex items-center gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span>Ajouter à l&apos;ordonnance</span>
            </button>
          </div>

          {/* Raccourcis fréquents */}
          <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-slate-100 text-[11px]">
            <span className="text-slate-400 font-medium">Suggestions rapides :</span>
            <button
              type="button"
              onClick={() => handleAddDrug('Atorvastatine 20 mg')}
              className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition"
            >
              + Atorvastatine 20 mg
            </button>
            <button
              type="button"
              onClick={() => handleAddDrug('Azithromycine 500 mg')}
              className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition"
            >
              + Azithromycine 500 mg (Macrolide)
            </button>
            <button
              type="button"
              onClick={() => handleAddDrug('Amoxicilline 1g')}
              className="px-2.5 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold border border-rose-200 transition"
            >
              ⚠️ Tester blocage Amoxicilline
            </button>
          </div>
        </div>

        {/* Lignes de l'ordonnance */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              Lignes de Prescription Valides ({items.length})
            </span>
            <span className="text-[11px] text-teal-700 font-mono font-bold">
              Horodatage : 24 Octobre 2024 · 10:48 GMT
            </span>
          </div>

          <div className="divide-y divide-slate-100 p-2">
            {items.map((it, idx) => (
              <div key={it.id} className="p-4 flex items-start justify-between gap-4 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 font-mono text-sm">
                      {idx + 1}. {it.name}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 text-[10px] font-bold border border-emerald-200">
                      Conforme
                    </span>
                  </div>
                  <p className="text-slate-600">{it.posology}</p>
                  <span className="text-[11px] text-slate-400 block font-mono">
                    Durée de délivrance : {it.duration}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemove(it.id)}
                  title="Supprimer la ligne"
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              Mention légale : Délivrance fractionnée autorisée selon réglementation UEMOA & DGI CI.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => showToast('Ordonnance imprimée')}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5 inline mr-1" />
                Imprimer
              </button>
              <button
                type="button"
                onClick={() => showToast('Ordonnance envoyée au patient par WhatsApp')}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              >
                <Send className="h-3.5 w-3.5 inline mr-1" />
                Envoyer WhatsApp
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Modal Scellement eIDAS */}
      {showSealModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 text-slate-900 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-teal-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Scellement Cryptographique eIDAS & Signature
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSealModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 font-mono text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Certificat Praticien :</span>
                <span className="font-bold text-slate-800">DR-YAO-CHRISTIAN-CI-10492</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Empreinte SHA-256 :</span>
                <span className="text-teal-700 font-mono truncate max-w-xs">
                  8f4b2389a091e921d7821bcfae19042c98231aa401fec829370129034982aeb1
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Autorité de Confiance :</span>
                <span className="text-slate-800 font-bold">ANSUT / ARTCI eIDAS Qualified</span>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-3 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setShowSealModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
              >
                Fermer
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowSealModal(false);
                  showToast('Archive probatoire ZIP téléchargée avec succès.');
                }}
                className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold transition flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                <span>Télécharger Archive ZIP Probatoire</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
