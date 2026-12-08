'use client';

import React, { useState } from 'react';

export interface MjmlVisualStudioProps {
  onToast?: (message: string) => void;
}

const BOOKING_SLOTS = [
  {
    day: 'Lun. 18 Nov.',
    times: ['09:30', '11:00', '14:30'],
  },
  {
    day: 'Mar. 19 Nov.',
    times: ['10:00', '15:15'],
  },
  {
    day: 'Mer. 20 Nov.',
    times: ['08:45', '16:00'],
  },
];

export function MjmlVisualStudio({ onToast = () => {} }: MjmlVisualStudioProps) {
  const [templateTitle, setTemplateTitle] = useState<string>('Conseil Santé Hebdomadaire');
  const [viewportWidth, setViewportWidth] = useState<'600px' | '375px'>('600px');
  const [editorMode, setEditorMode] = useState<'visual' | 'mjml'>('visual');
  const [darkModePreview, setDarkModePreview] = useState<boolean>(false);
  const [selectedSlot, setSelectedSlot] = useState<string>('Lun. 18 Nov. • 11:00');
  const [conditionalVisibility, setConditionalVisibility] = useState<boolean>(true);
  const [targetingRule, setTargetingRule] = useState<string>(
    'Patients sans consultation > 6 mois (Prévention Active)',
  );
  const [showSmtpTestModal, setShowSmtpTestModal] = useState<boolean>(false);
  const [testRecipient, setTestRecipient] = useState<string>(
    'direction.medicale@clinique-abidjan-nord.ci',
  );

  const mjmlSnippet = `<mjml>
  <mj-head>
    <mj-title>${templateTitle}</mj-title>
    <mj-attributes>
      <mj-all font-family="Inter, sans-serif" />
    </mj-attributes>
  </mj-head>
  <mj-body background-color="#F8FAFC" width="600px">
    <mj-section background-color="#FFFFFF" padding="20px">
      <mj-column>
        <mj-text font-size="18px" font-weight="700" color="#131B2E">
          Bonjour {{ contact.prenom | default: 'Cher patient' }},
        </mj-text>
        <mj-button background-color="#00685F" href="https://api.syncrolum.ci/v2/bookings/1-click-reserve">
          Réserver mon Check-up Santé Annuel
        </mj-button>
      </mj-column>
    </mj-section>
  </mj-body>
</mjml>`;

  const handleSendTest = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSmtpTestModal(false);
    onToast(
      `Test SMTP validé (3/3 délivrés) vers ${testRecipient} via smtp.syncrolum.ci : 587 TLS (195 ms).`,
    );
  };

  return (
    <div className="space-y-4">
      {/* Barre supérieure du Studio MJML */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <input
            type="text"
            value={templateTitle}
            onChange={(e) => setTemplateTitle(e.target.value)}
            aria-label="Nom du gabarit MJML"
            className="h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-[#00685f]"
          />
          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            Publié · v2.5
          </span>
          <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-slate-100 text-slate-600">
            MJML v4.8
          </span>
        </div>

        {/* Modes Desktop / Mobile / Visuel / MJML / Dark Mode */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs">
            <button
              type="button"
              onClick={() => setViewportWidth('600px')}
              className={`px-2.5 py-1 rounded-md font-medium ${
                viewportWidth === '600px'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Desktop (600px)
            </button>
            <button
              type="button"
              onClick={() => setViewportWidth('375px')}
              className={`px-2.5 py-1 rounded-md font-medium ${
                viewportWidth === '375px'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mobile (375px)
            </button>
          </div>

          <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs">
            <button
              type="button"
              onClick={() => setEditorMode('visual')}
              className={`px-2.5 py-1 rounded-md font-medium ${
                editorMode === 'visual'
                  ? 'bg-white text-[#00685f] font-semibold shadow-2xs'
                  : 'text-slate-600'
              }`}
            >
              Visuel
            </button>
            <button
              type="button"
              onClick={() => setEditorMode('mjml')}
              className={`px-2.5 py-1 rounded-md font-medium ${
                editorMode === 'mjml'
                  ? 'bg-white text-[#00685f] font-semibold shadow-2xs'
                  : 'text-slate-600'
              }`}
            >
              MJML
            </button>
          </div>

          <button
            type="button"
            onClick={() => setDarkModePreview((prev) => !prev)}
            className={`h-8 px-2.5 rounded-lg border text-xs font-medium ${
              darkModePreview
                ? 'bg-slate-900 text-white border-slate-800'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {darkModePreview ? 'Mode Clair' : 'Dark Mode'}
          </button>

          <span className="px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono tabular-nums">
            34.2 KB · Zéro coupure Gmail
          </span>

          <button
            type="button"
            onClick={() => setShowSmtpTestModal(true)}
            className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700"
          >
            Prévisualiser & Test SMTP
          </button>

          <button
            type="button"
            onClick={() =>
              onToast(
                `Template « ${templateTitle} » publié et synchronisé avec la campagne du 17 Nov. (14 850 destinataires).`,
              )
            }
            className="h-8 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs"
          >
            ✓ Template Publié & Synchronisé
          </button>
        </div>
      </div>

      {/* Studio 3 Colonnes : Palette (3 cols) / Toile (6 cols) / Inspecteur (3 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Gauche : Blocs MJML & Modules Santé/CRM */}
        <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-4 space-y-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Structure & Contenus MJML
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {['1 Colonne', '2 Col. (50/50)', 'Col. (30/70)', 'Hero Conteneur'].map((layout) => (
              <button
                key={layout}
                type="button"
                onClick={() => onToast(`Structure « ${layout} » insérée dans la toile MJML.`)}
                className="p-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-[#F0FDFA] hover:border-[#00685f] text-slate-700 font-medium text-center transition-colors"
              >
                {layout}
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#00685f]">
              Modules Santé & CRM (Pro)
            </div>
            <div className="p-2.5 rounded-lg border border-teal-200 bg-[#F0FDFA]/60 text-xs">
              <div className="font-semibold text-slate-900">RDV 1-Clic Dr. Kouassi</div>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Créneaux synchronisés + tags CRM automatiques.
              </p>
            </div>
            <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs">
              <div className="font-semibold text-slate-900">Permanence Urgences 24/7</div>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Standard astreinte +225 27 22 00 11 22.
              </p>
            </div>
          </div>
        </aside>

        {/* Centre : Toile de simulation */}
        <div className="lg:col-span-6 bg-slate-100 border border-slate-200 rounded-xl p-5 flex flex-col items-center">
          <div className="w-full max-w-[620px] flex items-center justify-between text-[11px] font-mono text-slate-500 mb-2.5">
            <span>Largeur conteneur : {viewportWidth}</span>
            <span>Créneau sélectionné : {selectedSlot}</span>
          </div>

          {editorMode === 'mjml' ? (
            <pre className="w-full bg-slate-900 text-teal-200 rounded-xl p-4 font-mono text-xs overflow-x-auto leading-relaxed">
              <code>{mjmlSnippet}</code>
            </pre>
          ) : (
            <div
              style={{ maxWidth: viewportWidth }}
              className={`w-full rounded-xl border border-slate-200 shadow-sm overflow-hidden transition-all duration-200 ${
                darkModePreview ? 'bg-slate-900 text-slate-100' : 'bg-white text-slate-900'
              }`}
            >
              <div className="px-5 py-2.5 border-b border-slate-200/70 flex items-center justify-between text-[11px] text-slate-500">
                <span>Prévisualisation : Recharger ses batteries ce week-end</span>
                <span>17 Nov. 2024</span>
              </div>

              <div className="p-5 space-y-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#00685f]">
                    Clinique Médicale Abidjan Nord
                  </p>
                  <h3 className="text-lg font-bold mt-1">
                    Rechargez vos batteries : 3 piliers cliniques pour ce week-end
                  </h3>
                  <p className="text-xs mt-2 opacity-80 leading-relaxed">
                    Bonjour{' '}
                    <code className="font-mono bg-teal-50 text-[#00685f] px-1.5 py-0.5 rounded">
                      {'{{ contact.prenom | default: "Cher patient" }}'}
                    </code>
                    , notre équipe médicale a compilé trois recommandations directes afin de
                    maximiser votre récupération avant lundi.
                  </p>
                </div>

                {/* Bloc actif : RDV 1-Clic Dr. Kouassi */}
                <div className="p-4 rounded-xl border-2 border-[#00685f] bg-[#F0FDFA]/50 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      Choisissez votre créneau de consultation prioritaire
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-white text-[#00685f] border border-teal-200">
                      Dr. Amadou Kouassi
                    </span>
                  </div>

                  <div className="space-y-2">
                    {BOOKING_SLOTS.map((group) => (
                      <div key={group.day} className="flex items-center gap-2 flex-wrap">
                        <span className="w-24 text-xs font-medium text-slate-600">{group.day}</span>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {group.times.map((time) => {
                            const fullSlot = `${group.day} • ${time}`;
                            const active = selectedSlot === fullSlot;
                            return (
                              <button
                                key={fullSlot}
                                type="button"
                                onClick={() => setSelectedSlot(fullSlot)}
                                className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
                                  active
                                    ? 'bg-[#00685f] text-white'
                                    : 'bg-white text-slate-800 border border-slate-200 hover:border-[#00685f]'
                                }`}
                              >
                                {time}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-teal-200/70 flex items-center justify-between text-[11px] text-slate-600">
                    <span>Confirmation SMS & WhatsApp sans redirection</span>
                    <span className="font-mono font-semibold text-[#00685f]">1-Clic CRM Sync</span>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900">
                  <strong>Permanence Médicale & Urgences 24/7 :</strong> Plateau & Cocody • Standard
                  d&apos;astreinte :{' '}
                  <span className="font-mono font-semibold">+225 27 22 00 11 22</span>
                </div>
              </div>

              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 text-center text-[11px] text-slate-500">
                Gérer mes préférences • Se désinscrire (1-Clic RFC 8058) • Agrément ANSUT
                CI-2024-REG-MED-88
              </div>
            </div>
          )}
        </div>

        {/* Droite : Inspecteur de Propriétés & Télémétrie CRM */}
        <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-4 space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <span className="font-bold text-slate-900">Inspecteur de Propriétés</span>
            <span className="px-2 py-0.5 rounded bg-[#F0FDFA] text-[#00685f] font-medium text-[10px]">
              Module RDV 1-Clic
            </span>
          </div>

          <div className="space-y-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Tags automatiques déclenchés
            </span>
            <div className="p-1.5 rounded bg-[#F0FDFA] border border-teal-200 font-mono text-[11px] text-[#00685f]">
              lead_rdv_clic_prioritaire
            </div>
            <div className="p-1.5 rounded bg-[#F0FDFA] border border-teal-200 font-mono text-[11px] text-[#00685f]">
              rdv_email_campagne_hebdo
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200">
              <span className="text-[10px] text-emerald-800 block">Score prospect</span>
              <span className="font-mono font-bold text-emerald-900">+25 pts</span>
            </div>
            <div className="p-2 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-[10px] text-slate-500 block">Action auto</span>
              <span className="font-medium text-slate-800 truncate block">Relance WA H-24</span>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-900">Affichage conditionnel</span>
              <input
                type="checkbox"
                checked={conditionalVisibility}
                onChange={(e) => setConditionalVisibility(e.target.checked)}
                className="accent-[#00685f]"
              />
            </div>
            <select
              value={targetingRule}
              onChange={(e) => setTargetingRule(e.target.value)}
              className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-800"
            >
              <option>Patients sans consultation &gt; 6 mois (Prévention Active)</option>
              <option>Tous les patients abonnés</option>
              <option>Nouveaux inscrits récents (&lt; 30 jours)</option>
            </select>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 font-mono text-[11px] text-slate-600 break-all">
            https://api.syncrolum.ci/v2/bookings/1-click-reserve
          </div>
        </aside>
      </div>

      {/* Modale d'envoi de test SMTP */}
      {showSmtpTestModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form
            onSubmit={handleSendTest}
            className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Envoyer un email de test SMTP</h3>
              <button
                type="button"
                onClick={() => setShowSmtpTestModal(false)}
                className="text-slate-400 hover:text-slate-700 text-sm"
              >
                ✕
              </button>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">
                Destinataire de test
              </label>
              <input
                type="email"
                required
                value={testRecipient}
                onChange={(e) => setTestRecipient(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-900"
              />
            </div>
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
              Relais SMTP dédié <strong>smtp.syncrolum.ci : 587 TLS</strong> actif • DKIM / SPF /
              DMARC conforme • Taille estimée : <strong>34.2 KB</strong>.
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowSmtpTestModal(false)}
                className="h-9 px-4 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#00685f] text-white text-xs font-semibold"
              >
                Envoyer le test SMTP maintenant →
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
