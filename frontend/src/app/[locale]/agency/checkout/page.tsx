/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  CreditCard,
  Wallet,
  Smartphone,
  Building2,
  Lock,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Copy,
  ArrowLeft,
  ChevronDown,
  Layers,
  Globe,
  Loader2,
  Sparkles,
  Check,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';

function StripeConnectCheckoutContent() {
  const searchParams = useSearchParams();
  const planParam = searchParams.get('plan') || 'enterprise';

  // Sélecteur de scénario de test
  const [testScenario, setTestScenario] = useState<'VALID' | 'FAIL_3DS'>('VALID');
  const [copiedPriceId, setCopiedPriceId] = useState(false);

  // Onglet de paiement
  const [paymentTab, setPaymentTab] = useState<'CARD' | 'WAVE' | 'ORANGE_MTN' | 'BANK_TRANSFER'>(
    'CARD',
  );

  // Données du formulaire
  const [companyName, setCompanyName] = useState('Société Civile Immobilière Ivoire Prestige');
  const [signerName, setSignerName] = useState("Dr. Kouamé N'Guessan");
  const [email, setEmail] = useState('contact@ivoire-prestige.ci');
  const [phone, setPhone] = useState('+225 07 48 92 11 05');
  const [address, setAddress] = useState('Boulevard de la République, Plateau, Abidjan');
  const [country, setCountry] = useState('CI');
  const [rccm, setRccm] = useState('CI-ABJ-2024-B-14820');

  // Champs de carte
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvc, setCardCvc] = useState('888');

  // Checkboxes
  const [savePaymentMethod, setSavePaymentMethod] = useState(true);
  const [acceptedTerms, setAcceptedTerms] = useState(true);

  // États de soumission
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkoutStatus, setCheckoutStatus] = useState<
    'IDLE' | 'PROCESSING' | 'SUCCESS' | 'ERROR_3DS'
  >('IDLE');

  const priceId =
    planParam === 'starter'
      ? 'price_starter_standard_97k_abj'
      : planParam === 'pro'
        ? 'price_pro_elite_297k_abj'
        : 'price_enterprise_custom_497k_abj';

  const planName =
    planParam === 'starter'
      ? 'Standard Starter'
      : planParam === 'pro'
        ? 'Pro Élite (Croissance)'
        : 'Enterprise Custom';

  const planAmount =
    planParam === 'starter' ? '97 000 XOF' : planParam === 'pro' ? '297 000 XOF' : '497 000 XOF';

  const snapshotName =
    planParam === 'starter'
      ? 'Pack PME & Services v1.4'
      : planParam === 'pro'
        ? 'Pack SaaS B2B & Prestations v2.1'
        : 'Pack Clinique & BTP Multi v3.0';

  function copyPriceId() {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(priceId);
    }
    setCopiedPriceId(true);
    setTimeout(() => setCopiedPriceId(false), 2000);
  }

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!acceptedTerms) {
      return;
    }

    setIsSubmitting(true);
    setCheckoutStatus('PROCESSING');

    setTimeout(() => {
      setIsSubmitting(false);
      if (testScenario === 'VALID') {
        setCheckoutStatus('SUCCESS');
      } else {
        setCheckoutStatus('ERROR_3DS');
      }
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-16">
      {/* 1. TOPBAR DE SIMULATION FIXE 56px */}
      <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30 shadow-xs">
        <div className="flex items-center gap-3">
          <Link href="/fr/agency/saas" className="flex items-center gap-2">
            <Logo variant="icon" size="sm" />
            <span className="font-bold text-slate-900 text-sm tracking-tight">Syncrolum</span>
          </Link>
          <div className="h-4 w-px bg-slate-200 hidden sm:block" />
          <div className="hidden sm:flex items-center gap-2 rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
            <Lock className="h-3 w-3 text-amber-700" />
            <span>Espace Agence Sécurisé</span>
            <span className="text-amber-400">•</span>
            <span className="font-mono text-amber-800">Test Mode Stripe Connect</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-1 rounded">
            <Globe className="h-3.5 w-3.5 text-slate-500" />
            <span>FR</span>
          </div>
          <Link
            href="/fr/agency/saas"
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-3 py-1.5 text-xs font-semibold transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Revenir au configurateur</span>
            <span className="sm:hidden">Fermer</span>
          </Link>
        </div>
      </header>

      {/* 2. BARRE D'OUTILS DU MODE SIMULATION */}
      <div className="bg-[#0B1320] text-slate-200 px-4 sm:px-8 py-2.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-teal-400">Mode Simulation Stripe Connect</span>
          <span className="text-slate-500">•</span>
          <span className="font-mono text-slate-300">{priceId}</span>
          <button
            type="button"
            onClick={copyPriceId}
            title="Copier le Price ID"
            className="text-slate-400 hover:text-white p-1 rounded"
          >
            {copiedPriceId ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* Sélecteur de scénario */}
        <div className="flex items-center gap-2">
          <span className="text-slate-400 text-[11px]">Scénario de test :</span>
          <button
            type="button"
            onClick={() => {
              setTestScenario('VALID');
              setCheckoutStatus('IDLE');
            }}
            className={`rounded px-2.5 py-1 text-[11px] font-bold transition flex items-center gap-1 ${
              testScenario === 'VALID'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Check className="h-3 w-3" />
            Carte Valide
          </button>
          <button
            type="button"
            onClick={() => {
              setTestScenario('FAIL_3DS');
              setCheckoutStatus('IDLE');
            }}
            className={`rounded px-2.5 py-1 text-[11px] font-bold transition flex items-center gap-1 ${
              testScenario === 'FAIL_3DS'
                ? 'bg-rose-700 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <ShieldCheck className="h-3 w-3" />
            Échec 3D Secure
          </button>
        </div>
      </div>

      {/* 3. CORPS SPLIT DU CHECKOUT STRIPE CONNECT */}
      <main className="max-w-7xl mx-auto px-4 sm:px-8 pt-8">
        {/* Toast / Statut de checkout dynamique */}
        {checkoutStatus === 'SUCCESS' && (
          <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 shadow-sm flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-emerald-950">
                Paiement Stripe Connect validé avec succès !
              </h3>
              <p className="text-xs text-emerald-800 leading-relaxed">
                Le mandat de souscription récurrent ({planAmount}/mois) est actif sur le cluster
                UEMOA. Le sous-compte <strong>{companyName}</strong> a été instancié avec le
                snapshot <strong>{snapshotName}</strong>.
              </p>
              <div className="pt-2 flex items-center gap-3">
                <Link
                  href="/fr/agency/dashboard"
                  className="rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-3.5 py-1.5 text-xs font-bold transition shadow-xs"
                >
                  Voir dans le tableau de bord Agence →
                </Link>
                <button
                  type="button"
                  onClick={() => setCheckoutStatus('IDLE')}
                  className="text-xs font-semibold text-emerald-800 hover:underline"
                >
                  Réinitialiser le test
                </button>
              </div>
            </div>
          </div>
        )}

        {checkoutStatus === 'ERROR_3DS' && (
          <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 shadow-sm flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-600 text-white">
              <AlertCircle className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-rose-950">
                Échec d&apos;authentification 3D Secure simulé
              </h3>
              <p className="text-xs text-rose-800 leading-relaxed">
                La banque émettrice a rejeté la transaction ou le challenge OTP 3DS a expiré. Le
                compte client n&apos;a pas été débité.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setTestScenario('VALID');
                    setCheckoutStatus('IDLE');
                  }}
                  className="rounded-lg bg-rose-700 hover:bg-rose-800 text-white px-3.5 py-1.5 text-xs font-bold transition"
                >
                  Basculez sur « Carte Valide » et réessayez
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* ================================================================= */}
          {/* COLONNE GAUCHE (5 cols) : RÉCAPITULATIF SOUSCRIPTION B2B          */}
          {/* ================================================================= */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-6">
            <div>
              <span className="rounded-full bg-teal-50 border border-teal-200 px-3 py-1 text-[10px] font-bold text-teal-800 uppercase tracking-wider">
                Souscription B2B Entreprise
              </span>

              <h2 className="text-2xl font-extrabold text-slate-900 mt-3">{planName}</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Forfait Grand Compte · Déploiement White-Label
              </p>

              {/* Prix */}
              <div className="mt-4 pb-4 border-b border-slate-100">
                <div className="text-3xl font-extrabold text-slate-900 font-mono tabular-nums">
                  {planAmount}
                  <span className="text-xs font-normal text-slate-500 font-sans"> / mois</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Taxes et frais passerelle inclus (0 XOF) · Facturation récurrente
                </p>
              </div>

              {/* Renouvellement auto */}
              <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs text-slate-700 flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                <p className="text-[11px] leading-relaxed">
                  Renouvellement automatique le 18 de chaque mois. Résiliation sans engagement en un
                  clic depuis votre console d&apos;administration.
                </p>
              </div>
            </div>

            {/* Inclusions */}
            <div className="space-y-3 pt-2">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Modules et ressources alloués au sous-compte
              </h3>
              <div className="space-y-2 text-xs text-slate-700">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Multi-comptes et RBAC collaborateur illimité (Location IDs illimités)</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>SLA Entreprise garanti 99.98% avec déploiement prioritaire A2P 10DLC</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Modèles LLM RAG Custom &amp; Sandbox d&apos;exécution de code privé</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    Domaine White-Label personnalisé complet, DNS et certificats TLS gérés
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    Moteur de Revente et Rebilling automatisé (Marge x3.0 SMS, Voix et IA)
                  </span>
                </div>
              </div>
            </div>

            {/* Snapshot */}
            <div className="rounded-xl border border-teal-100 bg-teal-50/70 p-4 space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-teal-950">
                <Layers className="h-4 w-4 text-teal-600" />
                <span>Snapshot automatique injecté</span>
              </div>
              <p className="text-xs font-semibold text-teal-800 font-mono">{snapshotName}</p>
            </div>

            {/* Garanties */}
            <div className="pt-2 border-t border-slate-100 space-y-2 text-[11px] text-slate-500">
              <div className="flex items-center gap-2">
                <Lock className="h-3.5 w-3.5 text-slate-400" />
                <span>Paiement sécurisé et tokenisé par Stripe Connect (AES-256)</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
                <span>Conforme aux normes RGPD et régulations BCEAO / UEMOA</span>
              </div>
            </div>
          </div>

          {/* ================================================================= */}
          {/* COLONNE DROITE (7 cols) : FORMULAIRE STRIPE CONNECT               */}
          {/* ================================================================= */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Informations de facturation et règlement
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Finalisation du mandat de souscription Stripe Connect TLS v1.3
              </p>
            </div>

            {/* Onglets Moyens de Paiement */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setPaymentTab('CARD')}
                className={`rounded-xl border p-3 flex flex-col items-center gap-1.5 transition text-xs font-semibold ${
                  paymentTab === 'CARD'
                    ? 'border-teal-600 bg-teal-50 text-teal-900 ring-2 ring-teal-500/10'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <CreditCard className="h-4 w-4" />
                <span>Carte bancaire</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentTab('WAVE')}
                className={`rounded-xl border p-3 flex flex-col items-center gap-1.5 transition text-xs font-semibold ${
                  paymentTab === 'WAVE'
                    ? 'border-teal-600 bg-teal-50 text-teal-900 ring-2 ring-teal-500/10'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Wallet className="h-4 w-4" />
                <span>Wave Money</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentTab('ORANGE_MTN')}
                className={`rounded-xl border p-3 flex flex-col items-center gap-1.5 transition text-xs font-semibold ${
                  paymentTab === 'ORANGE_MTN'
                    ? 'border-teal-600 bg-teal-50 text-teal-900 ring-2 ring-teal-500/10'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Smartphone className="h-4 w-4" />
                <span>Orange / MTN</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentTab('BANK_TRANSFER')}
                className={`rounded-xl border p-3 flex flex-col items-center gap-1.5 transition text-xs font-semibold ${
                  paymentTab === 'BANK_TRANSFER'
                    ? 'border-teal-600 bg-teal-50 text-teal-900 ring-2 ring-teal-500/10'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Building2 className="h-4 w-4" />
                <span>Virement UEMOA</span>
              </button>
            </div>

            {/* Bannière Info Mobile Money / Carte */}
            <div className="rounded-xl border border-teal-100 bg-teal-50/70 p-3.5 text-xs text-teal-900 flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                {paymentTab === 'CARD'
                  ? 'Données de paiement chiffrées de bout en bout via Stripe Tokenization. Aucun numéro brut ne transite sur nos serveurs.'
                  : 'Paiement Mobile Money local : La validation sera synchronisée en direct via webhook Stripe Connect sur le numéro saisi ci-dessous.'}
              </p>
            </div>

            {/* Formulaire Principal */}
            <form onSubmit={handleCheckoutSubmit} className="space-y-4">
              {/* Coordonnées Entreprise */}
              <div className="space-y-3">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Identité du client entreprise
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">
                      Organisation / Raison Sociale
                    </label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      required
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs text-slate-900 font-medium"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">
                      Responsable légal / Signataire
                    </label>
                    <input
                      type="text"
                      value={signerName}
                      onChange={(e) => setSignerName(e.target.value)}
                      required
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs text-slate-900 font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Email professionnel</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs text-slate-900 font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Numéro Mobile / WhatsApp</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs text-slate-900 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="font-semibold text-slate-700">Adresse du siège</label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs text-slate-900"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Pays</label>
                    <select
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs text-slate-900"
                    >
                      <option value="CI">Côte d&apos;Ivoire (CI)</option>
                      <option value="SN">Sénégal (SN)</option>
                      <option value="BF">Burkina Faso (BF)</option>
                      <option value="ML">Mali (ML)</option>
                      <option value="TG">Togo (TG)</option>
                      <option value="BJ">Bénin (BJ)</option>
                      <option value="FR">France (FR)</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1 text-xs">
                  <label className="font-semibold text-slate-700">
                    Numéro de Registre de Commerce (RCCM / NIF) - Optionnel
                  </label>
                  <input
                    type="text"
                    value={rccm}
                    onChange={(e) => setRccm(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs text-slate-900 font-mono"
                  />
                </div>
              </div>

              {/* Champs de Carte Chiffrés */}
              {paymentTab === 'CARD' && (
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Données bancaires chiffrées
                    </span>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 font-mono">
                      <span>VISA</span>
                      <span>•</span>
                      <span>MASTERCARD</span>
                    </div>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="font-semibold text-slate-700">Numéro de carte</label>
                        <span className="rounded bg-teal-50 text-teal-800 px-1.5 py-0.2 text-[9px] font-bold">
                          TEST
                        </span>
                      </div>
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        required
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 font-mono tracking-wider"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="font-semibold text-slate-700">
                          Date d&apos;expiration
                        </label>
                        <input
                          type="text"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          required
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 font-mono text-center"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-semibold text-slate-700">Code CVC</label>
                        <input
                          type="text"
                          value={cardCvc}
                          onChange={(e) => setCardCvc(e.target.value)}
                          required
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 font-mono text-center"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Provisioning Instantané Info */}
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs text-slate-600 flex items-start gap-2.5">
                <Sparkles className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                <p className="text-[11px] leading-relaxed">
                  <strong>Provisioning Instantané Garanti :</strong> Dès validation du flux
                  bancaire, votre sous-compte entreprise est instancié sur le cluster UEMOA avec le
                  Snapshot pré-chargé et vos accès administrateur envoyés par WhatsApp et Email.
                </p>
              </div>

              {/* Checkboxes de Mandat */}
              <div className="space-y-2 pt-2 text-xs text-slate-700">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={savePaymentMethod}
                    onChange={(e) => setSavePaymentMethod(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                  />
                  <span className="text-[11px] leading-tight">
                    Enregistrer ce moyen de paiement pour les renouvellements automatiques au 18 de
                    chaque mois.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                  />
                  <span className="text-[11px] leading-tight">
                    J&apos;accepte sans réserve les Conditions Générales de Vente et la Politique de
                    Données Syncrolum™ V1.
                  </span>
                </label>
              </div>

              {/* Bouton de Validation */}
              <div className="pt-3">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-xl bg-teal-600 hover:bg-teal-700 text-white py-3 text-sm font-bold shadow-md hover:shadow-lg transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Validation du mandat Stripe Connect...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4" />
                      <span>S&apos;abonner et Valider le Forfait — {planAmount} / mois</span>
                    </>
                  )}
                </button>
              </div>

              {/* Mentions Légales Bas de Page */}
              <div className="pt-2 text-center text-[10px] text-slate-400 space-y-1">
                <p>
                  Transaction chiffrée de bout en bout Stripe Connect · Annulation en 1 clic sans
                  préavis
                </p>
                <p>Chiffrement 256-bit TLS • Connecteur Stripe API • Syncrolum™ V1</p>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function StripeConnectCheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-8">
          <Loader2 className="h-8 w-8 text-teal-600 animate-spin" />
        </div>
      }
    >
      <StripeConnectCheckoutContent />
    </Suspense>
  );
}
