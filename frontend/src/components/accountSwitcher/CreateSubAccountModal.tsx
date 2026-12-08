'use client';

import React, { useState } from 'react';
import { SECTOR_LABELS } from '@/config/sectorPresets';
import { CreateSubAccountInput } from '@/types/accountSwitcher';
import { SubAccountSector } from '@/types/workspace';
import { BUTTON_CLASSES } from '@/config/syncrolumDesignSystem';

interface CreateSubAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (input: CreateSubAccountInput) => void;
}

export function CreateSubAccountModal({ isOpen, onClose, onCreate }: CreateSubAccountModalProps) {
  const [name, setName] = useState('');
  const [sector, setSector] = useState<SubAccountSector>('standard');
  const [timezone, setTimezone] = useState('GMT+0');
  const [mlmEnabled, setMlmEnabled] = useState(false);
  const [setAsFavorite, setSetAsFavorite] = useState(true);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreate({
      name: name.trim(),
      sector,
      timezone,
      mlmEnabled,
      setAsFavorite,
    });
    setName('');
    setSector('standard');
    setMlmEnabled(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0E1512]/60 backdrop-blur-[2px] flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg bg-white rounded-2xl border border-[#E3DDD2] shadow-2xl p-6 space-y-4 text-xs"
      >
        <div className="flex items-start justify-between gap-2 border-b border-[#E3DDD2]/60 pb-3">
          <div>
            <h2 className="text-base font-bold text-[#0E1512]">Créer un sous-compte</h2>
            <p className="text-xs text-[#6E7A74] mt-0.5">
              Démarre avec un espace standard propre selon le métier choisi.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#6E7A74] hover:text-[#0E1512] text-sm font-bold"
          >
            ✕
          </button>
        </div>

        <div className="space-y-1">
          <label className="block font-semibold text-[#0E1512]">
            Nom du sous-compte / entreprise *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex : Ferme Avicole Cocody, Quincaillerie du Nord, Studio Harmonie..."
            className="w-full h-9 px-3 rounded-[10px] bg-[#FAF8F4] border border-[#E3DDD2] text-[#0E1512] placeholder:text-[#6E7A74] focus:bg-white focus:outline-none focus:border-[#1FD67A]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="block font-semibold text-[#0E1512]">Métier / Domaine</label>
            <select
              value={sector}
              onChange={(e) => setSector(e.target.value as SubAccountSector)}
              className="w-full h-9 px-2.5 rounded-[10px] border border-[#E3DDD2] bg-[#FAF8F4] text-[#0E1512] focus:bg-white focus:outline-none focus:border-[#1FD67A]"
            >
              {Object.entries(SECTOR_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="block font-semibold text-[#0E1512]">Fuseau horaire</label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full h-9 px-2.5 rounded-[10px] border border-[#E3DDD2] bg-[#FAF8F4] text-[#0E1512] focus:bg-white focus:outline-none focus:border-[#1FD67A]"
            >
              <option value="GMT+0">GMT+0 (Abidjan / Dakar)</option>
              <option value="GMT+1">GMT+1 (Douala / Paris / Lagos)</option>
              <option value="GMT+2">GMT+2 (Johannesburg / Kigali)</option>
            </select>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E3DDD2] space-y-2.5">
          <label className="flex items-center justify-between cursor-pointer">
            <div>
              <span className="font-semibold text-[#0E1512] block">
                Activer le module Marketing de Réseau (MLM)
              </span>
              <span className="text-[11px] text-[#6E7A74]">
                Désactivé par défaut pour les activités classiques.
              </span>
            </div>
            <input
              type="checkbox"
              checked={mlmEnabled}
              onChange={(e) => setMlmEnabled(e.target.checked)}
              className="accent-[#1FD67A] w-4 h-4"
            />
          </label>

          <label className="flex items-center justify-between cursor-pointer pt-2 border-t border-[#E3DDD2]/60">
            <span className="font-medium text-[#0E1512]">
              Épingler dans mes favoris pour bascule rapide
            </span>
            <input
              type="checkbox"
              checked={setAsFavorite}
              onChange={(e) => setSetAsFavorite(e.target.checked)}
              className="accent-[#1FD67A] w-4 h-4"
            />
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className={`${BUTTON_CLASSES.secondary} h-9 px-4 text-xs`}
          >
            Annuler
          </button>
          <button type="submit" className={`${BUTTON_CLASSES.primary} h-9 px-4 text-xs`}>
            Créer et ouvrir le sous-compte
          </button>
        </div>
      </form>
    </div>
  );
}
