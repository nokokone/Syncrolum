'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  PhoneCall,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Zap,
  Smartphone,
  Layers,
  Loader2,
  X,
  Send,
  MessageSquare,
  AlertCircle,
  Clock,
  Award,
} from 'lucide-react';

interface ServiceOffer {
  id: string;
  category: string;
  title: string;
  slug: string;
  badge: string | null;
  tagline: string;
  description: string;
  priceCents: number;
  billingPeriod: string;
  features?: string[] | null;
}

export function ServicesMarketplaceClient({ locale }: { locale: string }) {
  const [offers, setOffers] = useState<{
    setupServices: ServiceOffer[];
    whiteLabelMobile: ServiceOffer[];
    aiAgentsPlatform: ServiceOffer[];
  }>({
    setupServices: [],
    whiteLabelMobile: [],
    aiAgentsPlatform: [],
  });

  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState<ServiceOffer | null>(null);

  // Form states
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchServices();
  }, []);

  const fetchServices = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/syncrolum/agency/marketplace/services');
      if (res.ok) {
        const json = await res.json();
        setOffers({
          setupServices: json.setupServices || [],
          whiteLabelMobile: json.whiteLabelMobile || [],
          aiAgentsPlatform: json.aiAgentsPlatform || [],
        });
      }
    } catch (err) {
      console.error('Failed to load services:', err);
    } finally {
      setLoading(false);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const openOrderModal = (offer?: ServiceOffer) => {
    setSelectedOffer(offer || null);
    setNotes(offer ? `Demande concernant le service "${offer.title}"` : '');
    setModalOpen(true);
    setErrorMessage(null);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim()) {
      setErrorMessage('Nom et email requis.');
      return;
    }

    try {
      setSubmitting(true);
      setErrorMessage(null);

      const res = await fetch('/api/syncrolum/agency/marketplace/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          offerId: selectedOffer?.id || null,
          contactName,
          contactEmail,
          contactPhone: contactPhone.trim() || null,
          notes: notes.trim() || null,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Erreur lors de la soumission');
      }

      setModalOpen(false);
      showToast('Votre demande a été envoyée ! Notre équipe vous contactera sous 24h.');
      setContactName('');
      setContactEmail('');
      setContactPhone('');
      setNotes('');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Erreur de transmission.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center font-sans">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
          <p className="text-sm text-slate-500 font-medium">Chargement des services marketplace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-900 shadow-xl transition animate-in fade-in slide-in-from-bottom-5">
          <CheckCircle2 className="h-5 w-5 text-teal-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header with SERVICES and Speak with us */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700 ring-1 ring-inset ring-teal-600/20">
              SERVICES ▾
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-medium text-slate-500">
              Accompagnement VIP & Add-ons Agence
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Services Marketplace
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Déléguez la configuration de vos sous-comptes, obtenez votre application mobile ou déployez des agents IA avec nos ingénieurs.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openOrderModal()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-teal-700 transition"
        >
          <MessageSquare className="h-4 w-4" />
          Parler avec nous
        </button>
      </div>

      <div className="space-y-12">
        {/* ───────────────────────────────────────────────────────────── */}
        {/* SECTION 1: SETUP SERVICES */}
        {/* ───────────────────────────────────────────────────────────── */}
        {offers.setupServices.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-white shadow-xs">
                <Zap className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Services d'installation & Configuration
                </h2>
                <p className="text-xs text-slate-500">
                  Accélérez votre mise sur le marché avec un paramétrage clé en main.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {offers.setupServices.map((offer) => (
                <div
                  key={offer.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between"
                >
                  <div>
                    {offer.badge && (
                      <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-[10px] font-bold text-teal-800">
                        {offer.badge}
                      </span>
                    )}
                    <h3 className="mt-2 text-base font-bold text-slate-900">{offer.title}</h3>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">{offer.tagline}</p>

                    <div className="mt-4 flex items-baseline gap-1">
                      <span className="text-2xl font-extrabold text-slate-900">
                        {(offer.priceCents / 100).toFixed(0)} $
                      </span>
                      <span className="text-xs text-slate-400">Paiement unique</span>
                    </div>

                    {offer.features && Array.isArray(offer.features) && (
                      <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
                        {offer.features.map((f: string, i: number) => (
                          <li key={i} className="flex items-start gap-2">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => openOrderModal(offer)}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition"
                    >
                      Voir plus & Demander
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ───────────────────────────────────────────────────────────── */}
        {/* SECTION 2: WHITE LABEL MOBILE */}
        {/* ───────────────────────────────────────────────────────────── */}
        {offers.whiteLabelMobile.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-white shadow-xs">
                <Smartphone className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Mobile Marque Blanche
                </h2>
                <p className="text-xs text-slate-500">
                  Déployez votre application mobile native et connecteurs publics sous votre propre nom.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {offers.whiteLabelMobile.map((offer) => (
                <div
                  key={offer.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between"
                >
                  <div>
                    {offer.badge && (
                      <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-[10px] font-bold text-teal-800">
                        {offer.badge}
                      </span>
                    )}
                    <h3 className="mt-2 text-base font-bold text-slate-900">{offer.title}</h3>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">{offer.tagline}</p>

                    <div className="mt-4 flex items-baseline gap-1">
                      <span className="text-2xl font-extrabold text-slate-900">
                        {(offer.priceCents / 100).toFixed(0)} $
                      </span>
                      <span className="text-xs text-slate-400">
                        {offer.billingPeriod === 'MONTHLY'
                          ? '/ mois'
                          : offer.billingPeriod === 'QUARTERLY'
                            ? '/ trimestre'
                            : 'Paiement unique'}
                      </span>
                    </div>

                    {offer.features && Array.isArray(offer.features) && (
                      <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
                        {offer.features.map((f: string, i: number) => (
                          <li key={i} className="flex items-start gap-2">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => openOrderModal(offer)}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-600 py-2.5 text-xs font-bold text-white hover:bg-teal-700 transition"
                    >
                      Commander ce pack
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ───────────────────────────────────────────────────────────── */}
        {/* SECTION 3: AI AGENTS PLATFORM */}
        {/* ───────────────────────────────────────────────────────────── */}
        {offers.aiAgentsPlatform.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-white shadow-xs">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Plateforme d'agents IA
                </h2>
                <p className="text-xs text-slate-500">
                  Réceptionnistes et agents téléphoniques intelligents avec clonage vocal.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {offers.aiAgentsPlatform.map((offer) => (
                <div
                  key={offer.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between"
                >
                  <div>
                    {offer.badge && (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                        {offer.badge}
                      </span>
                    )}
                    <h3 className="mt-2 text-base font-bold text-slate-900">{offer.title}</h3>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">{offer.tagline}</p>

                    <div className="mt-4 flex items-baseline gap-1">
                      <span className="text-2xl font-extrabold text-slate-900">
                        {(offer.priceCents / 100).toFixed(0)} $
                      </span>
                      <span className="text-xs text-slate-400">/ mois</span>
                    </div>

                    {offer.features && Array.isArray(offer.features) && (
                      <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
                        {offer.features.map((f: string, i: number) => (
                          <li key={i} className="flex items-start gap-2">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => openOrderModal(offer)}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition"
                    >
                      Voir les détails
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Contact / Order Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-4">
              <span className="inline-flex items-center rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-700">
                {selectedOffer ? selectedOffer.title : 'Parler avec nous'}
              </span>
              <h3 className="mt-1 text-lg font-bold text-slate-900">
                Demande d'accompagnement ou commande
              </h3>
              <p className="text-xs text-slate-500">
                Laissez-nous vos coordonnées, un spécialiste Syncrolum prendra contact sous 24h.
              </p>
            </div>

            {errorMessage && (
              <div className="mb-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-xs text-red-700 border border-red-200">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmitOrder} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nom complet *
                </label>
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Jean Dupont"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email professionnel *
                  </label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="jean@monagence.com"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Téléphone / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+225 07 00 00 00"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Précisions sur votre besoin
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Indiquez les détails de votre agence ou votre projet..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Envoi...
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" />
                      Envoyer ma demande
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
