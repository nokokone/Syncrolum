/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Calendar,
  Clock,
  UserCheck,
  FileText,
  Printer,
  Download,
  CheckCircle2,
  Lock,
  ChevronRight,
  DollarSign,
  Smartphone,
  Building2,
  Truck,
  ArrowRight,
  FileCheck,
  AlertCircle,
  X,
  CreditCard,
} from 'lucide-react';

export default function CashClosurePage() {
  const [closureRef] = useState('#CLOT-2024-1024-01');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showCodimModal, setShowCodimModal] = useState(false);

  // Billetage state
  const [denominations] = useState([
    { face: '10 000 XOF', count: 20, total: 200000 },
    { face: '5 000 XOF', count: 16, total: 80000 },
    { face: '2 000 XOF', count: 12, total: 24000 },
    { face: '1 000 XOF', count: 10, total: 10000 },
    { face: '500 XOF', count: 12, total: 6000 },
  ]);

  const totalCashCounted = denominations.reduce((acc, d) => acc + d.total, 0); // 320 000
  const totalCashExpected = 320000;
  const cashDiscrepancy = totalCashCounted - totalCashExpected; // 0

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
            <span>Pipeline Soins</span>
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
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                Rapport de Clôture Journalière & Arrêté de Caisse
              </h1>
              <span className="bg-teal-50 text-teal-800 font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-teal-200">
                {closureRef}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Caisse Principale Abidjan Nord · Scellé DGI & ANSUT · Réf. Certificat #CERT-2024-8921
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => showToast('Procès-verbal scellé eIDAS imprimé avec succès.')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold shadow-xs transition"
            >
              <Printer className="h-4 w-4" />
              <span>Imprimer PV Scellé</span>
            </button>

            <button
              type="button"
              onClick={() => setShowCodimModal(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold shadow-xs transition"
            >
              <Truck className="h-4 w-4" />
              <span>Bordereau CODIM-VALEURS</span>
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
      <main className="max-w-7xl mx-auto px-6 py-6 space-y-6">
        {/* Statut Arrêté Scellé */}
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-sm text-emerald-950">
                  Caisse Équilibrée & Verrouillée (Scellé DGI & ANSUT)
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900 text-[10px] font-extrabold uppercase">
                  Écart : 0 XOF
                </span>
              </div>
              <p className="text-xs text-emerald-800 mt-0.5">
                Jeudi 24 Octobre 2024 · Période : 07h30 - 18h30 GMT · Agent : Mme Aminata Bamba
                (#CAI-04)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="font-mono text-emerald-800 font-bold bg-white px-3 py-1.5 rounded-lg border border-emerald-200">
              Signature Admin : Dr. C. Yao (18h35 GMT)
            </span>
          </div>
        </div>

        {/* 4 Cartes Totaux & Ventilation */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <span className="text-slate-500 text-xs block font-medium">
              Total Encaissé de la Session
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                840 000 XOF
              </span>
            </div>
            <span className="text-[11px] text-teal-700 font-semibold block mt-1">
              32 dossiers clôturés
            </span>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <span className="text-slate-500 text-xs block font-medium">
              Espèces Physiques en Coffre
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                320 000 XOF
              </span>
            </div>
            <span className="text-[11px] text-emerald-600 font-semibold block mt-1">
              Billetage physique vérifié
            </span>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <span className="text-slate-500 text-xs block font-medium">
              Mobile Money (Wave & Orange)
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                410 000 XOF
              </span>
            </div>
            <span className="text-[11px] text-teal-700 font-semibold block mt-1">
              Wave 280k · Orange 130k
            </span>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <span className="text-slate-500 text-xs block font-medium">
              Tiers-Payant Télétransmis
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                110 000 XOF
              </span>
            </div>
            <span className="text-[11px] text-teal-700 font-semibold block mt-1">
              Ascoma 80k · MUGEF-CI 30k
            </span>
          </div>
        </div>

        {/* Détails du Billetage & Ventilation Canaux */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Tableau du Billetage Physique */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Procès-Verbal de Billetage des Espèces
                </h3>
                <p className="text-[11px] text-slate-500">
                  Comptage physique contradictoire en caisse
                </p>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 text-[10px] font-extrabold border border-emerald-200 uppercase">
                Vérifié
              </span>
            </div>

            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 text-left pb-2">
                  <th className="py-2">Coupure</th>
                  <th className="py-2 text-center">Quantité</th>
                  <th className="py-2 text-right">Montant Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {denominations.map((d) => (
                  <tr key={d.face} className="hover:bg-slate-50">
                    <td className="py-2.5 font-bold text-slate-800">{d.face}</td>
                    <td className="py-2.5 text-center text-slate-600">{d.count}</td>
                    <td className="py-2.5 text-right font-bold text-slate-900 tabular-nums">
                      {d.total.toLocaleString('fr-FR')} XOF
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-200 font-mono text-xs">
                  <td className="pt-3 font-bold text-slate-900">Total Espèces Comptées</td>
                  <td className="pt-3 text-center font-bold text-slate-900">70 billets/pièces</td>
                  <td className="pt-3 text-right font-bold text-teal-700 text-sm tabular-nums">
                    {totalCashCounted.toLocaleString('fr-FR')} XOF
                  </td>
                </tr>
              </tfoot>
            </table>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between text-xs">
              <span className="text-slate-600">Écart de caisse physique vs théorique :</span>
              <span className="font-mono font-bold text-emerald-600">0 XOF (Aucun écart)</span>
            </div>
          </div>

          {/* Bordereau Transport CODIM-VALEURS & Signatures */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Bordereau Transport de Fonds CODIM-VALEURS
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Remise sécurisée des espèces en banque SGCI
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-800 text-[10px] font-bold border border-teal-200">
                  Scellé #CODIM-8921-CI
                </span>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-2.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Transporteur Agréé :</span>
                  <span className="font-bold text-slate-800">CODIM-VALEURS Côte d&apos;Ivoire</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Agent Réceptionnaire :</span>
                  <span className="font-bold text-slate-800">
                    M. Jean-Yves Koné (Badge #TR-994)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Sacoche Scellée N° :</span>
                  <span className="font-mono font-bold text-teal-700">SAC-CI-2024-88419</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Montant Déposé :</span>
                  <span className="font-mono font-bold text-slate-900">320 000 XOF</span>
                </div>
              </div>
            </div>

            {/* Double Signature Scellée */}
            <div className="pt-4 border-t border-slate-100 grid grid-cols-2 gap-4 text-center">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                <span className="text-[11px] text-slate-400 block font-medium">
                  Caissière Référente
                </span>
                <span className="font-bold text-slate-800 block">Mme Aminata Bamba</span>
                <span className="text-[10px] text-emerald-600 font-mono block">
                  Scellé eIDAS 18:32 GMT
                </span>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                <span className="text-[11px] text-slate-400 block font-medium">
                  Directeur Médical
                </span>
                <span className="font-bold text-slate-800 block">Dr. Christian Yao</span>
                <span className="text-[10px] text-emerald-600 font-mono block">
                  Approuvé ANSUT 18:35 GMT
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Derniers Dossiers Clôturés de la Session */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              Derniers Règlements de la Session Clôturée (Extrait 5 sur 32)
            </span>
            <button
              type="button"
              onClick={() => showToast('Grand Livre Caisse et Journal SYSCOHADA exportés en CSV')}
              className="text-xs font-semibold text-teal-700 hover:text-teal-800 flex items-center gap-1"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Exporter Grand Livre CSV</span>
            </button>
          </div>

          <table className="w-full text-xs text-left">
            <thead className="bg-white text-slate-400 border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">Réf. Facture</th>
                <th className="py-3 px-4">Patient</th>
                <th className="py-3 px-4">Prestation</th>
                <th className="py-3 px-4">Canal</th>
                <th className="py-3 px-4 text-right">Montant Encaissé</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              <tr className="hover:bg-slate-50">
                <td className="py-3 px-4 font-bold text-slate-900">#FAC-2024-00892</td>
                <td className="py-3 px-4 text-slate-700 font-sans font-medium">Moussa Touré</td>
                <td className="py-3 px-4 text-slate-600 font-sans">Consultation & ECG D2</td>
                <td className="py-3 px-4 text-teal-700 font-sans font-semibold">
                  Wave CI (+225 07)
                </td>
                <td className="py-3 px-4 text-right font-bold text-slate-900 tabular-nums">
                  6 000 XOF
                </td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="py-3 px-4 font-bold text-slate-900">#FAC-2024-00891</td>
                <td className="py-3 px-4 text-slate-700 font-sans font-medium">Aïssata Traoré</td>
                <td className="py-3 px-4 text-slate-600 font-sans">Bilan diabète semestriel</td>
                <td className="py-3 px-4 text-emerald-700 font-sans font-semibold">
                  Espèces caisse
                </td>
                <td className="py-3 px-4 text-right font-bold text-slate-900 tabular-nums">
                  25 000 XOF
                </td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="py-3 px-4 font-bold text-slate-900">#FAC-2024-00890</td>
                <td className="py-3 px-4 text-slate-700 font-sans font-medium">Clarisse Gnahoré</td>
                <td className="py-3 px-4 text-slate-600 font-sans">Suture plaie Box 1</td>
                <td className="py-3 px-4 text-teal-700 font-sans font-semibold">Orange Money</td>
                <td className="py-3 px-4 text-right font-bold text-slate-900 tabular-nums">
                  15 000 XOF
                </td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="py-3 px-4 font-bold text-slate-900">#FAC-2024-00889</td>
                <td className="py-3 px-4 text-slate-700 font-sans font-medium">Marc Akossi</td>
                <td className="py-3 px-4 text-slate-600 font-sans">Électrocardiogramme</td>
                <td className="py-3 px-4 text-teal-700 font-sans font-semibold">Wave CI</td>
                <td className="py-3 px-4 text-right font-bold text-slate-900 tabular-nums">
                  9 000 XOF
                </td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="py-3 px-4 font-bold text-slate-900">#FAC-2024-00888</td>
                <td className="py-3 px-4 text-slate-700 font-sans font-medium">Béatrice Konan</td>
                <td className="py-3 px-4 text-slate-600 font-sans">Consultation pédiatrique</td>
                <td className="py-3 px-4 text-emerald-700 font-sans font-semibold">
                  Espèces caisse
                </td>
                <td className="py-3 px-4 text-right font-bold text-slate-900 tabular-nums">
                  25 000 XOF
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </main>

      {/* Modal Bordereau CODIM */}
      {showCodimModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 text-slate-900 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Truck className="h-5 w-5 text-teal-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Bordereau de Transport de Fonds CODIM-VALEURS
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCodimModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-2 font-mono">
              <div className="flex justify-between">
                <span className="text-slate-500">Expéditeur :</span>
                <span className="font-bold text-slate-800">
                  Clinique Médicale Abidjan Nord (loc_abj_med_01)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Banque Destinataire :</span>
                <span className="font-bold text-slate-800">
                  SGCI Agence Plateau (Compte CI008 01112 012345678901 24)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Montant en Lettres :</span>
                <span className="text-slate-800 font-sans font-semibold">
                  Trois cent vingt mille Francs CFA
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Scellé Sécurisé :</span>
                <span className="text-teal-700 font-bold">#CODIM-8921-CI-ANSUT</span>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-3 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setShowCodimModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
              >
                Fermer
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCodimModal(false);
                  showToast('Bordereau CODIM-VALEURS imprimé et signé');
                }}
                className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold transition flex items-center gap-2"
              >
                <Printer className="h-4 w-4" />
                <span>Imprimer Bordereau Tripartite</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
