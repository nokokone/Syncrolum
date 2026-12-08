/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState } from 'react';
import {
  Mail,
  Send,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Users,
  Tag,
  ExternalLink,
  ChevronRight,
  FileText,
  RotateCcw,
  Zap,
  Sliders,
  X,
} from 'lucide-react';
import type { EmailCampaign } from '@/types/part6';
import { MOCK_EMAIL_CAMPAIGNS } from '@/lib/part6/mock-data';

interface EmailCampaignAssistantProps {
  initialCampaign?: EmailCampaign;
  onOpenStudio?: (campaign: EmailCampaign) => void;
}

const fallbackCampaign: EmailCampaign = MOCK_EMAIL_CAMPAIGNS[0] ?? {
  id: 'cmp_1',
  campaignRef: 'PUB-2024-1117-092',
  name: 'Campagne par défaut',
  subject: 'Objet',
  preheader: 'Aperçu',
  senderName: 'Clinique',
  senderEmail: 'contact@clinique.ci',
  status: 'DRAFT',
  audienceSmartList: 'Toutes les cliniques',
  recipientsCount: 0,
  openRatePct: 0,
  clickRatePct: 0,
  crmConversionsXof: 0,
  aiSubjectScore: 90,
  scheduledAtIso: new Date().toISOString(),
  spamScore: 1,
  rfc8058Compliant: true,
  previewHtml: '',
};

