'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Users,
  CreditCard,
  GitBranch,
  Network,
  GraduationCap,
  Webhook,
  Code2,
  BarChart3,
  Tag,
  Share2,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Save,
  Loader2,
  RefreshCw,
  SlidersHorizontal,
  ExternalLink,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';
import type {
  AIStudioIntegrationDTO,
  IntegrationProvider,
  IntegrationStatus,
} from '@/lib/ai-studio/integrations/types';

interface TenantOptions {
  crmTags: Array<{ id: string; name: string }>;
  pipelines: Array<{
    id: string;
    name: string;
    stages: Array<{ id: string; name: string }>;
  }>;
  products: Array<{
    id: string;
    name: string;
    amount: number;
    currency: string;
  }>;
  workflows: Array<{
    id: string;
    name: string;
    status: string;
  }>;
  communities: Array<{
    id: string;
    name: string;
  }>;
  paymentGateways: Array<{
    id: string;
    provider: string;
    mode: string;
  }>;
}

export function AIStudioIntegrationsTab({ projectId }: { projectId: string }) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [savingProvider, setSavingProvider] = useState<string | null>(null);
  const [testingProvider, setTestingProvider] = useState<string | null>(null);
  const [integrations, setIntegrations] = useState<AIStudioIntegrationDTO[]>([]);
  const [options, setOptions] = useState<TenantOptions | null>(null);
  const [editingProvider, setEditingProvider] = useState<IntegrationProvider | null>(null);
  const [tempConfig, setTempConfig] = useState<Record<string, any>>({});
  const [tempSecrets, setTempSecrets] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [integrationsRes, optionsRes] = await Promise.all([
        api<{ ok: boolean; integrations: AIStudioIntegrationDTO[] }>(
          `/api/syncrolum/ai-studio/projects/${projectId}/integrations`,
        ),
        api<{ ok: boolean; options: TenantOptions }>(
          `/api/syncrolum/ai-studio/projects/${projectId}/integrations/options`,
        ).catch(() => ({ ok: false, options: null })),
      ]);

      if (integrationsRes?.integrations) {
        setIntegrations(integrationsRes.integrations);
      }
      if (optionsRes?.options) {
        setOptions(optionsRes.options);
      }
    } catch {
      toast('Erreur lors du chargement des intégrations.', 'error');
    } finally {
      setLoading(false);
    }
  }, [projectId, toast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const getIntegration = (provider: IntegrationProvider) => {
    return integrations.find((i) => i.provider === provider);
  };

  const handleToggle = async (provider: IntegrationProvider, currentEnabled: boolean) => {
    const existing = getIntegration(provider);
    setSavingProvider(provider);
    try {
      if (existing) {
        const res = await api<{ ok: boolean; integration: AIStudioIntegrationDTO }>(
          `/api/syncrolum/ai-studio/projects/${projectId}/integrations/${existing.id}`,
          {
            method: 'PATCH',
            body: { enabled: !currentEnabled },
          },
        );
        if (res?.integration) {
          setIntegrations((prev) =>
            prev.map((item) => (item.id === existing.id ? res.integration : item)),
          );
        }
      } else {
        // Create new enabled integration
        const res = await api<{ ok: boolean; integration: AIStudioIntegrationDTO }>(
          `/api/syncrolum/ai-studio/projects/${projectId}/integrations`,
          {
            method: 'POST',
            body: {
              provider,
              name: getProviderTitle(provider),
              enabled: true,
              configJson: getDefaultConfig(provider),
            },
          },
        );
        if (res?.integration) {
          setIntegrations((prev) => [...prev, res.integration]);
        }
      }
      toast('Statut de l’intégration mis à jour.', 'success');
    } catch {
      toast('Erreur lors de la modification.', 'error');
    } finally {
      setSavingProvider(null);
    }
  };

  const handleTest = async (provider: IntegrationProvider) => {
    const existing = getIntegration(provider);
    if (!existing) {
      toast('Veuillez configurer et activer l’intégration d’abord.', 'error');
      return;
    }

    setTestingProvider(provider);
    try {
      const res = await api<{
        ok: boolean;
        status: IntegrationStatus;
        latencyMs: number;
        message: string;
        error?: string;
      }>(`/api/syncrolum/ai-studio/projects/${projectId}/integrations/${existing.id}/test`, {
        method: 'POST',
      });

      if (res?.ok && res.status === 'CONNECTED') {
        toast(res.message, 'success');
        setIntegrations((prev) =>
          prev.map((item) =>
            item.id === existing.id
              ? {
                  ...item,
                  status: 'CONNECTED',
                  lastTestedAt: new Date().toISOString(),
                  lastError: null,
                }
              : item,
          ),
        );
      } else {
        toast(res?.error || res?.message || 'Échec du test de connexion.', 'error');
        setIntegrations((prev) =>
          prev.map((item) =>
            item.id === existing.id
              ? {
                  ...item,
                  status: 'ERROR',
                  lastTestedAt: new Date().toISOString(),
                  lastError: res?.error || 'Erreur lors du test',
                }
              : item,
          ),
        );
      }
    } catch {
      toast('Échec du test de connexion.', 'error');
    } finally {
      setTestingProvider(null);
    }
  };

  const openConfigModal = (provider: IntegrationProvider) => {
    const existing = getIntegration(provider);
    setEditingProvider(provider);
    setTempConfig(existing?.configJson ? { ...existing.configJson } : getDefaultConfig(provider));
    setTempSecrets({});
  };

  const saveConfigModal = async () => {
    if (!editingProvider) return;
    setSavingProvider(editingProvider);
    try {
      const existing = getIntegration(editingProvider);
      const payload: Record<string, any> = {
        provider: editingProvider,
        name: getProviderTitle(editingProvider),
        enabled: existing ? existing.enabled : true,
        configJson: tempConfig,
      };

      if (Object.keys(tempSecrets).length > 0) {
        payload.secrets = tempSecrets;
      }

      const res = await api<{ ok: boolean; integration: AIStudioIntegrationDTO }>(
        `/api/syncrolum/ai-studio/projects/${projectId}/integrations`,
        {
          method: 'POST',
          body: payload,
        },
      );

      if (res?.integration) {
        setIntegrations((prev) => {
          const index = prev.findIndex((i) => i.provider === editingProvider);
          if (index >= 0) {
            const next = [...prev];
            next[index] = res.integration;
            return next;
          }
          return [...prev, res.integration];
        });
        toast('Configuration enregistrée !', 'success');
        setEditingProvider(null);
      }
    } catch {
      toast('Erreur lors de l’enregistrement de la configuration.', 'error');
    } finally {
      setSavingProvider(null);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-2">
        <Loader2 className="h-6 w-6 animate-spin text-teal-600" />
        <span className="text-xs text-slate-500 font-medium">
          Chargement du hub d’intégrations...
        </span>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6">
      {/* Header Info */}
      <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-3.5 flex items-start gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
          <Zap className="h-4 w-4" />
        </div>
        <div>
          <h4 className="text-xs font-bold text-teal-900">Passerelle Universelle Connectée</h4>
          <p className="text-[11px] text-teal-700 leading-relaxed mt-0.5">
            Vos pages web créées transmettent automatiquement leurs prospects, paiements et
            événements vers votre CRM Syncrolum et vos services externes.
          </p>
        </div>
      </div>

      {/* SECTION 1: NATIVE INTEGRATIONS */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-teal-600" />
            1. Intégrations Natives Syncrolum
          </h3>
          <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
            Écosystème Unifié
          </span>
        </div>

        <div className="space-y-3">
          {/* CRM & Contacts */}
          <IntegrationCard
            icon={<Users className="h-4 w-4" />}
            title="Contacts & CRM"
            description="Capture automatique des formulaires, segmentation par tags et création de deals"
            provider="SYNCROLUM_CRM"
            integration={getIntegration('SYNCROLUM_CRM')}
            saving={savingProvider === 'SYNCROLUM_CRM'}
            testing={testingProvider === 'SYNCROLUM_CRM'}
            onToggle={(enabled) => handleToggle('SYNCROLUM_CRM', enabled)}
            onConfigure={() => openConfigModal('SYNCROLUM_CRM')}
            onTest={() => handleTest('SYNCROLUM_CRM')}
          />

          {/* Payments */}
          <IntegrationCard
            icon={<CreditCard className="h-4 w-4" />}
            title="Paiements & Mobile Money"
            description="Encaissement immédiat via Wave, Orange Money, MTN MoMo, Stripe et PayPal"
            provider="SYNCROLUM_PAYMENTS"
            integration={getIntegration('SYNCROLUM_PAYMENTS')}
            saving={savingProvider === 'SYNCROLUM_PAYMENTS'}
            testing={testingProvider === 'SYNCROLUM_PAYMENTS'}
            onToggle={(enabled) => handleToggle('SYNCROLUM_PAYMENTS', enabled)}
            onConfigure={() => openConfigModal('SYNCROLUM_PAYMENTS')}
            onTest={() => handleTest('SYNCROLUM_PAYMENTS')}
          />

          {/* Automations */}
          <IntegrationCard
            icon={<GitBranch className="h-4 w-4" />}
            title="Workflows & Automatisations"
            description="Déclenchement automatique de séquences email, WhatsApp et tâches dès soumission"
            provider="SYNCROLUM_AUTOMATIONS"
            integration={getIntegration('SYNCROLUM_AUTOMATIONS')}
            saving={savingProvider === 'SYNCROLUM_AUTOMATIONS'}
            testing={testingProvider === 'SYNCROLUM_AUTOMATIONS'}
            onToggle={(enabled) => handleToggle('SYNCROLUM_AUTOMATIONS', enabled)}
            onConfigure={() => openConfigModal('SYNCROLUM_AUTOMATIONS')}
            onTest={() => handleTest('SYNCROLUM_AUTOMATIONS')}
          />

          {/* MLM */}
          <IntegrationCard
            icon={<Network className="h-4 w-4" />}
            title="Marketing Relationnel & MLM"
            description="Attribution des filleuls aux parrains via paramètre de parrainage (?ref=...)"
            provider="SYNCROLUM_MLM"
            integration={getIntegration('SYNCROLUM_MLM')}
            saving={savingProvider === 'SYNCROLUM_MLM'}
            testing={testingProvider === 'SYNCROLUM_MLM'}
            onToggle={(enabled) => handleToggle('SYNCROLUM_MLM', enabled)}
            onConfigure={() => openConfigModal('SYNCROLUM_MLM')}
            onTest={() => handleTest('SYNCROLUM_MLM')}
          />

          {/* Memberships */}
          <IntegrationCard
            icon={<GraduationCap className="h-4 w-4" />}
            title="Espaces Membres & Formations"
            description="Inscription automatique à vos communautés et cours après soumission ou achat"
            provider="SYNCROLUM_MEMBERSHIPS"
            integration={getIntegration('SYNCROLUM_MEMBERSHIPS')}
            saving={savingProvider === 'SYNCROLUM_MEMBERSHIPS'}
            testing={testingProvider === 'SYNCROLUM_MEMBERSHIPS'}
            onToggle={(enabled) => handleToggle('SYNCROLUM_MEMBERSHIPS', enabled)}
            onConfigure={() => openConfigModal('SYNCROLUM_MEMBERSHIPS')}
            onTest={() => handleTest('SYNCROLUM_MEMBERSHIPS')}
          />
        </div>
      </div>

      {/* SECTION 2: EXTERNAL INTEGRATIONS */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
            <ExternalLink className="h-4 w-4 text-emerald-600" />
            2. Intégrations Externes & Tracking
          </h3>
          <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
            Webhooks & Analytics
          </span>
        </div>

        <div className="space-y-3">
          {/* Webhook */}
          <IntegrationCard
            icon={<Webhook className="h-4 w-4" />}
            title="Webhook Sortant"
            description="Envoi sécurisé (anti-SSRF, HMAC sha256) des données vers Make, Zapier ou vos API"
            provider="WEBHOOK"
            integration={getIntegration('WEBHOOK')}
            saving={savingProvider === 'WEBHOOK'}
            testing={testingProvider === 'WEBHOOK'}
            onToggle={(enabled) => handleToggle('WEBHOOK', enabled)}
            onConfigure={() => openConfigModal('WEBHOOK')}
            onTest={() => handleTest('WEBHOOK')}
          />

          {/* Google Analytics */}
          <IntegrationCard
            icon={<BarChart3 className="h-4 w-4" />}
            title="Google Analytics (GA4)"
            description="Mesure d’audience et événements de conversion (ID type G-XXXXXXXXXX)"
            provider="GOOGLE_ANALYTICS"
            integration={getIntegration('GOOGLE_ANALYTICS')}
            saving={savingProvider === 'GOOGLE_ANALYTICS'}
            testing={testingProvider === 'GOOGLE_ANALYTICS'}
            onToggle={(enabled) => handleToggle('GOOGLE_ANALYTICS', enabled)}
            onConfigure={() => openConfigModal('GOOGLE_ANALYTICS')}
            onTest={() => handleTest('GOOGLE_ANALYTICS')}
          />

          {/* Google Tag Manager */}
          <IntegrationCard
            icon={<Tag className="h-4 w-4" />}
            title="Google Tag Manager (GTM)"
            description="Gestionnaire de balises unifié pour vos scripts (ID type GTM-XXXXXXX)"
            provider="GTM"
            integration={getIntegration('GTM')}
            saving={savingProvider === 'GTM'}
            testing={testingProvider === 'GTM'}
            onToggle={(enabled) => handleToggle('GTM', enabled)}
            onConfigure={() => openConfigModal('GTM')}
            onTest={() => handleTest('GTM')}
          />

          {/* Meta Pixel */}
          <IntegrationCard
            icon={<Share2 className="h-4 w-4" />}
            title="Meta Pixel (Facebook & Instagram)"
            description="Tracking des visites et conversions publicitaires (Pixel ID numérique)"
            provider="META_PIXEL"
            integration={getIntegration('META_PIXEL')}
            saving={savingProvider === 'META_PIXEL'}
            testing={testingProvider === 'META_PIXEL'}
            onToggle={(enabled) => handleToggle('META_PIXEL', enabled)}
            onConfigure={() => openConfigModal('META_PIXEL')}
            onTest={() => handleTest('META_PIXEL')}
          />

          {/* WhatsApp Chat */}
          <IntegrationCard
            icon={<MessageSquare className="h-4 w-4" />}
            title="WhatsApp Business (Click-to-Chat)"
            description="Bouton flottant officiel avec redirection directe vers votre WhatsApp"
            provider="WHATSAPP"
            integration={getIntegration('WHATSAPP')}
            saving={savingProvider === 'WHATSAPP'}
            testing={testingProvider === 'WHATSAPP'}
            onToggle={(enabled) => handleToggle('WHATSAPP', enabled)}
            onConfigure={() => openConfigModal('WHATSAPP')}
            onTest={() => handleTest('WHATSAPP')}
          />
        </div>
      </div>

      {/* MODAL CONFIGURATION */}
      {editingProvider && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600 font-bold">
                  <SlidersHorizontal className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Configurer {getProviderTitle(editingProvider)}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Paramètres et liaisons pour ce projet
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingProvider(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <div className="max-h-[70vh] overflow-y-auto p-5 space-y-4">
              {renderConfigFields(
                editingProvider,
                tempConfig,
                setTempConfig,
                tempSecrets,
                setTempSecrets,
                options,
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/50 px-5 py-3.5">
              <button
                type="button"
                onClick={() => setEditingProvider(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={savingProvider === editingProvider}
                onClick={saveConfigModal}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
              >
                {savingProvider === editingProvider ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                Enregistrer la configuration
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function IntegrationCard({
  icon,
  title,
  description,
  provider,
  integration,
  saving,
  testing,
  onToggle,
  onConfigure,
  onTest,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  provider: IntegrationProvider;
  integration?: AIStudioIntegrationDTO | undefined;
  saving: boolean;
  testing: boolean;
  onToggle: (enabled: boolean) => void;
  onConfigure: () => void;
  onTest: () => void;
}) {
  const isEnabled = integration?.enabled ?? false;
  const status = integration?.status ?? 'DISCONNECTED';

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs hover:border-slate-300 transition-all">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-700 border border-slate-100">
            {icon}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-bold text-slate-900">{title}</h4>
              <StatusBadge status={status} isEnabled={isEnabled} />
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{description}</p>
          </div>
        </div>

        {/* Toggle Switch */}
        <label className="relative inline-flex items-center cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={isEnabled}
            disabled={saving}
            onChange={(e) => onToggle(e.target.checked)}
            className="sr-only peer"
          />
          <div className="w-8 h-4 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-teal-600"></div>
        </label>
      </div>

      {isEnabled && (
        <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
            {integration?.lastTestedAt ? (
              <span>Dernier test : {new Date(integration.lastTestedAt).toLocaleDateString()}</span>
            ) : (
              <span>Non testé récemment</span>
            )}
            {integration?.lastError && (
              <span
                className="text-red-600 font-medium truncate max-w-[140px]"
                title={integration.lastError}
              >
                • {integration.lastError}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={testing}
              onClick={onTest}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
            >
              {testing ? (
                <Loader2 className="h-3 w-3 animate-spin text-teal-600" />
              ) : (
                <RefreshCw className="h-3 w-3 text-slate-500" />
              )}
              Tester
            </button>
            <button
              type="button"
              onClick={onConfigure}
              className="inline-flex items-center gap-1 rounded-lg bg-teal-50 border border-teal-200 px-2.5 py-1 text-[11px] font-bold text-teal-700 hover:bg-teal-100"
            >
              <SlidersHorizontal className="h-3 w-3" />
              Configurer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status, isEnabled }: { status: IntegrationStatus; isEnabled: boolean }) {
  if (!isEnabled) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-semibold text-slate-600 border border-slate-200">
        Désactivé
      </span>
    );
  }

  if (status === 'CONNECTED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-bold text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="h-2.5 w-2.5" />
        Connecté
      </span>
    );
  }

  if (status === 'ERROR') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[9px] font-bold text-red-700 border border-red-200">
        <AlertCircle className="h-2.5 w-2.5" />
        Erreur
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[9px] font-bold text-amber-700 border border-amber-200">
      <HelpCircle className="h-2.5 w-2.5" />À tester
    </span>
  );
}

function getProviderTitle(provider: IntegrationProvider): string {
  switch (provider) {
    case 'SYNCROLUM_CRM':
      return 'Contacts & CRM';
    case 'SYNCROLUM_PAYMENTS':
      return 'Paiements & Mobile Money';
    case 'SYNCROLUM_AUTOMATIONS':
      return 'Workflows & Automatisations';
    case 'SYNCROLUM_MLM':
      return 'Marketing Relationnel (MLM)';
    case 'SYNCROLUM_MEMBERSHIPS':
      return 'Espaces Membres & Formations';
    case 'WEBHOOK':
      return 'Webhook Sortant';
    case 'GOOGLE_ANALYTICS':
      return 'Google Analytics (GA4)';
    case 'GTM':
      return 'Google Tag Manager';
    case 'META_PIXEL':
      return 'Meta Pixel';
    case 'WHATSAPP':
      return 'WhatsApp Business';
    default:
      return provider;
  }
}

function getDefaultConfig(provider: IntegrationProvider): Record<string, any> {
  switch (provider) {
    case 'SYNCROLUM_CRM':
      return { autoTag: 'Prospect AI Studio', defaultStage: 'LEAD', createDeal: false };
    case 'SYNCROLUM_PAYMENTS':
      return { defaultCurrency: 'XOF', allowedGateways: ['BICTORYS'] };
    case 'SYNCROLUM_AUTOMATIONS':
      return { triggerWorkflowId: '' };
    case 'SYNCROLUM_MLM':
      return { sponsorQueryParam: 'ref' };
    case 'SYNCROLUM_MEMBERSHIPS':
      return { autoEnroll: true };
    case 'WEBHOOK':
      return { url: '', method: 'POST', timeoutMs: 5000 };
    case 'GOOGLE_ANALYTICS':
      return { measurementId: '', anonymizeIp: true };
    case 'GTM':
      return { containerId: '' };
    case 'META_PIXEL':
      return { pixelId: '', trackPageView: true };
    case 'WHATSAPP':
      return {
        phoneNumber: '+2250700000000',
        defaultMessage: 'Bonjour !',
        position: 'bottom-right',
      };
    default:
      return {};
  }
}

function renderConfigFields(
  provider: IntegrationProvider,
  config: Record<string, any>,
  setConfig: React.Dispatch<React.SetStateAction<Record<string, any>>>,
  secrets: Record<string, string>,
  setSecrets: React.Dispatch<React.SetStateAction<Record<string, string>>>,
  options: TenantOptions | null,
) {
  switch (provider) {
    case 'SYNCROLUM_CRM':
      return (
        <div className="space-y-3.5 text-xs">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Tag appliqué au contact :
            </label>
            <input
              type="text"
              value={config.autoTag || ''}
              onChange={(e) => setConfig({ ...config, autoTag: e.target.value })}
              placeholder="Ex: Prospect AI Studio, VIP..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Étape dans le CRM :
            </label>
            <select
              value={config.defaultStage || 'LEAD'}
              onChange={(e) => setConfig({ ...config, defaultStage: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white focus:border-teal-600 focus:outline-none"
            >
              <option value="LEAD">Prospect / Lead</option>
              <option value="PROSPECT">Qualifié</option>
              <option value="CUSTOMER">Client</option>
            </select>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.createDeal || false}
                onChange={(e) => setConfig({ ...config, createDeal: e.target.checked })}
                className="rounded border-slate-300 text-teal-600 focus:ring-teal-600"
              />
              <span className="text-xs font-semibold text-slate-800">
                Créer automatiquement une opportunité / deal
              </span>
            </label>
          </div>
        </div>
      );

    case 'SYNCROLUM_PAYMENTS':
      return (
        <div className="space-y-3.5 text-xs">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Devise principale :
            </label>
            <select
              value={config.defaultCurrency || 'XOF'}
              onChange={(e) => setConfig({ ...config, defaultCurrency: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white focus:border-teal-600 focus:outline-none"
            >
              <option value="XOF">FCFA (Franc CFA - UEMOA)</option>
              <option value="EUR">Euro (€)</option>
              <option value="USD">Dollar Américain ($)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Lier à un produit catalogue existant (optionnel) :
            </label>
            <select
              value={config.defaultProductId || ''}
              onChange={(e) => setConfig({ ...config, defaultProductId: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white focus:border-teal-600 focus:outline-none"
            >
              <option value="">-- Aucun (prix libre sur le bouton) --</option>
              {options?.products?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.amount} {p.currency})
                </option>
              ))}
            </select>
          </div>
        </div>
      );

    case 'SYNCROLUM_AUTOMATIONS':
      return (
        <div className="space-y-3.5 text-xs">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Workflow à déclencher :
            </label>
            <select
              value={config.triggerWorkflowId || ''}
              onChange={(e) => setConfig({ ...config, triggerWorkflowId: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white focus:border-teal-600 focus:outline-none"
            >
              <option value="">-- Sélectionner un workflow publié --</option>
              {options?.workflows?.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.status})
                </option>
              ))}
            </select>
          </div>
        </div>
      );

    case 'WEBHOOK':
      return (
        <div className="space-y-3.5 text-xs">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              URL du Webhook cible (HTTPS) :
            </label>
            <input
              type="url"
              required
              value={config.url || ''}
              onChange={(e) => setConfig({ ...config, url: e.target.value })}
              placeholder="https://hook.eu1.make.com/... ou https://api.domaine.com/webhook"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-teal-600 focus:outline-none font-mono"
            />
            <p className="text-[10px] text-slate-400 mt-1">
              Seules les URLs publiques sont acceptées (adresses privées et locales protégées par
              anti-SSRF).
            </p>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Clé secrète de signature HMAC (optionnel, chiffrée AES-256) :
            </label>
            <input
              type="password"
              value={secrets.secret || ''}
              onChange={(e) => setSecrets({ ...secrets, secret: e.target.value })}
              placeholder="•••••••• (laissez vide pour conserver le secret actuel)"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-teal-600 focus:outline-none font-mono"
            />
          </div>
        </div>
      );

    case 'GOOGLE_ANALYTICS':
      return (
        <div className="space-y-3.5 text-xs">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Identifiant de mesure GA4 :
            </label>
            <input
              type="text"
              required
              value={config.measurementId || ''}
              onChange={(e) =>
                setConfig({ ...config, measurementId: e.target.value.toUpperCase() })
              }
              placeholder="G-XXXXXXXXXX"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-teal-600 focus:outline-none font-mono"
            />
          </div>
          <div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.anonymizeIp !== false}
                onChange={(e) => setConfig({ ...config, anonymizeIp: e.target.checked })}
                className="rounded border-slate-300 text-teal-600 focus:ring-teal-600"
              />
              <span className="text-xs font-semibold text-slate-800">
                Anonymisation des adresses IP (recommandé RGPD)
              </span>
            </label>
          </div>
        </div>
      );

    case 'GTM':
      return (
        <div className="space-y-3.5 text-xs">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Identifiant de conteneur GTM :
            </label>
            <input
              type="text"
              required
              value={config.containerId || ''}
              onChange={(e) => setConfig({ ...config, containerId: e.target.value.toUpperCase() })}
              placeholder="GTM-XXXXXXX"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-teal-600 focus:outline-none font-mono"
            />
          </div>
        </div>
      );

    case 'META_PIXEL':
      return (
        <div className="space-y-3.5 text-xs">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Identifiant du Pixel Meta :
            </label>
            <input
              type="text"
              required
              value={config.pixelId || ''}
              onChange={(e) =>
                setConfig({ ...config, pixelId: e.target.value.replace(/[^0-9]/g, '') })
              }
              placeholder="123456789012345"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-teal-600 focus:outline-none font-mono"
            />
          </div>
          <div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.trackPageView !== false}
                onChange={(e) => setConfig({ ...config, trackPageView: e.target.checked })}
                className="rounded border-slate-300 text-teal-600 focus:ring-teal-600"
              />
              <span className="text-xs font-semibold text-slate-800">
                Activer le suivi automatique des pages vues (PageView)
              </span>
            </label>
          </div>
        </div>
      );

    case 'WHATSAPP':
      return (
        <div className="space-y-3.5 text-xs">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Numéro WhatsApp (avec indicatif pays, ex: +225...) :
            </label>
            <input
              type="tel"
              required
              value={config.phoneNumber || ''}
              onChange={(e) => setConfig({ ...config, phoneNumber: e.target.value })}
              placeholder="+2250700000000"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-teal-600 focus:outline-none font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Message d’ouverture pré-rempli :
            </label>
            <input
              type="text"
              value={config.defaultMessage || ''}
              onChange={(e) => setConfig({ ...config, defaultMessage: e.target.value })}
              placeholder="Bonjour, je vous contacte depuis votre site !"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Position du bouton flottant :
            </label>
            <select
              value={config.position || 'bottom-right'}
              onChange={(e) => setConfig({ ...config, position: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white focus:border-teal-600 focus:outline-none"
            >
              <option value="bottom-right">En bas à droite</option>
              <option value="bottom-left">En bas à gauche</option>
            </select>
          </div>
        </div>
      );

    default:
      return null;
  }
}
