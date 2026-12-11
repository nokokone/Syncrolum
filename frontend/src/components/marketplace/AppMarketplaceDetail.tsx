'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  ShieldCheck,
  Star,
  ExternalLink,
  Loader2,
  Lock,
  Layers,
  ChevronRight,
  Download,
  Trash2,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Sparkles,
} from 'lucide-react';

interface AppDetail {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: string;
  developerName: string;
  distributionType: string;
  pricingType: string;
  priceCents: number;
  whiteLabelVerified: boolean;
  rating: number;
  reviewsCount: number;
  isInstalled: boolean;
  permissions?: string[] | null;
  screenshots?: string[] | null;
  installation?: any;
}

interface AppMarketplaceDetailProps {
  slug: string;
  basePath: string; // e.g. '/fr/agency/app-marketplace'
  locale: string;
  mode?: 'AGENCY' | 'SUBACCOUNT';
}

export function AppMarketplaceDetail({
  slug,
  basePath,
  locale,
  mode = 'AGENCY',
}: AppMarketplaceDetailProps) {
  const [app, setApp] = useState<AppDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'PERMISSIONS'>('OVERVIEW');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedScreenshot, setSelectedScreenshot] = useState(0);

  useEffect(() => {
    fetchApp();
  }, [slug]);

  const fetchApp = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/syncrolum/marketplace/apps/${slug}`);
      if (res.ok) {
        const json = await res.json();
        setApp(json.app);
      } else {
        throw new Error('Application introuvable');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Erreur lors du chargement de la fiche');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleToggleInstall = async () => {
    if (!app) return;
    try {
      setActing(true);
      setErrorMessage(null);

      const isInstalling = !app.isInstalled;
      const init: RequestInit = {
        method: isInstalling ? 'POST' : 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      };
      if (isInstalling) {
        init.body = JSON.stringify({});
      }
      const res = await fetch(`/api/syncrolum/marketplace/apps/${slug}/install`, init);

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || 'Erreur lors de l’opération.');
      }

      setApp((prev) => (prev ? { ...prev, isInstalled: isInstalling } : null));
      showToast(
        isInstalling
          ? `Application "${app.name}" installée avec succès !`
          : `Application "${app.name}" désinstallée.`,
      );
    } catch (err: any) {
      setErrorMessage(err?.message || 'Action impossible.');
    } finally {
      setActing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
          <p className="text-sm text-slate-500 font-medium">
            Chargement de la fiche application...
          </p>
        </div>
      </div>
    );
  }

  if (!app) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h2 className="text-lg font-bold text-slate-900">Application introuvable</h2>
        <Link
          href={basePath}
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour au catalogue
        </Link>
      </div>
    );
  }

  const screenshots =
    Array.isArray(app.screenshots) && app.screenshots.length > 0
      ? app.screenshots
      : [
          'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1000&q=80',
          'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1000&q=80',
        ];

  const permissions =
    Array.isArray(app.permissions) && app.permissions.length > 0
      ? app.permissions
      : [
          'Accès aux contacts et opportunités CRM en lecture et écriture',
          'Envoi et suivi des messages via les canaux connectés',
          'Accès aux paramètres de personnalisation de la marque',
        ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-900 shadow-xl transition animate-in fade-in slide-in-from-bottom-5">
          <CheckCircle2 className="h-5 w-5 text-teal-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Back Button */}
      <div className="mb-6">
        <Link
          href={basePath}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour à toutes les applications
        </Link>
      </div>

      {/* Error Banner */}
      {errorMessage && (
        <div className="mb-6 flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Main Header Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-5">
            {/* App Icon */}
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-white font-extrabold text-2xl shadow-md">
              {app.name.slice(0, 2).toUpperCase()}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{app.name}</h1>
                {app.whiteLabelVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-800 border border-teal-200">
                    <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
                    Vérifiée Marque Blanche
                  </span>
                )}
              </div>

              <p className="text-xs font-medium text-slate-500">
                Par <span className="font-semibold text-slate-800">{app.developerName}</span>
              </p>
              <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">{app.tagline}</p>

              {/* Rating & Reviews */}
              <div className="flex items-center gap-3 text-xs pt-1">
                <div className="flex items-center gap-1">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  <span className="font-bold text-slate-900">{app.rating.toFixed(1)}</span>
                  <span className="text-slate-400">({app.reviewsCount} avis)</span>
                </div>
                <span className="text-slate-300">•</span>
                <span className="font-medium text-slate-500">{app.category}</span>
              </div>
            </div>
          </div>

          {/* Action Button */}
          <div className="flex flex-col sm:items-end gap-2 shrink-0">
            {app.isInstalled ? (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 border border-emerald-200">
                  <Check className="h-4 w-4 text-emerald-600" />
                  Installée
                </span>
                <button
                  type="button"
                  onClick={handleToggleInstall}
                  disabled={acting}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50 transition"
                >
                  {acting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  Désinstaller
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleToggleInstall}
                disabled={acting}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-teal-700 transition disabled:opacity-50"
              >
                {acting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Installation...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    Installer l'application
                  </>
                )}
              </button>
            )}

            <div className="text-[11px] text-slate-400 text-center sm:text-right">
              {app.pricingType === 'FREE'
                ? 'Gratuit sans abonnement'
                : `${(app.priceCents / 100).toFixed(0)} $/mois`}
            </div>
          </div>
        </div>

        {/* Metadata Strip */}
        <div className="mt-8 grid grid-cols-2 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-4 text-xs">
          <div>
            <span className="text-slate-400 block font-medium">Catégorie</span>
            <span className="font-semibold text-slate-800 mt-0.5 block">{app.category}</span>
          </div>
          <div>
            <span className="text-slate-400 block font-medium">Développeur</span>
            <span className="font-semibold text-slate-800 mt-0.5 block">{app.developerName}</span>
          </div>
          <div>
            <span className="text-slate-400 block font-medium">Distribution</span>
            <span className="font-semibold text-slate-800 mt-0.5 block">
              {app.distributionType === 'AGENCY_AND_SUBACCOUNT'
                ? 'Agence & Sous-Comptes'
                : app.distributionType === 'AGENCY_ONLY'
                  ? 'Agence uniquement'
                  : 'Sous-Compte uniquement'}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block font-medium">Tarification</span>
            <span className="font-semibold text-slate-800 mt-0.5 block">
              {app.pricingType === 'FREE'
                ? 'Gratuit'
                : `${(app.priceCents / 100).toFixed(0)} $/mois`}
            </span>
          </div>
        </div>
      </div>

      {/* Tabs Bar */}
      <div className="mt-8 border-b border-slate-200">
        <nav className="flex gap-6">
          <button
            type="button"
            onClick={() => setActiveTab('OVERVIEW')}
            className={`pb-3 text-sm font-bold border-b-2 transition ${
              activeTab === 'OVERVIEW'
                ? 'border-teal-600 text-teal-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Aperçu & Fonctionnalités
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('PERMISSIONS')}
            className={`pb-3 text-sm font-bold border-b-2 transition ${
              activeTab === 'PERMISSIONS'
                ? 'border-teal-600 text-teal-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Détails des permissions ({permissions.length})
          </button>
        </nav>
      </div>

      {/* Tab 1: Overview */}
      {activeTab === 'OVERVIEW' && (
        <div className="mt-8 space-y-8">
          {/* Screenshot Carousel / Showcase */}
          {screenshots.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="aspect-video w-full rounded-lg overflow-hidden bg-slate-900 border border-slate-200">
                <img
                  src={screenshots[selectedScreenshot]}
                  alt="Aperçu écran application"
                  className="h-full w-full object-cover"
                />
              </div>

              {screenshots.length > 1 && (
                <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
                  {screenshots.map((s, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedScreenshot(idx)}
                      className={`h-16 w-24 rounded-md overflow-hidden border-2 shrink-0 transition ${
                        selectedScreenshot === idx
                          ? 'border-teal-600 ring-2 ring-teal-600/30'
                          : 'border-slate-200 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img src={s} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Description Section */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-900">À propos de cette application</h3>
            <div className="prose prose-sm max-w-none text-slate-600 text-xs leading-relaxed space-y-3">
              <p>{app.description}</p>
              <p>
                Cette application a été rigoureusement certifiée par l'équipe produit Syncrolum afin
                de garantir une étanchéité multi-tenant parfaite, des performances instantanées et
                le respect de la charte de Marque Blanche.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Permissions Accordion */}
      {activeTab === 'PERMISSIONS' && (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Autorisations et accès requis</h3>
            <p className="mt-1 text-xs text-slate-500">
              Cette application sollicite les autorisations suivantes pour fonctionner correctement
              au sein de votre espace de travail.
            </p>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
            {permissions.map((perm, idx) => (
              <div key={idx} className="flex items-start gap-3 p-3.5 bg-white">
                <Lock className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-800">{perm}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Utilisé pour synchroniser les données de manière bidirectionnelle avec vos
                    sous-comptes.
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
