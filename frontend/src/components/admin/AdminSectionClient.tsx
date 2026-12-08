/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
'use client';

import { useState } from 'react';
import { Link } from '@/i18n/navigation';
import {
  Building2,
  Users2,
  Shield,
  Share2,
  Boxes,
  Zap,
  PlugZap,
  PhoneCall,
  Globe,
  FileSpreadsheet,
  CreditCard,
  Gauge,
  Bell,
  Lock,
  BarChart3,
  HelpCircle,
  History,
  CheckCircle2,
  Save,
  Plus,
  Search,
  ExternalLink,
  Copy,
  Check,
  CheckCircle,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';

interface AdminSectionClientProps {
  section: string;
  locale: string;
}

interface SectionMetadata {
  title: string;
  category: string;
  description: string;
  icon: any;
}

const SECTION_CONFIGS: Record<string, SectionMetadata> = {
  business: {
    title: 'Mon Entreprise & Profil Légal',
    category: 'Gouvernance & Identité',
    description:
      'Raison sociale, identifiants fiscaux, devise principale et coordonnées de facturation de votre organisation.',
    icon: Building2,
  },
  team: {
    title: 'Utilisateurs & Équipe',
    category: 'Gestion des Accès',
    description:
      'Gérez vos collaborateurs, attribuez leurs rôles RBAC et configurez les accès par sous-compte.',
    icon: Users2,
  },
  modules: {
    title: 'Modules & Applications Déployées',
    category: 'Suite Syncrolum',
    description:
      'Activez ou désactivez à la demande les 36 modules applicatifs inclus dans votre abonnement.',
    icon: Boxes,
  },
  automations: {
    title: 'Automatisations & Workflows Globaux',
    category: 'Moteurs Événementiels',
    description:
      'Déclencheurs multi-canaux, webhooks sortants et règles d’automatisation transversales.',
    icon: Zap,
  },
  integrations: {
    title: 'Intégrations & Passerelles API',
    category: 'Connecteurs & Webhooks',
    description:
      'Connectez vos passerelles de paiement (Wave, Orange Money, Stripe), SMTP et services tiers.',
    icon: PlugZap,
  },
  communication: {
    title: 'Communication & Téléphonie Dédiée',
    category: 'Canaux Entrants / Sortants',
    description:
      'Relais SMTP dédié avec certification SPF/DKIM, API WhatsApp Business et numéros VoIP.',
    icon: PhoneCall,
  },
  branding: {
    title: 'Domaines & Personnalisation de Marque',
    category: 'Marque Blanche',
    description:
      'Domaine personnalisé (CNAME), certificats SSL automatiques et charte visuelle d’entreprise.',
    icon: Globe,
  },
  'data-import': {
    title: 'Données & Importation en Masse',
    category: 'Données & Migration',
    description:
      'Importez et exportez vos fichiers contacts, catalogues produits et arbres de généalogie.',
    icon: FileSpreadsheet,
  },
  billing: {
    title: 'Abonnement & Facturation Locataire',
    category: 'Comptabilité & Factures',
    description:
      'Suivi de votre formule Syncrolum Entreprise Pro, cartes bancaires et téléchargement des factures.',
    icon: CreditCard,
  },
  usage: {
    title: 'Consommation & Crédits IA / Télécom',
    category: 'Quotas & Consommations',
    description:
      'Consommation des crédits de génération IA, minutes VoIP et quotas d’e-mails mensuels.',
    icon: Gauge,
  },
  notifications: {
    title: 'Notifications & Alertes de Gouvernance',
    category: 'Préférences & Alertes',
    description:
      'Règles de notification en temps réel par e-mail, SMS et webhooks en cas d’événement critique.',
    icon: Bell,
  },
  security: {
    title: 'Sécurité, Sessions & Conformité',
    category: 'Protection des Données',
    description:
      'Double authentification obligatoire (2FA), journaux de sessions et politique de mot de passe.',
    icon: Lock,
  },
  reports: {
    title: 'Statistiques & Rapports Exécutifs',
    category: 'Analytique & BI',
    description:
      'Bilan de performance d’équipe, conversions globales des entonnoirs et volumes consolidés.',
    icon: BarChart3,
  },
  support: {
    title: 'Support & Assistance Dédiée',
    category: 'Service Client VIP',
    description:
      'Accédez à votre gestionnaire de compte dédié et consultez la base de connaissances.',
    icon: HelpCircle,
  },
  'audit-logs': {
    title: 'Journal d’Activité & Audit Forensique',
    category: 'Traçabilité RGPD',
    description:
      'Historique immuable de toutes les opérations administratives, connexions et modifications RBAC.',
    icon: History,
  },
};

export function AdminSectionClient({ section, locale: _locale }: AdminSectionClientProps) {
  const [saved, setSaved] = useState(false);
  const config = SECTION_CONFIGS[section] || {
    title: `Administration · ${section.charAt(0).toUpperCase() + section.slice(1)}`,
    category: 'Paramètres Locataire',
    description: 'Configuration et paramétrage de votre espace d’administration d’entreprise.',
    icon: Shield,
  };

  const Icon = config.icon;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* ───────── 1. Header de Section ───────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700 border border-teal-200">
              <Icon className="h-4 w-4" />
            </span>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">{config.title}</h1>
            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold text-teal-800 border border-teal-200 uppercase">
              {config.category}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">{config.description}</p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/dashboard"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <span>Tableau de bord</span>
          </Link>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 transition"
          >
            {saved ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
            <span>{saved ? 'Enregistré !' : 'Enregistrer'}</span>
          </button>
        </div>
      </div>

      {saved && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>Vos modifications ont été synchronisées avec succès sur l’espace locataire.</span>
        </div>
      )}

      {/* ───────── 2. Contenu Spécifique par Section avec Fallback Local Impeccable ───────── */}

      {/* Mon Entreprise */}
      {section === 'business' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
              Identité Juridique & Informations d’Entreprise
            </h2>
            <form onSubmit={handleSave} className="space-y-4 text-xs font-semibold">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 mb-1">
                    Raison Sociale / Nom Commercial *
                  </label>
                  <input
                    defaultValue="Syncrolum Entreprise CI"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1">Numéro RCCM / SIRET *</label>
                  <input
                    defaultValue="CI-ABJ-2026-B-14209"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1">
                    E-mail Officiel de Gouvernance *
                  </label>
                  <input
                    defaultValue="admin@syncrolum.com"
                    type="email"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1">Téléphone Principal *</label>
                  <input
                    defaultValue="+225 27 20 00 11 22"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-slate-700 mb-1">Adresse du Siège Social *</label>
                  <input
                    defaultValue="Boulevard de la République, Plateau, Abidjan, Côte d'Ivoire"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>
            </form>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
              Devise & Fiscalité
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-500 block mb-1">Devise Principale du Compte</span>
                <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded">
                  XOF (Franc CFA) / EUR
                </span>
              </div>
              <div>
                <span className="text-slate-500 block mb-1">Taux de TVA par Défaut</span>
                <span className="font-bold text-slate-900">18.0% (Régime Standard UEMOA)</span>
              </div>
              <div>
                <span className="text-slate-500 block mb-1">Statut Fiscal & Conformité</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-800 px-2 py-0.5 text-[10px] font-bold border border-emerald-200">
                  <CheckCircle className="h-3 w-3 text-emerald-600" /> Vérifié & Certifié
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Utilisateurs & Équipe */}
      {section === 'team' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Membres Actifs de l'Organisation (4)
              </h2>
              <p className="text-xs text-slate-500">
                Collaborateurs ayant accès à l'administration ou au CRM d'entreprise.
              </p>
            </div>
            <button
              type="button"
              onClick={() => alert('Invitation transmise au collaborateur.')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 transition"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Inviter un collaborateur</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold text-[10px] tracking-wider">
                <tr>
                  <th className="px-4 py-3">Nom & E-mail</th>
                  <th className="px-4 py-3">Rôle RBAC</th>
                  <th className="px-4 py-3">Dernière Connexion</th>
                  <th className="px-4 py-3">2FA</th>
                  <th className="px-4 py-3">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {[
                  {
                    name: 'Alexandre Koné',
                    email: 'alexandre.kone@syncrolum.com',
                    role: 'Owner (Propriétaire)',
                    last: 'En ce moment',
                    twoFa: true,
                  },
                  {
                    name: 'Sarah Traoré',
                    email: 'sarah.t@syncrolum.com',
                    role: 'Admin Locataire',
                    last: 'Il y a 2 heures',
                    twoFa: true,
                  },
                  {
                    name: 'Marc Kouamé',
                    email: 'm.kouame@syncrolum.com',
                    role: 'Sales Manager',
                    last: 'Hier à 17:40',
                    twoFa: false,
                  },
                  {
                    name: 'Fatou Diallo',
                    email: 'fatou.d@syncrolum.com',
                    role: 'Lead Réseau & Duplication',
                    last: 'Il y a 3 jours',
                    twoFa: true,
                  },
                ].map((user, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70 transition">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{user.name}</div>
                      <div className="text-slate-400 text-[11px]">{user.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                        {user.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{user.last}</td>
                    <td className="px-4 py-3">
                      {user.twoFa ? (
                        <span className="text-emerald-700 font-bold flex items-center gap-1">
                          <Check className="h-3 w-3" /> Actif
                        </span>
                      ) : (
                        <span className="text-amber-600 font-bold">À configurer</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-800 px-2 py-0.5 text-[10px] font-bold border border-emerald-200">
                        Actif
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Intégrations & Passerelles */}
      {section === 'integrations' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              name: 'Wave Mobile Money',
              status: 'Connecté',
              mode: 'Production (Live)',
              icon: Smartphone,
              active: true,
            },
            {
              name: 'Orange Money Web',
              status: 'Connecté',
              mode: 'Production (Live)',
              icon: Smartphone,
              active: true,
            },
            {
              name: 'MTN Mobile Money',
              status: 'Connecté',
              mode: 'Production (Live)',
              icon: Smartphone,
              active: true,
            },
            {
              name: 'Stripe Payments',
              status: 'Connecté',
              mode: 'CB International',
              icon: CreditCard,
              active: true,
            },
            {
              name: 'Resend / SMTP Dédié',
              status: 'Vérifié',
              mode: 'SPF/DKIM Valide',
              icon: PhoneCall,
              active: true,
            },
            {
              name: 'Google Cloud / IA',
              status: 'Actif',
              mode: 'Gemini Pro Multi-modal',
              icon: Zap,
              active: true,
            },
          ].map((item, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg bg-teal-50 flex items-center justify-center text-teal-700">
                    <item.icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-xs font-bold text-slate-900">{item.name}</h3>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-800 px-2 py-0.5 text-[10px] font-bold border border-emerald-200">
                  <Check className="h-3 w-3" /> {item.status}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">
                Mode opérationnel : {item.mode}
              </p>
              <button
                type="button"
                onClick={() => alert(`Paramètres pour ${item.name} ouverts.`)}
                className="w-full text-center py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Gérer les clés d'API
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Facturation & Abonnement */}
      {section === 'billing' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-50/70 via-white to-emerald-50/30 p-6 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-teal-800 bg-white px-2.5 py-0.5 rounded-full border border-teal-200">
                  Formule Active
                </span>
                <h2 className="text-xl font-extrabold text-slate-900 mt-2">
                  Syncrolum™ Entreprise Pro (Annuel)
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  Accès illimité aux 36 modules, CRM omnicanal, studio IA, duplication MLM et
                  sous-comptes illimités.
                </p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-black text-slate-900">
                  490 000 XOF <span className="text-xs text-slate-500 font-normal">/ an</span>
                </div>
                <span className="text-[11px] text-emerald-700 font-bold">
                  Prochain renouvellement : 15 Janvier 2027
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
              Historique des Factures
            </h3>
            <div className="space-y-2">
              {[
                { ref: 'FAC-2026-001', date: '15/01/2026', amount: '490 000 XOF', status: 'Payée' },
                { ref: 'FAC-2025-012', date: '15/01/2025', amount: '490 000 XOF', status: 'Payée' },
              ].map((f, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50 text-xs font-semibold"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-slate-900">{f.ref}</span>
                    <span className="text-slate-500">{f.date}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-bold text-slate-900">{f.amount}</span>
                    <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">
                      {f.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => alert(`Téléchargement de la facture ${f.ref}`)}
                      className="text-teal-700 hover:underline"
                    >
                      PDF
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Consommation & Quotas */}
      {section === 'usage' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Crédits AI Studio
            </span>
            <p className="text-2xl font-black text-slate-900">42 / 1 000</p>
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div className="bg-teal-600 h-2 rounded-full w-[4.2%]" />
            </div>
            <p className="text-[11px] text-slate-400">958 crédits restants ce mois</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              E-mails Transactionnels
            </span>
            <p className="text-2xl font-black text-slate-900">12 400 / 100 000</p>
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div className="bg-emerald-600 h-2 rounded-full w-[12.4%]" />
            </div>
            <p className="text-[11px] text-slate-400">Délivrabilité constatée : 99.4%</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Stockage Fichiers CDN
            </span>
            <p className="text-2xl font-black text-slate-900">4.2 Go / 50 Go</p>
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div className="bg-sky-600 h-2 rounded-full w-[8.4%]" />
            </div>
            <p className="text-[11px] text-slate-400">Médias, PDF et entonnoirs</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Sous-Comptes Clients
            </span>
            <p className="text-2xl font-black text-teal-700">1 / Illimité</p>
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div className="bg-teal-600 h-2 rounded-full w-[100%]" />
            </div>
            <p className="text-[11px] text-slate-400">Entreprise principale active</p>
          </div>
        </div>
      )}

      {/* Vue Générique pour les autres sections */}
      {!['business', 'team', 'integrations', 'billing', 'usage'].includes(section) && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">
              Paramètres Opérationnels · {config.title}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Toutes les règles définies ci-dessous sont appliquées en temps réel à l’ensemble des
              sous-comptes locataires.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold">
            <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/70 space-y-2">
              <span className="text-slate-500">Statut du Module</span>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-800 px-2.5 py-0.5 text-xs font-bold border border-emerald-200">
                  <Check className="h-3 w-3" /> Opérationnel & Vérifié
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-normal">
                Toutes les autorisations et dépendances sont en conformité avec la politique de
                gouvernance.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/70 space-y-2">
              <span className="text-slate-500">Mode d'Exécution</span>
              <p className="text-sm font-bold text-slate-900">Production Locale & Cloud</p>
              <p className="text-[11px] text-slate-500 font-normal">
                Données synchronisées avec persistance locale et sauvegarde chiffrée.
              </p>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Dernière mise à jour : 26 Novembre 2026 à 19:40
            </span>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 transition"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Enregistrer la configuration</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
