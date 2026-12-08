/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState } from 'react';
import {
  Building2,
  Globe,
  Sliders,
  CheckCircle2,
  Copy,
  Check,
  ShieldCheck,
  Clock,
  Sparkles,
  Layers,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { BrandButton } from '@/components/brand/BrandButton';
import { SECTOR_LABELS } from '@/config/sectorPresets';
import { SubAccountSector } from '@/types/workspace';

interface SubAccountGeneralSettingsClientProps {
  initialData?: {
    locationId?: string;
    workspaceName?: string;
    sector?: SubAccountSector;
    timezone?: string;
    defaultLanguage?: string;
    currency?: string;
    enableSocial?: boolean;
    enableEmail?: boolean;
    enableAutomations?: boolean;
    enableCourses?: boolean;
    enableHealthcare?: boolean;
    enableMlm?: boolean;
  };
}

const TIMEZONES = [
  { value: 'GMT+0', label: 'GMT+0 (Abidjan, Accra, Dakar, Londres)' },
  { value: 'Europe/Paris', label: 'GMT+1 (Paris, Bruxelles, Genève)' },
  { value: 'America/New_York', label: 'GMT-5 (New York, Montréal, Miami)' },
  { value: 'Asia/Dubai', label: 'GMT+4 (Dubaï, Abu Dhabi)' },
];

const LANGUAGES = [
  { value: 'fr', label: 'Français (fr) — Standard' },
  { value: 'en', label: 'English (en) — International' },
];

const CURRENCIES = [
  { value: 'XOF', label: 'Franc CFA (XOF / FCFA)' },
  { value: 'EUR', label: 'Euro (€ / EUR)' },
  { value: 'USD', label: 'Dollar US ($ / USD)' },
];

export function SubAccountGeneralSettingsClient({
  initialData = {},
}: SubAccountGeneralSettingsClientProps) {
  const [activeTab, setActiveTab] = useState<'general' | 'localization' | 'modules'>('general');

  // Form states
  const [locationId] = useState(initialData.locationId || 'LOC_SNK_9042_PROD');
  const [workspaceName, setWorkspaceName] = useState(
    initialData.workspaceName || 'Agence Conseil & Croissance',
  );
  const [sector, setSector] = useState<SubAccountSector>(initialData.sector || 'standard');
  const [timezone, setTimezone] = useState(initialData.timezone || 'GMT+0');
  const [defaultLanguage, setDefaultLanguage] = useState(initialData.defaultLanguage || 'fr');
  const [currency, setCurrency] = useState(initialData.currency || 'XOF');

  // Modular activations
  const [enableSocial, setEnableSocial] = useState(initialData.enableSocial ?? true);
  const [enableEmail, setEnableEmail] = useState(initialData.enableEmail ?? true);
  const [enableAutomations, setEnableAutomations] = useState(initialData.enableAutomations ?? true);
  const [enableCourses, setEnableCourses] = useState(initialData.enableCourses ?? true);
  const [enableHealthcare, setEnableHealthcare] = useState(initialData.enableHealthcare ?? false);
  const [enableMlm, setEnableMlm] = useState(initialData.enableMlm ?? false);

  const [copiedLocation, setCopiedLocation] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const handleCopyLocationId = () => {
    navigator.clipboard.writeText(locationId);
    setCopiedLocation(true);
    setTimeout(() => setCopiedLocation(false), 2000);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(
      'Paramètres du sous-compte enregistrés avec succès. Les modules optionnels et la localisation sont synchronisés.',
    );
    setTimeout(() => setNotice(null), 5000);
  };

  const handleReset = () => {
    setWorkspaceName(initialData.workspaceName || 'Agence Conseil & Croissance');
    setSector(initialData.sector || 'standard');
    setTimezone(initialData.timezone || 'GMT+0');
    setDefaultLanguage(initialData.defaultLanguage || 'fr');
    setCurrency(initialData.currency || 'XOF');
    setEnableSocial(true);
    setEnableEmail(true);
    setEnableAutomations(true);
    setEnableCourses(true);
    setEnableHealthcare(false);
    setEnableMlm(false);
    setNotice('Paramètres réinitialisés aux valeurs standards du sous-compte.');
    setTimeout(() => setNotice(null), 4000);
  };

  return (
    <div className="space-y-6 text-[#0E1512]">
      {/* En-tête de section */}
      <div className="bg-white border border-[#E3DDD2] rounded-[16px] p-6 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#0B5D35] bg-[#1FD67A]/15 px-2 py-0.5 rounded-full">
              Paramètres Sous-Compte
            </span>
            <span className="text-xs text-[#6E7A74]">ID: {locationId}</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[#0E1512]">
            Configuration Générale & Modules
          </h1>
          <p className="text-xs text-[#4A5550]">
            Gérez l&apos;identité opérationnelle, les fuseaux, la langue par défaut et
            l&apos;activation des modules optionnels.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <BrandButton
            variant="secondary"
            size="sm"
            onClick={handleCopyLocationId}
            className="flex items-center gap-1.5"
          >
            {copiedLocation ? (
              <Check className="w-3.5 h-3.5 text-[#0B5D35]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copiedLocation ? 'Copié !' : 'Copier Location ID'}</span>
          </BrandButton>
          <BrandButton variant="primary" size="sm" onClick={handleSave}>
            Enregistrer
          </BrandButton>
        </div>
      </div>

      {notice && (
        <div className="px-4 py-3 rounded-[12px] bg-[#1FD67A]/15 border border-[#1FD67A]/40 text-xs text-[#0E1512] flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#0B5D35]" />
            <span className="font-medium">{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs font-semibold text-[#0B5D35] hover:underline"
          >
            Fermer
          </button>
        </div>
      )}

      {/* Onglets de configuration */}
      <div className="flex border-b border-[#E3DDD2] gap-2 overflow-x-auto pb-1">
        {[
          { id: 'general', label: '1. Identité & Secteur', icon: Building2 },
          { id: 'localization', label: '2. Fuseaux & Langue', icon: Globe },
          { id: 'modules', label: '3. Activation des Modules', icon: Sliders },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-t-[12px] text-xs font-semibold border-b-2 transition-all ${
                isActive
                  ? 'border-[#0E1512] bg-white text-[#0E1512]'
                  : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:bg-[#FAF8F4]'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#0B5D35]' : 'text-[#6E7A74]'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Onglet 1 : Identité & Métier */}
        {activeTab === 'general' && (
          <div className="bg-white border border-[#E3DDD2] rounded-[16px] p-6 space-y-6 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0E1512]">
                  Nom commercial de l&apos;espace / sous-compte
                </label>
                <input
                  type="text"
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  placeholder="Ex: Agence Conseil & Croissance"
                  className="w-full h-10 px-3 rounded-[10px] border border-[#E3DDD2] bg-[#FAF8F4] text-xs text-[#0E1512] focus:bg-white focus:outline-none focus:border-[#1FD67A]"
                  required
                />
                <p className="text-[11px] text-[#6E7A74]">
                  Affiché dans les communications clients, factures et tableaux de bord.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0E1512]">
                  Niche / Métier du sous-compte
                </label>
                <select
                  value={sector}
                  onChange={(e) => setSector(e.target.value as SubAccountSector)}
                  className="w-full h-10 px-3 rounded-[10px] border border-[#E3DDD2] bg-[#FAF8F4] text-xs text-[#0E1512] focus:bg-white focus:outline-none focus:border-[#1FD67A]"
                >
                  {Object.entries(SECTOR_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-[#6E7A74]">
                  Adapte le vocabulaire CRM et les pipelines sans forcer de fonctionnalités tierces.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-[12px] bg-[#FAF8F4] border border-[#E3DDD2] flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-[#0E1512]">
                  Identifiant technique unique (Location ID)
                </div>
                <div className="font-mono text-xs text-[#4A5550]">{locationId}</div>
              </div>
              <BrandButton
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleCopyLocationId}
              >
                {copiedLocation ? 'Copié' : 'Copier'}
              </BrandButton>
            </div>
          </div>
        )}

        {/* Onglet 2 : Fuseaux, Langue & Devise */}
        {activeTab === 'localization' && (
          <div className="bg-white border border-[#E3DDD2] rounded-[16px] p-6 space-y-6 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0E1512] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#0B5D35]" />
                  <span>Fuseau horaire principal</span>
                </label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full h-10 px-3 rounded-[10px] border border-[#E3DDD2] bg-[#FAF8F4] text-xs text-[#0E1512] focus:bg-white focus:outline-none focus:border-[#1FD67A]"
                >
                  {TIMEZONES.map((tz) => (
                    <option key={tz.value} value={tz.value}>
                      {tz.label}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-[#6E7A74]">
                  Utilisé pour les rappels de rendez-vous et séquences email/SMS.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0E1512] flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-[#0B5D35]" />
                  <span>Langue par défaut de l&apos;espace</span>
                </label>
                <select
                  value={defaultLanguage}
                  onChange={(e) => setDefaultLanguage(e.target.value)}
                  className="w-full h-10 px-3 rounded-[10px] border border-[#E3DDD2] bg-[#FAF8F4] text-xs text-[#0E1512] focus:bg-white focus:outline-none focus:border-[#1FD67A]"
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang.value} value={lang.value}>
                      {lang.label}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-[#6E7A74]">
                  Définit la langue par défaut pour les collaborateurs et clients.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0E1512]">
                  Devise opérationnelle
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full h-10 px-3 rounded-[10px] border border-[#E3DDD2] bg-[#FAF8F4] text-xs text-[#0E1512] focus:bg-white focus:outline-none focus:border-[#1FD67A]"
                >
                  {CURRENCIES.map((cur) => (
                    <option key={cur.value} value={cur.value}>
                      {cur.label}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-[#6E7A74]">
                  Devise de référence pour les paiements, opportunités et devis.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Onglet 3 : Modules optionnels */}
        {activeTab === 'modules' && (
          <div className="space-y-4">
            <div className="bg-white border border-[#E3DDD2] rounded-[16px] p-6 space-y-4 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
              <div>
                <h3 className="text-sm font-bold text-[#0E1512]">
                  Modules Métier Standard (Multi-Métiers)
                </h3>
                <p className="text-xs text-[#6E7A74]">
                  Activez ou masquez les fonctionnalités selon les besoins de cet espace.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Social Planner */}
                <div className="p-4 rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-[#0E1512]">
                      Planificateur Social (Social Planner)
                    </div>
                    <div className="text-[11px] text-[#6E7A74]">
                      Programmation Facebook, Instagram, LinkedIn, TikTok.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={enableSocial}
                    onChange={(e) => setEnableSocial(e.target.checked)}
                    className="w-4 h-4 rounded border-[#E3DDD2] text-[#1FD67A] focus:ring-[#1FD67A]"
                  />
                </div>

                {/* Email Campaigns */}
                <div className="p-4 rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-[#0E1512]">
                      Campagnes Email & Templates
                    </div>
                    <div className="text-[11px] text-[#6E7A74]">
                      Éditeur drag-and-drop, automatisations d&apos;envoi et analytics.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={enableEmail}
                    onChange={(e) => setEnableEmail(e.target.checked)}
                    className="w-4 h-4 rounded border-[#E3DDD2] text-[#1FD67A] focus:ring-[#1FD67A]"
                  />
                </div>

                {/* Automations */}
                <div className="p-4 rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-[#0E1512]">
                      Automatisations & Déclencheurs
                    </div>
                    <div className="text-[11px] text-[#6E7A74]">
                      Workflows visuels, webhooks entrants/sortants et règles métier.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={enableAutomations}
                    onChange={(e) => setEnableAutomations(e.target.checked)}
                    className="w-4 h-4 rounded border-[#E3DDD2] text-[#1FD67A] focus:ring-[#1FD67A]"
                  />
                </div>

                {/* Courses */}
                <div className="p-4 rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-[#0E1512]">
                      Formations & Espace Membres
                    </div>
                    <div className="text-[11px] text-[#6E7A74]">
                      Cours en ligne, quiz, certifications et portails apprenants.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={enableCourses}
                    onChange={(e) => setEnableCourses(e.target.checked)}
                    className="w-4 h-4 rounded border-[#E3DDD2] text-[#1FD67A] focus:ring-[#1FD67A]"
                  />
                </div>
              </div>
            </div>

            {/* Modules Spécialisés avec Isolation Stricte */}
            <div className="bg-white border border-[#E3DDD2] rounded-[16px] p-6 space-y-4 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
              <div>
                <h3 className="text-sm font-bold text-[#0E1512] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#0B5D35]" />
                  <span>Modules Spécialisés & Isolation Sectorielle</span>
                </h3>
                <p className="text-xs text-[#6E7A74]">
                  Ces modules restent masqués par défaut afin de garantir la neutralité
                  multi-métiers.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Healthcare module */}
                <div
                  className={`p-4 rounded-[12px] border transition-colors ${
                    enableHealthcare
                      ? 'border-[#0B5D35] bg-[#1FD67A]/10'
                      : 'border-[#E3DDD2] bg-[#FAF8F4]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-[#0E1512]">
                        Module Médical & Téléconsultations
                      </div>
                      <div className="text-[11px] text-[#6E7A74]">
                        Dossiers patients, téléconsultations sécurisées et prescriptions.
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={enableHealthcare}
                      onChange={(e) => setEnableHealthcare(e.target.checked)}
                      className="w-4 h-4 rounded border-[#E3DDD2] text-[#1FD67A] focus:ring-[#1FD67A]"
                    />
                  </div>
                  {enableHealthcare && (
                    <div className="mt-2 text-[10px] font-semibold text-[#0B5D35]">
                      ✓ Actif pour le secteur médical
                    </div>
                  )}
                </div>

                {/* MLM module */}
                <div
                  className={`p-4 rounded-[12px] border transition-colors ${
                    enableMlm ? 'border-[#0B5D35] bg-[#1FD67A]/10' : 'border-[#E3DDD2] bg-[#FAF8F4]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-[#0E1512]">
                        Marketing de Réseau (MLM) & Filiation
                      </div>
                      <div className="text-[11px] text-[#6E7A74]">
                        Généalogie, arbres de parrainage et calcul des commissions d&apos;équipe.
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={enableMlm}
                      onChange={(e) => setEnableMlm(e.target.checked)}
                      className="w-4 h-4 rounded border-[#E3DDD2] text-[#1FD67A] focus:ring-[#1FD67A]"
                    />
                  </div>
                  {enableMlm && (
                    <div className="mt-2 text-[10px] font-semibold text-[#0B5D35]">
                      ✓ Arbre de parrainage et commissions activés
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Barre d'action basse */}
        <div className="flex items-center justify-between pt-2">
          <BrandButton type="button" variant="ghost" size="md" onClick={handleReset}>
            Réinitialiser
          </BrandButton>

          <div className="flex items-center gap-3">
            <BrandButton type="submit" variant="primary" size="md">
              Enregistrer les modifications
            </BrandButton>
          </div>
        </div>
      </form>
    </div>
  );
}
