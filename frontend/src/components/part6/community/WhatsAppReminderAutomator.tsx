/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState } from 'react';
import {
  Smartphone,
  MessageSquare,
  Clock,
  Sparkles,
  Send,
  CheckCircle2,
  AlertTriangle,
  Play,
  Pause,
  Filter,
  ShieldCheck,
  ChevronRight,
  User,
  Phone,
  Mail,
  Sliders,
  ExternalLink,
} from 'lucide-react';
import type { WhatsAppReminderRule, WhatsAppTargetLearner } from '@/types/part6';
import { MOCK_WHATSAPP_RULE, MOCK_WHATSAPP_TARGETS } from '@/lib/part6/mock-data';

export function WhatsAppReminderAutomator() {
  const [rule, setRule] = useState<WhatsAppReminderRule>(MOCK_WHATSAPP_RULE);
  const [targets, setTargets] = useState<WhatsAppTargetLearner[]>(MOCK_WHATSAPP_TARGETS);
  const [activeChannelTab, setActiveChannelTab] = useState<'WHATSAPP' | 'EMAIL' | 'COMMUNITY'>(
    'WHATSAPP',
  );
  const [selectedTarget, setSelectedTarget] = useState<WhatsAppTargetLearner>(
    targets[0] || {
      memberRef: 'MEM-89201',
      fullName: 'Koné Noko',
      phone: '+225 07 48 92 11 00',
      lastActivityAgo: '48 heures',
      scorePct: 45,
      status: 'PENDING_DISPATCH',
    },
  );
  const [testSentSuccess, setTestSentSuccess] = useState<boolean>(false);

  // Template WhatsApp rendu
  const templateSample = `Bonjour ${selectedTarget.fullName}, vous avez complété la leçon 'Arbitrage Budgétaire DAF' il y a 48h. Il ne vous reste que 24 heures pour valider votre quiz certifiant Qualiopi et sécuriser vos +75 XP ! Cliquez ici pour commencer : https://app.syncrolum.ci/lms/eval/${selectedTarget.memberRef}`;

  const handleSendTestPush = () => {
    setTestSentSuccess(true);
    setTimeout(() => setTestSentSuccess(false), 3500);
  };

  const handleToggleRule = () => {
    setRule((prev) => ({
      ...prev,
      status: prev.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE',
    }));
  };

  const isRuleActive = rule.status === 'ACTIVE';

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      {/* 1. HEADER DE LA RÈGLE D'AUTOMATISATION */}
      <div className="bg-white border border-border-subtle rounded-xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-primary px-2.5 py-0.5 bg-primary-surface rounded-full">
              Automatisations & Relances WhatsApp J+2
            </span>
            <span className="text-xs font-mono text-text-tertiary">{rule.ruleId}</span>
          </div>
          <h1 className="text-xl font-bold text-text-primary mt-1">{rule.name}</h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Relance proactive des apprenants n&apos;ayant pas validé le quiz{' '}
            {rule.triggerDelayHours}h après la complétion de la leçon.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleToggleRule}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm ${
              isRuleActive
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-slate-200 text-text-secondary hover:bg-slate-300'
            }`}
          >
            {isRuleActive ? (
              <>
                <Pause className="w-4 h-4" />
                Règle Active (En écoute)
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                Règle En Pause
              </>
            )}
          </button>
        </div>
      </div>

      {/* 2. PARAMÈTRES DE DÉCLENCHEMENT & CONDITIONS D'EXCLUSION */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-border-subtle rounded-xl p-4 shadow-sm space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-text-secondary">
            <Clock className="w-4 h-4 text-primary" />
            Déclencheur Temporel
          </div>
          <div className="text-base font-bold text-text-primary">
            Délai : {rule.triggerDelayHours} Heures (J+2)
          </div>
          <p className="text-[11px] text-text-tertiary">
            Fenêtre d&apos;envoi autorisée : {rule.dispatchWindow}
          </p>
        </div>

        <div className="bg-white border border-border-subtle rounded-xl p-4 shadow-sm space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-text-secondary">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Condition d&apos;Exclusion
          </div>
          <div className="text-base font-bold text-emerald-800">
            Score &ge; {rule.exclusionThresholdPct}%
          </div>
          <p className="text-[11px] text-text-tertiary">
            Exclut automatiquement les apprenants ayant déjà validé la certification.
          </p>
        </div>

        <div className="bg-white border border-border-subtle rounded-xl p-4 shadow-sm space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-text-secondary">
            <Smartphone className="w-4 h-4 text-blue-600" />
            Template HSM Homologué
          </div>
          <div className="text-base font-bold font-mono text-text-primary text-xs truncate">
            {rule.templateName}
          </div>
          <p className="text-[11px] text-text-tertiary">
            Délivrabilité estimée : {rule.deliverabilityRatePct}% · Langue : {rule.language}
          </p>
        </div>
      </div>

      {/* 3. SIMULATEUR SMARTPHONE EN DIRECT (DROITE) & CIBLES ÉLIGIBLES (GAUCHE) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* COLONNE GAUCHE (7/12) : GESTION MULTICANAL & TABLEAU CIBLES */}
        <div className="lg:col-span-7 space-y-6">
          {/* Onglets Canaux */}
          <div className="bg-white border border-border-subtle rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <h2 className="text-sm font-bold text-text-primary">Canaux de Relance Orchestrés</h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setActiveChannelTab('WHATSAPP')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                    activeChannelTab === 'WHATSAPP'
                      ? 'bg-emerald-50 text-emerald-800 font-bold border border-emerald-300'
                      : 'text-text-secondary hover:bg-slate-50'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                  WhatsApp
                </button>

                <button
                  type="button"
                  onClick={() => setActiveChannelTab('EMAIL')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                    activeChannelTab === 'EMAIL'
                      ? 'bg-blue-50 text-blue-800 font-bold border border-blue-300'
                      : 'text-text-secondary hover:bg-slate-50'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5 text-blue-600" />
                  Email Fallback (+{rule.smsFallbackHours}h)
                </button>
              </div>
            </div>

            {/* Template & Variables */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-text-secondary">
                Corps du Template WhatsApp HSM :
              </label>
              <div className="p-3 bg-slate-50 border border-border-subtle rounded-lg font-mono text-xs text-text-primary whitespace-pre-wrap leading-relaxed">
                {templateSample}
              </div>
              <div className="flex items-center gap-2 text-[11px] text-text-tertiary">
                <span>Variables détectées :</span>
                {Object.keys(rule.variableMappings).map((v) => (
                  <span
                    key={v}
                    className="px-1.5 py-0.5 rounded bg-slate-200 font-mono text-text-secondary"
                  >
                    {`{{${v}}}`}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Tableau des Cibles Détectées */}
          <div className="bg-white border border-border-subtle rounded-xl p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <h3 className="text-sm font-bold text-text-primary">
                Apprenants Éligibles à la Relance J+2 ({targets.length})
              </h3>
              <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                En attente d&apos;évaluation
              </span>
            </div>

            <div className="space-y-2">
              {targets.map((tgt) => {
                const isSelected = tgt.memberRef === selectedTarget.memberRef;
                return (
                  <div
                    key={tgt.memberRef}
                    onClick={() => setSelectedTarget(tgt)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'border-primary bg-primary-surface/40 ring-1 ring-primary'
                        : 'border-border-subtle hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-xs text-text-secondary">
                        {tgt.fullName[0]}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-text-primary">{tgt.fullName}</div>
                        <div className="text-[11px] text-text-tertiary font-mono">
                          {tgt.phone} · Inactif depuis {tgt.lastActivityAgo}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                        {tgt.status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* COLONNE DROITE (5/12) : SMARTPHONE SIMULATOR EN DIRECT */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="text-xs font-bold uppercase tracking-wider text-text-tertiary mb-3 flex items-center gap-1.5">
            <Smartphone className="w-4 h-4 text-emerald-600" />
            Simulation Smartphone en Direct (WhatsApp)
          </div>

          {/* CHÂSSIS SMARTPHONE */}
          <div className="w-[310px] sm:w-[330px] rounded-[40px] border-4 border-slate-800 bg-slate-900 p-3 shadow-2xl relative">
            {/* Encoche Caméra */}
            <div className="w-28 h-4 bg-slate-800 rounded-full mx-auto mb-2 flex items-center justify-center">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-950" />
            </div>

            {/* ÉCRAN WHATSAPP */}
            <div className="bg-[#EFEAE2] rounded-[30px] overflow-hidden flex flex-col h-[520px] text-xs">
              {/* Header WhatsApp */}
              <div className="bg-[#075E54] text-white p-3 flex items-center gap-2 shadow-sm">
                <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center font-bold text-xs">
                  S
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-xs truncate">Syncrolum Académie</div>
                  <div className="text-[10px] text-emerald-200">Compte Entreprise Officiel ✓</div>
                </div>
              </div>

              {/* Contenu Discussion */}
              <div className="flex-1 p-3 overflow-y-auto space-y-3">
                <div className="text-center">
                  <span className="bg-white/80 px-2 py-0.5 rounded text-[10px] text-text-tertiary shadow-sm">
                    Aujourd&apos;hui
                  </span>
                </div>

                {/* Bulle de Message Reçue */}
                <div className="bg-white rounded-lg rounded-tl-none p-3 shadow-sm space-y-2 border border-slate-200/60 max-w-[92%]">
                  <div className="text-[11px] text-slate-800 leading-relaxed whitespace-pre-wrap">
                    {templateSample}
                  </div>
                  <div className="text-[9px] text-slate-400 text-right">10:48</div>

                  {/* Boutons d'Action Direct WhatsApp */}
                  <div className="pt-2 border-t border-slate-100 space-y-1">
                    {rule.actionButtons.map((btn, i) => (
                      <button
                        key={i}
                        type="button"
                        className="w-full py-1.5 bg-[#25D366] text-white text-[11px] font-bold rounded flex items-center justify-center gap-1.5 shadow-sm hover:bg-[#1EBE5D]"
                      >
                        {btn.label}
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Barre de saisie factice */}
              <div className="p-2 bg-slate-100 border-t border-slate-200 flex items-center gap-2">
                <div className="flex-1 bg-white rounded-full px-3 py-1.5 text-[11px] text-slate-400">
                  Message...
                </div>
                <div className="w-7 h-7 rounded-full bg-[#075E54] text-white flex items-center justify-center">
                  <Send className="w-3 h-3" />
                </div>
              </div>
            </div>
          </div>

          {/* Bouton Test Envoi Direct */}
          <div className="mt-4 w-full max-w-[330px]">
            <button
              type="button"
              onClick={handleSendTestPush}
              className="w-full py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-sm flex items-center justify-center gap-2 transition-colors"
            >
              <Send className="w-4 h-4" />
              Tester l&apos;envoi WhatsApp sur le numéro cible
            </button>
            {testSentSuccess && (
              <div className="mt-2 text-center text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 py-1.5 rounded-lg">
                ✓ Message WhatsApp délivré avec succès à {selectedTarget.phone} !
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
