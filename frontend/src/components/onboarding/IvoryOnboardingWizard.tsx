'use client';

import React, { useState } from 'react';
import { Check, ArrowRight, ArrowLeft, Building2, Sliders, Layers } from 'lucide-react';
import { BUTTON_CLASSES } from '@/config/syncrolumDesignSystem';
import { SECTOR_LABELS } from '@/config/sectorPresets';
import { SubAccountSector } from '@/types/workspace';

export interface OnboardingConfigPayload {
  workspaceName: string;
  sector: SubAccountSector;
  timezone: string;
  defaultLanguage: string;
  enableSocial: boolean;
  enableEmail: boolean;
  enableAutomations: boolean;
  mlmEnabled: boolean;
}

interface IvoryOnboardingWizardProps {
  onComplete?: (payload: OnboardingConfigPayload) => void;
}

export function IvoryOnboardingWizard({ onComplete }: IvoryOnboardingWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [workspaceName, setWorkspaceName] = useState('Nouvel Espace Opérationnel');
  const [sector, setSector] = useState<SubAccountSector>('standard');
  const [timezone, setTimezone] = useState('GMT+0');
  const [defaultLanguage, setDefaultLanguage] = useState('FR');
  const [enableSocial, setEnableSocial] = useState(true);
  const [enableEmail, setEnableEmail] = useState(true);
  const [enableAutomations, setEnableAutomations] = useState(true);
  const [mlmEnabled, setMlmEnabled] = useState(false);
  const [completedBanner, setCompletedBanner] = useState<string | null>(null);

  const handleFinish = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: OnboardingConfigPayload = {
      workspaceName: workspaceName.trim() || 'Espace Standard',
      sector,
      timezone,
      defaultLanguage,
      enableSocial,
      enableEmail,
      enableAutomations,
      mlmEnabled,
    };
    setCompletedBanner(
      `Configuration enregistrée pour « ${payload.workspaceName} » (${SECTOR_LABELS[payload.sector]} • ${payload.timezone}).`,
    );
    onComplete?.(payload);
  };

  return (
    <div className="space-y-6">
      {/* Barre de progression des 3 étapes */}
      <div className="bg-white border border-[#E3DDD2] rounded-[16px] p-4 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#0B5D35]">
            Mise en route • Étape {step} sur 3
          </span>
          <h1 className="text-lg font-bold tracking-tight text-[#0E1512]">
            Configuration de l&apos;espace de travail
          </h1>
        </div>

        <div className="flex items-center gap-2 text-xs">
          {[
            { num: 1 as const, label: 'Identité & Métier', icon: Building2 },
            { num: 2 as const, label: 'Modules & Canaux', icon: Layers },
            { num: 3 as const, label: 'Réglages & Validation', icon: Sliders },
          ].map((item) => {
            const Icon = item.icon;
            const isCurrent = step === item.num;
            const isDone = step > item.num;
            return (
              <button
                key={item.num}
                type="button"
                onClick={() => setStep(item.num)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border font-medium transition-colors ${
                  isCurrent
                    ? 'bg-[#0E1512] text-[#1FD67A] border-[#0E1512] font-semibold'
                    : isDone
                      ? 'bg-[#1FD67A]/15 text-[#0B5D35] border-[#1FD67A]/40'
                      : 'bg-[#FAF8F4] text-[#4A5550] border-[#E3DDD2]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{item.label}</span>
                <span className="md:hidden">{item.num}</span>
              </button>
            );
          })}
        </div>
      </div>

      {completedBanner && (
        <div className="px-4 py-3 rounded-[12px] bg-[#1FD67A]/15 border border-[#1FD67A]/40 text-xs text-[#0E1512] flex items-center justify-between">
          <span className="inline-flex items-center gap-2 font-medium">
            <Check className="w-4 h-4 text-[#0B5D35]" />
            <span>{completedBanner}</span>
          </span>
          <button
            type="button"
            onClick={() => setCompletedBanner(null)}
            className="font-semibold text-[#0B5D35]"
          >
            Fermer
          </button>
        </div>
      )}

      <form onSubmit={handleFinish} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Colonne principale : Formulaire de l'étape active */}
        <div className="lg:col-span-8 bg-white border border-[#E3DDD2] rounded-[16px] p-6 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] space-y-5 text-xs">
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-[#0E1512]">
                  1. Identité de l&apos;espace et domaine d&apos;activité
                </h2>
                <p className="text-[#4A5550] mt-0.5">
                  Choisissez le métier du sous-compte. Aucun module médical ou réseau n&apos;est
                  activé par défaut.
                </p>
              </div>

              <div className="space-y-1">
                <label htmlFor="onb-name" className="block font-semibold text-[#0E1512]">
                  Nom du compte ou sous-compte *
                </label>
                <input
                  id="onb-name"
                  type="text"
                  required
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  className="w-full h-10 px-3 rounded-[10px] bg-[#FAF8F4] border border-[#E3DDD2] text-[#0E1512] focus:bg-white focus:outline-none focus:border-[#0E1512]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label htmlFor="onb-sector" className="block font-semibold text-[#0E1512]">
                    Métier / Secteur
                  </label>
                  <select
                    id="onb-sector"
                    value={sector}
                    onChange={(e) => setSector(e.target.value as SubAccountSector)}
                    className="w-full h-10 px-3 rounded-[10px] bg-[#FAF8F4] border border-[#E3DDD2] text-[#0E1512]"
                  >
                    {Object.entries(SECTOR_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="onb-tz" className="block font-semibold text-[#0E1512]">
                    Fuseau horaire
                  </label>
                  <select
                    id="onb-tz"
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="w-full h-10 px-3 rounded-[10px] bg-[#FAF8F4] border border-[#E3DDD2] text-[#0E1512]"
                  >
                    <option value="GMT+0">GMT+0 (Abidjan / Dakar)</option>
                    <option value="GMT+1">GMT+1 (Douala / Paris / Lagos)</option>
                    <option value="GMT+2">GMT+2 (Johannesburg / Kigali)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-[#0E1512]">
                  2. Modules standards et options dédiées
                </h2>
                <p className="text-[#4A5550] mt-0.5">
                  Activez les outils opérationnels utiles à cet espace.
                </p>
              </div>

              <div className="space-y-2.5">
                {[
                  {
                    label: 'Planificateur Social & Veille',
                    desc: 'Calendrier multi-réseaux, suivi de sujets et alertes.',
                    checked: enableSocial,
                    onChange: setEnableSocial,
                  },
                  {
                    label: 'Campagnes Email & Studio',
                    desc: 'Envoi de campagnes, modèles structurés et suivi de délivrabilité.',
                    checked: enableEmail,
                    onChange: setEnableEmail,
                  },
                  {
                    label: 'Automatisations & Séquences',
                    desc: 'Parcours automatisés, relances et télémétrie d’exécution.',
                    checked: enableAutomations,
                    onChange: setEnableAutomations,
                  },
                ].map((mod) => (
                  <label
                    key={mod.label}
                    className="p-3.5 rounded-[12px] bg-[#FAF8F4] border border-[#E3DDD2] flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div>
                      <span className="font-semibold text-[#0E1512] block">{mod.label}</span>
                      <span className="text-[11px] text-[#4A5550]">{mod.desc}</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={mod.checked}
                      onChange={(e) => mod.onChange(e.target.checked)}
                      className="accent-[#0E1512] w-4 h-4"
                    />
                  </label>
                ))}

                <label className="p-3.5 rounded-[12px] bg-white border border-[#E3DDD2] flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <span className="font-semibold text-[#0E1512] block">
                      Option Marketing de Réseau (MLM)
                    </span>
                    <span className="text-[11px] text-[#6E7A74]">
                      À activer uniquement si l&apos;organisation utilise un modèle réseau.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={mlmEnabled}
                    onChange={(e) => setMlmEnabled(e.target.checked)}
                    className="accent-[#0E1512] w-4 h-4"
                  />
                </label>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-[#0E1512]">
                  3. Préférences linguistiques et validation finale
                </h2>
                <p className="text-[#4A5550] mt-0.5">
                  Vérifiez la langue principale avant d&apos;ouvrir l&apos;espace de travail.
                </p>
              </div>

              <div className="space-y-1">
                <label htmlFor="onb-lang" className="block font-semibold text-[#0E1512]">
                  Langue principale de l&apos;interface
                </label>
                <select
                  id="onb-lang"
                  value={defaultLanguage}
                  onChange={(e) => setDefaultLanguage(e.target.value)}
                  className="w-full sm:w-60 h-10 px-3 rounded-[10px] bg-[#FAF8F4] border border-[#E3DDD2] text-[#0E1512]"
                >
                  <option value="FR">Français (FR)</option>
                  <option value="EN">English (EN)</option>
                  <option value="ES">Español (ES)</option>
                  <option value="DE">Deutsch (DE)</option>
                  <option value="AR">العربية (AR)</option>
                </select>
              </div>
            </div>
          )}

          {/* Boutons de navigation d'étape */}
          <div className="pt-4 border-t border-[#E3DDD2] flex items-center justify-between gap-3">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className={`${BUTTON_CLASSES.secondary} h-9 px-4 text-xs`}
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Précédent</span>
              </button>
            ) : (
              <span className="text-[11px] text-[#6E7A74]">Étape 1 / 3</span>
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
                className={`${BUTTON_CLASSES.primary} h-9 px-4 text-xs`}
              >
                <span>Continuer</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button type="submit" className={`${BUTTON_CLASSES.primary} h-9 px-4 text-xs`}>
                <Check className="w-4 h-4" />
                <span>Valider l&apos;espace</span>
              </button>
            )}
          </div>
        </div>

        {/* Colonne droite : Résumé sombre verdâtre */}
        <aside className="lg:col-span-4 rounded-[16px] bg-[#0E1512] text-[#F4F1EA] border border-[#1F2B26] p-6 space-y-4 text-xs shadow-[0_18px_40px_-16px_rgba(14,21,18,0.28)]">
          <span className="text-[11px] font-mono font-semibold text-[#1FD67A]">
            APERÇU DE CONFIGURATION
          </span>
          <h3 className="text-base font-bold text-white">{workspaceName || 'Espace Standard'}</h3>

          <div className="space-y-2 border-t border-[#1F2B26] pt-3">
            <div className="flex justify-between">
              <span className="text-[#9AA6A0]">Métier :</span>
              <span className="font-semibold text-white">{SECTOR_LABELS[sector]}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#9AA6A0]">Fuseau :</span>
              <span className="font-mono text-white">{timezone}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#9AA6A0]">Langue :</span>
              <span className="font-mono text-[#1FD67A]">{defaultLanguage}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#9AA6A0]">Module Réseau :</span>
              <span className="font-semibold text-white">
                {mlmEnabled ? 'Activé' : 'Désactivé'}
              </span>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}
