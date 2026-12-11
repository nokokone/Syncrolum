'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Store,
  Eye,
  Save,
  Loader2,
  Check,
  AlertCircle,
  GripVertical,
  ChevronUp,
  ChevronDown,
  Palette,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { SmartphonePreview } from './SmartphonePreview';

const COLOR_PRESETS = [
  { name: 'Teal Syncrolum', hex: '#0D9488' },
  { name: 'Émeraude Vif', hex: '#059669' },
  { name: 'Bleu Océan', hex: '#0284C7' },
  { name: 'Cyan Pro', hex: '#0891B2' },
  { name: 'Bleu Ardoise', hex: '#2563EB' },
  { name: 'Gris Carbone', hex: '#334155' },
  { name: 'Ambre Chaud', hex: '#D97706' },
  { name: 'Corail Doux', hex: '#EA580C' },
];

const FEATURES_INCLUDED = [
  'Déploiement natif sur vos comptes développeur Apple & Google',
  'Mises à jour automatiques du code source Syncrolum',
  'Notifications push illimitées à votre nom',
  'Nom, logo et icônes 100% personnalisés sur les stores',
  'Aucun logo ni mention de Syncrolum',
  'Écran de démarrage (splash screen) sur-mesure',
  'Support technique prioritaire dédié',
  'Validation garantie par les équipes de revue Apple & Google',
];

interface MenuItem {
  id: string;
  label: string;
  enabled: boolean;
}

const DEFAULT_MENU_ITEMS: MenuItem[] = [
  { id: 'conversations', label: 'Conversations & Messagerie', enabled: true },
  { id: 'contacts', label: 'Contacts & CRM', enabled: true },
  { id: 'opportunities', label: 'Pipelines & Opportunités', enabled: true },
  { id: 'calendars', label: 'Rendez-vous & Calendriers', enabled: true },
  { id: 'reputation', label: 'Avis & Réputation', enabled: true },
  { id: 'invoices', label: 'Factures & Règlements', enabled: true },
];

