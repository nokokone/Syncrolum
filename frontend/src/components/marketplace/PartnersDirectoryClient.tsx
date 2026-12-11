'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Award,
  Star,
  CheckCircle2,
  Briefcase,
  Search,
  Filter,
  ArrowRight,
  ExternalLink,
  Loader2,
  X,
  Send,
  AlertCircle,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';

interface Partner {
  id: string;
  name: string;
  tier: 'AFFILIATE' | 'PARTNER' | 'CERTIFIED';
  industries: string[];
  services: string[];
  bio: string;
  website: string | null;
  avatarUrl: string | null;
  email: string | null;
  rating: number;
  completedJobsCount: number;
}

export function PartnersDirectoryClient({ locale }: { locale: string }) {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [selectedTier, setSelectedTier] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Modal
  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [selectedPartner, setSelectedPartner] = useState<Partner | null>(null);
  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [jobBudget, setJobBudget] = useState('');
  const [jobTimeline, setJobTimeline] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchPartners();
  }, [selectedTier, search]);

  const fetchPartners = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedTier !== 'ALL') params.set('tier', selectedTier);
      if (search.trim()) params.set('search', search.trim());

      const res = await fetch(`/api/syncrolum/agency/partners?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setPartners(json.partners || []);
      }
    } catch (err) {
      console.error('Failed to load partners:', err);
    } finally {
      setLoading(false);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const openJobModal = (partner?: Partner) => {
    setSelectedPartner(partner || null);
    setJobTitle(partner ? `Mission pour ${partner.name}` : '');
    setJobModalOpen(true);
    setErrorMessage(null);
  };

  const handleSubmitJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobTitle.trim() || !jobDescription.trim()) {
      setErrorMessage('Titre et description requis.');
      return;
    }

    try {
      setSubmitting(true);
      setErrorMessage(null);

      const res = await fetch('/api/syncrolum/agency/partners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          partnerId: selectedPartner?.id || null,
          title: jobTitle,
          description: jobDescription,
          budget: jobBudget.trim() || null,
          timeline: jobTimeline.trim() || null,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || 'Erreur lors de la création de la mission.');
      }

      setJobModalOpen(false);
      showToast('Votre mission a été soumise avec succès aux partenaires certifiés !');
      setJobTitle('');
      setJobDescription('');
      setJobBudget('');
      setJobTimeline('');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Erreur lors de l’envoi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 font-sans space-y-10">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-900 shadow-xl transition animate-in fade-in slide-in-from-bottom-5">
          <CheckCircle2 className="h-5 w-5 text-teal-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Banner */}
      <div className="rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-50 via-white to-emerald-50 p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-3 py-0.5 text-xs font-bold text-teal-800">
              <Award className="h-3.5 w-3.5" />
              Programme Partenaires Officiel Syncrolum
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Annuaire du Programme Partenaires
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Faites appel à des experts certifiés Syncrolum pour concevoir vos tunnels de vente,
              configurer vos automatisations n8n ou déléguer la gestion de vos sous-comptes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById('partners-list');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50 transition"
            >
              Trouver un partenaire
            </button>
            <button
              type="button"
              onClick={() => openJobModal()}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-teal-700 transition"
            >
              <Briefcase className="h-4 w-4" />
              Besoin d'aide ? Créer une mission
            </button>
          </div>
        </div>
      </div>

      {/* 3 Partner Tiers Comparison Cards */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Niveaux du Programme Partenaires</h2>
          <p className="text-xs text-slate-500">
            Les avantages et prérequis de nos 3 paliers d'accréditation officielle.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* Level 1: Affiliate */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Affilié</h3>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                Niveau 1
              </span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Pour les consultants et créateurs souhaitant recommander Syncrolum à leur audience.
            </p>
            <ul className="space-y-2 text-xs text-slate-600 border-t border-slate-100 pt-3">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>15% de commissions récurrentes N1</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Accès aux kits marketing et bannières</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Paiements mensuels automatisés</span>
              </li>
            </ul>
          </div>

          {/* Level 2: Partner */}
          <div className="rounded-xl border border-teal-200 bg-teal-50/30 p-5 shadow-xs space-y-4 ring-1 ring-teal-500/30">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Partenaire</h3>
              <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                Niveau 2
              </span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Pour les agences web et intégrateurs déployant activement des sous-comptes clients.
            </p>
            <ul className="space-y-2 text-xs text-slate-600 border-t border-teal-100 pt-3">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>25% commissions N1 + 5% commissions N2</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Badge officiel "Partenaire Agréé"</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Référencement dans l'annuaire public</span>
              </li>
            </ul>
          </div>

          {/* Level 3: Certified */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Partenaire Certifié</h3>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                Niveau Élite
              </span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Pour les cabinets experts validés par notre audit technique et opérationnel.
            </p>
            <ul className="space-y-2 text-xs text-slate-600 border-t border-slate-100 pt-3">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>40% commissions N1 + 10% commissions N2</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Apport direct de leads entrants par Syncrolum</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Accès bêta anticipé aux nouvelles fonctionnalités</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Partners Directory Section */}
      <section id="partners-list" className="space-y-6 pt-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Annuaire des experts vérifiés</h2>
            <p className="text-xs text-slate-500">
              {partners.length} partenaire{partners.length > 1 ? 's' : ''} disponible
              {partners.length > 1 ? 's' : ''}
            </p>
          </div>

          {/* Filter Tier Tabs */}
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-1">
            {['ALL', 'CERTIFIED', 'PARTNER', 'AFFILIATE'].map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setSelectedTier(tier)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  selectedTier === tier
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tier === 'ALL'
                  ? 'Tous'
                  : tier === 'CERTIFIED'
                    ? 'Certifiés'
                    : tier === 'PARTNER'
                      ? 'Partenaires'
                      : 'Affiliés'}
              </button>
            ))}
          </div>
        </div>

        {/* Partners Grid */}
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="h-7 w-7 animate-spin text-teal-600" />
              <p className="text-xs text-slate-500">Chargement des partenaires...</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {partners.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between hover:border-teal-400 hover:shadow-md transition"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-full overflow-hidden bg-slate-900 text-white font-bold flex items-center justify-center text-sm shadow-xs">
                        {p.avatarUrl ? (
                          <img
                            src={p.avatarUrl}
                            alt={p.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          p.name.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">{p.name}</h4>
                        <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          <span className="font-bold text-slate-800">{p.rating.toFixed(1)}</span>
                          <span>•</span>
                          <span>{p.completedJobsCount} missions</span>
                        </div>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        p.tier === 'CERTIFIED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : p.tier === 'PARTNER'
                            ? 'bg-teal-100 text-teal-800'
                            : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {p.tier}
                    </span>
                  </div>

                  <p className="mt-4 text-xs text-slate-600 leading-relaxed line-clamp-3">
                    {p.bio}
                  </p>

                  {/* Services & Industries Tags */}
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {p.services.slice(0, 3).map((s, idx) => (
                      <span
                        key={idx}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                  {p.website ? (
                    <a
                      href={p.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1"
                    >
                      <span>Site web</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span className="text-xs text-slate-400">Profil vérifié</span>
                  )}

                  <button
                    type="button"
                    onClick={() => openJobModal(p)}
                    className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-700 transition"
                  >
                    <span>Contacter</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Create Job Request Modal */}
      {jobModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95">
            <button
              type="button"
              onClick={() => setJobModalOpen(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-4">
              <span className="inline-flex items-center rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-800">
                {selectedPartner ? `Destinataire : ${selectedPartner.name}` : 'Mission Ouverte'}
              </span>
              <h3 className="mt-1 text-lg font-bold text-slate-900">
                Déposer une demande de mission
              </h3>
              <p className="text-xs text-slate-500">
                Décrivez votre besoin. Les partenaires compétents recevront votre cahier des
                charges.
              </p>
            </div>

            {errorMessage && (
              <div className="mb-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-xs text-red-700 border border-red-200">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmitJob} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Intitulé de la mission *
                </label>
                <input
                  type="text"
                  required
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="Ex: Mise en place d'un tunnel de capture + WhatsApp"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description détaillée du projet *
                </label>
                <textarea
                  rows={4}
                  required
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Expliquez vos objectifs, le calendrier souhaité et les outils à synchroniser..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Budget indicatif
                  </label>
                  <input
                    type="text"
                    value={jobBudget}
                    onChange={(e) => setJobBudget(e.target.value)}
                    placeholder="Ex: 500 $ - 1000 $"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Délai souhaité
                  </label>
                  <input
                    type="text"
                    value={jobTimeline}
                    onChange={(e) => setJobTimeline(e.target.value)}
                    placeholder="Ex: 1 à 2 semaines"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setJobModalOpen(false)}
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
                      Publier la mission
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
