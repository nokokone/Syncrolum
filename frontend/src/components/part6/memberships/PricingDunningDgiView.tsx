/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState } from 'react';
import {
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
  Zap,
  Tag,
  Building2,
  FileText,
  Smartphone,
  ExternalLink,
  ChevronRight,
  Receipt,
  RotateCcw,
} from 'lucide-react';
import type { CoursePricingTier, PromoCode, DunningPolicy } from '@/types/part6';
import {
  MOCK_PRICING_TIERS,
  MOCK_PROMO_CODES,
  MOCK_DUNNING_POLICY,
  MOCK_CLINICAL_LOCATION_PART6,
} from '@/lib/part6/mock-data';

export function PricingDunningDgiView() {
  const [tiers, setTiers] = useState<CoursePricingTier[]>(MOCK_PRICING_TIERS);
  const [promos, setPromos] = useState<PromoCode[]>(MOCK_PROMO_CODES);
  const [dunning, setDunning] = useState<DunningPolicy>(MOCK_DUNNING_POLICY);

  const formatXof = (val: number) => `${new Intl.NumberFormat('fr-FR').format(val)} XOF`;

  const dunningSteps = [
    { delay: 'J+0', action: 'Rappel doux par email', detail: dunning.stepJ0 },
    { delay: 'J+2', action: 'Notification push WhatsApp & SMS', detail: dunning.stepJ2 },
    { delay: 'J+3', action: 'Restriction temporaire des quiz', detail: dunning.stepJ3 },
    { delay: 'J+5', action: 'Suspension définitive & contentieux', detail: dunning.stepJ5 },
  ];

  return (
    <div className="space-y-6">
      {/* 1. GRILLE DES 4 FORFAITS COMMERCIAUX */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-text-primary">
              Grille Tarifaire des Parcours & Espaces Membres
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              4 forfaits commerciaux synchronisés avec Wave Money CI et Stripe Connect.
            </p>
          </div>
          <span className="text-xs font-semibold text-primary bg-primary-surface px-2.5 py-1 rounded-full border border-primary/20">
            Facturation Normalisée DGI CI
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {tiers.map((tier) => (
            <div
              key={tier.id}
              className={`bg-white border rounded-xl p-5 shadow-sm flex flex-col justify-between transition-all ${
                tier.isPopular
                  ? 'border-primary ring-2 ring-primary/20'
                  : 'border-border-subtle hover:border-slate-300'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-primary">
                    {tier.title}
                  </span>
                  {tier.isPopular && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-primary text-white">
                      Recommandé
                    </span>
                  )}
                </div>

                <div className="space-y-0.5">
                  <div className="text-xl font-bold font-mono text-text-primary">
                    {formatXof(tier.priceXof)}
                  </div>
                  <div className="text-[11px] text-text-tertiary">
                    {tier.type === 'ONE_TIME'
                      ? 'Paiement unique (accès à vie)'
                      : tier.type === 'THREE_TIMES'
                        ? '3 versements mensuels'
                        : tier.type === 'VIP_1ON1'
                          ? 'Accompagnement VIP avec CalDAV'
                          : 'Facturation mensuelle sans engagement'}
                  </div>
                </div>

                <p className="text-xs text-text-secondary font-medium">{tier.badgeLabel}</p>

                {/* Features list */}
                <div className="space-y-1.5 pt-2 border-t border-border-subtle text-xs">
                  {tier.features.map((feat, i) => (
                    <div key={i} className="flex items-start gap-2 text-text-secondary">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span className="text-[11px] leading-tight">{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Passerelles acceptées */}
              <div className="pt-4 border-t border-border-subtle mt-4">
                <div className="flex items-center justify-between text-[11px] text-text-tertiary">
                  <span>Passerelles :</span>
                  <div className="flex items-center gap-1.5">
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 font-mono text-[10px] font-semibold text-text-secondary">
                      Wave CI
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 font-mono text-[10px] font-semibold text-text-secondary">
                      Stripe
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. SECTION CODES PROMOS & RÉDUCTIONS */}
      <div className="bg-white border border-border-subtle rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-bold text-text-primary">
              Codes Promotionnels & Réductions Partenaires
            </h3>
          </div>
          <button type="button" className="text-xs font-semibold text-primary hover:underline">
            + Générer un code promo
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {promos.map((p) => (
            <div
              key={p.code}
              className="p-3.5 rounded-xl border border-border-subtle bg-slate-50 flex items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-xs text-primary bg-primary/10 px-2 py-0.5 rounded">
                    {p.code}
                  </span>
                  <span className="text-xs font-bold text-emerald-700">-{p.discountPct}%</span>
                </div>
                <p className="text-[11px] text-text-tertiary mt-1">
                  Valide jusqu&apos;au {p.validUntil} · {p.usedCount}/{p.maxUses} utilisés
                </p>
              </div>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  p.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-text-tertiary'
                }`}
              >
                {p.active ? 'Actif' : 'Expiré'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 3. POLITIQUE DE RELANCE & RECOUVREMENT AUTOMATISÉ (DUNNING) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-border-subtle rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-border-subtle pb-3">
            <div className="flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-bold text-text-primary">
                Séquence de Dunning & Recouvrement
              </h3>
            </div>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
              Essai Gratuit : 7 jours
            </span>
          </div>

          <div className="space-y-3">
            {dunningSteps.map((step) => (
              <div
                key={step.delay}
                className="p-3.5 rounded-xl border border-border-subtle bg-slate-50 flex items-start gap-3 text-xs"
              >
                <div className="w-7 h-7 rounded-lg bg-primary-surface text-primary font-mono font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {step.delay}
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-text-primary">{step.action}</span>
                  </div>
                  <p className="text-text-secondary text-[11px] leading-relaxed">{step.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 4. MENTIONS LÉGALES FACTURATION DGI CÔTE D'IVOIRE */}
        <div className="lg:col-span-5 bg-white border border-border-subtle rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-border-subtle pb-3">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-bold text-text-primary">Conformité Fiscale DGI CI</h3>
            </div>
            <span className="text-xs font-mono font-semibold text-primary">
              TVA {dunning.dgiTaxRatePct}%
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <p className="text-text-secondary leading-relaxed">
              Toutes les transactions effectuées pour le compte de la{' '}
              <strong>{MOCK_CLINICAL_LOCATION_PART6.name}</strong> font l&apos;objet d&apos;une
              facture normalisée conforme au Code Général des Impôts de Côte d&apos;Ivoire.
            </p>

            <div className="p-3 bg-slate-50 rounded-lg border border-border-subtle space-y-2 font-mono text-[11px]">
              <div className="flex justify-between">
                <span className="text-text-tertiary">Compte Contribuable (CC) :</span>
                <span className="font-bold text-text-primary">
                  {MOCK_CLINICAL_LOCATION_PART6.taxId}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-tertiary">RCCM :</span>
                <span className="font-bold text-text-primary">
                  {MOCK_CLINICAL_LOCATION_PART6.rccm}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-tertiary">Centre des Impôts :</span>
                <span>Cocody 1 (Abidjan)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-tertiary">Régime Fiscal :</span>
                <span>Réel Normal</span>
              </div>
            </div>

            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-[11px] flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Télétransmission automatique des bordereaux de retenue à la source et des factures
                normalisées au format XML/PDF scellé.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
