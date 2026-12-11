'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  GraduationCap,
  PlayCircle,
  TrendingUp,
  CheckCircle2,
  DollarSign,
  ArrowRight,
  BookOpen,
  Layers,
  Shield,
  Zap,
  Sparkles,
  Download,
  Clock,
  ChevronRight,
} from 'lucide-react';

const FASTTRACK_MODULES = [
  {
    num: 1,
    title: 'Définir son offre SaaS irrésistible & sa tarification',
    duration: '24 min',
    description:
      'Comment packager vos prestations de services actuelles en abonnement logiciel récurrent (MRR) sans changer de métier.',
    lessonsCount: 4,
  },
  {
    num: 2,
    title: 'Créer le Snapshot de niche parfait',
    duration: '38 min',
    description:
      'Structurez un template prêt à l’emploi (tunnels, workflows, calendriers) pour déployer un nouveau client en 60 secondes.',
    lessonsCount: 6,
  },
  {
    num: 3,
    title: 'Automatiser l’onboarding & l’inscription client',
    duration: '29 min',
    description:
      'Configurez la page de paiement Stripe/SasPay et le provisioning automatique des sous-comptes sans intervention manuelle.',
    lessonsCount: 5,
  },
  {
    num: 4,
    title: 'Stratégies de prospection & closing de sous-comptes',
    duration: '45 min',
    description:
      'Les méthodes de vente testées pour signer 10 à 20 clients sous-comptes dans les 30 premiers jours avec l’audit d’avis.',
    lessonsCount: 7,
  },
  {
    num: 5,
    title: 'Maximiser les marges de Revente (Rebilling) & Fidélisation',
    duration: '32 min',
    description:
      'Générez des revenus passifs sur chaque SMS, message WhatsApp et appel IA consommés par vos sous-comptes.',
    lessonsCount: 5,
  },
];

