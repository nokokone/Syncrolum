'use client';

import React, { useState } from 'react';
import {
  Building2,
  ArrowRight,
  ArrowLeft,
  CreditCard,
  Smartphone,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Sparkles,
  Loader2,
  HelpCircle,
  AlertCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

export function SignupWizardClient() {
  const router = useRouter();
  const { toast } = useToast();

  const [step, setStep] = useState<1 | 2>(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form State - Step 1
  const [companyName, setCompanyName] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneCountry, setPhoneCountry] = useState('+225');
  const [phone, setPhone] = useState('');

  // Form State - Step 2
  const [selectedPlan, setSelectedPlan] = useState<'STARTER' | 'UNLIMITED'>('STARTER');
  const [paymentTab, setPaymentTab] = useState<'STRIPE' | 'MOBILE_MONEY'>('STRIPE');
  const [acceptedTerms, setAcceptedTerms] = useState(true);

  // Simulated Payment fields
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [mobileProvider, setMobileProvider] = useState<'WAVE' | 'ORANGE' | 'MTN'>('WAVE');
  const [mobilePhone, setMobilePhone] = useState('');

  const handleStep1Submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!companyName.trim() || !fullName.trim() || !email.trim()) {
      setError('Veuillez remplir tous les champs obligatoires.');
      return;
    }
    if (!email.includes('@') || email.length < 5) {
      setError('Adresse email invalide.');
      return;
    }
    setStep(2);
  };

  const handleFinalSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!acceptedTerms) {
      setError('Vous devez accepter les conditions d’utilisation.');
      return;
    }

    setSubmitting(true);
    try {
      const formattedPhone = phone ? `${phoneCountry} ${phone}`.trim() : undefined;
      const res = await api<{ success: boolean; redirectUrl?: string }>(
        '/api/syncrolum/onboarding/signup',
        {
          method: 'POST',
          body: {
            companyName,
            fullName,
            email,
            phone: formattedPhone,
            plan: selectedPlan,
            paymentMethod: paymentTab === 'STRIPE' ? 'STRIPE' : 'MOBILE_MONEY',
            acceptedTerms: true,
          },
        },
      );

      toast('Inscription réussie ! Sécurisons maintenant votre compte.', 'success');
      window.location.assign(res.redirectUrl || '/fr/onboarding');
    } catch (err: any) {
      setError(err?.message || 'Erreur lors de l’inscription');
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xl">
      {/* Header */}
      <div className="text-center space-y-1.5 pb-6 border-b border-slate-100">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 border border-teal-200 px-3 py-1 text-xs font-semibold text-teal-800 mb-1">
          <Sparkles className="h-3.5 w-3.5 text-teal-600" />
          Essai 100 % Gratuit pendant 14 jours
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Démarrez votre essai gratuit de 14 jours dès aujourd’hui !
        </h1>
        <p className="text-xs text-slate-500">
          Aucun frais débité aujourd’hui. Annulez à tout moment en 1 clic.
        </p>

        {/* 2-Step Progress Tabs */}
        <div className="grid grid-cols-2 gap-2 pt-4">
          <div
            className={`rounded-lg py-2 text-xs font-bold transition-all border ${
              step === 1
                ? 'border-teal-600 bg-teal-50 text-teal-900'
                : 'border-slate-200 bg-slate-50 text-slate-500'
            }`}
          >
            Étape 1 : Votre entreprise
          </div>
          <div
            className={`rounded-lg py-2 text-xs font-bold transition-all border ${
              step === 2
                ? 'border-teal-600 bg-teal-50 text-teal-900'
                : 'border-slate-200 bg-slate-50 text-slate-500'
            }`}
          >
            Étape 2 : Détails de l’essai
          </div>
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* STEP 1 FORM */}
      {step === 1 && (
        <form onSubmit={handleStep1Submit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nom de l’entreprise *
            </label>
            <input
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Ex: Syncrolum Tech, Agence Digitale..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nom complet (Prénom & Nom) *
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ex: Jean Dupont"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Adresse email professionnelle *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jean@mon-entreprise.com"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Numéro de téléphone
            </label>
            <div className="flex gap-2">
              <select
                value={phoneCountry}
                onChange={(e) => setPhoneCountry(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                <option value="+225">🇨🇮 +225</option>
                <option value="+33">🇫🇷 +33</option>
                <option value="+221">🇸🇳 +221</option>
                <option value="+237">🇨🇲 +237</option>
                <option value="+1">🇺🇸 +1</option>
                <option value="+212">🇲🇦 +212</option>
              </select>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="07 00 00 00 00"
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-teal-600 py-3 text-sm font-bold text-white shadow-md hover:bg-teal-700 transition-colors flex items-center justify-center gap-2 mt-6"
          >
            <span>Passer à l’étape 2</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      )}

      {/* STEP 2 FORM */}
      {step === 2 && (
        <form onSubmit={handleFinalSignup} className="mt-6 space-y-5">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Retour à l’étape 1
            </button>
            <span className="text-xs text-slate-400">14 jours gratuits</span>
          </div>

          {/* Plan Radio Selection */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              Choisissez votre forfait d’essai :
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label
                className={`cursor-pointer rounded-xl border p-3.5 transition-all block ${
                  selectedPlan === 'STARTER'
                    ? 'border-teal-600 bg-teal-50/50 ring-1 ring-teal-600'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="plan"
                  value="STARTER"
                  checked={selectedPlan === 'STARTER'}
                  onChange={() => setSelectedPlan('STARTER')}
                  className="hidden"
                />
                <span className="text-xs font-bold text-slate-900 block">Plan Starter</span>
                <span className="text-[11px] text-teal-700 font-semibold block mt-0.5">
                  59 000 FCFA / mois
                </span>
                <span className="text-[10px] text-slate-400 block mt-1">
                  1 sous-compte, CRM, WhatsApp & Agendas
                </span>
              </label>

              <label
                className={`cursor-pointer rounded-xl border p-3.5 transition-all block ${
                  selectedPlan === 'UNLIMITED'
                    ? 'border-teal-600 bg-teal-50/50 ring-1 ring-teal-600'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="plan"
                  value="UNLIMITED"
                  checked={selectedPlan === 'UNLIMITED'}
                  onChange={() => setSelectedPlan('UNLIMITED')}
                  className="hidden"
                />
                <span className="text-xs font-bold text-slate-900 block">Plan Illimité</span>
                <span className="text-[11px] text-teal-700 font-semibold block mt-0.5">
                  179 000 FCFA / mois
                </span>
                <span className="text-[10px] text-slate-400 block mt-1">
                  Sous-comptes illimités & Revente SaaS
                </span>
              </label>
            </div>
          </div>

          {/* Payment Method Tabs */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 block">
              Informations de paiement (Sécurisées)
            </span>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPaymentTab('STRIPE')}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold border transition-colors ${
                  paymentTab === 'STRIPE'
                    ? 'bg-white border-teal-600 text-teal-900 shadow-2xs'
                    : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <CreditCard className="h-3.5 w-3.5" />
                Carte Bancaire (Stripe)
              </button>

              <button
                type="button"
                onClick={() => setPaymentTab('MOBILE_MONEY')}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold border transition-colors ${
                  paymentTab === 'MOBILE_MONEY'
                    ? 'bg-white border-teal-600 text-teal-900 shadow-2xs'
                    : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                Mobile Money (Wave / Orange)
              </button>
            </div>

            {paymentTab === 'STRIPE' ? (
              <div className="space-y-2.5 pt-1">
                <input
                  type="text"
                  placeholder="Numéro de carte (4242 •••• •••• ••••)"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="MM / AA"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="CVC"
                    value={cardCvc}
                    onChange={(e) => setCardCvc(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 pt-1">
                <div className="flex gap-2">
                  {(['WAVE', 'ORANGE', 'MTN'] as const).map((prov) => (
                    <button
                      key={prov}
                      type="button"
                      onClick={() => setMobileProvider(prov)}
                      className={`flex-1 rounded-lg py-1.5 text-xs font-semibold border ${
                        mobileProvider === prov
                          ? 'border-teal-600 bg-teal-50 text-teal-900'
                          : 'border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      {prov === 'WAVE' ? 'Wave' : prov === 'ORANGE' ? 'Orange' : 'MTN'}
                    </button>
                  ))}
                </div>
                <input
                  type="tel"
                  placeholder="Numéro Mobile Money (ex: 07 00 00 00 00)"
                  value={mobilePhone}
                  onChange={(e) => setMobilePhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Récapitulatif de Commande */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
            <span className="font-semibold text-slate-800 block">Récapitulatif de commande</span>
            <div className="flex justify-between text-slate-600">
              <span>Essai gratuit Syncrolum ({selectedPlan}) :</span>
              <span className="font-semibold text-emerald-600">14 jours offerts</span>
            </div>
            <div className="flex justify-between text-slate-900 font-bold border-t border-slate-200 pt-2 text-sm">
              <span>Montant débité aujourd’hui :</span>
              <span className="text-teal-700">0 FCFA</span>
            </div>
          </div>

          {/* Terms checkbox */}
          <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-600 leading-normal">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-teal-600 focus:ring-teal-500"
            />
            <span>
              J’accepte les{' '}
              <a href="/terms" target="_blank" className="text-teal-600 underline">
                Conditions Générales d’Utilisation
              </a>{' '}
              et la{' '}
              <a href="/privacy" target="_blank" className="text-teal-600 underline">
                Politique de Confidentialité
              </a>
              .
            </span>
          </label>

          {/* Main Action Button */}
          <button
            type="submit"
            disabled={submitting || !acceptedTerms}
            className="w-full rounded-xl bg-teal-600 py-3.5 text-sm font-bold tracking-wide text-white shadow-lg hover:bg-teal-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Création de votre compte en cours...</span>
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" />
                <span>DÉMARRER MON ESSAI GRATUIT DE 14 JOURS !</span>
              </>
            )}
          </button>
        </form>
      )}

      {/* Footer links */}
      <div className="mt-6 text-center text-xs text-slate-500 pt-4 border-t border-slate-100">
        Vous avez déjà un compte ?{' '}
        <Link href="/fr/login" className="font-semibold text-teal-600 hover:underline">
          Se connecter
        </Link>
      </div>
    </div>
  );
}
