'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Rocket,
  CheckCircle2,
  Circle,
  ArrowRight,
  Shield,
  Globe,
  Palette,
  CreditCard,
  Building2,
  Layers,
  Sparkles,
  Phone,
  Mail,
  Smartphone,
  ExternalLink,
} from 'lucide-react';

interface LaunchpadStep {
  id: string;
  category: 'BASE' | 'LEADS' | 'BRAND';
  title: string;
  description: string;
  href: string;
  isCompleted: boolean;
  actionLabel: string;
  icon: any;
}

export default function AgencyLaunchpadPage() {
  const [loading, setLoading] = useState(true);
  const [subAccountsCount, setSubAccountsCount] = useState(0);
  const [snapshotsCount, setSnapshotsCount] = useState(0);
  const [agencySettings, setAgencySettings] = useState<any>(null);

  useEffect(() => {
    async function loadStats() {
      try {
        const [subsRes, snapsRes, settingsRes] = await Promise.all([
          fetch('/api/syncrolum/agency/sub-accounts'),
          fetch('/api/syncrolum/agency/snapshots'),
          fetch('/api/syncrolum/agency/settings'),
        ]);

        if (subsRes.ok) {
          const data = await subsRes.json();
          setSubAccountsCount(data.subAccounts?.length || 0);
        }
        if (snapsRes.ok) {
          const data = await snapsRes.json();
          setSnapshotsCount(data.snapshots?.length || 0);
        }
        if (settingsRes.ok) {
          const data = await settingsRes.json();
          setAgencySettings(data.settings || {});
        }
      } catch (e) {
        console.error('Failed to load launchpad data', e);
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  const steps: LaunchpadStep[] = [
    {
      id: 'logo',
      category: 'BASE',
      title: 'Personnaliser l’identité et le logo de l’agence',
      description:
        'Téléversez votre logo sombre et clair pour habiller la plateforme à vos couleurs.',
      href: '/fr/agency/settings',
      isCompleted: Boolean(agencySettings?.logoUrl),
      actionLabel: 'Configurer le logo',
      icon: Palette,
    },
    {
      id: 'subaccount',
      category: 'BASE',
      title: 'Créer votre premier sous-compte client',
      description:
        'Créez un espace client dédié ou un sous-compte vitrine pour vos propres démonstrations.',
      href: '/fr/agency/sub-accounts?create=true',
      isCompleted: subAccountsCount > 0,
      actionLabel: 'Nouveau sous-compte',
      icon: Building2,
    },
    {
      id: 'snapshot',
      category: 'BASE',
      title: 'Créer ou importer votre premier Snapshot',
      description:
        'Capturez vos pipelines, calendriers et formulaires types pour les déployer en 1 clic.',
      href: '/fr/agency/snapshots',
      isCompleted: snapshotsCount > 0,
      actionLabel: 'Explorer les snapshots',
      icon: Layers,
    },
    {
      id: 'prospect',
      category: 'LEADS',
      title: 'Réaliser votre premier Audit Marketing Prospect',
      description: 'Générez un rapport de santé web complet pour impressionner un prospect local.',
      href: '/fr/agency/prospecting',
      isCompleted: false,
      actionLabel: 'Lancer un audit',
      icon: Sparkles,
    },
    {
      id: 'billing',
      category: 'BRAND',
      title: 'Connecter Stripe ou SasPay pour la refacturation',
      description:
        'Activez les paiements et encaissez automatiquement vos forfaits SaaS et reventes d’API.',
      href: '/fr/agency/settings',
      isCompleted: Boolean(agencySettings?.stripeConnected || agencySettings?.saspayConnected),
      actionLabel: 'Connecter les paiements',
      icon: CreditCard,
    },
    {
      id: 'whitelabel',
      category: 'BRAND',
      title: 'Configurer votre nom de domaine personnalisé (Marque Blanche)',
      description:
        'Permettez à vos clients de se connecter sur app.votre-agence.com sans mention de Syncrolum.',
      href: '/fr/agency/settings',
      isCompleted: Boolean(agencySettings?.whiteLabelDomain),
      actionLabel: 'Ajouter un domaine',
      icon: Globe,
    },
  ];

  const completedCount = steps.filter((s) => s.isCompleted).length;
  const progressPercent = Math.round((completedCount / steps.length) * 100);

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-teal-800 to-teal-950 p-8 text-white shadow-lg">
        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-teal-700/60 px-3 py-1 text-xs font-semibold text-teal-200 border border-teal-500/30">
            <Rocket className="h-3.5 w-3.5 text-teal-300" />
            Accompagnement de Démarrage Agence
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Bienvenue dans votre Console Direction & SaaS
          </h1>
          <p className="text-sm text-teal-100/90 leading-relaxed">
            Suivez ces étapes clés pour configurer votre agence en marque blanche, déployer vos
            premiers sous-comptes et activer votre modèle d’abonnement SaaS récurrent.
          </p>
        </div>

        {/* Progress Bar Card inside banner */}
        <div className="mt-6 rounded-xl bg-white/10 p-4 backdrop-blur-md border border-white/10">
          <div className="flex items-center justify-between text-xs font-medium mb-2">
            <span>Progression de la configuration initiale</span>
            <span className="font-bold text-teal-300">
              {completedCount} sur {steps.length} étapes ({progressPercent} %)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-teal-950/60">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 to-teal-400 transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Steps List */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Shield className="h-4 w-4 text-teal-600" />
          Plan d’action recommandé
        </h2>

        <div className="grid gap-3">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div
                key={step.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border p-4 transition ${
                  step.isCompleted
                    ? 'border-emerald-200 bg-emerald-50/30'
                    : 'border-slate-200 bg-white hover:border-teal-300 hover:shadow-sm'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      step.isCompleted
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-teal-50 text-teal-700 border border-teal-200'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">{step.title}</h3>
                      {step.isCompleted ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          <CheckCircle2 className="h-3 w-3" /> Terminé
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                          <Circle className="h-3 w-3" /> À faire
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{step.description}</p>
                  </div>
                </div>

                <Link
                  href={step.href}
                  className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                    step.isCompleted
                      ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      : 'bg-teal-600 text-white hover:bg-teal-700 shadow-sm'
                  }`}
                >
                  <span>{step.actionLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