export function WhiteLabelBuilderClient({ locale }: { locale: string }) {
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Step 1: Branding
  const [appName, setAppName] = useState('Mon Application CRM');
  const [primaryColor, setPrimaryColor] = useState('#0D9488');
  const [iconLightUrl, setIconLightUrl] = useState('');
  const [iconDarkUrl, setIconDarkUrl] = useState('');
  const [splashScreenUrl, setSplashScreenUrl] = useState('');
  const [menuItems, setMenuItems] = useState<MenuItem[]>(DEFAULT_MENU_ITEMS);

  // Step 2: Plan & Payment
  const [selectedPlan, setSelectedPlan] = useState<'MONTHLY' | 'QUARTERLY'>('QUARTERLY');
  const [paymentProvider, setPaymentProvider] = useState<'STRIPE' | 'SASPAY'>('STRIPE');
  const [paymentStatus, setPaymentStatus] = useState<'PENDING' | 'PAID'>('PENDING');

  // Step 3: Store Profile
  const [shortDescription, setShortDescription] = useState(
    'Gérez votre activité et vos clients partout avec vous.',
  );
  const [fullDescription, setFullDescription] = useState(
    'Application mobile CRM tout-en-un avec messagerie centralisée, suivi des opportunités, gestion des rendez-vous et alertes avis clients.',
  );
  const [supportEmail, setSupportEmail] = useState('');
  const [privacyPolicyUrl, setPrivacyPolicyUrl] = useState('');
  const [appleDeveloperId, setAppleDeveloperId] = useState('');
  const [googlePlayDeveloperId, setGooglePlayDeveloperId] = useState('');

  // Status
  const [isSubmitted, setIsSubmitted] = useState(false);

  useEffect(() => {
    fetchDraft();
  }, []);

  const fetchDraft = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/syncrolum/agency/mobile-app/builder');
      if (res.ok) {
        const json = await res.json();
        const draft = json.draft;
        if (draft) {
          if (draft.appName) setAppName(draft.appName);
          if (draft.primaryColor) setPrimaryColor(draft.primaryColor);
          if (draft.iconLightUrl) setIconLightUrl(draft.iconLightUrl);
          if (draft.iconDarkUrl) setIconDarkUrl(draft.iconDarkUrl);
          if (draft.splashScreenUrl) setSplashScreenUrl(draft.splashScreenUrl);
          if (Array.isArray(draft.menuOrder) && draft.menuOrder.length > 0) {
            setMenuItems(draft.menuOrder);
          }
          if (draft.selectedPlan) setSelectedPlan(draft.selectedPlan);
          if (draft.paymentProvider) setPaymentProvider(draft.paymentProvider);
          if (draft.paymentStatus) setPaymentStatus(draft.paymentStatus);

          const store = draft.storeProfile || {};
          if (store.shortDescription) setShortDescription(store.shortDescription);
          if (store.fullDescription) setFullDescription(store.fullDescription);
          if (store.supportEmail) setSupportEmail(store.supportEmail);
          if (store.privacyPolicyUrl) setPrivacyPolicyUrl(store.privacyPolicyUrl);
          if (store.appleDeveloperId) setAppleDeveloperId(store.appleDeveloperId);
          if (store.googlePlayDeveloperId) setGooglePlayDeveloperId(store.googlePlayDeveloperId);

          if (draft.submittedAt) {
            setIsSubmitted(true);
          }
        }

        const config = json.config;
        if (config?.builderCurrentStep) {
          setCurrentStep(config.builderCurrentStep);
        }
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Erreur lors du chargement du brouillon.');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const saveDraft = async (stepToSave?: number, submit = false) => {
    try {
      if (submit) setSubmitting(true);
      else setSaving(true);
      setErrorMessage(null);

      const payload = {
        appName,
        primaryColor,
        iconLightUrl: iconLightUrl.trim() || null,
        iconDarkUrl: iconDarkUrl.trim() || null,
        splashScreenUrl: splashScreenUrl.trim() || null,
        menuOrder: menuItems,
        selectedPlan,
        paymentStatus,
        paymentProvider,
        storeProfile: {
          shortDescription,
          fullDescription,
          supportEmail,
          privacyPolicyUrl,
          appleDeveloperId,
          googlePlayDeveloperId,
        },
        currentStep: stepToSave ?? currentStep,
        submit,
      };

      const res = await fetch('/api/syncrolum/agency/mobile-app/builder', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Erreur lors de la sauvegarde');
      }

      if (submit) {
        setIsSubmitted(true);
        showToast('Votre demande de Marque Blanche a été transmise avec succès !');
      } else {
        showToast('Brouillon enregistré avec succès.');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Erreur lors de la sauvegarde.');
    } finally {
      setSaving(false);
      setSubmitting(false);
    }
  };

  const moveMenuItem = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= menuItems.length) return;
    const updated = [...menuItems];
    const item = updated.splice(index, 1)[0];
    if (!item) return;
    updated.splice(targetIndex, 0, item);
    setMenuItems(updated);
  };

  const toggleMenuItem = (id: string) => {
    setMenuItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item)),
    );
  };

  const handleNext = async () => {
    const next = Math.min(4, currentStep + 1);
    setCurrentStep(next);
    await saveDraft(next);
  };

  const handlePrev = () => {
    const prev = Math.max(1, currentStep - 1);
    setCurrentStep(prev);
  };

  const STEPS = [
    { num: 1, title: 'Branding & Menu', icon: Palette },
    { num: 2, title: 'Forfait & Paiement', icon: CreditCard },
    { num: 3, title: 'Profil Stores', icon: Store },
    { num: 4, title: 'Aperçu & Envoi', icon: Eye },
  ];

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
          <p className="text-sm text-slate-500 font-medium">Chargement du configurateur...</p>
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

      {/* Top Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-5">
        <div className="flex items-center gap-3">
          <Link
            href={`/${locale}/agency/mobile-app`}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-teal-100 px-2 py-0.5 text-[11px] font-bold text-teal-800">
                White Label Studio
              </span>
              <span className="text-xs text-slate-400">•</span>
              <span className="text-xs font-medium text-slate-500">Étape {currentStep} sur 4</span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl mt-0.5">
              Configurateur Marque Blanche
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => saveDraft()}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            Enregistrer le brouillon
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {errorMessage && (
        <div className="mb-6 flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Stepper Wizard Bar */}
      <div className="mb-8 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {STEPS.map((s) => {
            const isCompleted = currentStep > s.num;
            const isCurrent = currentStep === s.num;

            return (
              <button
                key={s.num}
                type="button"
                onClick={() => {
                  setCurrentStep(s.num);
                  saveDraft(s.num);
                }}
                className={`flex items-center gap-3 rounded-lg p-2.5 text-left transition ${
                  isCurrent
                    ? 'bg-teal-50 border border-teal-200 ring-1 ring-teal-500/20'
                    : isCompleted
                      ? 'bg-slate-50/80 text-slate-700 hover:bg-slate-100'
                      : 'text-slate-400 hover:bg-slate-50'
                }`}
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                    isCurrent
                      ? 'bg-teal-600 text-white shadow-xs'
                      : isCompleted
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {isCompleted ? <Check className="h-4 w-4" /> : s.num}
                </div>
                <div className="min-w-0">
                  <p
                    className={`text-[11px] font-semibold uppercase tracking-wider ${
                      isCurrent
                        ? 'text-teal-700'
                        : isCompleted
                          ? 'text-emerald-700'
                          : 'text-slate-400'
                    }`}
                  >
                    Étape {s.num}
                  </p>
                  <p
                    className={`text-xs font-bold truncate ${
                      isCurrent
                        ? 'text-slate-900'
                        : isCompleted
                          ? 'text-slate-700'
                          : 'text-slate-400'
                    }`}
                  >
                    {s.title}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content: Step Form (Left) + Interactive Preview (Right) */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Form Area (7 Cols) */}
        <div className="space-y-6 lg:col-span-7">
          {/* ───────────────────────────────────────────────────────────── */}
          {/* STEP 1: BRANDING & MENU */}
          {/* ───────────────────────────────────────────────────────────── */}
          {currentStep === 1 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Identité visuelle & Personnalisation de l'application
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Définissez le nom, les couleurs et les icônes de votre application mobile native.
                </p>
              </div>

              {/* App Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nom de l'application sur les stores *
                </label>
                <input
                  type="text"
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  placeholder="Ex: Mon Agence CRM"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                />
                <p className="mt-1 text-[11px] text-slate-400">
                  Ce nom sera affiché sous l'icône sur l'écran d'accueil du smartphone de vos
                  clients.
                </p>
              </div>

              {/* Primary Color */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Couleur principale de l'interface
                </label>
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  {COLOR_PRESETS.map((preset) => (
                    <button
                      key={preset.hex}
                      type="button"
                      onClick={() => setPrimaryColor(preset.hex)}
                      className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                        primaryColor.toLowerCase() === preset.hex.toLowerCase()
                          ? 'border-slate-800 bg-slate-50 text-slate-900 font-bold ring-1 ring-slate-800'
                          : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/10 shrink-0"
                        style={{ backgroundColor: preset.hex }}
                      />
                      <span>{preset.name}</span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="h-9 w-12 cursor-pointer rounded-md border border-slate-300 bg-transparent p-0.5"
                  />
                  <input
                    type="text"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    placeholder="#0D9488"
                    className="w-32 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono text-slate-900 focus:border-teal-500 focus:ring-1 focus:ring-teal-500 uppercase"
                  />
                  <span className="text-xs text-slate-500">
                    Bandeau supérieur, boutons d'action et éléments actifs
                  </span>
                </div>
              </div>

              {/* App Icons (Squircle iOS) */}
              <div className="border-t border-slate-100 pt-5 space-y-4">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Icônes de l'application (Format Store Requis)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Format PNG 1024×1024 px sans transparence (fond plein requis par Apple et
                    Google).
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* Light Icon */}
                  <div className="rounded-lg border border-slate-200 p-4 bg-slate-50/50">
                    <label className="block text-xs font-semibold text-slate-700 mb-2">
                      Icône principale (Mode clair)
                    </label>
                    <div className="flex items-center gap-3 mb-3">
                      <div className="h-16 w-16 rounded-[22%] bg-slate-900 border border-slate-300 overflow-hidden flex items-center justify-center shadow-md shrink-0">
                        {iconLightUrl ? (
                          <img
                            src={iconLightUrl}
                            alt="Icône claire"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-xs font-bold text-white">LOGO</span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 leading-tight">
                        <p className="font-medium text-slate-700">Aperçu Squircle</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">1024 × 1024 px PNG</p>
                      </div>
                    </div>
                    <input
                      type="url"
                      value={iconLightUrl}
                      onChange={(e) => setIconLightUrl(e.target.value)}
                      placeholder="https://.../icone-1024.png"
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                    />
                  </div>

                  {/* Dark Icon */}
                  <div className="rounded-lg border border-slate-200 p-4 bg-slate-50/50">
                    <label className="block text-xs font-semibold text-slate-700 mb-2">
                      Icône alternative (Mode sombre - optionnel)
                    </label>
                    <div className="flex items-center gap-3 mb-3">
                      <div className="h-16 w-16 rounded-[22%] bg-slate-800 border border-slate-700 overflow-hidden flex items-center justify-center shadow-md shrink-0">
                        {iconDarkUrl ? (
                          <img
                            src={iconDarkUrl}
                            alt="Icône sombre"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-xs font-bold text-white">DARK</span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 leading-tight">
                        <p className="font-medium text-slate-700">Aperçu Sombre</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">Pour iOS 18 Dark Icons</p>
                      </div>
                    </div>
                    <input
                      type="url"
                      value={iconDarkUrl}
                      onChange={(e) => setIconDarkUrl(e.target.value)}
                      placeholder="https://.../icone-dark-1024.png"
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                    />
                  </div>
                </div>

                {/* Splash Screen */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    URL de l'écran de démarrage (Splash Screen - optionnel)
                  </label>
                  <input
                    type="url"
                    value={splashScreenUrl}
                    onChange={(e) => setSplashScreenUrl(e.target.value)}
                    placeholder="https://.../splash.png (1242 × 2688 px)"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                  />
                  <p className="mt-1 text-[11px] text-slate-400">
                    Image affichée pendant les 1-2 secondes de chargement au lancement de
                    l'application.
                  </p>
                </div>
              </div>

              {/* Menu Customization & Reorder */}
              <div className="border-t border-slate-100 pt-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Organisation de la barre de navigation
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Activez ou réordonnez les modules accessibles depuis l'application mobile.
                    </p>
                  </div>
                </div>

                <div className="space-y-2 border border-slate-200 rounded-lg p-3 bg-slate-50/50">
                  {menuItems.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-2.5 shadow-2xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <GripVertical className="h-4 w-4 text-slate-300 cursor-grab" />
                        <span className="text-xs font-semibold text-slate-800">{item.label}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => moveMenuItem(idx, 'up')}
                          disabled={idx === 0}
                          className="flex h-6 w-6 items-center justify-center rounded border border-slate-200 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                        >
                          <ChevronUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveMenuItem(idx, 'down')}
                          disabled={idx === menuItems.length - 1}
                          className="flex h-6 w-6 items-center justify-center rounded border border-slate-200 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                        >
                          <ChevronDown className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleMenuItem(item.id)}
                          className={`ml-2 rounded px-2 py-0.5 text-[11px] font-bold ${
                            item.enabled
                              ? 'bg-teal-50 text-teal-700 border border-teal-200'
                              : 'bg-slate-100 text-slate-400 border border-slate-200'
                          }`}
                        >
                          {item.enabled ? 'Activé' : 'Désactivé'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ───────────────────────────────────────────────────────────── */}
          {/* STEP 2: PLAN & PAYMENT */}
          {/* ───────────────────────────────────────────────────────────── */}
          {currentStep === 2 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Choisissez votre formule Marque Blanche
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Tous les forfaits incluent la publication native sous vos identifiants, les mises
                  à jour et le support illimité.
                </p>
              </div>

              {/* Plans Grid */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* Quarterly Plan */}
                <div
                  onClick={() => setSelectedPlan('QUARTERLY')}
                  className={`cursor-pointer rounded-xl border p-5 relative transition ${
                    selectedPlan === 'QUARTERLY'
                      ? 'border-teal-600 bg-teal-50/30 ring-2 ring-teal-600'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="absolute -top-3 right-4">
                    <span className="rounded-full bg-teal-600 px-3 py-0.5 text-[10px] font-bold text-white shadow-xs">
                      Recommandé (Éco 20%)
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900">Forfait Trimestriel</h3>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-2xl font-extrabold text-slate-900">897 $</span>
                    <span className="text-xs text-slate-500">/ trimestre</span>
                  </div>
                  <p className="mt-1 text-[11px] text-teal-700 font-medium">
                    Soit 299 $/mois facturé tous les 3 mois
                  </p>
                  <p className="mt-3 text-xs text-slate-600">
                    Idéal pour pérenniser votre marque avec le meilleur tarif et support prioritaire
                    direct.
                  </p>
                </div>

                {/* Monthly Plan */}
                <div
                  onClick={() => setSelectedPlan('MONTHLY')}
                  className={`cursor-pointer rounded-xl border p-5 relative transition ${
                    selectedPlan === 'MONTHLY'
                      ? 'border-teal-600 bg-teal-50/30 ring-2 ring-teal-600'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <h3 className="text-sm font-bold text-slate-900">Forfait Mensuel</h3>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-2xl font-extrabold text-slate-900">349 $</span>
                    <span className="text-xs text-slate-500">/ mois</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500 font-medium">
                    Sans engagement de durée
                  </p>
                  <p className="mt-3 text-xs text-slate-600">
                    Souplesse maximale, résiliable à tout moment avec préavis standard de 30 jours.
                  </p>
                </div>
              </div>

              {/* 8 Features Included */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                  Inclus dans chaque abonnement :
                </h4>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {FEATURES_INCLUDED.map((feat, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Payment Provider Selection */}
              <div className="border-t border-slate-100 pt-5 space-y-3">
                <label className="block text-xs font-semibold text-slate-700">
                  Mode de règlement
                </label>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div
                    onClick={() => setPaymentProvider('STRIPE')}
                    className={`cursor-pointer rounded-lg border p-3 flex items-center justify-between transition ${
                      paymentProvider === 'STRIPE'
                        ? 'border-teal-600 bg-teal-50/40 text-slate-900 font-bold'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <CreditCard className="h-4 w-4 text-teal-600" />
                      <span className="text-xs">Carte Bancaire (Stripe)</span>
                    </div>
                    {paymentProvider === 'STRIPE' && <Check className="h-4 w-4 text-teal-600" />}
                  </div>

                  <div
                    onClick={() => setPaymentProvider('SASPAY')}
                    className={`cursor-pointer rounded-lg border p-3 flex items-center justify-between transition ${
                      paymentProvider === 'SASPAY'
                        ? 'border-teal-600 bg-teal-50/40 text-slate-900 font-bold'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Zap className="h-4 w-4 text-amber-600" />
                      <span className="text-xs">Mobile Money / SasPay (Wave, OM)</span>
                    </div>
                    {paymentProvider === 'SASPAY' && <Check className="h-4 w-4 text-teal-600" />}
                  </div>
                </div>

                <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>
                    La facturation ne démarre qu'une fois votre application validée par les stores.
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* ───────────────────────────────────────────────────────────── */}
          {/* STEP 3: STORE PROFILE */}
          {/* ───────────────────────────────────────────────────────────── */}
          {currentStep === 3 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Fiche App Store & Google Play Console
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Ces informations seront publiées sur les fiches officielles de vos applications.
                </p>
              </div>

              {/* Short Description */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Description courte (Google Play & Sous-titre Apple) *
                  </label>
                  <span className="text-[11px] text-slate-400">
                    {shortDescription.length} / 80 car.
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={80}
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder="Gérez votre activité et vos clients partout avec vous."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                />
              </div>

              {/* Full Description */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description complète de l'application *
                </label>
                <textarea
                  rows={4}
                  value={fullDescription}
                  onChange={(e) => setFullDescription(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                />
              </div>

              {/* Support Email & Privacy */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email de contact support *
                  </label>
                  <input
                    type="email"
                    value={supportEmail}
                    onChange={(e) => setSupportEmail(e.target.value)}
                    placeholder="support@votre-domaine.com"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    URL de la Politique de Confidentialité *
                  </label>
                  <input
                    type="url"
                    value={privacyPolicyUrl}
                    onChange={(e) => setPrivacyPolicyUrl(e.target.value)}
                    placeholder="https://votre-domaine.com/privacy"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                  />
                </div>
              </div>

              {/* Developer IDs (Optional / Guided) */}
              <div className="border-t border-slate-100 pt-5 space-y-4">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Comptes Développeur (Optionnel si délégation complète)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Si vous possédez vos propres comptes Apple Developer et Google Play Console,
                    indiquez vos identifiants. Sinon, nos ingénieurs vous guideront pour la
                    création.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Apple Team ID / Account
                    </label>
                    <input
                      type="text"
                      value={appleDeveloperId}
                      onChange={(e) => setAppleDeveloperId(e.target.value)}
                      placeholder="Ex: ABC1234567"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Google Play Developer Account ID
                    </label>
                    <input
                      type="text"
                      value={googlePlayDeveloperId}
                      onChange={(e) => setGooglePlayDeveloperId(e.target.value)}
                      placeholder="Ex: 1234567890123456789"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ───────────────────────────────────────────────────────────── */}
          {/* STEP 4: REVIEW & SUBMIT */}
          {/* ───────────────────────────────────────────────────────────── */}
          {currentStep === 4 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Récapitulatif & Soumission de votre application
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Vérifiez tous les éléments avant de soumettre la demande de compilation à nos
                  équipes.
                </p>
              </div>

              {/* Status Alert if Already Submitted */}
              {isSubmitted && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold">Demande enregistrée et transmise</p>
                    <p className="text-xs text-emerald-800 mt-1">
                      Votre demande de personnalisation est en cours de traitement par notre équipe
                      d'ingénierie mobile. Vous recevrez une notification par email dès la mise en
                      ligne des binaires de test (TestFlight et Google Play Internal).
                    </p>
                  </div>
                </div>
              )}

              {/* Visual Summary Card */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="h-10 w-10 rounded-lg flex items-center justify-center text-white font-bold shadow-xs"
                      style={{ backgroundColor: primaryColor }}
                    >
                      {appName.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{appName}</h4>
                      <p className="text-xs text-slate-500">
                        Couleur : <span className="font-mono font-medium">{primaryColor}</span>
                      </p>
                    </div>
                  </div>

                  <span className="rounded-full bg-teal-100 px-3 py-0.5 text-xs font-bold text-teal-800">
                    {selectedPlan === 'QUARTERLY' ? 'Trimestriel (897 $)' : 'Mensuel (349 $)'}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                  <div>
                    <span className="font-semibold text-slate-700">Onglets actifs :</span>
                    <p className="text-slate-500 mt-0.5">
                      {menuItems
                        .filter((m) => m.enabled)
                        .map((m) => m.label)
                        .join(', ')}
                    </p>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-700">Contact Support :</span>
                    <p className="text-slate-500 mt-0.5">{supportEmail || 'Non spécifié'}</p>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-700">Règlement :</span>
                    <p className="text-slate-500 mt-0.5">
                      {paymentProvider === 'STRIPE'
                        ? 'Carte bancaire (Stripe)'
                        : 'SasPay / Mobile Money'}
                    </p>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-700">Délai estimé :</span>
                    <p className="text-emerald-700 font-semibold mt-0.5">48 à 72h ouvrées</p>
                  </div>
                </div>
              </div>

              {/* Submit CTA */}
              <div className="border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={() => saveDraft(4, true)}
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Envoi de la demande en cours...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      {isSubmitted
                        ? 'Mettre à jour ma demande de Marque Blanche'
                        : 'Soumettre ma demande de Marque Blanche'}
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Stepper Navigation Buttons */}
          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={handlePrev}
              disabled={currentStep === 1}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Précédent
            </button>

            {currentStep < 4 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-teal-700"
              >
                Étape suivante
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <Link
                href={`/${locale}/agency/mobile-app`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800"
              >
                Retour aux paramètres mobiles
              </Link>
            )}
          </div>
        </div>

        {/* Right Sticky Preview Area (5 Cols) */}
        <div className="lg:col-span-5">
          <div className="sticky top-6 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-4 text-center">
              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                Aperçu White Label
              </span>
              <h3 className="text-sm font-semibold text-slate-900 mt-0.5">
                {appName || 'Votre Application'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Mise à jour en temps réel des couleurs et de la marque
              </p>
            </div>

            <SmartphonePreview
              brandName={appName}
              primaryColor={primaryColor}
              iconUrl={iconLightUrl}
              isCustomBrand={true}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
