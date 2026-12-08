'use client';

import React, { useState } from 'react';
import { EMAIL_CAMPAIGNS_DATA, EMAIL_TEMPLATES_DATA } from '@/data/emailStudioMockData';
import { CampaignStatus } from '@/types/emailStudio';
import { MjmlVisualStudio } from '@/components/email/MjmlVisualStudio';
import { DnsAndSmtpDiagnostics } from '@/components/email/DnsAndSmtpDiagnostics';

type EmailSectionTab = 'campaigns' | 'templates' | 'studio' | 'dns_smtp';

export default function EmailSuitePage() {
  const [activeTab, setActiveTab] = useState<EmailSectionTab>('campaigns');
  const [statusFilter, setStatusFilter] = useState<'ALL' | CampaignStatus>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToastMessage(msg);
  };

  const filteredCampaigns = EMAIL_CAMPAIGNS_DATA.filter((item) => {
    const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter;
    const matchesQuery =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.segment.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#131b2e]">
      {/* Barre de contexte sous-compte & relais SMTP */}
      <div className="bg-[#0F172A] text-slate-300 px-6 py-2 text-xs flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="inline-flex items-center gap-1.5 font-semibold text-teal-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Sous-compte actif : Clinique Médicale Abidjan Nord (SUB-8821)
          </span>
          <span className="text-slate-600">|</span>
          <span>
            Relais SMTP Dédié :{' '}
            <code className="font-mono text-emerald-300">relay.syncrolum.com (185.190.22.41)</code>
          </span>
        </div>
        <span className="font-mono text-[11px] text-emerald-300">DKIM-2048-ACTIVE • TLS 1.3</span>
      </div>

      <div className="max-w-[1600px] mx-auto p-6 space-y-6">
        {toastMessage && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-emerald-700">✓</span>
              <span>{toastMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="text-xs font-semibold text-emerald-800 hover:underline"
            >
              Fermer
            </button>
          </div>
        )}

        {/* En-tête & Onglets */}
        <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500">
              Ventes & Marketing / Campagnes Email & Infrastructure SMTP
            </p>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Email Services, Studio MJML & Délivrabilité DNS
            </h1>
          </div>

          <nav className="flex flex-wrap items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200 shadow-xs">
            {[
              { id: 'campaigns', label: 'Campagnes Email (28)' },
              { id: 'templates', label: 'Modèles MJML (15)' },
              { id: 'studio', label: 'Studio Visuel MJML' },
              { id: 'dns_smtp', label: 'Domaines DNS & Logs SMTP' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as EmailSectionTab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-[#00685f] text-white font-semibold shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </header>

        {/* KPIs Globaux Email */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Volume d&apos;Emails Envoyés (30j)
            </span>
            <div className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">142 850</div>
            <span className="text-xs text-emerald-700 font-medium">
              +16.4% • Délivrabilité 99.4 %
            </span>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Taux Moyen d&apos;Ouverture (OR)
            </span>
            <div className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">43.8 %</div>
            <span className="text-xs text-emerald-700 font-medium">
              +5.2% vs benchmark Santé (28.5 %)
            </span>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Taux de Clic Moyen (CTR)
            </span>
            <div className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">9.6 %</div>
            <span className="text-xs text-slate-500">13 714 clics RDV qualifiés</span>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Conversions Consultations CRM
            </span>
            <div className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">842</div>
            <span className="text-xs font-semibold text-[#00685f]">
              Valeur actée estimée : 18 520 000 XOF
            </span>
          </div>
        </div>

        {/* Onglet 1 : Campagnes Email */}
        {activeTab === 'campaigns' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Rechercher campagne, objet, segment..."
                  className="h-9 w-72 px-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900"
                />
                {(['ALL', 'Planifiée', 'Envoyée', 'Brouillon'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`h-8 px-3 rounded-lg text-xs font-medium ${
                      statusFilter === st
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {st === 'ALL' ? 'Toutes' : st}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('studio')}
                className="h-9 px-3.5 rounded-lg bg-[#00685f] hover:bg-[#0F766E] text-white text-xs font-semibold"
              >
                + Ouvrir dans le Studio MJML
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 uppercase text-[11px] border-b border-slate-200">
                    <th className="py-3 px-4">Campagne & Objet</th>
                    <th className="py-3 px-4">Statut & Diffusion</th>
                    <th className="py-3 px-4">Audience</th>
                    <th className="py-3 px-4">Ouverture (OR)</th>
                    <th className="py-3 px-4">Clics (CTR)</th>
                    <th className="py-3 px-4">Conversions CRM</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCampaigns.map((cmp) => (
                    <tr key={cmp.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{cmp.name}</div>
                        <div className="text-slate-500 truncate max-w-md">{cmp.subject}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {cmp.status}
                        </span>
                        <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
                          {cmp.scheduleLabel}
                        </div>
                      </td>
                      <td className="py-3 px-4 tabular-nums">
                        <div className="font-semibold text-slate-900">
                          {cmp.recipientsLabel ??
                            `${cmp.recipients.toLocaleString('fr-FR')} contacts`}
                        </div>
                        <div className="text-[11px] text-slate-500">{cmp.segment}</div>
                      </td>
                      <td className="py-3 px-4 font-semibold tabular-nums">
                        {cmp.openRate !== null ? `${cmp.openRate} %` : '—'}
                      </td>
                      <td className="py-3 px-4 font-semibold tabular-nums">
                        {cmp.clickRate !== null ? `${cmp.clickRate} %` : '—'}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#00685f]">
                        {cmp.conversionsLabel}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Onglet 2 : Bibliothèque de Modèles MJML */}
        {activeTab === 'templates' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {EMAIL_TEMPLATES_DATA.map((tpl) => (
              <div
                key={tpl.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4 shadow-xs"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase bg-slate-100 text-slate-700">
                      {tpl.category}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">{tpl.id}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{tpl.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{tpl.description}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="tabular-nums text-slate-600">
                    Ouv. : <strong className="text-emerald-700">{tpl.openRate}</strong> •{' '}
                    <span className="font-mono">{tpl.htmlSizeKb} Ko</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('studio')}
                    className="font-semibold text-[#00685f] hover:underline"
                  >
                    Éditer →
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Onglet 3 : Studio Visuel MJML */}
        {activeTab === 'studio' && <MjmlVisualStudio onToast={notify} />}

        {/* Onglet 4 : Domaines DNS, Audit 10/10 & Logs SMTP */}
        {activeTab === 'dns_smtp' && <DnsAndSmtpDiagnostics onToast={notify} />}
      </div>
    </div>
  );
}
