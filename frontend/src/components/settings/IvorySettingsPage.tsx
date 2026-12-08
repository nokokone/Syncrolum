'use client';

import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { BrandButton } from '@/components/brand/BrandButton';
import { SettingsPageSkeleton } from '@/components/ui/IvorySkeletons';
import { SECTOR_LABELS } from '@/config/sectorPresets';
import { SubAccountSector } from '@/types/workspace';

export function IvorySettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [workspaceName, setWorkspaceName] = useState('Organisation Principale');
  const [sector, setSector] = useState<SubAccountSector>('standard');
  const [timezone, setTimezone] = useState('GMT+0');
  const [mlmEnabled, setMlmEnabled] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 300);
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return <SettingsPageSkeleton />;
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      setSavedNotice(
        `Paramètres enregistrés pour « ${workspaceName} » (${SECTOR_LABELS[sector]} • ${timezone}).`,
      );
    }, 250);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E3DDD2] rounded-[16px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#0E1512]">
            Paramètres de l&apos;espace
          </h1>
          <p className="text-xs text-[#4A5550]">
            Configuration générale, secteur d&apos;activité, fuseau horaire et options du
            sous-compte.
          </p>
        </div>
        <span className="px-3 py-1 rounded-full text-[11px] font-mono font-semibold bg-[#1FD67A]/15 text-[#0B5D35] self-start sm:self-auto">
          {timezone}
        </span>
      </div>

      {savedNotice && (
        <div className="px-4 py-3 rounded-[12px] bg-[#1FD67A]/15 border border-[#1FD67A]/40 text-xs text-[#0E1512] flex items-center justify-between">
          <span className="inline-flex items-center gap-2 font-medium">
            <Check className="w-4 h-4 text-[#0B5D35]" />
            <span>{savedNotice}</span>
          </span>
          <button
            type="button"
            onClick={() => setSavedNotice(null)}
            className="font-semibold text-[#0B5D35]"
          >
            Fermer
          </button>
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="bg-white border border-[#E3DDD2] rounded-[16px] p-6 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] space-y-5 text-xs"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="settings-name" className="block font-semibold text-[#0E1512]">
              Nom de l&apos;espace / sous-compte
            </label>
            <input
              id="settings-name"
              type="text"
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
              className="w-full h-10 px-3 rounded-[10px] bg-[#FAF8F4] border border-[#E3DDD2] text-[#0E1512]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="settings-sector" className="block font-semibold text-[#0E1512]">
              Secteur d&apos;activité
            </label>
            <select
              id="settings-sector"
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
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="settings-tz" className="block font-semibold text-[#0E1512]">
              Fuseau horaire
            </label>
            <select
              id="settings-tz"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full h-10 px-3 rounded-[10px] bg-[#FAF8F4] border border-[#E3DDD2] text-[#0E1512]"
            >
              <option value="GMT+0">GMT+0 (Abidjan / Dakar)</option>
              <option value="GMT+1">GMT+1 (Douala / Paris / Lagos)</option>
              <option value="GMT+2">GMT+2 (Johannesburg / Kigali)</option>
            </select>
          </div>

          <label className="flex items-center justify-between p-3 rounded-[12px] bg-[#FAF8F4] border border-[#E3DDD2] cursor-pointer self-end h-10">
            <span className="font-semibold text-[#0E1512]">
              Activer le module Marketing de Réseau
            </span>
            <input
              type="checkbox"
              checked={mlmEnabled}
              onChange={(e) => setMlmEnabled(e.target.checked)}
              className="accent-[#0E1512] w-4 h-4"
            />
          </label>
        </div>

        <div className="pt-3 border-t border-[#E3DDD2] flex justify-end">
          <BrandButton variant="primary" size="md" type="submit" disabled={saving}>
            {saving ? 'Enregistrement...' : 'Enregistrer les paramètres'}
          </BrandButton>
        </div>
      </form>
    </div>
  );
}
