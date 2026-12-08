/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CreditCard,
  DollarSign,
  ArrowUpRight,
  TrendingUp,
  Download,
  Calendar,
  Filter,
  CheckCircle2,
  Clock,
  ShieldCheck,
  ChevronRight,
  Send,
  Building2,
  ArrowRight,
  RefreshCw,
  FileText,
  Sliders,
  X,
  Printer,
  FileCheck,
} from 'lucide-react';

export default function RtgsTreasuryPage() {
  const [activeTab, setActiveTab] = useState<
    'transactions' | 'virements' | 'parametres' | 'grand-livre'
  >('virements');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showRtgsModal, setShowRtgsModal] = useState(false);
  const [reserveThreshold, setReserveThreshold] = useState(500000);
  const [autoSweepTime, setAutoSweepTime] = useState('18:00');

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
            href="/fr/app/clinical/cash-closure"
            className="text-slate-300 hover:text-white transition flex items-center gap-1 font-medium"
          >
            <span>Arrêté de Caisse</span>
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
                Registre des Règlements & Trésorerie
              </h1>
              <span className="bg-teal-50 text-teal-800 font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-teal-200">
                SICA-UEMOA RTGS
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Suivez vos encaissements Wave, Orange Money, MTN MoMo, Stripe et les virements RTGS de
              compensation
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowRtgsModal(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-teal-600 bg-white text-teal-700 hover:bg-teal-50 px-3.5 py-2 text-xs font-semibold shadow-xs transition"
            >
              <FileCheck className="h-4 w-4" />
              <span>Bordereau RTGS #BOR-91049</span>
            </button>

            <button
              type="button"
              onClick={() =>
                showToast('Grand Livre comptable et dossier probatoire SYSCOHADA exportés.')
              }
              className="inline-flex items-center gap-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold shadow-xs transition"
            >
              <Download className="h-4 w-4" />
              <span>Exporter Grand Livre</span>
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
        {/* 4 KPIs Trésorerie */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <span className="text-slate-500 text-xs block font-medium">
              Solde Disponible Immédiat
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                14 870 000 XOF
              </span>
            </div>
            <span className="text-[11px] text-emerald-600 font-semibold block mt-1">
              +18.4% vs mois précédent
            </span>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <span className="text-slate-500 text-xs block font-medium">
              Virements Réalisés (Mois)
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                84 210 000 XOF
              </span>
            </div>
            <span className="text-[11px] text-teal-700 font-semibold block mt-1">
              21 virements compensés sans rejet
            </span>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <span className="text-slate-500 text-xs block font-medium">
              Encaissements Mobile Money
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                6 450 000 XOF
              </span>
            </div>
            <span className="text-[11px] text-slate-500 block mt-1">
              Wave 58% · Orange 24% · MTN 18%
            </span>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <span className="text-slate-500 text-xs block font-medium">
              Seuil de Réserve Sécurité
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                {reserveThreshold.toLocaleString('fr-FR')} XOF
              </span>
            </div>
            <span className="text-[11px] text-teal-700 font-semibold block mt-1">
              Balayage automatique à {autoSweepTime} UTC
            </span>
          </div>
        </div>

        {/* Onglets */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="flex border-b border-slate-200 px-6 pt-3 gap-6 text-xs font-semibold overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('transactions')}
              className={`pb-3 border-b-2 transition whitespace-nowrap ${
                activeTab === 'transactions'
                  ? 'border-teal-600 text-teal-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Transactions & Encaissements (148)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('virements')}
              className={`pb-3 border-b-2 transition whitespace-nowrap ${
                activeTab === 'virements'
                  ? 'border-teal-600 text-teal-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Bordereaux RTGS & Compensation SICA
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('parametres')}
              className={`pb-3 border-b-2 transition whitespace-nowrap ${
                activeTab === 'parametres'
                  ? 'border-teal-600 text-teal-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Règles de Balayage & Trésorerie
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('grand-livre')}
              className={`pb-3 border-b-2 transition whitespace-nowrap ${
                activeTab === 'grand-livre'
                  ? 'border-teal-600 text-teal-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Dossier Probatoire & Grand Livre
            </button>
          </div>

          <div className="p-6">
            {activeTab === 'transactions' && (
              <div className="space-y-4">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-400 border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">Réf. Transaction</th>
                      <th className="py-3 px-4">Date & Heure</th>
                      <th className="py-3 px-4">Client / Patient</th>
                      <th className="py-3 px-4">Moyen de Paiement</th>
                      <th className="py-3 px-4">Statut</th>
                      <th className="py-3 px-4 text-right">Montant Brut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    <tr className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-bold text-slate-900">#TX-2024-9041</td>
                      <td className="py-3 px-4 text-slate-500 font-sans">
                        24 Oct 2024 · 18:22 GMT
                      </td>
                      <td className="py-3 px-4 text-slate-800 font-sans font-medium">
                        Moussa Touré
                      </td>
                      <td className="py-3 px-4 text-teal-700 font-sans font-semibold">
                        Wave CI (+225 07)
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 text-[10px] font-bold border border-emerald-200">
                          Confirmé
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900 tabular-nums">
                        6 000 XOF
                      </td>
                    </tr>
                    <tr className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-bold text-slate-900">#TX-2024-9040</td>
                      <td className="py-3 px-4 text-slate-500 font-sans">
                        24 Oct 2024 · 17:50 GMT
                      </td>
                      <td className="py-3 px-4 text-slate-800 font-sans font-medium">
                        Synergie Agro CI
                      </td>
                      <td className="py-3 px-4 text-slate-800 font-sans font-semibold">
                        Stripe Carte Visa
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 text-[10px] font-bold border border-emerald-200">
                          Confirmé
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900 tabular-nums">
                        264 000 XOF
                      </td>
                    </tr>
                    <tr className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-bold text-slate-900">#TX-2024-9039</td>
                      <td className="py-3 px-4 text-slate-500 font-sans">
                        24 Oct 2024 · 16:30 GMT
                      </td>
                      <td className="py-3 px-4 text-slate-800 font-sans font-medium">
                        Clarisse Gnahoré
                      </td>
                      <td className="py-3 px-4 text-teal-700 font-sans font-semibold">
                        Orange Money
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 text-[10px] font-bold border border-emerald-200">
                          Confirmé
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900 tabular-nums">
                        15 000 XOF
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'virements' && (
              <div className="space-y-4">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-xs text-slate-900 block font-mono">
                      #BOR-91049-SGCI · Virement Interbancaire RTGS
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Bordereau compensé vers SGCI Côte d&apos;Ivoire (Compte CI008 01112
                      012345678901 24)
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-sm font-mono text-slate-900 block tabular-nums">
                      12 500 000 XOF
                    </span>
                    <span className="text-[10px] text-emerald-600 font-bold">
                      Compensé & Scellé eIDAS
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'parametres' && (
              <div className="max-w-xl space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Seuil de Réserve Sécurité Obligatoire (XOF)
                  </label>
                  <input
                    type="number"
                    value={reserveThreshold}
                    onChange={(e) => setReserveThreshold(Number(e.target.value))}
                    className="w-full h-8 px-3 rounded-lg border border-slate-300 font-mono text-slate-900"
                  />
                  <span className="text-[11px] text-slate-400 mt-1 block">
                    Les fonds au-delà de ce seuil sont automatiquement virés vers votre compte
                    bancaire SGCI.
                  </span>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Heure du Balayage Automatique Journalier
                  </label>
                  <input
                    type="time"
                    value={autoSweepTime}
                    onChange={(e) => setAutoSweepTime(e.target.value)}
                    className="h-8 px-3 rounded-lg border border-slate-300 font-mono text-slate-900"
                  />
                </div>

                <button
                  type="button"
                  onClick={() =>
                    showToast('Paramètres de trésorerie et seuils de réserve mis à jour.')
                  }
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-lg transition"
                >
                  Enregistrer les Paramètres
                </button>
              </div>
            )}

            {activeTab === 'grand-livre' && (
              <div className="space-y-4 text-xs">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-900 block">
                      Grand Livre des Règlements & Écritures SYSCOHADA (Exercice 2024)
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Rapprochement bancaire certifié eIDAS avec traçabilité complète des
                      transactions Wave, Orange, MTN et SGCI
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      showToast(
                        'Archive ZIP probatoire téléchargée (Grand Livre PDF, CSV et métadonnées eIDAS).',
                      )
                    }
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg transition flex items-center gap-2"
                  >
                    <Download className="h-4 w-4" />
                    <span>Télécharger Archive Probatoire ZIP</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Modal Bordereau RTGS */}
      {showRtgsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 text-slate-900 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <FileCheck className="h-5 w-5 text-teal-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Bordereau d&apos;Exécution RTGS #BOR-91049-SGCI
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowRtgsModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs font-mono space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Banque Émettrice :</span>
                <span className="font-bold text-slate-800">BCEAO / SICA-UEMOA RTGS</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Banque Bénéficiaire :</span>
                <span className="font-bold text-slate-800">
                  Société Générale Côte d&apos;Ivoire (SGCI)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">RIB Compte Récepteur :</span>
                <span className="font-bold text-teal-700">CI008 01112 012345678901 24</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Montant Virement RTGS :</span>
                <span className="font-bold text-slate-900 text-sm">12 500 000 XOF</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Statut de Règlement :</span>
                <span className="font-bold text-emerald-600">
                  Règlement Brut en Temps Réel Compensé
                </span>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-3 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setShowRtgsModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
              >
                Fermer
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowRtgsModal(false);
                  showToast('Bordereau officiel imprimé');
                }}
                className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold transition flex items-center gap-2"
              >
                <Printer className="h-4 w-4" />
                <span>Imprimer Bordereau Officiel</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
