/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState } from 'react';
import { SocialPlannerHub } from '@/components/social/SocialPlannerHub';
import { SequenceTelemetryHub } from '@/components/sequences/SequenceTelemetryHub';
import { BUTTON_CLASSES } from '@/config/syncrolumDesignSystem';

export default function SocialAndSequencesPage() {
  const [activeModule, setActiveModule] = useState<'social' | 'sequences'>('social');
  const [toast, setToast] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512]">
      {/* Bandeau contexte sous-compte */}
      <div className="bg-[#0E1512] text-[#9AA6A0] px-6 py-2.5 text-xs flex items-center justify-between border-b border-[#1F2B26]">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#1FD67A]">
            <span className="w-2 h-2 rounded-full bg-[#1FD67A]" />
            Sous-compte actif : Clinique Médicale Abidjan Nord (SUB-8821)
          </span>
          <span className="text-[#1F2B26]">|</span>
          <span>Fuseau : GMT+0 (Abidjan)</span>
        </div>
        <span className="font-mono text-[11px] text-[#1FD67A]">
          Nœud Abidjan-01 • Syncrolum OS V2
        </span>
      </div>

      <div className="max-w-[1600px] mx-auto p-6 space-y-6">
        {toast && (
          <div className="p-3.5 rounded-[12px] bg-[#1FD67A]/15 border border-[#1FD67A]/40 text-xs text-[#0E1512] flex items-center justify-between gap-3 shadow-2xs">
            <span>
              <strong className="text-[#0B5D35]">✓ Synchronisé :</strong> {toast}
            </span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-xs font-semibold text-[#0B5D35]"
            >
              Fermer
            </button>
          </div>
        )}

        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#6E7A74]">
              Ventes &amp; Marketing / Planificateur Social &amp; Séquences Automatisées
            </p>
            <h1 className="text-xl font-bold text-[#0E1512] tracking-tight">
              Planificateur Social Multi-Réseaux &amp; Télémétrie de Séquences
            </h1>
          </div>

          <div className="inline-flex bg-white p-1 rounded-[12px] border border-[#E3DDD2] shadow-2xs text-xs">
            <button
              type="button"
              onClick={() => setActiveModule('social')}
              className={`px-3.5 py-1.5 rounded-[8px] font-medium transition-colors ${
                activeModule === 'social'
                  ? 'bg-[#0E1512] text-[#1FD67A] font-semibold'
                  : 'text-[#4A5550] hover:bg-[#FAF8F4] hover:text-[#0E1512]'
              }`}
            >
              Planificateur Social (Mois / Semaine / File)
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('sequences')}
              className={`px-3.5 py-1.5 rounded-[8px] font-medium transition-colors ${
                activeModule === 'sequences'
                  ? 'bg-[#0E1512] text-[#1FD67A] font-semibold'
                  : 'text-[#4A5550] hover:bg-[#FAF8F4] hover:text-[#0E1512]'
              }`}
            >
              Séquences &amp; Télémétrie (Waterfall / Tableau)
            </button>
          </div>
        </header>

        {activeModule === 'social' ? (
          <SocialPlannerHub onToast={(msg) => setToast(msg)} />
        ) : (
          <SequenceTelemetryHub onToast={(msg) => setToast(msg)} />
        )}
      </div>
    </div>
  );
}
