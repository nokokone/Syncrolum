'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  ShieldAlert,
  Sliders,
  Cpu,
  Layers,
  Users,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Search,
  Plus,
  ArrowUpRight,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  Database,
  Building2,
  Save,
  KeyRound,
  FileCode,
  Globe,
  Zap,
} from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';

type Tab = 'overview' | 'providers' | 'quotas' | 'tenants' | 'incidents';

export function AIStudioSuperadminClient({ locale }: { locale: string }) {
  const router = useRouter();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Données Globales
  const [overview, setOverview] = useState<any>(null);
  const [config, setConfig] = useState<any>(null);
  const [quotas, setQuotas] = useState<any[]>([]);
  const [tenants, setTenants] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [tenantSearch, setTenantSearch] = useState('');

  // Clés API formulaire
  const [apiKeys, setApiKeys] = useState<{
    openrouterApiKey: string;
    geminiApiKey: string;
    anthropicApiKey: string;
    openaiApiKey: string;
  }>({
    openrouterApiKey: '',
    geminiApiKey: '',
    anthropicApiKey: '',
    openaiApiKey: '',
  });

  // Modal Ajustement Tenant
  const [selectedTenant, setSelectedTenant] = useState<any | null>(null);
  const [bonusInput, setBonusInput] = useState<number>(0);
  const [customQuotaInput, setCustomQuotaInput] = useState<{
    monthlyCredits?: number | undefined;
    maxProjects?: number | undefined;
    maxPublishedPages?: number | undefined;
    maxCustomDomains?: number | undefined;
  }>({});

  const loadData = useCallback(async () => {
    try {
      setRefreshing(true);
      const [ovRes, cfgRes, qRes, tRes, tmplRes] = await Promise.all([
        fetch('/api/superadmin/ai-studio/overview'),
        fetch('/api/superadmin/ai-studio/config'),
        fetch('/api/superadmin/ai-studio/quotas'),
        fetch('/api/superadmin/ai-studio/tenants'),
        fetch('/api/superadmin/ai-studio/templates'),
      ]);

      if (ovRes.status === 403 || cfgRes.status === 403) {
        toast('Accès refusé. Privilèges SuperAdmin requis.', 'error');
        router.push(`/${locale}/app/dashboard`);
        return;
      }

      const [ov, cfg, q, t, tmpl] = await Promise.all([
        ovRes.json().catch(() => ({})),
        cfgRes.json().catch(() => ({})),
        qRes.json().catch(() => ({})),
        tRes.json().catch(() => ({})),
        tmplRes.json().catch(() => ({})),
      ]);

      if (ov.overview) setOverview(ov.overview);
      if (cfg.config) {
        setConfig(cfg.config);
      }
      if (Array.isArray(q.quotas)) setQuotas(q.quotas);
      if (Array.isArray(t.tenants)) setTenants(t.tenants);
      if (Array.isArray(tmpl.templates)) setTemplates(tmpl.templates);
    } catch (err: any) {
      toast('Erreur lors du chargement des données de gouvernance.', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [locale, router, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Bascule globale On/Off
  async function toggleGlobalKillSwitch() {
    if (!config) return;
    const nextState = !config.isGlobalEnabled;
    try {
      const res = await fetch('/api/superadmin/ai-studio/config', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isGlobalEnabled: nextState }),
      });
      const data = await res.json();
      if (data.success) {
        setConfig(data.config);
        toast(
          nextState
            ? 'Syncrolum AI Studio réactivé pour tous les tenants !'
            : 'Mode maintenance activé : Syncrolum AI Studio est en pause globale.',
          nextState ? 'success' : 'info',
        );
      } else {
        toast(data.error || 'Erreur lors de la mise à jour.', 'error');
      }
    } catch {
      toast('Erreur de communication avec le serveur.', 'error');
    }
  }

  // Sauvegarde Configuration Fournisseurs & Clés
  async function saveConfig() {
    try {
      const payload: any = {
        defaultProvider: config.defaultProvider,
        defaultGenerationModel: config.defaultGenerationModel,
        defaultRevisionModel: config.defaultRevisionModel,
        defaultTemperature: Number(config.defaultTemperature) || 0.7,
      };

      if (apiKeys.openrouterApiKey.trim())
        payload.openrouterApiKey = apiKeys.openrouterApiKey.trim();
      if (apiKeys.geminiApiKey.trim()) payload.geminiApiKey = apiKeys.geminiApiKey.trim();
      if (apiKeys.anthropicApiKey.trim()) payload.anthropicApiKey = apiKeys.anthropicApiKey.trim();
      if (apiKeys.openaiApiKey.trim()) payload.openaiApiKey = apiKeys.openaiApiKey.trim();

      const res = await fetch('/api/superadmin/ai-studio/config', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        setConfig(data.config);
        setApiKeys({
          openrouterApiKey: '',
          geminiApiKey: '',
          anthropicApiKey: '',
          openaiApiKey: '',
        });
        toast('Configuration des modèles et clés API enregistrée en toute sécurité !', 'success');
      } else {
        toast(data.error || 'Erreur lors de l’enregistrement.', 'error');
      }
    } catch {
      toast('Impossible d’enregistrer la configuration.', 'error');
    }
  }

  // Sauvegarde Quota Plan
  async function saveQuota(plan: string, updatedValues: any) {
    try {
      const res = await fetch('/api/superadmin/ai-studio/quotas', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan, ...updatedValues }),
      });
      const data = await res.json();
      if (data.success) {
        setQuotas((prev) => prev.map((q) => (q.plan === plan ? data.quota : q)));
        toast(`Quotas du forfait ${plan} mis à jour avec succès !`, 'success');
      } else {
        toast(data.error || 'Erreur lors de la mise à jour.', 'error');
      }
    } catch {
      toast('Erreur lors de la mise à jour du quota.', 'error');
    }
  }

  // Bascule Statut Tenant
  async function toggleTenantStatus(orgId: string, currentStatus: boolean) {
    try {
      const res = await fetch(`/api/superadmin/ai-studio/tenants/${orgId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isEnabled: !currentStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setTenants((prev) =>
          prev.map((t) =>
            t.organizationId === orgId
              ? {
                  ...t,
                  isEnabled: !currentStatus,
                  suspensionReason: !currentStatus ? null : 'Suspendu par le SuperAdmin',
                }
              : t,
          ),
        );
        toast(
          !currentStatus
            ? 'Accès AI Studio réactivé pour ce tenant.'
            : 'Tenant suspendu pour Syncrolum AI Studio.',
          !currentStatus ? 'success' : 'info',
        );
      }
    } catch {
      toast('Erreur lors de la modification du tenant.', 'error');
    }
  }

  // Sauvegarde Bonus / Surcharge Tenant
  async function saveTenantOverride() {
    if (!selectedTenant) return;
    try {
      const payload: any = {
        bonusCredits: Number(bonusInput) || 0,
      };
      if (Object.keys(customQuotaInput).length > 0) {
        payload.customQuotasJson = customQuotaInput;
      }

      const res = await fetch(
        `/api/superadmin/ai-studio/tenants/${selectedTenant.organizationId}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json();
      if (data.success) {
        setTenants((prev) =>
          prev.map((t) =>
            t.organizationId === selectedTenant.organizationId
              ? {
                  ...t,
                  bonusCredits: data.override.bonusCredits,
                  customQuotasJson: data.override.customQuotasJson,
                }
              : t,
          ),
        );
        setSelectedTenant(null);
        toast('Surcharges et crédits bonus appliqués avec succès !', 'success');
      }
    } catch {
      toast('Erreur lors de l’attribution.', 'error');
    }
  }

  const filteredTenants = tenants.filter(
    (t) =>
      t.organizationName?.toLowerCase().includes(tenantSearch.toLowerCase()) ||
      t.organizationSlug?.toLowerCase().includes(tenantSearch.toLowerCase()) ||
      t.organizationId?.toLowerCase().includes(tenantSearch.toLowerCase()),
  );

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="h-8 w-8 animate-spin text-teal-600" />
          <p className="text-sm font-medium text-slate-600">
            Chargement de la console SuperAdmin...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      {/* Top Banner & Header */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700 border border-teal-200">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Console Root Owner
                </span>
                <span className="text-xs text-slate-500">• Syncrolum AI Studio v1.0</span>
              </div>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Gouvernance, Quotas & Monétisation IA
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Supervision multi-tenant, gestion des passerelles IA sécurisées, forfaits et quotas
                dynamiques.
              </p>
            </div>

            <div className="flex items-center gap-3">
              {/* Interrupteur Kill-Switch Global */}
              <button
                type="button"
                onClick={toggleGlobalKillSwitch}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition shadow-xs border ${
                  config?.isGlobalEnabled
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                    : 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                }`}
              >
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    config?.isGlobalEnabled ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                  }`}
                />
                <span>
                  {config?.isGlobalEnabled
                    ? 'Service Actif Globalement'
                    : 'Service en Pause Maintenance'}
                </span>
              </button>

              <button
                type="button"
                onClick={loadData}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 shadow-2xs transition"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-teal-600' : ''}`}
                />
                <span>Actualiser</span>
              </button>
            </div>
          </div>

          {/* Navigation par Onglets */}
          <div className="mt-6 flex border-b border-slate-200 gap-6">
            {[
              { id: 'overview', label: "Vue d'ensemble", icon: Layers },
              { id: 'providers', label: 'Fournisseurs & Clés IA', icon: Cpu },
              { id: 'quotas', label: 'Quotas & Forfaits', icon: Sliders },
              { id: 'tenants', label: 'Tenants & Crédits', icon: Users },
              { id: 'incidents', label: 'Incidents & Modèles', icon: AlertTriangle },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as Tab)}
                  className={`flex items-center gap-2 pb-3 text-sm font-semibold transition border-b-2 ${
                    isActive
                      ? 'border-teal-600 text-teal-700'
                      : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Corps des Onglets */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {/* ============================================================== */}
        {/* ONGLET 1 : VUE D'ENSEMBLE                                      */}
        {/* ============================================================== */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* 4 KPIs Globaux */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    Tenants Actifs
                  </span>
                  <div className="rounded-lg bg-teal-50 p-2 text-teal-600">
                    <Building2 className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3 text-2xl font-black text-slate-900">
                  {overview?.totalTenants ?? tenants.length}
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  <span>Isolation stricte par organisation</span>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    Crédits (Ce mois)
                  </span>
                  <div className="rounded-lg bg-teal-50 p-2 text-teal-600">
                    <Zap className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3 text-2xl font-black text-slate-900">
                  {overview?.totalCreditsCharged?.toLocaleString('fr-FR') ?? 0}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Moyenne :{' '}
                  {(overview?.totalCreditsCharged / Math.max(tenants.length, 1)).toFixed(1)} par
                  tenant
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    Projets Créés
                  </span>
                  <div className="rounded-lg bg-teal-50 p-2 text-teal-600">
                    <Sparkles className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3 text-2xl font-black text-slate-900">
                  {overview?.totalProjects ?? 0}
                </div>
                <div className="mt-1 text-xs text-emerald-600 font-medium">
                  Architecture 4 couches validée
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    Incidents (24h)
                  </span>
                  <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3 text-2xl font-black text-slate-900">
                  {overview?.incidents24h ?? 0}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Journalisés dans AIStudioIncidentLog
                </div>
              </div>
            </div>

            {/* Architecture & Sécurité du Moteur */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
                <h3 className="text-base font-bold text-slate-900">État de la Passerelle IA</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Orchestration et sécurisation des appels d&apos;inférence multi-fournisseurs.
                </p>

                <div className="mt-6 space-y-4">
                  <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white border border-slate-200 text-teal-600 font-black text-xs">
                        PRI
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          Fournisseur Actif
                        </div>
                        <div className="text-xs text-slate-500 capitalize">
                          {config?.defaultProvider || 'OpenRouter'}
                        </div>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="h-3 w-3" /> Opérationnel
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white border border-slate-200 text-teal-600 font-black text-xs">
                        ENC
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          Chiffrement des Secrets
                        </div>
                        <div className="text-xs text-slate-500">
                          AES-256-GCM actif — Clés jamais transmises au client
                        </div>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700 border border-teal-200">
                      <Lock className="h-3 w-3" /> Chiffré au repos
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white border border-slate-200 text-teal-600 font-black text-xs">
                        ISO
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          Sandboxing & Déploiement
                        </div>
                        <div className="text-xs text-slate-500">
                          Hébergement public sous sous-domaine isolé et iframe sandboxed
                        </div>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="h-3 w-3" /> Isolation Stricte
                    </span>
                  </div>
                </div>
              </div>

              {/* Raccourcis & Santé */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs flex flex-col justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Actions SuperAdmin</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Raccourcis rapides d&apos;administration
                  </p>

                  <div className="mt-4 space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setActiveTab('providers')}
                      className="w-full flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                    >
                      <span className="flex items-center gap-2">
                        <KeyRound className="h-4 w-4 text-teal-600" /> Configurer les clés API
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('quotas')}
                      className="w-full flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                    >
                      <span className="flex items-center gap-2">
                        <Sliders className="h-4 w-4 text-teal-600" /> Ajuster les quotas par plan
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('tenants')}
                      className="w-full flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                    >
                      <span className="flex items-center gap-2">
                        <Zap className="h-4 w-4 text-teal-600" /> Offrir des crédits bonus
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                    </button>
                  </div>
                </div>

                <div className="mt-6 rounded-xl border border-teal-100 bg-teal-50/50 p-3 text-xs text-teal-800">
                  <div className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" /> Syncrolum Compliance
                  </div>
                  <div className="mt-1 text-slate-600">
                    Les quotas sont vérifiés avant toute génération ou publication par le
                    quota-enforcer.
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* ONGLET 2 : FOURNISSEURS & CLÉS IA                              */}
        {/* ============================================================== */}
        {activeTab === 'providers' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Passerelle IA & Modèles par Défaut
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Sélectionnez le fournisseur principal et les modèles utilisés pour la génération
                    et retouche.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={saveConfig}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 transition shadow-2xs"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Enregistrer les Paramètres</span>
                </button>
              </div>

              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                    Fournisseur par Défaut
                  </label>
                  <select
                    value={config?.defaultProvider || 'openrouter'}
                    onChange={(e) => setConfig({ ...config, defaultProvider: e.target.value })}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 focus:border-teal-500 focus:bg-white focus:outline-hidden"
                  >
                    <option value="openrouter">OpenRouter (Agrégateur recommandé)</option>
                    <option value="gemini">Google Gemini (Direct)</option>
                    <option value="anthropic">Anthropic Claude (Direct)</option>
                    <option value="openai">OpenAI (Direct)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                    Modèle de Génération (Initial)
                  </label>
                  <input
                    type="text"
                    value={config?.defaultGenerationModel || 'claude-3-7-sonnet'}
                    onChange={(e) =>
                      setConfig({ ...config, defaultGenerationModel: e.target.value })
                    }
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 focus:border-teal-500 focus:bg-white focus:outline-hidden"
                    placeholder="ex: claude-3-7-sonnet"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                    Modèle de Retouche / Chat
                  </label>
                  <input
                    type="text"
                    value={config?.defaultRevisionModel || 'gemini-2.5-flash'}
                    onChange={(e) => setConfig({ ...config, defaultRevisionModel: e.target.value })}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 focus:border-teal-500 focus:bg-white focus:outline-hidden"
                    placeholder="ex: gemini-2.5-flash"
                  />
                </div>
              </div>
            </div>

            {/* Saisie Sécurisée des Clés API */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
              <div className="border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-teal-600" />
                  <h3 className="text-base font-bold text-slate-900">
                    Coffre-fort des Clés API Fournisseurs
                  </h3>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Les clés sont chiffrées en AES-256-GCM avant stockage en base PostgreSQL. Elles ne
                  sont jamais affichées en clair.
                </p>
              </div>

              <div className="mt-6 space-y-5">
                {/* OpenRouter */}
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-800">Clé OpenRouter</span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      Actuel : {config?.openrouterApiKey || 'Non configuré'}
                    </span>
                  </div>
                  <input
                    type="password"
                    placeholder="Entrez une nouvelle clé sk-or-v1-..."
                    value={apiKeys.openrouterApiKey}
                    onChange={(e) => setApiKeys({ ...apiKeys, openrouterApiKey: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-800 focus:border-teal-500 focus:outline-hidden"
                  />
                </div>

                {/* Gemini */}
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-800">Clé Google Gemini</span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      Actuel : {config?.geminiApiKey || 'Non configuré'}
                    </span>
                  </div>
                  <input
                    type="password"
                    placeholder="Entrez une nouvelle clé AIza..."
                    value={apiKeys.geminiApiKey}
                    onChange={(e) => setApiKeys({ ...apiKeys, geminiApiKey: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-800 focus:border-teal-500 focus:outline-hidden"
                  />
                </div>

                {/* Anthropic */}
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-800">Clé Anthropic Claude</span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      Actuel : {config?.anthropicApiKey || 'Non configuré'}
                    </span>
                  </div>
                  <input
                    type="password"
                    placeholder="Entrez une nouvelle clé sk-ant-api03-..."
                    value={apiKeys.anthropicApiKey}
                    onChange={(e) => setApiKeys({ ...apiKeys, anthropicApiKey: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-800 focus:border-teal-500 focus:outline-hidden"
                  />
                </div>

                {/* OpenAI */}
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-800">Clé OpenAI</span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      Actuel : {config?.openaiApiKey || 'Non configuré'}
                    </span>
                  </div>
                  <input
                    type="password"
                    placeholder="Entrez une nouvelle clé sk-proj-..."
                    value={apiKeys.openaiApiKey}
                    onChange={(e) => setApiKeys({ ...apiKeys, openaiApiKey: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-800 focus:border-teal-500 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* ONGLET 3 : QUOTAS & FORFAITS                                   */}
        {/* ============================================================== */}
        {activeTab === 'quotas' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
              <div className="border-b border-slate-100 pb-4">
                <h3 className="text-base font-bold text-slate-900">
                  Grille des Quotas par Forfait
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ces valeurs sont appliquées automatiquement à chaque tenant selon son plan
                  d&apos;abonnement. Les tarifs ne sont pas figés en dur.
                </p>
              </div>

              <div className="mt-6 overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-600 font-bold uppercase tracking-wider">
                      <th className="py-3 px-4">Plan</th>
                      <th className="py-3 px-4">Crédits / Mois</th>
                      <th className="py-3 px-4">Max Projets</th>
                      <th className="py-3 px-4">Max Pages Publiées</th>
                      <th className="py-3 px-4">Max Domaines Custom</th>
                      <th className="py-3 px-4">Export Code</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {quotas.map((q) => (
                      <tr key={q.id || q.plan} className="hover:bg-slate-50/50 transition">
                        <td className="py-3 px-4 font-bold text-slate-900 flex items-center gap-2">
                          <span className="inline-block h-2 w-2 rounded-full bg-teal-600" />
                          <span>{q.plan}</span>
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="number"
                            value={q.monthlyCredits}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setQuotas(
                                quotas.map((item) =>
                                  item.plan === q.plan ? { ...item, monthlyCredits: val } : item,
                                ),
                              );
                            }}
                            className="w-24 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold focus:border-teal-500 focus:outline-hidden"
                          />
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="number"
                            value={q.maxProjects}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setQuotas(
                                quotas.map((item) =>
                                  item.plan === q.plan ? { ...item, maxProjects: val } : item,
                                ),
                              );
                            }}
                            className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold focus:border-teal-500 focus:outline-hidden"
                          />
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="number"
                            value={q.maxPublishedPages}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setQuotas(
                                quotas.map((item) =>
                                  item.plan === q.plan ? { ...item, maxPublishedPages: val } : item,
                                ),
                              );
                            }}
                            className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold focus:border-teal-500 focus:outline-hidden"
                          />
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="number"
                            value={q.maxCustomDomains}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setQuotas(
                                quotas.map((item) =>
                                  item.plan === q.plan ? { ...item, maxCustomDomains: val } : item,
                                ),
                              );
                            }}
                            className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold focus:border-teal-500 focus:outline-hidden"
                          />
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => {
                              const next = !q.canExportCode;
                              setQuotas(
                                quotas.map((item) =>
                                  item.plan === q.plan ? { ...item, canExportCode: next } : item,
                                ),
                              );
                            }}
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold border transition ${
                              q.canExportCode
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-slate-100 text-slate-500 border-slate-200'
                            }`}
                          >
                            {q.canExportCode ? 'Autorisé' : 'Bloqué'}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => saveQuota(q.plan, q)}
                            className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-teal-700 transition"
                          >
                            <Save className="h-3 w-3" />
                            <span>Sauvegarder</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* ONGLET 4 : TENANTS & CRÉDITS                                    */}
        {/* ============================================================== */}
        {activeTab === 'tenants' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Gouvernance Multi-Tenant</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Surveillez la consommation individuelle, appliquez des blocages ciblés et
                    attribuez des crédits bonus.
                  </p>
                </div>

                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={tenantSearch}
                    onChange={(e) => setTenantSearch(e.target.value)}
                    placeholder="Rechercher une organisation..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs font-medium text-slate-800 focus:border-teal-500 focus:bg-white focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="mt-6 overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-600 font-bold uppercase tracking-wider">
                      <th className="py-3 px-4">Organisation</th>
                      <th className="py-3 px-4">Forfait</th>
                      <th className="py-3 px-4">Statut AI Studio</th>
                      <th className="py-3 px-4">Crédits (Mois)</th>
                      <th className="py-3 px-4">Crédits Bonus</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredTenants.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-400 text-xs">
                          Aucune organisation trouvée.
                        </td>
                      </tr>
                    ) : (
                      filteredTenants.map((t) => (
                        <tr key={t.organizationId} className="hover:bg-slate-50/50 transition">
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900">{t.organizationName}</div>
                            <div className="text-[11px] text-slate-400 font-mono">
                              {t.organizationSlug || t.organizationId}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                              {t.plan || 'STARTER'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <button
                              type="button"
                              onClick={() => toggleTenantStatus(t.organizationId, t.isEnabled)}
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold border transition ${
                                t.isEnabled
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : 'bg-rose-50 text-rose-800 border-rose-200'
                              }`}
                            >
                              {t.isEnabled ? 'Actif' : 'Suspendu'}
                            </button>
                          </td>
                          <td className="py-3 px-4 font-bold text-slate-900">
                            {t.creditsChargedThisMonth || 0}
                          </td>
                          <td className="py-3 px-4 font-bold text-teal-700">
                            +{t.bonusCredits || 0}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedTenant(t);
                                setBonusInput(t.bonusCredits || 0);
                                setCustomQuotaInput(t.customQuotasJson || {});
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition shadow-2xs"
                            >
                              <Sliders className="h-3 w-3 text-teal-600" />
                              <span>Ajuster / Bonus</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Modal d'Ajustement Tenant */}
            {selectedTenant && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
                <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="text-base font-bold text-slate-900">
                      Ajuster : {selectedTenant.organizationName}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSelectedTenant(null)}
                      className="rounded-lg p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="mt-4 space-y-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                        Crédits Bonus Spécifiques
                      </label>
                      <p className="text-[11px] text-slate-500 mb-1.5">
                        S&apos;ajoutent immédiatement au solde mensuel sans impacter le forfait
                        standard.
                      </p>
                      <input
                        type="number"
                        value={bonusInput}
                        onChange={(e) => setBonusInput(Number(e.target.value))}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-teal-800 focus:border-teal-500 focus:bg-white focus:outline-hidden"
                      />
                    </div>

                    <div className="pt-2 border-t border-slate-100">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                        Surcharge de Quotas (Optionnel)
                      </label>
                      <p className="text-[11px] text-slate-500 mb-2">
                        Définit des plafonds sur-mesure pour ce client.
                      </p>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <span className="text-[11px] text-slate-600 font-medium">
                            Max Projets
                          </span>
                          <input
                            type="number"
                            placeholder="Par défaut"
                            value={customQuotaInput.maxProjects ?? ''}
                            onChange={(e) =>
                              setCustomQuotaInput({
                                ...customQuotaInput,
                                maxProjects: e.target.value ? Number(e.target.value) : undefined,
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-semibold focus:border-teal-500 focus:bg-white focus:outline-hidden"
                          />
                        </div>

                        <div>
                          <span className="text-[11px] text-slate-600 font-medium">
                            Max Domaines
                          </span>
                          <input
                            type="number"
                            placeholder="Par défaut"
                            value={customQuotaInput.maxCustomDomains ?? ''}
                            onChange={(e) =>
                              setCustomQuotaInput({
                                ...customQuotaInput,
                                maxCustomDomains: e.target.value
                                  ? Number(e.target.value)
                                  : undefined,
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-semibold focus:border-teal-500 focus:bg-white focus:outline-hidden"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex justify-end gap-3 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setSelectedTenant(null)}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      Annuler
                    </button>
                    <button
                      type="button"
                      onClick={saveTenantOverride}
                      className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 shadow-2xs"
                    >
                      Appliquer les Modifications
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* ONGLET 5 : INCIDENTS & MODÈLES                                 */}
        {/* ============================================================== */}
        {activeTab === 'incidents' && (
          <div className="space-y-6">
            {/* Journal des Incidents AI Studio */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
              <div className="border-b border-slate-100 pb-4">
                <h3 className="text-base font-bold text-slate-900">
                  Journal d&apos;Audit & Incidents IA
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Traçabilité des blocages de quotas, erreurs de passerelle et alertes de sécurité
                  (AIStudioIncidentLog).
                </p>
              </div>

              <div className="mt-6 overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-600 font-bold uppercase tracking-wider">
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Organisation</th>
                      <th className="py-3 px-4">Action</th>
                      <th className="py-3 px-4">Sévérité</th>
                      <th className="py-3 px-4">Message / Cause</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {overview?.recentIncidents?.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-400 text-xs">
                          Aucun incident enregistré. Tous les systèmes sont au vert.
                        </td>
                      </tr>
                    ) : (
                      overview?.recentIncidents?.map((inc: any) => (
                        <tr key={inc.id} className="hover:bg-slate-50/50 transition">
                          <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                            {new Date(inc.createdAt).toLocaleString('fr-FR')}
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-slate-700">
                            {inc.organizationId.slice(0, 14)}...
                          </td>
                          <td className="py-3 px-4 font-bold text-slate-900">{inc.action}</td>
                          <td className="py-3 px-4">
                            <span
                              className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                                inc.severity === 'ERROR'
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                  : inc.severity === 'WARN'
                                    ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                    : 'bg-teal-50 text-teal-700 border border-teal-200'
                              }`}
                            >
                              {inc.severity}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-700">{inc.errorMessage}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Modèles Officiels du Marketplace */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
              <div className="border-b border-slate-100 pb-4">
                <h3 className="text-base font-bold text-slate-900">
                  Bibliothèque des Modèles Officiels
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {templates.length} modèle(s) présent(s) dans le Marketplace public.
                </p>
              </div>

              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {templates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 text-xs">{tpl.name}</span>
                      <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-700 border border-teal-200">
                        {tpl.category}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 line-clamp-2">
                      {tpl.description}
                    </p>
                    <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-200/60">
                      <span>{tpl.useCount || 0} instanciations</span>
                      <span className="text-emerald-700 font-bold">Officiel</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
