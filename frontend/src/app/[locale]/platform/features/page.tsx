/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
'use client';

import { useState } from 'react';
import {
  Power,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  RotateCcw,
  Sliders,
  Sparkles,
  Video,
  MessageSquare,
  Bot,
  Zap,
  PhoneCall,
  CreditCard,
  X,
  Lock,
} from 'lucide-react';

interface FeatureFlag {
  id: string;
  name: string;
  description: string;
  category: string;
  enabled: boolean;
  isCritical: boolean;
  icon: any;
}

export default function PlatformFeaturesPage() {
  const [killSwitchModalOpen, setKillSwitchModalOpen] = useState(false);
  const [killConfirmationText, setKillConfirmationText] = useState('');
  const [targetFeatureToKill, setTargetFeatureToKill] = useState<FeatureFlag | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const [features, setFeatures] = useState<FeatureFlag[]>([
    {
      id: 'ai_video_generation',
      name: 'Génération Vidéo IA Avatar (HeyGen / Replicate)',
      description:
        'Moteur de création de vidéos personnalisées pour le Social Studio et entonnoirs',
      category: 'AI Services',
      enabled: true,
      isCritical: true,
      icon: Video,
    },
    {
      id: 'whatsapp_cloud_broadcast',
      name: 'Diffusion Massive WhatsApp Cloud API',
      description: 'Campagnes d’envois groupés et webhooks entrants Meta Business',
      category: 'Communication',
      enabled: true,
      isCritical: true,
      icon: MessageSquare,
    },
    {
      id: 'ai_autonomous_closing_agents',
      name: 'Agents IA Autonomes de Closing Commercial',
      description:
        'Interaction directe par SMS/WhatsApp avec qualification prospects Feel Felt Found',
      category: 'AI Services',
      enabled: true,
      isCritical: false,
      icon: Bot,
    },
    {
      id: 'wave_mobile_money_instant_payout',
      name: 'Retraits Automatiques Instantanés Wave / Orange Money',
      description: 'Passerelle de transfert immédiat des gains MLM sur comptes mobiles',
      category: 'Finance',
      enabled: true,
      isCritical: true,
      icon: CreditCard,
    },
    {
      id: 'webinar_evergreen_streaming',
      name: 'Diffusion Webinaires Evergreen Haute Fréquence',
      description: 'Sessions vidéo simulées en direct avec offres d’urgence synchronisées',
      category: 'Marketing',
      enabled: true,
      isCritical: false,
      icon: Zap,
    },
    {
      id: 'sip_trunk_voip_calling',
      name: 'Téléphonie VoIP & Enregistrement d’Appels Twilio',
      description: 'Infrastructure voix sortante et retranscription automatique par IA',
      category: 'Communication',
      enabled: true,
      isCritical: false,
      icon: PhoneCall,
    },
  ]);

  const toggleFeature = (feature: FeatureFlag) => {
    if (feature.enabled && feature.isCritical) {
      // Trigger emergency confirmation modal
      setTargetFeatureToKill(feature);
      setKillConfirmationText('');
      setKillSwitchModalOpen(true);
    } else {
      // Normal toggle
      setFeatures((prev) =>
        prev.map((f) => (f.id === feature.id ? { ...f, enabled: !f.enabled } : f)),
      );
      setActionNotice(
        `Fonctionnalité "${feature.name}" ${!feature.enabled ? 'activée' : 'désactivée'} sur toute la plateforme.`,
      );
      setTimeout(() => setActionNotice(null), 3000);
    }
  };

  const confirmEmergencyKill = () => {
    if (!targetFeatureToKill || killConfirmationText !== 'NEUTRALIZE') return;

    setFeatures((prev) =>
      prev.map((f) => (f.id === targetFeatureToKill.id ? { ...f, enabled: false } : f)),
    );
    setKillSwitchModalOpen(false);
    setActionNotice(
      `KILL SWITCH EXÉCUTÉ : Le service "${targetFeatureToKill.name}" a été immédiatement suspendu sur l'ensemble des tenants.`,
    );
    setTargetFeatureToKill(null);
    setTimeout(() => setActionNotice(null), 5000);
  };

  return (
    <div className="space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-white">
              Feature Control & Global Kill Switch
            </h1>
            <span className="rounded-full bg-red-500/10 px-2.5 py-0.5 text-[11px] font-bold text-red-400 border border-red-500/30">
              Module 35
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Contrôle opérationnel des microservices, gestion des feature flags et neutralisation
            immédiate en cas de crise.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs text-red-300 font-mono">
            <Power className="h-3.5 w-3.5 text-red-400 animate-pulse" />
            <span>Emergency Circuit Breakers Actifs</span>
          </div>
        </div>
      </div>

      {actionNotice && (
        <div className="rounded-xl border border-red-500/40 bg-red-950/50 p-4 text-red-200 flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-red-400 shrink-0" />
          <div className="text-xs font-medium">{actionNotice}</div>
        </div>
      )}

      {/* 2. Critical Emergency Notice */}
      <div className="rounded-2xl border border-red-900/50 bg-red-950/20 p-5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-bold text-red-200">
              Protocole d'Arrêt d'Urgence Plateforme (Kill Switch)
            </h2>
            <p className="mt-1 text-xs text-red-300/80 leading-relaxed">
              La désactivation d'un service critique (marqué d'un badge rouge) interrompt
              immédiatement l'ensemble des requêtes API entrantes, annule les tâches en attente dans
              Redis et renvoie un code HTTP 503 Service Unavailable sans corrompre les données des
              locataires. Une confirmation explicite{' '}
              <code className="text-white font-mono bg-red-900/50 px-1 py-0.5 rounded">
                NEUTRALIZE
              </code>{' '}
              est exigée.
            </p>
          </div>
        </div>
      </div>

      {/* 3. Features List */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Services Critiques & Flags Opérationnels
        </h3>

        <div className="grid grid-cols-1 gap-3">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border transition ${
                  feature.enabled
                    ? 'border-slate-800 bg-slate-800/30 hover:border-slate-700'
                    : 'border-red-900/40 bg-red-950/15'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                      feature.enabled
                        ? 'bg-teal-500/10 text-teal-400'
                        : 'bg-red-500/20 text-red-400'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-white">{feature.name}</h4>
                      {feature.isCritical && (
                        <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-bold text-red-400 border border-red-500/30">
                          CRITIQUE
                        </span>
                      )}
                      <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
                        {feature.category}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">{feature.description}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`text-xs font-bold ${
                      feature.enabled ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {feature.enabled ? 'OPÉRATIONNEL' : 'NEUTRALISÉ'}
                  </span>

                  <button
                    type="button"
                    onClick={() => toggleFeature(feature)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      feature.enabled ? 'bg-teal-600' : 'bg-red-800'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                        feature.enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Kill Switch Emergency Modal */}
      {killSwitchModalOpen && targetFeatureToKill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-red-700 bg-[#0B1120] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-red-900/60 pb-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-500" />
                <h3 className="text-base font-bold text-white">Confirmation d'Arrêt d'Urgence</h3>
              </div>
              <button
                type="button"
                onClick={() => setKillSwitchModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="rounded-xl border border-red-500/30 bg-red-950/40 p-3 text-xs text-red-200">
                Vous êtes sur le point d'activer le <span className="font-bold">Kill Switch</span>{' '}
                pour le service :
                <div className="font-bold text-white mt-1">{targetFeatureToKill.name}</div>
              </div>

              <p className="text-xs text-slate-300">
                Cette mesure coupe instantanément les appels API sur les 142 locataires de
                production. Pour confirmer, tapez le mot-clé de sécurité :
              </p>

              <div>
                <label className="text-xs font-mono text-red-400">
                  Tapez "NEUTRALIZE" ci-dessous :
                </label>
                <input
                  type="text"
                  placeholder="NEUTRALIZE"
                  value={killConfirmationText}
                  onChange={(e) => setKillConfirmationText(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-red-700 bg-slate-900 px-3 py-2 text-xs font-mono text-white focus:border-red-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-800 pt-4">
              <button
                type="button"
                onClick={() => setKillSwitchModalOpen(false)}
                className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={killConfirmationText !== 'NEUTRALIZE'}
                onClick={confirmEmergencyKill}
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 disabled:opacity-40 hover:bg-red-700 px-4 py-2 text-xs font-semibold text-white shadow-xs transition"
              >
                <Power className="h-3.5 w-3.5" />
                <span>Confirmer le Kill Switch</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
