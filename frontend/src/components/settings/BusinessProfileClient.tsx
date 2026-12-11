'use client';

import React, { useState, useEffect } from 'react';
import {
  Building2,
  Copy,
  Check,
  Upload,
  Trash2,
  Globe,
  MapPin,
  ExternalLink,
  Info,
  AlertTriangle,
  Mail,
  Phone,
  Shield,
  Layers,
  Sparkles,
  HelpCircle,
  Loader2,
  Save,
  CheckCircle2,
  ChevronRight,
} from 'lucide-react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

interface OperatingRegion {
  id: string;
  label: string;
}

const OPERATING_REGIONS: OperatingRegion[] = [
  { id: 'AFRICA', label: 'Afrique' },
  { id: 'ASIA', label: 'Asie' },
  { id: 'EUROPE', label: 'Europe' },
  { id: 'LATIN_AMERICA', label: 'Amérique latine' },
  { id: 'USA_CANADA', label: 'États-Unis & Canada' },
];

export function BusinessProfileClient() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [savingSection, setSavingSection] = useState<string | null>(null);
  const [copiedLocationId, setCopiedLocationId] = useState(false);
  const [isAgencyAdmin, setIsAgencyAdmin] = useState(false);

  // Active Tooltip
  const [activeTooltip, setActiveTooltip] = useState<string | null>(null);

  // Form State
  const [locationId, setLocationId] = useState('');
  const [friendlyName, setFriendlyName] = useState('');
  const [legalName, setLegalName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [businessPhone, setBusinessPhone] = useState('');
  const [brandedDomain, setBrandedDomain] = useState('');
  const [website, setWebsite] = useState('');
  const [businessNiche, setBusinessNiche] = useState('Services Professionnels');
  const [currency, setCurrency] = useState('XOF');

  // Registration & Operations
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [isNotRegistered, setIsNotRegistered] = useState(false);
  const [operatingRegions, setOperatingRegions] = useState<string[]>(['AFRICA']);

  // Physical Address
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zip, setZip] = useState('');
  const [country, setCountry] = useState('Côte d’Ivoire');
  const [timeZone, setTimeZone] = useState('Africa/Abidjan');
  const [platformLanguage, setPlatformLanguage] = useState<'fr' | 'en'>('fr');
  const [outboundLanguage, setOutboundLanguage] = useState<'fr' | 'en'>('fr');

  // General Settings (7 check boxes)
  const [allowDuplicateOpportunity, setAllowDuplicateOpportunity] = useState(false);
  const [mergeFacebookContactsByName, setMergeFacebookContactsByName] = useState(true);
  const [disableContactTimezone, setDisableContactTimezone] = useState(false);
  const [botDetectionEnabled, setBotDetectionEnabled] = useState(true);
  const [markEmailsInvalidOnHardBounce, setMarkEmailsInvalidOnHardBounce] = useState(true);
  const [gatherIntelligenceUnknownPhones, setGatherIntelligenceUnknownPhones] = useState(false);
  const [verifyEmailOnFirstSend, setVerifyEmailOnFirstSend] = useState(true);

  // Email Unsubscribe Compliance
  const [emailUnsubscribeCompliant, setEmailUnsubscribeCompliant] = useState(true);
  const [unsubscribeContent, setUnsubscribeContent] = useState(
    'Si vous ne souhaitez plus recevoir ces emails, vous pouvez vous /*unsubscribe*/, {{businessName}}',
  );

  // Unsubscribe Modal
  const [isUnsubscribeModalOpen, setIsUnsubscribeModalOpen] = useState(false);
  const [modalUnsubscribeContent, setModalUnsubscribeContent] = useState('');
  const [modalApplyToAll, setModalApplyToAll] = useState(false);
  const [savingUnsubscribe, setSavingUnsubscribe] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Contact Deduplication
  const [allowDuplicateContact, setAllowDuplicateContact] = useState(false);
  const [primaryField, setPrimaryField] = useState<'EMAIL' | 'PHONE'>('EMAIL');
  const [secondaryField, setSecondaryField] = useState<'NONE' | 'EMAIL' | 'PHONE'>('PHONE');

  useEffect(() => {
    async function fetchProfile() {
      try {
        const res = await api<{ profile: any; isAgencyAdmin?: boolean }>(
          '/api/syncrolum/settings/business-profile',
        );
        if (res?.profile) {
          const p = res.profile;
          setLocationId(p.locationId || p.id || '');
          setFriendlyName(p.friendlyName || p.name || '');
          setLegalName(p.legalName || '');
          setLogoUrl(p.logoUrl || '');
          setBusinessEmail(p.businessEmail || '');
          setBusinessPhone(p.businessPhone || '');
          setBrandedDomain(p.brandedDomain || '');
          setWebsite(p.website || '');
          setBusinessNiche(p.businessNiche || 'Services Professionnels');
          setCurrency(p.currency || 'XOF');

          setRegistrationNumber(p.registrationNumber || '');
          setIsNotRegistered(Boolean(p.isNotRegistered));
          if (Array.isArray(p.operatingRegions) && p.operatingRegions.length > 0) {
            setOperatingRegions(p.operatingRegions);
          }

          setAddress(p.address || '');
          setCity(p.city || '');
          setState(p.state || '');
          setZip(p.zip || '');
          setCountry(p.country || 'Côte d’Ivoire');
          setTimeZone(p.timeZone || 'Africa/Abidjan');
          setPlatformLanguage(p.platformLanguage === 'en' ? 'en' : 'fr');
          setOutboundLanguage(p.outboundLanguage === 'en' ? 'en' : 'fr');

          const gen = p.generalSettings || {};
          setAllowDuplicateOpportunity(Boolean(gen.allowDuplicateOpportunity));
          setMergeFacebookContactsByName(gen.mergeFacebookContactsByName !== false);
          setDisableContactTimezone(Boolean(gen.disableContactTimezone));
          setBotDetectionEnabled(gen.botDetectionEnabled !== false);
          setMarkEmailsInvalidOnHardBounce(gen.markEmailsInvalidOnHardBounce !== false);
          setGatherIntelligenceUnknownPhones(Boolean(gen.gatherIntelligenceUnknownPhones));
          setVerifyEmailOnFirstSend(gen.verifyEmailOnFirstSend !== false);

          setEmailUnsubscribeCompliant(gen.emailUnsubscribeCompliant !== false);
          if (gen.unsubscribeContent) {
            setUnsubscribeContent(gen.unsubscribeContent);
          }

          const dedup = p.dedupSettings || {};
          setAllowDuplicateContact(Boolean(dedup.allowDuplicateContact));
          setPrimaryField(dedup.primaryField === 'PHONE' ? 'PHONE' : 'EMAIL');
          setSecondaryField(
            dedup.secondaryField === 'EMAIL' || dedup.secondaryField === 'PHONE'
              ? dedup.secondaryField
              : 'NONE',
          );
        }
        if (typeof res?.isAgencyAdmin === 'boolean') {
          setIsAgencyAdmin(res.isAgencyAdmin);
        }
      } catch (err: any) {
        toast('Impossible de charger le profil d’entreprise', 'error');
      } finally {
        setLoading(false);
      }
    }

    fetchProfile();
  }, []);

  const copyLocationId = () => {
    if (!locationId) return;
    navigator.clipboard.writeText(locationId);
    setCopiedLocationId(true);
    toast('Location ID copié dans le presse-papier !', 'success');
    setTimeout(() => setCopiedLocationId(false), 2000);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2.5 * 1024 * 1024) {
      toast('Le fichier est trop lourd. Taille maximale autorisée : 2,5 Mo', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      setLogoUrl(result);
      toast('Logo chargé avec succès (cliquez sur Mettre à jour pour sauvegarder)', 'info');
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    setLogoUrl('');
    toast('Logo retiré', 'info');
  };

  const toggleRegion = (regId: string) => {
    setOperatingRegions((prev) =>
      prev.includes(regId) ? prev.filter((r) => r !== regId) : [...prev, regId],
    );
  };

  // 1. Save General Info
  const saveGeneralInfo = async () => {
    setSavingSection('general');
    try {
      await api('/api/syncrolum/settings/business-profile', {
        method: 'PATCH',
        body: {
          friendlyName,
          legalName,
          logoUrl: logoUrl || null,
          businessEmail: businessEmail || null,
          businessPhone: businessPhone || null,
          brandedDomain: brandedDomain || null,
          website: website || null,
          businessNiche: businessNiche || null,
          currency,
        },
      });
      toast('Informations générales mises à jour avec succès', 'success');
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la mise à jour', 'error');
    } finally {
      setSavingSection(null);
    }
  };

  // 2. Save Registration & Regions
  const saveRegistration = async () => {
    setSavingSection('registration');
    try {
      await api('/api/syncrolum/settings/business-profile', {
        method: 'PATCH',
        body: {
          registrationNumber: isNotRegistered ? null : registrationNumber || null,
          isNotRegistered,
          operatingRegions,
        },
      });
      toast('Enregistrement et zones d’opération mis à jour', 'success');
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la mise à jour', 'error');
    } finally {
      setSavingSection(null);
    }
  };

  // 3. Save Physical Address
  const saveAddress = async () => {
    setSavingSection('address');
    try {
      await api('/api/syncrolum/settings/business-profile', {
        method: 'PATCH',
        body: {
          address: address || null,
          city: city || null,
          state: state || null,
          zip: zip || null,
          country: country || null,
          timeZone,
          platformLanguage,
          outboundLanguage,
        },
      });
      toast('Adresse physique mise à jour avec succès', 'success');
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la mise à jour', 'error');
    } finally {
      setSavingSection(null);
    }
  };

  // 4. Save General Settings (7 checkboxes + unsubscribe link)
  const saveGeneralSettings = async () => {
    setSavingSection('generalSettings');
    try {
      await api('/api/syncrolum/settings/business-profile', {
        method: 'PATCH',
        body: {
          generalSettings: {
            allowDuplicateOpportunity,
            mergeFacebookContactsByName,
            disableContactTimezone,
            botDetectionEnabled,
            markEmailsInvalidOnHardBounce,
            gatherIntelligenceUnknownPhones,
            verifyEmailOnFirstSend,
            emailUnsubscribeCompliant,
            unsubscribeContent,
          },
        },
      });
      toast('Paramètres généraux enregistrés', 'success');
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de l’enregistrement', 'error');
    } finally {
      setSavingSection(null);
    }
  };

  // 5. Save Dedup Preferences
  const saveDedupSettings = async () => {
    setSavingSection('dedup');
    try {
      await api('/api/syncrolum/settings/business-profile', {
        method: 'PATCH',
        body: {
          dedupSettings: {
            allowDuplicateContact,
            primaryField,
            secondaryField: secondaryField === 'NONE' ? null : secondaryField,
          },
        },
      });
      toast('Préférences de déduplication mises à jour', 'success');
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de l’enregistrement', 'error');
    } finally {
      setSavingSection(null);
    }
  };

  // 6. Open Modal Customize Unsubscribe
  const openUnsubscribeModal = () => {
    setModalUnsubscribeContent(unsubscribeContent);
    setModalApplyToAll(false);
    setModalError(null);
    setIsUnsubscribeModalOpen(true);
  };

  // 7. Save Unsubscribe from Modal
  const saveUnsubscribeModal = async () => {
    if (!modalUnsubscribeContent.includes('/*unsubscribe*/')) {
      setModalError('La balise /*unsubscribe*/ est obligatoire dans le texte.');
      return;
    }

    setSavingUnsubscribe(true);
    setModalError(null);
    try {
      const res = await api<{ success: boolean; count?: number; appliedToAll?: boolean }>(
        '/api/syncrolum/settings/business-profile/unsubscribe',
        {
          method: 'PATCH',
          body: {
            content: modalUnsubscribeContent,
            applyToAllSubAccounts: modalApplyToAll,
          },
        },
      );
      setUnsubscribeContent(modalUnsubscribeContent);
      setIsUnsubscribeModalOpen(false);
      if (res?.appliedToAll) {
        toast(
          `Texte de désinscription mis à jour sur ${res.count || 'tous les'} sous-comptes avec succès !`,
          'success',
        );
      } else {
        toast('Texte de désinscription mis à jour avec succès', 'success');
      }
    } catch (err: any) {
      setModalError(err?.message || 'Erreur lors de la mise à jour du lien de désinscription');
    } finally {
      setSavingUnsubscribe(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Profil d’entreprise</h1>
        <p className="mt-1 text-sm text-slate-500">
          Gérez l’identité commerciale, l’enregistrement légal, l’adresse physique et les règles de
          conformité de votre sous-compte.
        </p>
      </div>

      {/* 2 Equal Columns Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* ========================================================================= */}
        {/* COLONNE GAUCHE                                                           */}
        {/* ========================================================================= */}
        <div className="space-y-6">
          {/* 1. Carte Informations Générales */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            {/* Header: Titre & Location ID */}
            <div className="flex flex-col gap-3 pb-5 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Informations générales</h2>
                <p className="text-xs text-slate-500">
                  Identité visuelle et coordonnées principales
                </p>
              </div>

              {/* Location ID Badge & Copy */}
              <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-1.5 border border-slate-200">
                <span className="text-xs font-medium text-slate-500">ID d’emplacement :</span>
                <span
                  className="font-mono text-xs font-semibold text-slate-800 truncate max-w-[140px]"
                  title={locationId}
                >
                  {locationId || '—'}
                </span>
                <button
                  type="button"
                  onClick={copyLocationId}
                  className="rounded p-1 text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition-colors"
                  title="Copier le Location ID"
                >
                  {copiedLocationId ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Logo d'entreprise */}
            <div className="pt-5 pb-5 border-b border-slate-100">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Logo d’entreprise
              </label>
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="flex h-24 w-44 items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 p-2 overflow-hidden">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt="Logo"
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <div className="text-center">
                      <Building2 className="mx-auto h-6 w-6 text-slate-400" />
                      <span className="text-[10px] text-slate-400 mt-1 block">350px × 180px</span>
                    </div>
                  )}
                </div>

                <div className="space-y-2 text-center sm:text-left">
                  <div className="flex items-center gap-2 justify-center sm:justify-start">
                    <label className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 transition-colors flex items-center gap-1.5">
                      <Upload className="h-3.5 w-3.5 text-slate-500" />
                      Téléverser
                      <input
                        type="file"
                        accept="image/png, image/jpeg, image/svg+xml, image/webp"
                        className="hidden"
                        onChange={handleLogoUpload}
                      />
                    </label>

                    {logoUrl && (
                      <button
                        type="button"
                        onClick={handleRemoveLogo}
                        className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-600 shadow-sm hover:bg-rose-50 transition-colors flex items-center gap-1.5"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Supprimer
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Format recommandé : 350 × 180 px. Poids max : 2,5 Mo (PNG, JPG, SVG).
                  </p>
                </div>
              </div>
            </div>

            {/* Formulaire Informations Générales */}
            <div className="space-y-4 pt-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nom commercial *
                  </label>
                  <input
                    type="text"
                    value={friendlyName}
                    onChange={(e) => setFriendlyName(e.target.value)}
                    placeholder="Ex: Syncrolum Tech"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nom légal de la société
                  </label>
                  <input
                    type="text"
                    value={legalName}
                    onChange={(e) => setLegalName(e.target.value)}
                    placeholder="Ex: Syncrolum SAS"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Email professionnel
                  </label>
                  <input
                    type="email"
                    value={businessEmail}
                    onChange={(e) => setBusinessEmail(e.target.value)}
                    placeholder="contact@entreprise.com"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Téléphone professionnel
                  </label>
                  <input
                    type="tel"
                    value={businessPhone}
                    onChange={(e) => setBusinessPhone(e.target.value)}
                    placeholder="+225 07 00 00 00 00"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-slate-700">
                      Domaine personnalisé
                    </label>
                    <Link
                      href="/fr/app/settings/domains"
                      className="text-[11px] font-semibold text-teal-600 hover:text-teal-700 hover:underline flex items-center gap-0.5"
                    >
                      + Ajouter un domaine
                    </Link>
                  </div>
                  <input
                    type="text"
                    value={brandedDomain}
                    onChange={(e) => setBrandedDomain(e.target.value)}
                    placeholder="app.mon-entreprise.com"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Site web</label>
                  <input
                    type="url"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://www.mon-entreprise.com"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Secteur d’activité
                  </label>
                  <select
                    value={businessNiche}
                    onChange={(e) => setBusinessNiche(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                  >
                    <option value="Services Professionnels">Services Professionnels</option>
                    <option value="Immobilier">Immobilier</option>
                    <option value="Santé & Bien-être">Santé & Bien-être</option>
                    <option value="E-Commerce & Retail">E-Commerce & Retail</option>
                    <option value="Conseil & Coaching">Conseil & Coaching</option>
                    <option value="Restauration & Hôtellerie">Restauration & Hôtellerie</option>
                    <option value="Automobile">Automobile</option>
                    <option value="Autre">Autre</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Devise du compte
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                  >
                    <option value="XOF">XOF (Franc CFA - FCFA)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="USD">USD ($)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="CAD">CAD ($)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end pt-3">
                <button
                  type="button"
                  onClick={saveGeneralInfo}
                  disabled={savingSection === 'general'}
                  className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-700 transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  {savingSection === 'general' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Mettre à jour les informations
                </button>
              </div>
            </div>
          </div>

          {/* 2. Carte Enregistrement & Zones d'opération */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="pb-4 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-900">
                Enregistrement & Zones d’opération
              </h2>
              <p className="text-xs text-slate-500">
                Informations légales de la société et couverture géographique
              </p>
            </div>

            <div className="space-y-4 pt-4">
              {/* Numéro d'immatriculation */}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Numéro d’immatriculation (RCCM / SIRET / EIN)
                </label>
                <input
                  type="text"
                  value={registrationNumber}
                  onChange={(e) => setRegistrationNumber(e.target.value)}
                  disabled={isNotRegistered}
                  placeholder={
                    isNotRegistered
                      ? 'Non applicable (entreprise non enregistrée)'
                      : 'Ex: CI-ABJ-2024-B-12345'
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 disabled:bg-slate-100 disabled:text-slate-400"
                />
              </div>

              {/* Case Non Enregistrée */}
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isNotRegistered"
                  checked={isNotRegistered}
                  onChange={(e) => {
                    setIsNotRegistered(e.target.checked);
                    if (e.target.checked) setRegistrationNumber('');
                  }}
                  className="h-4 w-4 rounded border-slate-300 accent-teal-600 focus:ring-teal-500"
                />
                <label
                  htmlFor="isNotRegistered"
                  className="text-xs font-medium text-slate-800 cursor-pointer"
                >
                  Mon entreprise n’est pas enregistrée
                </label>
              </div>

              {/* Régions d'opération */}
              <div className="pt-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Régions d’opération
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {OPERATING_REGIONS.map((region) => {
                    const checked = operatingRegions.includes(region.id);
                    return (
                      <label
                        key={region.id}
                        className={`flex items-center gap-2.5 rounded-lg border p-2.5 text-xs font-medium cursor-pointer transition-colors ${
                          checked
                            ? 'border-teal-500 bg-teal-50/40 text-teal-900'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRegion(region.id)}
                          className="h-4 w-4 rounded border-slate-300 accent-teal-600 focus:ring-teal-500"
                        />
                        <span>{region.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Bouton Enregistrer Enregistrement */}
              <div className="flex justify-end pt-3">
                <button
                  type="button"
                  onClick={saveRegistration}
                  disabled={savingSection === 'registration'}
                  className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-700 transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  {savingSection === 'registration' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Mettre à jour les informations
                </button>
              </div>
            </div>
          </div>

          {/* 3. Encart d'orientation Ambre : Appels & Messagerie Vocale */}
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-amber-100 p-2 text-amber-800 shrink-0">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <div className="flex-1 space-y-1">
                <h3 className="text-xs font-bold text-amber-950">
                  Vous cherchez les paramètres d’appels & messagerie vocale ?
                </h3>
                <p className="text-xs text-amber-800 leading-relaxed">
                  Vous pouvez désormais trouver ces paramètres sous « Messagerie vocale et SMS sur
                  appel manqué » dans les Paramètres avancés.
                </p>
                <div className="pt-2">
                  <Link
                    href="/fr/app/settings/whatsapp"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 hover:underline"
                  >
                    Aller aux paramètres d’appels & messagerie →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* COLONNE DROITE                                                           */}
        {/* ========================================================================= */}
        <div className="space-y-6">
          {/* 1. Carte Adresse Physique */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="pb-4 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-900">
                Adresse physique de l’entreprise
              </h2>
              <p className="text-xs text-slate-500">
                Localisation officielle et paramètres régionaux
              </p>
            </div>

            <div className="space-y-4 pt-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Adresse de la rue
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Ex: Boulevard de Marseille, Immeuble Syncrolum"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Ville</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Abidjan"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Code postal
                  </label>
                  <input
                    type="text"
                    value={zip}
                    onChange={(e) => setZip(e.target.value)}
                    placeholder="01 BP 1234"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    État / Région / Province
                  </label>
                  <input
                    type="text"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    placeholder="Lagunes"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Pays</label>
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="Côte d’Ivoire"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Fuseau horaire *
                </label>
                <select
                  value={timeZone}
                  onChange={(e) => setTimeZone(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                >
                  <option value="Africa/Abidjan">Africa/Abidjan (GMT+0)</option>
                  <option value="Africa/Dakar">Africa/Dakar (GMT+0)</option>
                  <option value="Africa/Lagos">Africa/Lagos (GMT+1)</option>
                  <option value="Africa/Douala">Africa/Douala (GMT+1)</option>
                  <option value="Africa/Casablanca">Africa/Casablanca (GMT+1)</option>
                  <option value="Africa/Nairobi">Africa/Nairobi (GMT+3)</option>
                  <option value="Europe/Paris">Europe/Paris (CET / GMT+1)</option>
                  <option value="Europe/London">Europe/London (GMT+0)</option>
                  <option value="America/New_York">America/New_York (EST / GMT-5)</option>
                  <option value="America/Montreal">America/Montreal (EST / GMT-5)</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Langue de la plateforme
                  </label>
                  <select
                    value={platformLanguage}
                    onChange={(e) => setPlatformLanguage(e.target.value as 'fr' | 'en')}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                  >
                    <option value="fr">Français (Défaut)</option>
                    <option value="en">English</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Langue des communications sortantes
                  </label>
                  <select
                    value={outboundLanguage}
                    onChange={(e) => setOutboundLanguage(e.target.value as 'fr' | 'en')}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                  >
                    <option value="fr">Français (Défaut)</option>
                    <option value="en">English</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end pt-3">
                <button
                  type="button"
                  onClick={saveAddress}
                  disabled={savingSection === 'address'}
                  className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-700 transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  {savingSection === 'address' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Mettre à jour l’adresse
                </button>
              </div>
            </div>
          </div>

          {/* 2. Carte Général (7 Checkboxes + Conformité Email) */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="pb-4 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-900">Général</h2>
              <p className="text-xs text-slate-500">
                Paramètres d’exécution, filtrage des bots et délivrabilité des messages
              </p>
            </div>

            <div className="space-y-3.5 pt-4">
              {/* Checkbox 1 */}
              <label className="flex items-start gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={allowDuplicateOpportunity}
                  onChange={(e) => setAllowDuplicateOpportunity(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-teal-600 focus:ring-teal-500"
                />
                <span className="text-xs text-slate-700 group-hover:text-slate-900 leading-normal">
                  Autoriser les opportunités en double
                </span>
              </label>

              {/* Checkbox 2 (avec info-bulle) */}
              <div className="relative flex items-start gap-3">
                <input
                  type="checkbox"
                  id="mergeFb"
                  checked={mergeFacebookContactsByName}
                  onChange={(e) => setMergeFacebookContactsByName(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-teal-600 focus:ring-teal-500 cursor-pointer"
                />
                <label
                  htmlFor="mergeFb"
                  className="text-xs text-slate-700 hover:text-slate-900 leading-normal cursor-pointer flex items-center gap-1"
                >
                  <span>Fusionner les contacts Facebook par nom</span>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveTooltip('fb')}
                    onMouseLeave={() => setActiveTooltip(null)}
                    onClick={() => setActiveTooltip(activeTooltip === 'fb' ? null : 'fb')}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </label>
                {activeTooltip === 'fb' && (
                  <div className="absolute left-6 bottom-full mb-1 w-64 rounded bg-slate-900 p-2 text-[11px] text-white shadow-lg z-50">
                    Fusionne automatiquement les contacts Facebook entrants s’ils partagent le même
                    prénom et nom.
                  </div>
                )}
              </div>

              {/* Checkbox 3 */}
              <label className="flex items-start gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={disableContactTimezone}
                  onChange={(e) => setDisableContactTimezone(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-teal-600 focus:ring-teal-500"
                />
                <span className="text-xs text-slate-700 group-hover:text-slate-900 leading-normal">
                  Désactiver le fuseau horaire du contact
                </span>
              </label>

              {/* Checkbox 4 (avec info-bulle) */}
              <div className="relative flex items-start gap-3">
                <input
                  type="checkbox"
                  id="botDetect"
                  checked={botDetectionEnabled}
                  onChange={(e) => setBotDetectionEnabled(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-teal-600 focus:ring-teal-500 cursor-pointer"
                />
                <label
                  htmlFor="botDetect"
                  className="text-xs text-slate-700 hover:text-slate-900 leading-normal cursor-pointer flex items-center gap-1"
                >
                  <span>
                    Détection de bots empêchant l’incrémentation des statistiques et l’exécution des
                    automatisations
                  </span>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveTooltip('bot')}
                    onMouseLeave={() => setActiveTooltip(null)}
                    onClick={() => setActiveTooltip(activeTooltip === 'bot' ? null : 'bot')}
                    className="text-slate-400 hover:text-slate-600 shrink-0"
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </label>
                {activeTooltip === 'bot' && (
                  <div className="absolute left-6 bottom-full mb-1 w-64 rounded bg-slate-900 p-2 text-[11px] text-white shadow-lg z-50">
                    Filtre les clics et ouvertures générés par des scanners automatiques et
                    anti-virus.
                  </div>
                )}
              </div>

              {/* Checkbox 5 (avec info-bulle) */}
              <div className="relative flex items-start gap-3">
                <input
                  type="checkbox"
                  id="hardBounce"
                  checked={markEmailsInvalidOnHardBounce}
                  onChange={(e) => setMarkEmailsInvalidOnHardBounce(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-teal-600 focus:ring-teal-500 cursor-pointer"
                />
                <label
                  htmlFor="hardBounce"
                  className="text-xs text-slate-700 hover:text-slate-900 leading-normal cursor-pointer flex items-center gap-1"
                >
                  <span>
                    Marquer les emails comme invalides suite à un rebond permanent (Hard Bounce)
                  </span>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveTooltip('bounce')}
                    onMouseLeave={() => setActiveTooltip(null)}
                    onClick={() => setActiveTooltip(activeTooltip === 'bounce' ? null : 'bounce')}
                    className="text-slate-400 hover:text-slate-600 shrink-0"
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </label>
                {activeTooltip === 'bounce' && (
                  <div className="absolute left-6 bottom-full mb-1 w-64 rounded bg-slate-900 p-2 text-[11px] text-white shadow-lg z-50">
                    Empêche les envois futurs vers les adresses inexistantes pour préserver la
                    réputation d’expéditeur.
                  </div>
                )}
              </div>

              {/* Checkbox 6 (avec info-bulle) */}
              <div className="relative flex items-start gap-3">
                <input
                  type="checkbox"
                  id="intelPhone"
                  checked={gatherIntelligenceUnknownPhones}
                  onChange={(e) => setGatherIntelligenceUnknownPhones(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-teal-600 focus:ring-teal-500 cursor-pointer"
                />
                <label
                  htmlFor="intelPhone"
                  className="text-xs text-slate-700 hover:text-slate-900 leading-normal cursor-pointer flex items-center gap-1"
                >
                  <span>Collecter des renseignements sur les numéros de téléphone inconnus</span>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveTooltip('intel')}
                    onMouseLeave={() => setActiveTooltip(null)}
                    onClick={() => setActiveTooltip(activeTooltip === 'intel' ? null : 'intel')}
                    className="text-slate-400 hover:text-slate-600 shrink-0"
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </label>
                {activeTooltip === 'intel' && (
                  <div className="absolute left-6 bottom-full mb-1 w-64 rounded bg-slate-900 p-2 text-[11px] text-white shadow-lg z-50">
                    Effectue un enrichissement automatique des coordonnées et de l’opérateur
                    téléphonique.
                  </div>
                )}
              </div>

              {/* Checkbox 7 (Info-bulle sombre exacte) */}
              <div className="relative flex items-start gap-3">
                <input
                  type="checkbox"
                  id="verifyEmail"
                  checked={verifyEmailOnFirstSend}
                  onChange={(e) => setVerifyEmailOnFirstSend(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-teal-600 focus:ring-teal-500 cursor-pointer"
                />
                <label
                  htmlFor="verifyEmail"
                  className="text-xs text-slate-700 hover:text-slate-900 leading-normal cursor-pointer flex items-center gap-1"
                >
                  <span>Vérifier l’adresse email lors du premier envoi à un nouveau contact</span>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveTooltip('verifyEmail')}
                    onMouseLeave={() => setActiveTooltip(null)}
                    onClick={() =>
                      setActiveTooltip(activeTooltip === 'verifyEmail' ? null : 'verifyEmail')
                    }
                    className="text-slate-400 hover:text-slate-600 shrink-0"
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </label>
                {activeTooltip === 'verifyEmail' && (
                  <div className="absolute left-6 bottom-full mb-1 w-72 rounded bg-slate-900 p-2.5 text-[11px] text-white shadow-xl z-50 leading-relaxed">
                    Vérifie l’adresse email avant l’envoi. Le tarif standard de 0,0025 $ s’applique
                    par vérification.
                  </div>
                )}
              </div>

              {/* Bouton de sauvegarde des 7 checkboxes */}
              <div className="flex justify-end pt-2 pb-3">
                <button
                  type="button"
                  onClick={saveGeneralSettings}
                  disabled={savingSection === 'generalSettings'}
                  className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-700 transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  {savingSection === 'generalSettings' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Enregistrer les paramètres généraux
                </button>
              </div>

              {/* Encart Ambre : Paramètres de conformité SMS */}
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900 shadow-sm mt-3">
                <div className="flex items-start gap-3">
                  <div className="rounded-full bg-amber-100 p-2 text-amber-800 shrink-0">
                    <Shield className="h-4 w-4" />
                  </div>
                  <div className="flex-1 space-y-1">
                    <h3 className="text-xs font-bold text-amber-950">
                      Vous cherchez les paramètres de conformité SMS ?
                    </h3>
                    <p className="text-xs text-amber-800 leading-relaxed">
                      La configuration des profils A2P 10DLC et des mentions de conformité SMS se
                      trouve dans l’espace dédié.
                    </p>
                    <div className="pt-2">
                      <Link
                        href="/fr/app/settings/whatsapp"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 hover:underline"
                      >
                        Aller aux paramètres de conformité SMS →
                      </Link>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bloc Conformité Email (Désinscription) */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-3 mt-4">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={emailUnsubscribeCompliant}
                      onChange={(e) => setEmailUnsubscribeCompliant(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 accent-teal-600 focus:ring-teal-500"
                    />
                    <span className="text-xs font-semibold text-slate-800">
                      Rendre les emails conformes en ajoutant un lien de désinscription
                    </span>
                  </label>
                  <a
                    href="https://syncrolum.com/docs/email-compliance"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-teal-600 hover:underline inline-flex items-center gap-0.5"
                  >
                    (i) Comment ça marche ?
                  </a>
                </div>

                {/* Champ aperçu lecture seule + Bouton Personnaliser */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={unsubscribeContent}
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-600 cursor-not-allowed select-all"
                    />
                    <button
                      type="button"
                      onClick={openUnsubscribeModal}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-100 transition-colors"
                    >
                      Personnaliser
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Ce texte sera automatiquement inséré en bas de chaque email sortant.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Carte Préférences de déduplication des contacts */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="pb-4 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-900">
                Préférences de déduplication des contacts
              </h2>
              <p className="text-xs text-slate-500">
                Définissez la logique de détection et de fusion des contacts existants
              </p>
            </div>

            <div className="space-y-4 pt-4">
              {/* Interrupteur Autoriser les doublons */}
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div>
                  <span className="text-xs font-semibold text-slate-800 block">
                    Autoriser les contacts en double
                  </span>
                  <span className="text-[11px] text-slate-500 block">
                    Si désactivé, Syncrolum fusionnera ou bloquera la création de doublons selon les
                    critères ci-dessous.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAllowDuplicateContact(!allowDuplicateContact)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    allowDuplicateContact ? 'bg-teal-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      allowDuplicateContact ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {!allowDuplicateContact && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Rechercher les contacts existants selon *
                    </label>
                    <select
                      value={primaryField}
                      onChange={(e) => setPrimaryField(e.target.value as 'EMAIL' | 'PHONE')}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                    >
                      <option value="EMAIL">Adresse Email</option>
                      <option value="PHONE">Numéro de Téléphone</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Seconde préférence (Optionnel)
                    </label>
                    <select
                      value={secondaryField}
                      onChange={(e) =>
                        setSecondaryField(e.target.value as 'NONE' | 'EMAIL' | 'PHONE')
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                    >
                      <option value="NONE">Aucune seconde préférence</option>
                      <option value="PHONE" disabled={primaryField === 'PHONE'}>
                        Numéro de Téléphone
                      </option>
                      <option value="EMAIL" disabled={primaryField === 'EMAIL'}>
                        Adresse Email
                      </option>
                    </select>
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-3">
                <button
                  type="button"
                  onClick={saveDedupSettings}
                  disabled={savingSection === 'dedup'}
                  className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-700 transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  {savingSection === 'dedup' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Mettre à jour les préférences de déduplication
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODALE : Personnaliser le contenu de désinscription                       */}
      {/* ========================================================================= */}
      {isUnsubscribeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900">
              Personnaliser le contenu de désinscription
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Configurez la mention légale et le lien de désabonnement qui seront automatiquement
              ajoutés à vos emails.
            </p>

            {modalError && (
              <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
                {modalError}
              </div>
            )}

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Contenu *</label>
                <textarea
                  rows={4}
                  value={modalUnsubscribeContent}
                  onChange={(e) => setModalUnsubscribeContent(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-3 text-xs text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 font-mono"
                  placeholder="Si vous ne souhaitez plus recevoir ces emails, vous pouvez vous /*unsubscribe*/, {{businessName}}"
                />
              </div>

              {/* Mention d'aide + En savoir plus */}
              <div className="flex items-center justify-between text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                <span>
                  L’email initial envoyé à un contact doit inclure la balise{' '}
                  <code className="bg-slate-200 text-teal-800 font-mono px-1 py-0.5 rounded text-[11px]">
                    /*unsubscribe*/
                  </code>
                </span>
                <a
                  href="https://syncrolum.com/docs/email-compliance"
                  target="_blank"
                  rel="noreferrer"
                  className="text-teal-600 font-medium hover:underline inline-flex items-center gap-0.5 shrink-0 ml-2"
                >
                  En savoir plus ↗
                </a>
              </div>

              {/* Case Apply to all sub-accounts (visible si isAgencyAdmin) */}
              {isAgencyAdmin && (
                <label className="flex items-start gap-2.5 cursor-pointer rounded-lg border border-teal-200 bg-teal-50/50 p-3">
                  <input
                    type="checkbox"
                    checked={modalApplyToAll}
                    onChange={(e) => setModalApplyToAll(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-teal-600 focus:ring-teal-500"
                  />
                  <div>
                    <span className="text-xs font-semibold text-teal-900 block">
                      Appliquer ce changement à tous les sous-comptes
                    </span>
                    <span className="text-[11px] text-teal-700 block">
                      Propagera ce modèle de désinscription à l’ensemble des sous-comptes rattachés
                      à votre agence.
                    </span>
                  </div>
                </label>
              )}
            </div>

            {/* Actions modale */}
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsUnsubscribeModalOpen(false)}
                disabled={savingUnsubscribe}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={saveUnsubscribeModal}
                disabled={savingUnsubscribe}
                className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-700 transition-colors flex items-center gap-1.5 disabled:opacity-50"
              >
                {savingUnsubscribe ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
