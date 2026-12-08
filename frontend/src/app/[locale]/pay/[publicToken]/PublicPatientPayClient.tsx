'use client';

import React, { useState } from 'react';
import {
  CreditCard,
  QrCode,
  CheckCircle2,
  Lock,
  Printer,
  Download,
  ArrowRight,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { WavePayTerminal } from '@/components/clinical/WavePayTerminal';

export function PublicPatientPayClient({ invoiceId = 'FAC-2024-00892' }: { invoiceId?: string }) {
  const [useLiveTerminal, setUseLiveTerminal] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<'wave' | 'orange' | 'mtn' | 'card'>('wave');
  const [phoneNumber, setPhoneNumber] = useState('+225 07 48 92 11 05');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [receiptNumber] = useState('REC-2024-00892');

  const handlePay = (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      setIsPaid(true);
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex flex-col justify-between">
      {/* Topbar Publique Sécurisée */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 shadow-xs">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Logo variant="full" size="sm" />
            <span className="text-slate-300">|</span>
            <span className="text-xs font-semibold text-slate-600">
              Terminal de Paiement Patient Sécurisé
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-lg bg-slate-100 p-0.5 border border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => setUseLiveTerminal(true)}
                className={`px-2.5 py-1 rounded-md font-semibold transition ${
                  useLiveTerminal
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Terminal WavePay Live
              </button>
              <button
                type="button"
                onClick={() => setUseLiveTerminal(false)}
                className={`px-2.5 py-1 rounded-md font-semibold transition ${
                  !useLiveTerminal
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Vue Simple
              </button>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
              <Lock className="h-3.5 w-3.5 text-emerald-600" />
              <span>Paiement Chiffré TLS 1.3 / eIDAS</span>
            </div>
          </div>
        </div>
      </header>

      {/* Corps du Paiement */}
      <main className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-6 flex-1">
        {useLiveTerminal ? (
          <WavePayTerminal
            locationId="loc_abj_med_01"
            invoiceNumber={invoiceId.startsWith('INV-') ? invoiceId : 'INV-2024-00892'}
          />
        ) : !isPaid ? (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-8 items-start">
            {/* Colonne Gauche : Récapitulatif Facture & Prise en Charge */}
            <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                  Clinique Médicale Abidjan Nord
                </span>
                <h2 className="text-lg font-bold text-slate-900 mt-2">Facture #{invoiceId}</h2>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  Patient : Moussa Touré (PAT-2024-00892)
                </p>
              </div>

              <div className="border-t border-b border-slate-100 py-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Consultation Spécialiste :</span>
                  <span className="font-mono text-slate-800">25 000 XOF</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Glycémie Capillaire & ECG D2 :</span>
                  <span className="font-mono text-slate-800">5 000 XOF</span>
                </div>
                <div className="flex justify-between font-semibold text-slate-900 pt-1">
                  <span>Montant Total Brut :</span>
                  <span className="font-mono">30 000 XOF</span>
                </div>
                <div className="flex justify-between text-teal-700 font-medium pt-1">
                  <span>Tiers-Payant Ascoma Santé (80%) :</span>
                  <span className="font-mono">-24 000 XOF</span>
                </div>
              </div>

              {/* Reste à charge patient */}
              <div className="p-4 rounded-xl bg-slate-900 text-white space-y-1">
                <span className="text-[11px] text-slate-400 block font-medium">
                  Ticket Modérateur (Reste à Payer Patient)
                </span>
                <span className="text-2xl font-extrabold font-mono text-emerald-400 tabular-nums block">
                  6 000 XOF
                </span>
                <span className="text-[10px] text-slate-400 block">
                  TVA incluse selon régime fiscal UEMOA / DGI
                </span>
              </div>
            </div>

            {/* Colonne Droite : Sélection Mode de Règlement */}
            <div className="md:col-span-3 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Choisissez votre moyen de règlement
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Encaissement direct instantané sans frais additionnels pour le patient
                </p>
              </div>

              {/* Sélecteur Canaux */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('wave')}
                  className={`p-3 rounded-xl border text-left transition flex items-center gap-3 ${
                    paymentMethod === 'wave'
                      ? 'border-teal-600 bg-teal-50/60 ring-2 ring-teal-600/20'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="h-8 w-8 rounded-lg bg-[#1DC3EF] text-white flex items-center justify-center font-bold text-xs">
                    W
                  </div>
                  <div>
                    <span className="font-bold text-xs text-slate-900 block">Wave CI</span>
                    <span className="text-[10px] text-slate-500">QR Code / Push Mobile</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('orange')}
                  className={`p-3 rounded-xl border text-left transition flex items-center gap-3 ${
                    paymentMethod === 'orange'
                      ? 'border-teal-600 bg-teal-50/60 ring-2 ring-teal-600/20'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="h-8 w-8 rounded-lg bg-[#FF6600] text-white flex items-center justify-center font-bold text-xs">
                    OM
                  </div>
                  <div>
                    <span className="font-bold text-xs text-slate-900 block">Orange Money</span>
                    <span className="text-[10px] text-slate-500">Code USSD #144#</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('mtn')}
                  className={`p-3 rounded-xl border text-left transition flex items-center gap-3 ${
                    paymentMethod === 'mtn'
                      ? 'border-teal-600 bg-teal-50/60 ring-2 ring-teal-600/20'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="h-8 w-8 rounded-lg bg-[#FFCC00] text-slate-950 flex items-center justify-center font-bold text-xs">
                    MTN
                  </div>
                  <div>
                    <span className="font-bold text-xs text-slate-900 block">MTN MoMo</span>
                    <span className="text-[10px] text-slate-500">Push notification</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`p-3 rounded-xl border text-left transition flex items-center gap-3 ${
                    paymentMethod === 'card'
                      ? 'border-teal-600 bg-teal-50/60 ring-2 ring-teal-600/20'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="h-8 w-8 rounded-lg bg-slate-900 text-white flex items-center justify-center">
                    <CreditCard className="h-4 w-4" />
                  </div>
                  <div>
                    <span className="font-bold text-xs text-slate-900 block">Carte Bancaire</span>
                    <span className="text-[10px] text-slate-500">Visa / Mastercard</span>
                  </div>
                </button>
              </div>

              {/* Formulaire & QR Code Wave */}
              {paymentMethod === 'wave' && (
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-4 text-xs">
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    {/* Mock QR Code Wave */}
                    <div className="h-28 w-28 bg-white border border-slate-300 rounded-xl p-2 flex flex-col items-center justify-center shadow-xs shrink-0">
                      <QrCode className="h-20 w-20 text-slate-800" />
                      <span className="text-[9px] font-bold text-[#1DC3EF] mt-1 font-mono">
                        SCAN TO PAY
                      </span>
                    </div>

                    <div className="space-y-2 flex-1 text-center sm:text-left">
                      <span className="font-bold text-slate-800 block">
                        Scanner avec l&apos;application Wave ou valider sur votre mobile
                      </span>
                      <p className="text-[11px] text-slate-500">
                        Ouvrez votre application Wave sur votre téléphone et scannez le QR code, ou
                        entrez votre numéro ci-dessous pour recevoir une invitation directe.
                      </p>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Numéro Wave du Patient (+225)
                        </label>
                        <input
                          type="text"
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          className="h-8 px-3 rounded-lg border border-slate-300 bg-white text-xs font-mono text-slate-900 w-full sm:w-64"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <form onSubmit={handlePay}>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2"
                >
                  {isProcessing ? (
                    <span>Traitement sécurisé en cours...</span>
                  ) : (
                    <>
                      <span>Confirmer le paiement de 6 000 XOF</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        ) : (
          /* Écran Succès & Reçu Définitif Scellé eIDAS */
          <div className="max-w-xl mx-auto bg-white rounded-2xl border border-slate-200 p-8 shadow-sm space-y-6 text-center">
            <div className="h-16 w-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
              <CheckCircle2 className="h-10 w-10" />
            </div>

            <div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200 uppercase">
                Paiement Confirmé & Encaissé
              </span>
              <h2 className="text-xl font-bold text-slate-900 mt-2">
                Reçu Électronique Scellé #{receiptNumber}
              </h2>
              <p className="text-xs text-slate-500 font-mono mt-1">
                24 Octobre 2024 · 18:22 GMT · Transaction Wave #WAV-90142
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-left text-xs font-mono space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500 font-sans">Patient :</span>
                <span className="font-bold text-slate-800">Moussa Touré</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-sans">Praticien :</span>
                <span className="font-bold text-slate-800">Dr. Christian Yao (Box 2)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-sans">Prise en charge Ascoma :</span>
                <span className="text-teal-700 font-bold">24 000 XOF (80% télétransmis)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-sans">Ticket Modérateur Réglé :</span>
                <span className="font-bold text-emerald-600 text-sm">6 000 XOF (Wave)</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200">
                <span className="text-slate-500 font-sans">Scellement eIDAS :</span>
                <span className="text-teal-800 truncate max-w-xs">
                  SHA256: 4b29f018e1823...ANSUT-CI
                </span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-lg border border-slate-300 font-semibold text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
              >
                <Printer className="h-4 w-4" />
                <span>Imprimer l&apos;Attestation</span>
              </button>
              <button
                type="button"
                onClick={() => alert('Reçu PDF officiel téléchargé')}
                className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 font-bold text-xs text-white transition flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                <span>Télécharger Reçu PDF</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-400">
        Syncrolum™ V1 · Système de Paiement Santé Certifié eIDAS & RGPD · Côte d&apos;Ivoire
      </footer>
    </div>
  );
}
