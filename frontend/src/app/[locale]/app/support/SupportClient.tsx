'use client';

import { useState } from 'react';
import {
  BookOpen,
  Search,
  Video,
  HelpCircle,
  MessageSquare,
  Sparkles,
  ChevronRight,
} from 'lucide-react';

const GUIDES = [
  {
    title: 'Démarrage rapide : Configurer votre premier pipeline CRM',
    category: 'Ventes & CRM',
    readTime: '4 min',
    description:
      'Créez vos étapes de vente, personnalisez vos champs et organisez vos opportunités.',
  },
  {
    title: 'Automatiser la prise de rendez-vous avec rappels SMS / WhatsApp',
    category: 'Calendriers',
    readTime: '6 min',
    description: 'Connectez votre calendrier, activez les créneaux et réduisez les no-shows.',
  },
  {
    title: 'Déployer votre premier Agent IA pour qualifier vos prospects',
    category: 'Intelligence Artificielle',
    readTime: '8 min',
    description:
      'Entraînez votre Agent IA avec votre base documentaire et automatisez vos réponses 24/7.',
  },
  {
    title: 'Marketing Relationnel : Activer la duplication de votre réseau MLM',
    category: 'Marketing Relationnel',
    readTime: '5 min',
    description: 'Partagez des Share Funnels avec vos filleuls et suivez leur plan d’action 48h.',
  },
  {
    title: 'Envois de campagnes email & délivrabilité DNS (SPF / DKIM)',
    category: 'Email Marketing',
    readTime: '7 min',
    description: 'Authentifiez votre nom de domaine pour garantir une délivrabilité maximale.',
  },
  {
    title: 'Intégration des paiements Mobile Money (Wave, Orange, MTN)',
    category: 'Paiements',
    readTime: '5 min',
    description: 'Encaissez facilement vos clients en devises locales et gérez vos retraits.',
  },
];

export function SupportClient() {
  const [search, setSearch] = useState('');

  const filteredGuides = search.trim()
    ? GUIDES.filter(
        (g) =>
          g.title.toLowerCase().includes(search.toLowerCase()) ||
          g.category.toLowerCase().includes(search.toLowerCase()) ||
          g.description.toLowerCase().includes(search.toLowerCase()),
      )
    : GUIDES;

  return (
    <div className="min-h-screen bg-slate-50/60 pb-16">
      {/* En-tête */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
                <BookOpen className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  Bibliothèque Support & Documentation
                </h1>
                <p className="text-sm text-slate-500">
                  Guides pratiques, vidéos tutorielles et assistance pour développer votre
                  entreprise sur Syncrolum.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <a
                href="https://wa.me/2250700000000"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 transition"
              >
                <MessageSquare className="h-4 w-4" />
                Assistance WhatsApp
              </a>
            </div>
          </div>

          {/* Barre de recherche */}
          <div className="mt-6 max-w-2xl relative">
            <Search className="absolute left-3.5 top-3 h-5 w-5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un tutoriel, une fonctionnalité, un mot-clé..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-11 pr-4 text-sm text-slate-800 placeholder-slate-400 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
            />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:px-8 space-y-8">
        {/* Cartes d'accès rapide */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-teal-400 transition">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <Video className="h-5 w-5" />
            </div>
            <h3 className="mt-3 font-bold text-slate-900">Formations Vidéo</h3>
            <p className="mt-1 text-xs text-slate-500">
              Des modules courts de 5 à 10 minutes pour maîtriser chaque outil de la suite.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-teal-400 transition">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <Sparkles className="h-5 w-5" />
            </div>
            <h3 className="mt-3 font-bold text-slate-900">Assistant IA Syncrolum</h3>
            <p className="mt-1 text-xs text-slate-500">
              Posez directement vos questions techniques via le raccourci ⌘K ou le tiroir Ask AI.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-teal-400 transition">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-50 text-cyan-700">
              <HelpCircle className="h-5 w-5" />
            </div>
            <h3 className="mt-3 font-bold text-slate-900">FAQ & Réponses d'Experts</h3>
            <p className="mt-1 text-xs text-slate-500">
              Les réponses aux questions les plus fréquentes sur la facturation, les SMS et le CRM.
            </p>
          </div>
        </div>

        {/* Liste des guides */}
        <div>
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Guides & Tutoriels Recommandés
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {filteredGuides.map((guide, idx) => (
              <div
                key={idx}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-teal-400 hover:shadow-md transition cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-700">
                      {guide.category}
                    </span>
                    <span className="text-xs text-slate-400">{guide.readTime}</span>
                  </div>
                  <h3 className="mt-3 font-bold text-slate-900 group-hover:text-teal-700 transition">
                    {guide.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 line-clamp-2">{guide.description}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-teal-600">
                  <span>Lire le guide</span>
                  <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