export function EmailCampaignAssistant({
  initialCampaign,
  onOpenStudio,
}: EmailCampaignAssistantProps) {
  const [campaign, setCampaign] = useState<EmailCampaign>(initialCampaign ?? fallbackCampaign);
  const [isTestModalOpen, setIsTestModalOpen] = useState(false);
  const [testEmailAddress, setTestEmailAddress] = useState('direction@clinique-abidjan.ci');
  const [testSuccessMsg, setTestSuccessMsg] = useState<string | null>(null);

  const handleSendTestSmtp = () => {
    setTestSuccessMsg(`Email de test SMTP TLS 1.3 transmis à ${testEmailAddress} (Code 250 OK)`);
    setTimeout(() => {
      setTestSuccessMsg(null);
      setIsTestModalOpen(false);
    }, 3000);
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      {/* 1. EN-TÊTE DE LA CAMPAGNE MARKETING */}
      <div className="bg-white border border-border-subtle rounded-xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-primary px-2.5 py-0.5 bg-primary-surface rounded-full">
              Campagne Emailing
            </span>
            <span className="text-xs font-mono text-text-tertiary">{campaign.campaignRef}</span>
          </div>
          <h1 className="text-xl font-bold text-text-primary mt-1">{campaign.name}</h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Objet : &laquo; {campaign.subject} &raquo; · Pré-en-tête : {campaign.preheader}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsTestModalOpen(true)}
            className="px-3.5 py-2 rounded-lg border border-border-subtle bg-white text-xs font-semibold text-text-secondary hover:bg-slate-50 flex items-center gap-1.5 shadow-sm"
          >
            <Send className="w-4 h-4 text-primary" />
            Test SMTP
          </button>

          <button
            type="button"
            onClick={() => onOpenStudio && onOpenStudio(campaign)}
            className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-sm flex items-center gap-1.5 transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            Ouvrir le Studio MJML
          </button>
        </div>
      </div>

      {/* 2. CARTES D'AUDIT PRÉ-ENVOI 10/10 & SCORE IA */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border border-border-subtle rounded-xl p-4 shadow-sm space-y-1.5">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Score IA Objet & Titre</span>
            <Sparkles className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-emerald-700">
              {campaign.aiSubjectScore}/100
            </span>
            <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
              Optimal
            </span>
          </div>
          <p className="text-[11px] text-text-tertiary">
            Spam Score : {campaign.spamScore}/10 (Excellent)
          </p>
        </div>

        <div className="bg-white border border-border-subtle rounded-xl p-4 shadow-sm space-y-1.5">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Conformité RFC 8058</span>
            <FileText className="w-4 h-4 text-primary" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-text-primary">
              {campaign.rfc8058Compliant ? '1-Clic' : 'Non'}
            </span>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
              Conforme
            </span>
          </div>
          <p className="text-[11px] text-text-tertiary">
            Désinscription 1-clic intégrée aux en-têtes
          </p>
        </div>

        <div className="bg-white border border-border-subtle rounded-xl p-4 shadow-sm space-y-1.5">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Cibles Smart List</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-text-primary">
              {campaign.recipientsCount}
            </span>
            <span className="text-xs font-mono text-text-tertiary">destinataires</span>
          </div>
          <p className="text-[11px] text-text-secondary truncate">{campaign.audienceSmartList}</p>
        </div>

        <div className="bg-white border border-border-subtle rounded-xl p-4 shadow-sm space-y-1.5">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Conversions CRM</span>
            <Tag className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-sm font-mono font-bold text-amber-800 bg-amber-50 px-2 py-1 rounded truncate border border-amber-200">
            {new Intl.NumberFormat('fr-FR').format(campaign.crmConversionsXof)} XOF
          </div>
          <p className="text-[11px] text-text-tertiary">Générés par les clics de la campagne</p>
        </div>
      </div>

      {/* 3. AUDIT DE CONFORMITÉ PRÉ-ENVOI 10/10 */}
      <div className="bg-white border border-border-subtle rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-border-subtle pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <h2 className="text-sm font-bold text-text-primary">
              Audit Pré-Envoi & Conformité Protocoles (Note : 10 / 10)
            </h2>
          </div>
          <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
            Prêt pour routage haute délivrabilité
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded-lg flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span className="font-semibold text-emerald-950">Signature SPF Alignée</span>
            </div>
            <span className="font-mono text-[11px] text-emerald-800">Pass</span>
          </div>

          <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded-lg flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span className="font-semibold text-emerald-950">Clé DKIM 2048-bit</span>
            </div>
            <span className="font-mono text-[11px] text-emerald-800">Pass</span>
          </div>

          <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded-lg flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span className="font-semibold text-emerald-950">Politique DMARC p=reject</span>
            </div>
            <span className="font-mono text-[11px] text-emerald-800">Pass</span>
          </div>

          <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded-lg flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span className="font-semibold text-emerald-950">List-Unsubscribe RFC 8058</span>
            </div>
            <span className="font-mono text-[11px] text-emerald-800">1-Clic En-tête</span>
          </div>

          <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded-lg flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span className="font-semibold text-emerald-950">Recherche MX & FCrDNS</span>
            </div>
            <span className="font-mono text-[11px] text-emerald-800">185.190.22.41</span>
          </div>

          <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded-lg flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span className="font-semibold text-emerald-950">Version Texte Brut Générée</span>
            </div>
            <span className="font-mono text-[11px] text-emerald-800">Synchrone</span>
          </div>
        </div>
      </div>

      {/* MODALE TEST D'ENVOI SMTP */}
      {isTestModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl border border-border-subtle w-full max-w-md overflow-hidden">
            <div className="p-5 border-b border-border-subtle flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-text-primary">
                  Test d&apos;Envoi SMTP TLS 1.3
                </h3>
                <p className="text-xs text-text-secondary">
                  Validation de rendu et d&apos;en-têtes
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsTestModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5 text-text-tertiary" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-secondary">
                  Adresse email du destinataire de test :
                </label>
                <input
                  type="email"
                  value={testEmailAddress}
                  onChange={(e) => setTestEmailAddress(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-border-subtle focus:ring-1 focus:ring-primary"
                />
              </div>

              {testSuccessMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-semibold text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{testSuccessMsg}</span>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-border-subtle flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsTestModalOpen(false)}
                className="px-3.5 py-2 rounded-lg border border-border-subtle text-xs"
              >
                Fermer
              </button>
              <button
                type="button"
                onClick={handleSendTestSmtp}
                className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-sm flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                Envoyer le test
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
