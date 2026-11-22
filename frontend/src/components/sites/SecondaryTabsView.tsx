'use client';

import { useState } from 'react';
import {
  Video,
  BarChart3,
  Globe,
  UserCheck,
  FileSpreadsheet,
  CheckSquare,
  HelpCircle,
  Plus,
  ExternalLink,
  Sparkles,
  Calendar,
  Layers,
  ArrowRight,
} from 'lucide-react';

export function SecondaryTabsView({
  tab,
  onNavigateTab,
}: {
  tab: string;
  onNavigateTab: (target: string) => void;
}) {
  const [subTab, setSubTab] = useState<'BUILDER' | 'ANALYZE' | 'SUBMISSIONS'>('BUILDER');

  if (tab === 'webinars') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Webinaires automatisés & en direct</h2>
            <p className="text-xs text-slate-500 mt-1">
              Diffusez des masterclasses, présentations MLM et webinaires à la demande avec relances automatiques.
            </p>
          </div>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-teal-700 transition"
          >
            <Plus className="h-4 w-4" />
            Nouveau webinaire
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Inscrits cette semaine</span>
              <Video className="h-4 w-4 text-teal-600" />
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2">148</p>
            <p className="text-xs font-semibold text-emerald-600 mt-1">+24% vs semaine précédente</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Taux de présence en direct</span>
              <UserCheck className="h-4 w-4 text-teal-600" />
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2">68.4%</p>
            <p className="text-xs text-slate-500 mt-1">Moyenne secteur : 45%</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Ventes générées post-webinaire</span>
              <Sparkles className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2">1 450 000 XOF</p>
            <p className="text-xs text-emerald-600 font-semibold mt-1">12 commandes converties</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
          <h3 className="text-sm font-bold text-slate-900 mb-4">Webinaires programmés & enregistrés</h3>
          <div className="divide-y divide-slate-100">
            {[
              {
                title: 'Masterclass : Duplication MLM & Recrutement Automatisé 2026',
                status: 'AUTOMATED',
                views: 520,
                nextSession: 'Toutes les heures',
              },
              {
                title: 'Lancement d’Opportunité d’Affaires & Présentation de Produits',
                status: 'LIVE',
                views: 240,
                nextSession: 'Jeudi 20h00 GMT',
              },
            ].map((w, idx) => (
              <div key={idx} className="py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <Video className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">{w.title}</h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Session : {w.nextSession} • {w.views} vues
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                    {w.status === 'LIVE' ? 'En direct' : 'Toujours disponible'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('funnels')}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Voir le tunnel lié
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'analytics') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Analytique des Tunnels & Pages</h2>
            <p className="text-xs text-slate-500 mt-1">
              Statistiques de trafic, taux de conversion par étape et détection des fuites d&apos;entonnoir.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs">
            <Calendar className="h-4 w-4 text-slate-400" />
            30 derniers jours
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <span className="text-xs font-semibold text-slate-500">Visites uniques</span>
            <p className="text-2xl font-bold text-slate-900 mt-2">12 480</p>
            <p className="text-xs text-emerald-600 font-semibold mt-1">↑ +18.2%</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <span className="text-xs font-semibold text-slate-500">Opt-ins / Formulaires</span>
            <p className="text-2xl font-bold text-slate-900 mt-2">1 860</p>
            <p className="text-xs text-emerald-600 font-semibold mt-1">Taux 14.9%</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <span className="text-xs font-semibold text-slate-500">Commandes Payées</span>
            <p className="text-2xl font-bold text-slate-900 mt-2">312</p>
            <p className="text-xs text-emerald-600 font-semibold mt-1">Panier moyen 28 500 XOF</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <span className="text-xs font-semibold text-slate-500">Chiffre d&apos;Affaires</span>
            <p className="text-2xl font-bold text-teal-700 mt-2">8 892 000 XOF</p>
            <p className="text-xs text-slate-500 mt-1">Stripe, Wave & Orange Money</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900">Performance par étape d&apos;entonnoir</h3>
          <div className="space-y-3">
            {[
              { stage: '1. Page de Capture (Opt-in)', traffic: '12 480 visites', drop: '0%', cvr: '14.9%' },
              { stage: '2. Page de Vente / Offre Produit', traffic: '1 860 visites', drop: '-85.1%', cvr: '34.2%' },
              { stage: '3. Bon de Commande (Checkout)', traffic: '636 visites', drop: '-65.8%', cvr: '49.1%' },
              { stage: '4. Page de Confirmation (Merci)', traffic: '312 visites', drop: '-50.9%', cvr: '100%' },
            ].map((s, idx) => (
              <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-100 gap-2">
                <span className="text-xs font-bold text-slate-900">{s.stage}</span>
                <div className="flex items-center gap-4 text-xs">
                  <span className="text-slate-600 font-medium">{s.traffic}</span>
                  <span className="font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                    Conv. {s.cvr}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'wordpress') {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-2xs max-w-3xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
            <Globe className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">WordPress Managé & Intégration Syncrolum</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Connectez votre site WordPress existant ou activez l&apos;extension Syncrolum pour synchroniser vos leads.
            </p>
          </div>
        </div>

        <div className="p-4 bg-teal-50/60 rounded-xl border border-teal-100 text-xs text-teal-900 space-y-2">
          <p className="font-bold">Avantages du connecteur WordPress Syncrolum :</p>
          <ul className="list-disc pl-5 space-y-1 text-teal-800">
            <li>Insertion directe du Chat Widget tout-en-un sans modifier le code de votre thème.</li>
            <li>Envoi instantané des formulaires Elementor, Contact Form 7 ou WooCommerce vers vos contacts Syncrolum.</li>
            <li>Déclenchement immédiat de vos workflows d&apos;automatisation et attribution des tags leads.</li>
          </ul>
        </div>

        <div className="border border-slate-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-800">Extension WordPress Officielle Syncrolum (v2.4)</p>
            <p className="text-[11px] text-slate-500">Téléchargez le fichier .zip et activez-le dans vos extensions WordPress.</p>
          </div>
          <button
            type="button"
            onClick={() => alert('Téléchargement du plugin WordPress Syncrolum')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-700 transition"
          >
            Télécharger le .zip
          </button>
        </div>
      </div>
    );
  }

  if (tab === 'client-portal') {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-2xs max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Portail Client (Client Portal)</h2>
            <p className="text-xs text-slate-500 mt-1">
              Espace sécurisé tout-en-un où vos clients accèdent à leurs cours, factures, documents et communauté.
            </p>
          </div>
          <span className="rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 text-xs font-bold">
            Actif
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <p className="font-semibold text-slate-500">Membres inscrits</p>
            <p className="text-xl font-bold text-slate-900 mt-1">428 utilisateurs</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <p className="font-semibold text-slate-500">Connexions cette semaine</p>
            <p className="text-xl font-bold text-teal-700 mt-1">1 240 sessions</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <p className="font-semibold text-slate-500">Modules de formation</p>
            <p className="text-xl font-bold text-slate-900 mt-1">6 programmes</p>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 bg-white flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-800">Lien d&apos;accès public au portail</p>
            <code className="text-xs text-teal-700 font-mono mt-0.5 block">
              https://app.syncrolum.com/portal/votre-organisation
            </code>
          </div>
          <a
            href="/portal"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Ouvrir
          </a>
        </div>
      </div>
    );
  }

  // Formulaires, Sondages, Quiz
  const isSurvey = tab === 'surveys';
  const isQuiz = tab === 'quiz';
  const title = isQuiz ? 'Quiz interactifs' : isSurvey ? 'Sondages & Enquêtes' : 'Formulaires de Capture';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">{title}</h2>
          <p className="text-xs text-slate-500 mt-1">
            {isQuiz
              ? 'Créez des quiz qualifiants avec calcul de score et redirection personnalisée selon le résultat.'
              : isSurvey
              ? 'Collectez les retours de vos clients et partenaires avec des questions à choix multiples ou notation par étoiles.'
              : 'Concevez des formulaires avec glisser-déposer, champs personnalisés, RGPD et intégration directe dans vos tunnels.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => alert(`Création d'un nouveau ${isQuiz ? 'quiz' : isSurvey ? 'sondage' : 'formulaire'}`)}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-teal-700 transition"
        >
          <Plus className="h-4 w-4" />
          {isQuiz ? 'Nouveau Quiz' : isSurvey ? 'Nouveau Sondage' : 'Nouveau Formulaire'}
        </button>
      </div>

      {/* Sub-tabs for Formulaires */}
      {!isSurvey && !isQuiz && (
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
          {[
            { id: 'BUILDER', label: 'Constructeur' },
            { id: 'ANALYZE', label: 'Analyser' },
            { id: 'SUBMISSIONS', label: 'Soumissions' },
          ].map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setSubTab(st.id as 'BUILDER' | 'ANALYZE' | 'SUBMISSIONS')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                subTab === st.id
                  ? 'bg-teal-50 text-teal-800 border border-teal-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      )}

      {/* List of items */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            name: isQuiz ? 'Test d’Éligibilité MLM & Profil Leader' : isSurvey ? 'Enquête de Satisfaction Partenaires' : 'Formulaire Inscription Webinaire',
            fields: isQuiz ? '5 questions' : isSurvey ? '8 questions' : '4 champs (Nom, Email, WhatsApp, Pays)',
            responses: isQuiz ? '340 participants' : isSurvey ? '182 retours' : '1 240 soumissions',
            cvr: '24.8%',
          },
          {
            name: isQuiz ? 'Diagnostic Opportunité Financière' : isSurvey ? 'Questionnaire Onboarding Nouveaux Distributeurs' : 'Capture E-book Gratuit & Guide 48h',
            fields: isQuiz ? '6 questions' : isSurvey ? '10 questions' : '3 champs (Prénom, Email, Téléphone)',
            responses: isQuiz ? '210 participants' : isSurvey ? '95 retours' : '890 soumissions',
            cvr: '31.2%',
          },
        ].map((item, idx) => (
          <div key={idx} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4 hover:shadow-xs transition">
            <div className="flex items-start justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                {isQuiz ? <HelpCircle className="h-5 w-5" /> : isSurvey ? <CheckSquare className="h-5 w-5" /> : <FileSpreadsheet className="h-5 w-5" />}
              </div>
              <span className="rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-700 border border-teal-200">
                Taux {item.cvr}
              </span>
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900">{item.name}</h4>
              <p className="text-xs text-slate-500 mt-1">{item.fields}</p>
            </div>
            <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-xs text-slate-600">
              <span className="font-semibold">{item.responses}</span>
              <button
                type="button"
                className="text-teal-600 hover:text-teal-700 font-bold flex items-center gap-1"
              >
                Éditer <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
