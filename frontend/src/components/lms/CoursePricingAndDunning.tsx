'use client';

import React, { useState } from 'react';
import { PRICING_OFFERS_DATA, PROMO_CODES_DATA } from '@/data/lmsMockData';
import { PricingOffer } from '@/types/lms';

export function CoursePricingAndDunning() {
  const [offers, setOffers] = useState<PricingOffer[]>(PRICING_OFFERS_DATA);
  const [dripMode, setDripMode] = useState<'quiz_gated' | 'instant_all'>('quiz_gated');
  const [instantAccess, setInstantAccess] = useState<boolean>(true);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const toggleOfferVisibility = (offerId: string) => {
    setOffers((prev) =>
      prev.map((item) => (item.id === offerId ? { ...item, isPublic: !item.isPublic } : item)),
    );
  };

  const handleSyncGateways = () => {
    setSyncMessage(
      'Synchronisation Stripe Connect & Wave Direct API 100% réussie (4/4 produits actifs, Webhooks HTTP 200 OK).',
    );
  };

  return (
    <div className="space-y-6">
      {/* En-tête & Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl font-bold text-slate-900">
              Paramètres de Tarification, Passerelles & Accès Apprenants
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
              Tarification Active • Stripe & Wave Connectés
            </span>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Configurez les offres d&apos;adhésion (XOF/EUR), facilités de paiement échelonné 3X,
            essai gratuit 7j et passerelles Stripe Connect & Wave Mobile Money.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleSyncGateways}
            className="h-9 px-4 rounded-lg bg-[#00685f] hover:bg-[#0F766E] text-white text-xs font-semibold shadow-xs"
          >
            Synchroniser Stripe & Wave
          </button>
        </div>
      </div>

      {syncMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between">
          <span>{syncMessage}</span>
          <button
            type="button"
            onClick={() => setSyncMessage(null)}
            className="font-semibold text-emerald-700"
          >
            Fermer
          </button>
        </div>
      )}

      {/* KPIs Financiers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs text-slate-500">Chiffre d&apos;Affaires Encaissé</span>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">
              4 850 000 <span className="text-xs font-normal text-slate-500">XOF</span>
            </span>
            <span className="text-xs font-semibold text-emerald-700">+18.4%</span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs text-slate-500">Répartition Passerelles</span>
          <div className="mt-1.5 text-lg font-bold text-slate-900 tabular-nums">
            Wave <span className="text-[#00685f]">58%</span> • Stripe{' '}
            <span className="text-slate-600">42%</span>
          </div>
          <span className="text-[11px] font-mono text-emerald-700">
            142 transactions • 0 chargeback
          </span>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs text-slate-500">Prix Moyen par Apprenant</span>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            350 000 <span className="text-xs font-normal text-slate-500">XOF</span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs text-slate-500">Taux Recouvrement Échelonné</span>
          <div className="mt-1.5 text-2xl font-bold text-emerald-700 tabular-nums">96.8 %</div>
          <span className="text-[11px] text-slate-500">Dunning WhatsApp & SMS automatisé</span>
        </div>
      </div>

      {/* Grille 60% Offres & Promos / 40% Passerelles, Dunning & DGI */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Liste des forfaits */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Offres Commerciales Disponibles ({offers.length})
              </h3>
              <p className="text-xs text-slate-500">
                Forfaits actifs synchronisés sur le portail apprenant
              </p>
            </div>

            <div className="space-y-3">
              {offers.map((offer) => (
                <div
                  key={offer.id}
                  className="p-4 rounded-xl bg-slate-50/80 border border-slate-200 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-semibold text-slate-900">{offer.title}</h4>
                        {offer.badge && (
                          <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {offer.badge}
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-white border border-slate-200 text-slate-600">
                          {offer.enrolledCount} inscrits
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">{offer.description}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-bold text-slate-900 tabular-nums">
                        {offer.priceFormatted}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {offer.secondaryPriceLabel}
                      </div>
                    </div>
                  </div>

                  {offer.dunningNotice && (
                    <div className="p-2 rounded-lg bg-white border border-slate-200 text-[11px] text-slate-700">
                      {offer.dunningNotice}
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between text-xs text-slate-500">
                    <span>{offer.gatewaysLabel}</span>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={offer.isPublic}
                        onChange={() => toggleOfferVisibility(offer.id)}
                        className="accent-[#00685f]"
                      />
                      <span className="font-medium text-slate-700">En vente publique</span>
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Codes promotionnels */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-base font-semibold text-slate-900">
              Codes Promotionnels & Réductions de Cohorte
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 uppercase text-[11px]">
                    <th className="py-2 px-3">Code</th>
                    <th className="py-2 px-3">Remise</th>
                    <th className="py-2 px-3">Forfaits</th>
                    <th className="py-2 px-3 text-center">Usages</th>
                    <th className="py-2 px-3">Validité</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {PROMO_CODES_DATA.map((promo) => (
                    <tr key={promo.code}>
                      <td className="py-2.5 px-3 font-mono font-semibold text-slate-900">
                        {promo.code}
                      </td>
                      <td className="py-2.5 px-3 font-semibold tabular-nums">
                        {promo.discountLabel}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{promo.targetOffers}</td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums">
                        {promo.used} / {promo.maxUses}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500">{promo.validUntil}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Colonne Droite : Passerelles, Dunning & Facturation DGI */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-base font-semibold text-slate-900">
              Passerelles de Règlement Actives
            </h3>
            <div className="p-3 rounded-lg bg-slate-50 border border-emerald-200 space-y-1 text-xs">
              <div className="flex items-center justify-between font-semibold text-slate-900">
                <span>Stripe Connect Custom</span>
                <span className="text-emerald-700 font-mono text-[11px]">Opérationnel</span>
              </div>
              <p className="text-slate-600">Devises : XOF, EUR, USD • 3D Secure 2.0 • Apple Pay</p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-emerald-200 space-y-1 text-xs">
              <div className="flex items-center justify-between font-semibold text-slate-900">
                <span>Wave Direct Merchant API</span>
                <span className="text-emerald-700 font-mono text-[11px]">Webhook HTTP 200</span>
              </div>
              <p className="text-slate-600">Frais : 1.0 % négocié • DeepLink In-App & QR Code</p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3.5 text-xs">
            <h3 className="text-base font-semibold text-slate-900">
              Règles de Délivrance & Dunning
            </h3>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={instantAccess}
                onChange={(e) => setInstantAccess(e.target.checked)}
                className="mt-0.5 accent-[#00685f]"
              />
              <div>
                <span className="font-semibold text-slate-900 block">
                  Accès instantané post-paiement
                </span>
                <span className="text-slate-600">
                  Création immédiate du compte apprenant et notification WhatsApp officielle avec
                  lien magique.
                </span>
              </div>
            </label>

            <div className="space-y-2 pt-2">
              <span className="font-semibold text-slate-900 block">
                Rythme de déblocage des leçons (Drip)
              </span>
              <label className="flex items-center gap-2 p-2.5 rounded-lg bg-[#F0FDFA] border border-teal-200 cursor-pointer">
                <input
                  type="radio"
                  name="dripMode"
                  checked={dripMode === 'quiz_gated'}
                  onChange={() => setDripMode('quiz_gated')}
                  className="accent-[#00685f]"
                />
                <span>Conditionné aux quiz (80% requis par module)</span>
              </label>
              <label className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="radio"
                  name="dripMode"
                  checked={dripMode === 'instant_all'}
                  onChange={() => setDripMode('instant_all')}
                  className="accent-[#00685f]"
                />
                <span>Déblocage intégral dès le 1er versement</span>
              </label>
            </div>

            <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-200 space-y-1 text-slate-700">
              <p className="font-semibold text-slate-900">
                Politique de recouvrement automatique (3X & Abonnement) :
              </p>
              <ul className="list-disc list-inside space-y-1">
                <li>
                  <strong>J+0 :</strong> Tentative de débit + notification WhatsApp discrète
                </li>
                <li>
                  <strong>J+2 :</strong> Relance automatisée SMS & Email transactionnel
                </li>
                <li>
                  <strong>J+3 :</strong> Délai de grâce de 72h avant bridage du dashboard
                </li>
                <li>
                  <strong>J+5 :</strong> Révocation automatique du token de connexion et accès eIDAS
                </li>
              </ul>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Facturation Normalisée DGI Côte d&apos;Ivoire & eIDAS
              </h3>
              <span className="px-2 py-0.5 rounded font-mono text-[10px] font-semibold bg-emerald-50 text-emerald-700">
                Actif DGI-CI
              </span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              Génération instantanée de la facture normalisée scellée eIDAS avec vignette fiscale
              électronique et code QR sécurisé (TVA 18% appliquée en zone CEDEAO).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
