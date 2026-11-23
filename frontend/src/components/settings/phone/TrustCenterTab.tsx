'use client';

import React from 'react';
import {
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  FileCheck,
  Radio,
  Lock,
  ArrowRight,
} from 'lucide-react';

export function TrustCenterTab() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Centre de Confiance Télécom
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-700 border border-teal-200">
              <Sparkles className="h-3 w-3 text-teal-600" />
              Nouveau
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Surveillez la réputation de vos numéros et certifiez vos identités auprès des opérateurs pour éviter le filtrage anti-spam.
          </p>
        </div>
      </div>

      {/* 3 Trust Pillar Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Pillar 1: A2P 10DLC */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 border border-teal-200 text-teal-700">
                <FileCheck className="h-5 w-5" />
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                Conforme
              </span>
            </div>

            <h3 className="text-sm font-bold text-slate-900">
              Enregistrement A2P 10DLC
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Standard obligatoire pour l’envoi de SMS professionnels vers les États-Unis et l’international sans risque de blocage opérateur.
            </p>

            <ul className="space-y-2 text-[11px] text-slate-600 pt-2 border-t border-slate-100">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>Marque enregistrée (Brand Registration)</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>Cas d'usage marketing & transactionnel</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>Débit élevé (High Throughput)</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
          >
            <span>Gérer la marque A2P</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Pillar 2: Toll-Free Verification */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 border border-teal-200 text-teal-700">
                <Radio className="h-5 w-5" />
              </div>
              <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-700 border border-teal-200">
                Actif
              </span>
            </div>

            <h3 className="text-sm font-bold text-slate-900">
              Vérification Numéro Vert (Toll-Free)
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Certification de vos numéros 800/888 pour garantir que vos messages entrants et sortants ne subissent aucun ralentissement.
            </p>

            <ul className="space-y-2 text-[11px] text-slate-600 pt-2 border-t border-slate-100">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>Consentement Opt-In validé</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>Mentions STOP et AIDE conformes</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>Protection contre les faux positifs</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
          >
            <span>Vérifier un numéro vert</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Pillar 3: SHAKEN / STIR */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 border border-teal-200 text-teal-700">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                Attestation A
              </span>
            </div>

            <h3 className="text-sm font-bold text-slate-900">
              Protocole STIR / SHAKEN
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Attestation cryptographique d’identité d’appelant évitant que vos appels sortants n’affichent la mention dépréciée « Suspect de Spam ».
            </p>

            <ul className="space-y-2 text-[11px] text-slate-600 pt-2 border-t border-slate-100">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>Attestation Niveau A (Propriété certifiée)</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>Signature cryptographique des flux SIP</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>Taux de décrochage amélioré de +34%</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
          >
            <span>Voir les certificats</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
