'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Save,
  Loader2,
  Sparkles,
  ArrowRight,
  Info,
  Check,
  AlertCircle,
} from 'lucide-react';
import { SmartphonePreview } from './SmartphonePreview';

interface AgencyConfigData {
  config: {
    id: string;
    agencyId: string;
    showDownloadLinkToClients: boolean;
    appType: 'CUSTOM_BRAND' | 'GENERIC' | 'PLATFORM';
    customIosUrl: string | null;
    customAndroidUrl: string | null;
    builderStatus: 'NOT_STARTED' | 'IN_PROGRESS' | 'SUBMITTED' | 'PUBLISHED';
    builderCurrentStep: number;
  };
  draft: {
    id: string;
    agencyId: string;
    appName: string;
    primaryColor: string;
    iconLightUrl: string | null;
    iconDarkUrl: string | null;
    splashScreenUrl: string | null;
    selectedPlan: 'MONTHLY' | 'QUARTERLY';
    paymentStatus: 'PENDING' | 'PAID';
    builderStatus?: string;
  } | null;
}

interface AgencyMobileAppClientProps {
  locale: string;
  initialData?: AgencyConfigData | null;
}

export function AgencyMobileAppClient({ locale, initialData }: AgencyMobileAppClientProps) {
  const [data, setData] = useState<AgencyConfigData | null>(initialData || null);
  const [loading, setLoading] = useState(!initialData);
  const [saving, setSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form states
  const [showDownloadLink, setShowDownloadLink] = useState(
    initialData?.config?.showDownloadLinkToClients ?? true,
  );
  const [appType, setAppType] = useState<'CUSTOM_BRAND' | 'GENERIC' | 'PLATFORM'>(
    initialData?.config?.appType ?? 'GENERIC',
  );
  const [customIosUrl, setCustomIosUrl] = useState(initialData?.config?.customIosUrl ?? '');
  const [customAndroidUrl, setCustomAndroidUrl] = useState(
    initialData?.config?.customAndroidUrl ?? '',
  );

  useEffect(() => {
    if (!initialData) {
      fetchConfig();
    }
  }, [initialData]);

  const fetchConfig = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/syncrolum/agency/mobile-app/config');
      if (res.ok) {
        const json = await res.json();
        setData(json);
        setShowDownloadLink(json.config.showDownloadLinkToClients);
        setAppType(json.config.appType);
        setCustomIosUrl(json.config.customIosUrl || '');
        setCustomAndroidUrl(json.config.customAndroidUrl || '');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Erreur lors du chargement de la configuration.');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const handleSavePreferences = async () => {
    try {
      setSaving(true);
      setErrorMessage(null);

      const res = await fetch('/api/syncrolum/agency/mobile-app/config', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          showDownloadLinkToClients: showDownloadLink,
          appType,
          customIosUrl: customIosUrl.trim() || null,
          customAndroidUrl: customAndroidUrl.trim() || null,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Erreur lors de la sauvegarde');
      }

      const updated = await res.json();
      if (updated.config) {
        setData((prev) => (prev ? { ...prev, config: updated.config } : prev));
      }
      showToast("Enregistré — Type d'application sauvegardé.");
    } catch (err: any) {
      setErrorMessage(err?.message || 'Impossible de sauvegarder.');
    } finally {
      setSaving(false);
    }
  };

  // Preview attributes resolution
  const isCustom = appType === 'CUSTOM_BRAND';
  const previewBrandName = isCustom
    ? data?.draft?.appName || 'Votre Marque'
    : appType === 'PLATFORM'
      ? 'Syncrolum Mobile'
      : 'LeadConnector';
  const previewColor = isCustom ? data?.draft?.primaryColor || '#0D9488' : '#0D9488';
  const previewIcon = isCustom ? data?.draft?.iconLightUrl || null : null;

  const builderStatus = data?.config?.builderStatus || 'NOT_STARTED';
  const builderStep = data?.config?.builderCurrentStep || 1;

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
          <p className="text-sm text-slate-500 font-medium">Chargement des paramètres mobiles...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-900 shadow-xl transition animate-in fade-in slide-in-from-bottom-5">
          <CheckCircle2 className="h-5 w-5 text-teal-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700 ring-1 ring-inset ring-teal-600/20">
              Mode Agence
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-medium text-slate-500">Paramètres de diffusion</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Application Mobile
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Configurez l'application mobile proposée à vos clients sous-comptes et à vos équipes
            terrain.
          </p>
        </div>

        <Link
          href={`/${locale}/agency/mobile-app/builder`}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2"
        >
          <Sparkles className="h-4 w-4" />
          {builderStatus === 'NOT_STARTED'
            ? "Personnaliser l'app"
            : builderStatus === 'SUBMITTED'
              ? 'Voir ma commande'
              : 'Reprendre la personnalisation'}
        </Link>
      </div>

      {/* Error Banner */}
      {errorMessage && (
        <div className="mb-6 flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Main Grid: Settings (Left) + Smartphone Live Preview (Right) */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Settings */}
        <div className="space-y-6 lg:col-span-7">
          {/* Section 1: Visibility Control */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Visibilité du lien de téléchargement
                </h2>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                  Autoriser l'affichage des liens de téléchargement de l'application mobile dans
                  l'espace de vos clients sous-comptes.
                </p>
              </div>

              {/* Custom Toggle Switch */}
              <label className="relative inline-flex cursor-pointer items-center shrink-0">
                <input
                  type="checkbox"
                  checked={showDownloadLink}
                  onChange={(e) => setShowDownloadLink(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600"></div>
              </label>
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 border border-slate-100">
              <Info className="h-4 w-4 text-slate-400 shrink-0" />
              <span>
                {showDownloadLink
                  ? 'Vos clients peuvent voir la page Application Mobile et télécharger les apps iOS et Android.'
                  : 'La page Application Mobile est masquée ou affiche un message d’information discret dans les sous-comptes.'}
              </span>
            </div>
          </div>

          {/* Section 2: App Brand Selector */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-semibold text-slate-900">
              Choix de la marque de l'application
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Sélectionnez l'application que vous mettez à disposition de vos clients et équipes.
            </p>

            <div className="mt-5 space-y-3">
              {/* Option 1: Custom Brand */}
              <div
                onClick={() => setAppType('CUSTOM_BRAND')}
                className={`cursor-pointer rounded-xl border p-4.5 transition relative ${
                  appType === 'CUSTOM_BRAND'
                    ? 'border-teal-600 bg-teal-50/40 ring-1 ring-teal-600'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        appType === 'CUSTOM_BRAND'
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {appType === 'CUSTOM_BRAND' && (
                        <div className="h-2 w-2 rounded-full bg-white" />
                      )}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          Votre marque personnalisée
                        </span>
                        <span className="inline-flex items-center rounded-md bg-teal-100 px-2 py-0.5 text-[11px] font-bold text-teal-800">
                          Marque Blanche
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                        Diffusez votre propre application native sur l'App Store et Google Play avec
                        votre logo, vos couleurs et votre identité propre.
                      </p>

                      {/* Builder Status Pills */}
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {builderStatus === 'NOT_STARTED' && (
                          <Link
                            href={`/${locale}/agency/mobile-app/builder`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800 hover:underline"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            Personnaliser l'app →
                          </Link>
                        )}

                        {builderStatus === 'IN_PROGRESS' && (
                          <Link
                            href={`/${locale}/agency/mobile-app/builder`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 border border-amber-200 hover:bg-amber-100"
                          >
                            <span>Brouillon en cours (Étape {builderStep}/4)</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        )}

                        {builderStatus === 'SUBMITTED' && (
                          <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            Demande soumise — En cours de build
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Custom Store URLs Inputs (Conditional) */}
                {appType === 'CUSTOM_BRAND' && (
                  <div className="mt-4 border-t border-teal-100 pt-3.5 space-y-3">
                    <p className="text-xs font-medium text-slate-700">
                      URLs de redirection personnalisées (optionnel si géré par nos soins) :
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Lien iOS App Store
                        </label>
                        <input
                          type="url"
                          value={customIosUrl}
                          onChange={(e) => setCustomIosUrl(e.target.value)}
                          placeholder="https://apps.apple.com/app/id..."
                          className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Lien Google Play Store
                        </label>
                        <input
                          type="url"
                          value={customAndroidUrl}
                          onChange={(e) => setCustomAndroidUrl(e.target.value)}
                          placeholder="https://play.google.com/store/apps/details?id=..."
                          className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Option 2: Generic App */}
              <div
                onClick={() => setAppType('GENERIC')}
                className={`cursor-pointer rounded-xl border p-4.5 transition relative ${
                  appType === 'GENERIC'
                    ? 'border-teal-600 bg-teal-50/40 ring-1 ring-teal-600'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      appType === 'GENERIC'
                        ? 'border-teal-600 bg-teal-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {appType === 'GENERIC' && <div className="h-2 w-2 rounded-full bg-white" />}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        Application générique (LeadConnector)
                      </span>
                      <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                        Marque Grise
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                      Utilisez l'application générique prête à l'emploi sans aucune mention de
                      Syncrolum. Vos clients se connectent simplement avec leurs identifiants
                      usuels.
                    </p>
                    <div className="mt-2.5 flex items-center gap-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                        <Check className="h-3.5 w-3.5 text-emerald-600" /> Disponible immédiatement
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                        <Check className="h-3.5 w-3.5 text-emerald-600" /> Sans surcoût
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Option 3: Platform App */}
              <div
                onClick={() => setAppType('PLATFORM')}
                className={`cursor-pointer rounded-xl border p-4.5 transition relative ${
                  appType === 'PLATFORM'
                    ? 'border-teal-600 bg-teal-50/40 ring-1 ring-teal-600'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      appType === 'PLATFORM'
                        ? 'border-teal-600 bg-teal-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {appType === 'PLATFORM' && <div className="h-2 w-2 rounded-full bg-white" />}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        Application Syncrolum
                      </span>
                      <span className="inline-flex items-center rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                        Plateforme
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                      Utilisez l'application officielle Syncrolum Mobile. Recommandé pour tester
                      rapidement ou lorsque vos clients connaissent déjà la plateforme.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Save Button */}
            <div className="mt-6 flex items-center justify-end border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={handleSavePreferences}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Enregistrement...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Enregistrer les préférences
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Section 3: White Label Callout Card */}
          <div className="rounded-xl border border-teal-200 bg-gradient-to-br from-teal-50/80 via-white to-emerald-50/50 p-6 shadow-xs">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-600 text-white">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <h3 className="text-base font-bold text-slate-900">
                    Obtenez votre application mobile en Marque Blanche
                  </h3>
                </div>
                <p className="mt-2 text-xs text-slate-600 max-w-xl leading-relaxed">
                  Offrez une expérience ultra-professionnelle à vos clients : votre logo sur l'écran
                  d'accueil, votre nom sur l'App Store et Google Play, et des notifications push
                  signées par votre agence.
                </p>

                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs text-slate-700 font-medium">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>100% à votre identité visuelle</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>Déploiement sous 72h ouvrées</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>Notifications push illimitées</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>Mises à jour automatiques incluses</span>
                  </div>
                </div>

                <div className="mt-4 text-xs font-semibold text-teal-800">
                  À partir de 299 $ / mois ou 897 $ / trimestre (Économisez 20%)
                </div>
              </div>

              <div className="shrink-0">
                <Link
                  href={`/${locale}/agency/mobile-app/builder`}
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800"
                >
                  {builderStatus === 'NOT_STARTED'
                    ? 'Lancer la personnalisation'
                    : 'Accéder au Builder'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Smartphone Preview */}
        <div className="lg:col-span-5">
          <div className="sticky top-6 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-4 text-center">
              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                Aperçu en direct
              </span>
              <h3 className="text-sm font-semibold text-slate-900 mt-0.5">
                Rendu sur appareil mobile
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {isCustom
                  ? 'Aperçu de votre marque personnalisée'
                  : appType === 'PLATFORM'
                    ? 'Aperçu de Syncrolum Mobile'
                    : 'Aperçu de LeadConnector (Marque Grise)'}
              </p>
            </div>

            <SmartphonePreview
              brandName={previewBrandName}
              primaryColor={previewColor}
              iconUrl={previewIcon}
              isCustomBrand={isCustom}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
