/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState } from 'react';
import {
  Monitor,
  Smartphone,
  Code2,
  Moon,
  Sun,
  Save,
  Download,
  Plus,
  Trash2,
  Calendar,
  CreditCard,
  Star,
  PhoneCall,
  UserCheck,
  Building2,
  Layers,
  Sparkles,
  Send,
  CheckCircle2,
  Eye,
  FileCode,
} from 'lucide-react';
import type { MjmlStudioBlock, MjmlBlockType } from '@/types/part6';
import { MOCK_MJML_BLOCKS, MOCK_CLINICAL_LOCATION_PART6 } from '@/lib/part6/mock-data';

export function MjmlEmailStudioEditor() {
  const [viewMode, setViewMode] = useState<'DESKTOP' | 'MOBILE' | 'CODE'>('DESKTOP');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(false);
  const [blocks, setBlocks] = useState<MjmlStudioBlock[]>(MOCK_MJML_BLOCKS);
  const [selectedBlockId, setSelectedBlockId] = useState<string>(blocks[0]?.id || 'blk_1');
  const [mjmlSourceCode, setMjmlSourceCode] = useState<string>(
    `<mjml>
  <mj-head>
    <mj-title>Consultation & Télémédecine — Clinique Médicale Abidjan Nord</mj-title>
    <mj-font name="Inter" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" />
    <mj-attributes>
      <mj-all font-family="Inter, Arial, sans-serif" />
      <mj-text font-size="14px" color="#334155" line-height="22px" />
      <mj-button background-color="#00685f" color="#ffffff" border-radius="8px" font-weight="600" />
    </mj-attributes>
  </mj-head>
  <mj-body background-color="#f8fafc">
    <!-- Header Clinique -->
    <mj-section background-color="#ffffff" padding="20px">
      <mj-column>
        <mj-image width="140px" src="https://syncrolum.ci/brand/logo-clinique-abidjan.png" alt="Clinique Abidjan Nord" />
      </mj-column>
    </mj-section>
    <!-- Contenu Principal -->
    <mj-section background-color="#ffffff" padding="20px">
      <mj-column>
        <mj-text font-size="20px" font-weight="700" color="#0f172a">
          Votre Prise en Charge Médicale en Ligne
        </mj-text>
        <mj-text>
          Chère Madame Traoré, votre téléconsultation avec le Dr. Amadou Kouassi est confirmée pour demain à 14h30.
        </mj-text>
        <mj-button href="https://app.syncrolum.ci/telemed/room/rdv-9821">
          Accéder à la Salle d'Attente Virtuelle (1-Clic)
        </mj-button>
      </mj-column>
    </mj-section>
    <!-- Footer Légal & Désabonnement RFC 8058 -->
    <mj-section padding="20px">
      <mj-column>
        <mj-text font-size="11px" color="#94a3b8" align="center">
          Clinique Médicale Abidjan Nord · Boulevard de France, Cocody, Abidjan<br/>
          Pour vous désinscrire : <a href="{{unsubscribe_url}}">cliquez ici</a>
        </mj-text>
      </mj-column>
    </mj-section>
  </mj-body>
</mjml>`,
  );

  const availableLibraryBlocks: {
    category: string;
    icon: React.ComponentType<{ className?: string }>;
    title: string;
    snippet: MjmlStudioBlock;
  }[] = [
    {
      category: 'Médical',
      icon: Calendar,
      title: 'Prise de RDV 1-Clic Dr. Kouassi',
      snippet: {
        id: `blk_rdv_${Date.now()}`,
        type: 'BOOKING_1CLICK',
        title: 'Prise de RDV 1-Clic Dr. Kouassi',
        icon: 'Calendar',
        content: {
          doctorName: 'Dr. Amadou Kouassi',
          doctorRole: 'Chirurgien & Téléconsultation',
          buttonText: 'Prendre RDV en 1-Clic',
          buttonUrl: 'https://app.syncrolum.ci/telemed/rdv',
        },
      },
    },
    {
      category: 'Financier',
      icon: CreditCard,
      title: 'Facture & Paiement Wave Direct',
      snippet: {
        id: `blk_wave_${Date.now()}`,
        type: 'INVOICE_WAVE',
        title: 'Paiement Wave Direct',
        icon: 'CreditCard',
        content: {
          invoiceRef: 'INV-2024-00892',
          amountXof: 35000,
          buttonText: 'Payer avec Wave (35 000 XOF)',
          buttonUrl: 'https://pay.wave.com/m/syncrolum-clinique',
        },
      },
    },
    {
      category: 'Réputation',
      icon: Star,
      title: 'Avis Google & Témoignage Patient',
      snippet: {
        id: `blk_review_${Date.now()}`,
        type: 'GOOGLE_REVIEWS',
        title: 'Avis Google Patient',
        icon: 'Star',
        content: {
          reviewRating: 5,
          reviewsCount: 148,
          bodyText: '★★★★★ "Excellente prise en charge cardio." — Patient M.',
        },
      },
    },
    {
      category: 'Urgences',
      icon: PhoneCall,
      title: 'Urgences 24/7 & Ligne Directe',
      snippet: {
        id: `blk_urg_${Date.now()}`,
        type: 'EMERGENCY_247',
        title: 'Ligne Urgences 24/7',
        icon: 'PhoneCall',
        content: {
          heading: 'Permanence Urgences Cocody',
          bodyText: '+225 27 22 44 88 00',
        },
      },
    },
  ];

  const handleInsertBlock = (block: MjmlStudioBlock) => {
    setBlocks((prev) => [...prev, block]);
  };

  const handleDeleteBlock = (id: string) => {
    setBlocks((prev) => prev.filter((b) => b.id !== id));
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-4">
      {/* 1. BARRE D'OUTILS PRINCIPALE DU STUDIO */}
      <div className="bg-white border border-border-subtle rounded-xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary-surface text-primary flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-text-primary">Studio MJML / HTML Médical</h1>
            <p className="text-xs text-text-secondary">
              Concepteur d&apos;emails responsive 600px certifié RFC 8058 sans tronquage
            </p>
          </div>
        </div>

        {/* Contrôles de Vue (Desktop, Mobile, Code, Dark) */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-border-subtle">
            <button
              type="button"
              onClick={() => setViewMode('DESKTOP')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                viewMode === 'DESKTOP'
                  ? 'bg-white text-primary shadow-sm'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              Desktop 600px
            </button>

            <button
              type="button"
              onClick={() => setViewMode('MOBILE')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                viewMode === 'MOBILE'
                  ? 'bg-white text-primary shadow-sm'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Mobile 360px
            </button>

            <button
              type="button"
              onClick={() => setViewMode('CODE')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                viewMode === 'CODE'
                  ? 'bg-white text-primary shadow-sm'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              Source MJML
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsDarkMode(!isDarkMode)}
            className={`p-2 rounded-lg border border-border-subtle transition-colors ${
              isDarkMode ? 'bg-slate-800 text-amber-300' : 'bg-white text-text-secondary'
            }`}
            title="Basculer Mode Sombre"
          >
            {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* 2. ESPACE DE TRAVAIL : BIBLIOTHÈQUE DE BLOCS (GAUCHE) + CANVAS CENTRAL (DROITE) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* COLONNE GAUCHE (4/12) : BIBLIOTHÈQUE DE BLOCS MÉTIER */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-border-subtle rounded-xl p-4 shadow-sm space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-tertiary">
              Blocs Médicaux Prêts à l&apos;Emploi
            </h2>

            <div className="space-y-2">
              {availableLibraryBlocks.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={idx}
                    className="p-3 rounded-lg border border-border-subtle bg-slate-50 hover:bg-slate-100 transition-colors flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <div className="w-7 h-7 rounded bg-white border border-border-subtle flex items-center justify-center text-primary shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="truncate">
                        <div className="font-semibold text-text-primary truncate">{item.title}</div>
                        <div className="text-[10px] text-text-tertiary">{item.category}</div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleInsertBlock(item.snippet)}
                      className="px-2.5 py-1 rounded bg-primary text-white font-semibold text-xs shrink-0 flex items-center gap-1 shadow-sm"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Insérer
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Arborescence des Blocs Actifs */}
          <div className="bg-white border border-border-subtle rounded-xl p-4 shadow-sm space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-tertiary">
              Structure du Template ({blocks.length} blocs)
            </h2>

            <div className="space-y-1.5">
              {blocks.map((blk) => (
                <div
                  key={blk.id}
                  className="p-2.5 rounded-lg border border-border-subtle bg-slate-50 flex items-center justify-between text-xs"
                >
                  <span className="font-medium text-text-primary truncate">{blk.title}</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteBlock(blk.id)}
                    className="text-rose-500 hover:text-rose-700 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* COLONNE DROITE (8/12) : CANVAS DE PRÉVISUALISATION DIRECTE */}
        <div className="lg:col-span-8 flex justify-center bg-slate-100 p-6 rounded-2xl border border-border-subtle min-h-[600px] overflow-x-auto">
          {viewMode === 'CODE' ? (
            <div className="w-full bg-slate-900 rounded-xl p-4 text-emerald-400 font-mono text-xs overflow-auto">
              <div className="text-slate-400 pb-2 border-b border-slate-800 text-[11px] flex items-center justify-between">
                <span>Code Source MJML v4.15</span>
                <span className="text-emerald-500 font-bold">Valide</span>
              </div>
              <textarea
                value={mjmlSourceCode}
                onChange={(e) => setMjmlSourceCode(e.target.value)}
                rows={22}
                className="w-full bg-transparent text-emerald-300 font-mono text-xs focus:outline-none pt-3 resize-none"
              />
            </div>
          ) : (
            <div
              className={`rounded-xl shadow-xl transition-all duration-300 border overflow-hidden flex flex-col ${
                viewMode === 'DESKTOP' ? 'w-[600px]' : 'w-[360px]'
              } ${isDarkMode ? 'bg-slate-900 text-white border-slate-700' : 'bg-white text-slate-800 border-border-subtle'}`}
            >
              {/* Header Email */}
              <div
                className={`p-5 text-center border-b ${
                  isDarkMode ? 'border-slate-800 bg-slate-950' : 'border-slate-100 bg-slate-50'
                }`}
              >
                <div className="font-bold text-sm text-primary tracking-wide uppercase">
                  {MOCK_CLINICAL_LOCATION_PART6.name}
                </div>
                <div className="text-[11px] text-text-tertiary">
                  Plateau Technique Médical & Télémédecine
                </div>
              </div>

              {/* Corps Email */}
              <div className="p-6 space-y-5 flex-1">
                <div>
                  <h2 className="text-lg font-bold leading-tight">
                    Confirmation de votre Téléconsultation Médicale
                  </h2>
                  <p className="text-xs text-text-secondary mt-2 leading-relaxed">
                    Madame Traoré, le <strong>Dr. Amadou Kouassi</strong> vous recevra en
                    téléconsultation sécurisée le <strong>28 Novembre 2026 à 14h30</strong>.
                  </p>
                </div>

                {/* Insertion dynamique des blocs */}
                <div className="space-y-3">
                  {blocks.map((blk) => (
                    <div
                      key={blk.id}
                      className="p-3 rounded-lg border border-primary/20 bg-primary-surface/20 text-xs space-y-1"
                    >
                      <div className="font-bold text-primary">{blk.title}</div>
                      {blk.content.heading && (
                        <div className="font-semibold">{blk.content.heading}</div>
                      )}
                      {blk.content.bodyText && (
                        <div className="text-text-secondary">{blk.content.bodyText}</div>
                      )}
                      {blk.content.buttonText && (
                        <div className="pt-2">
                          <span className="inline-block px-3 py-1.5 rounded-md bg-primary text-white font-semibold text-xs">
                            {blk.content.buttonText}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer Légal & Désabonnement RFC 8058 */}
              <div
                className={`p-4 text-center border-t text-[10px] space-y-1 ${
                  isDarkMode
                    ? 'border-slate-800 bg-slate-950 text-slate-400'
                    : 'border-slate-100 bg-slate-50 text-text-tertiary'
                }`}
              >
                <div>{MOCK_CLINICAL_LOCATION_PART6.name} · Cocody, Abidjan, Côte d&apos;Ivoire</div>
                <div>
                  Conforme RFC 8058 · Pour gérer vos préférences ou vous désinscrire,{' '}
                  <span className="underline cursor-pointer">cliquez ici</span>.
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