export function SaasEducationClient({ locale }: { locale: string }) {
  const [activeTab, setActiveTab] = useState<'WHY_SAAS' | 'TECH_SAAS' | 'FASTTRACK'>('WHY_SAAS');
  const [activeModule, setActiveModule] = useState(1);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 font-sans space-y-8">
      {/* Top Banner */}
      <div className="rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-50 via-white to-emerald-50 p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-3 py-0.5 text-xs font-bold text-teal-800">
                <GraduationCap className="h-3.5 w-3.5" />
                Académie SaaS Syncrolum
              </span>
              <span className="text-xs text-slate-400">•</span>
              <span className="text-xs font-medium text-slate-500">Formation & Ressources</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Éducation SaaS & FastTrack
            </h1>
            <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
              Passez d'une agence de prestation classique à un éditeur de logiciel propriétaire
              générant des revenus récurrents prévisibles.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href={`/${locale}/agency/saas`}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-teal-700 transition"
            >
              <Zap className="h-4 w-4" />
              Configurateur SaaS
            </Link>
          </div>
        </div>
      </div>

      {/* Tabs Bar */}
      <div className="border-b border-slate-200">
        <nav className="flex gap-6">
          <button
            type="button"
            onClick={() => setActiveTab('WHY_SAAS')}
            className={`pb-3 text-sm font-bold border-b-2 transition ${
              activeTab === 'WHY_SAAS'
                ? 'border-teal-600 text-teal-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Pourquoi passer en Mode SaaS ?
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('TECH_SAAS')}
            className={`pb-3 text-sm font-bold border-b-2 transition ${
              activeTab === 'TECH_SAAS'
                ? 'border-teal-600 text-teal-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Qu'est-ce que le Mode SaaS techniquement ?
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('FASTTRACK')}
            className={`pb-3 text-sm font-bold border-b-2 transition flex items-center gap-1.5 ${
              activeTab === 'FASTTRACK'
                ? 'border-teal-600 text-teal-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Sparkles className="h-4 w-4 text-amber-500" />
            <span>SaaS FastTrack (Accélérateur)</span>
          </button>
        </nav>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* TAB 1: WHY SAAS */}
      {/* ───────────────────────────────────────────────────────────── */}
      {activeTab === 'WHY_SAAS' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Traditional Agency Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-700">Agence Traditionnelle</h3>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                  Modèle Vénérable
                </span>
              </div>
              <ul className="space-y-3 text-xs text-slate-600">
                <li className="flex items-start gap-2.5">
                  <span className="text-red-500 font-bold shrink-0 mt-0.5">✕</span>
                  <span>Facturation au temps passé ou au forfait one-shot (revenus instables)</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-red-500 font-bold shrink-0 mt-0.5">✕</span>
                  <span>Churn élevé : dès que la prestation prend fin, le client s'en va</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-red-500 font-bold shrink-0 mt-0.5">✕</span>
                  <span>
                    Obligation permanente de recruter pour grandir (goulot d'étranglement)
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-red-500 font-bold shrink-0 mt-0.5">✕</span>
                  <span>Valorisation d'entreprise faible (multiple de 1x à 2x l'EBITDA)</span>
                </li>
              </ul>
            </div>

            {/* SaaS Agency Card */}
            <div className="rounded-2xl border border-teal-200 bg-teal-50/20 p-6 shadow-xs space-y-4 ring-1 ring-teal-500/20">
              <div className="flex items-center justify-between border-b border-teal-100 pb-3">
                <h3 className="text-base font-bold text-teal-900">Agence en Mode SaaS</h3>
                <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-bold text-teal-800">
                  Modèle d'Avenir
                </span>
              </div>
              <ul className="space-y-3 text-xs text-slate-700">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    Abonnements logiciels récurrents prévisibles encaissés au 1er du mois (MRR)
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    Rétention supérieure à 90% car le client utilise vos outils au quotidien
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Marges brutes de 80% à 95% avec coût marginal nul par sous-compte</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    Valorisation patrimoniale élevée (multiple de 5x à 10x le chiffre d'affaires)
                  </span>
                </li>
              </ul>
            </div>
          </div>

          {/* Growth Simulator Box */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 mb-2">
              L'équation de la croissance exponentielle SaaS
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
              Si vous signez seulement <strong>5 sous-comptes par mois</strong> à{' '}
              <strong>197 $/mois</strong> avec une marge de rebilling moyenne de{' '}
              <strong>50 $/mois</strong> :
            </p>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3 text-center">
              <div className="rounded-xl bg-slate-50 p-4 border border-slate-200">
                <p className="text-[11px] font-bold text-slate-400 uppercase">Au bout de 3 mois</p>
                <p className="text-xl font-extrabold text-slate-900 mt-1">3 705 $ / mois</p>
                <p className="text-[11px] text-teal-700 font-semibold mt-0.5">15 clients actifs</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4 border border-slate-200">
                <p className="text-[11px] font-bold text-slate-400 uppercase">Au bout de 6 mois</p>
                <p className="text-xl font-extrabold text-slate-900 mt-1">7 410 $ / mois</p>
                <p className="text-[11px] text-teal-700 font-semibold mt-0.5">30 clients actifs</p>
              </div>
              <div className="rounded-xl bg-teal-50 p-4 border border-teal-200">
                <p className="text-[11px] font-bold text-teal-700 uppercase">Au bout de 12 mois</p>
                <p className="text-2xl font-black text-teal-900 mt-1">14 820 $ / mois</p>
                <p className="text-xs text-teal-800 font-bold mt-0.5">177 840 $ / an récurrent</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* TAB 2: TECH SAAS */}
      {/* ───────────────────────────────────────────────────────────── */}
      {activeTab === 'TECH_SAAS' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                L'architecture technique du Mode SaaS Syncrolum
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Comprendre les mécanismes sous-jacents qui rendent votre plateforme 100% autonome et
                sécurisée.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4 space-y-2 bg-slate-50/50">
                <div className="flex items-center gap-2 text-teal-700 font-bold text-sm">
                  <Shield className="h-4 w-4" />
                  <h4>Double contexte hermétique</h4>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  L'espace Agence supervise tous les sous-comptes sans jamais mélanger leurs
                  données. Chaque sous-compte possède ses propres contacts, clés API et droits
                  d'accès.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 space-y-2 bg-slate-50/50">
                <div className="flex items-center gap-2 text-teal-700 font-bold text-sm">
                  <Layers className="h-4 w-4" />
                  <h4>Snapshots & Clônage en 1 clic</h4>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Vos tunnels, pipelines de vente, automatisations et calendriers types sont
                  packagés dans des Snapshots et déployés instantanément à l'inscription d'un
                  client.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 space-y-2 bg-slate-50/50">
                <div className="flex items-center gap-2 text-teal-700 font-bold text-sm">
                  <DollarSign className="h-4 w-4" />
                  <h4>Moteur de Revente (Rebilling)</h4>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Vous appliquez un coefficient multiplicateur (ex: 2x ou 3x) sur les consommables
                  (SMS, minutes d'appels, messages WhatsApp, requêtes IA). La marge vous revient
                  directement.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 space-y-2 bg-slate-50/50">
                <div className="flex items-center gap-2 text-teal-700 font-bold text-sm">
                  <Zap className="h-4 w-4" />
                  <h4>Marque Blanche intégrale</h4>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Votre nom de domaine, vos emails transactionnels, votre favicon et vos
                  applications mobiles. Syncrolum reste totalement invisible pour vos utilisateurs
                  finaux.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* TAB 3: SAAS FASTTRACK */}
      {/* ───────────────────────────────────────────────────────────── */}
      {activeTab === 'FASTTRACK' && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Modules List (Left 5 Cols) */}
          <div className="lg:col-span-5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-2">
              Programme d'accélération en 5 étapes
            </h3>

            {FASTTRACK_MODULES.map((mod) => (
              <div
                key={mod.num}
                onClick={() => setActiveModule(mod.num)}
                className={`cursor-pointer rounded-xl border p-4 transition ${
                  activeModule === mod.num
                    ? 'border-teal-600 bg-teal-50/40 ring-1 ring-teal-600'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                        activeModule === mod.num
                          ? 'bg-teal-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {mod.num}
                    </span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">{mod.title}</h4>
                      <p className="mt-1 text-[11px] text-slate-500 line-clamp-2">
                        {mod.description}
                      </p>
                      <div className="mt-2 flex items-center gap-3 text-[10px] text-slate-400 font-medium">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {mod.duration}
                        </span>
                        <span>•</span>
                        <span>{mod.lessonsCount} leçons</span>
                      </div>
                    </div>
                  </div>

                  <ChevronRight
                    className={`h-4 w-4 shrink-0 mt-1 ${
                      activeModule === mod.num ? 'text-teal-600' : 'text-slate-300'
                    }`}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Video Player & Lesson Details (Right 7 Cols) */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
              <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-900 flex items-center justify-center text-white relative shadow-inner">
                <div className="flex flex-col items-center gap-3">
                  <button
                    type="button"
                    className="flex h-16 w-16 items-center justify-center rounded-full bg-teal-600 text-white shadow-xl hover:scale-105 transition"
                  >
                    <PlayCircle className="h-8 w-8 ml-0.5" />
                  </button>
                  <p className="text-xs font-semibold text-slate-300">
                    Lancer la vidéo du Module {activeModule}
                  </p>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold text-teal-700 uppercase tracking-wider">
                  Module {activeModule}
                </span>
                <h3 className="mt-1 text-base font-bold text-slate-900">
                  {FASTTRACK_MODULES[activeModule - 1]?.title}
                </h3>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                  {FASTTRACK_MODULES[activeModule - 1]?.description}
                </p>
              </div>

              <div className="border-t border-slate-100 pt-4 flex items-center justify-between">
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  Télécharger le classeur PDF & Modèles
                </button>

                <button
                  type="button"
                  onClick={() => setActiveModule((m) => Math.min(5, m + 1))}
                  disabled={activeModule === 5}
                  className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 disabled:opacity-40 transition"
                >
                  Module suivant
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
