'use client';

import { useState, useEffect } from 'react';
import {
  Plug,
  CreditCard,
  Users,
  GitBranch,
  CheckCircle2,
  AlertCircle,
  Save,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';

type IntegrationItem = {
  id?: string;
  type: string;
  name: string;
  enabled: boolean;
  configJson: any;
};

export function AIStudioIntegrationsTab({
  projectId,
}: {
  projectId: string;
}) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // CRM Config
  const [crmEnabled, setCrmEnabled] = useState(true);
  const [crmTag, setCrmTag] = useState('Prospect AI Studio');
  const [crmPipelineStage, setCrmPipelineStage] = useState('LEAD');

  // Payments Config
  const [payEnabled, setPayEnabled] = useState(true);
  const [payGateway, setPayGateway] = useState<'BICTORYS' | 'STRIPE' | 'BOTH'>('BICTORYS');
  const [payCurrency, setPayCurrency] = useState('XOF');

  // Workflows Config
  const [workflowEnabled, setWorkflowEnabled] = useState(false);
  const [workflowName, setWorkflowName] = useState('Email de Bienvenue Immédiat');

  useEffect(() => {
    async function fetchIntegrations() {
      setLoading(true);
      try {
        const res = await api<{ integrations?: IntegrationItem[] }>(
          `/api/syncrolum/ai-studio/projects/${projectId}/integrations`
        );
        const list = res.integrations || [];
        const crm = list.find((i) => i.type === 'CRM_FORM');
        if (crm) {
          setCrmEnabled(crm.enabled);
          setCrmTag(crm.configJson?.tag || 'Prospect AI Studio');
          setCrmPipelineStage(crm.configJson?.pipelineStage || 'LEAD');
        }

        const pay = list.find((i) => i.type === 'PAYMENTS');
        if (pay) {
          setPayEnabled(pay.enabled);
          setPayGateway(pay.configJson?.gateway || 'BICTORYS');
          setPayCurrency(pay.configJson?.currency || 'XOF');
        }

        const wf = list.find((i) => i.type === 'AUTOMATION');
        if (wf) {
          setWorkflowEnabled(wf.enabled);
          setWorkflowName(wf.configJson?.workflowName || 'Email de Bienvenue Immédiat');
        }
      } catch {
        // Defaults stay
      } finally {
        setLoading(false);
      }
    }
    void fetchIntegrations();
  }, [projectId]);

  async function handleSaveIntegrations() {
    setSaving(true);
    try {
      await Promise.all([
        api(`/api/syncrolum/ai-studio/projects/${projectId}/integrations`, {
          method: 'POST',
          body: {
            serviceType: 'CRM_FORM',
            name: 'Intégration Contacts & Tags CRM',
            enabled: crmEnabled,
            configJson: { tag: crmTag, pipelineStage: crmPipelineStage },
          },
        }),
        api(`/api/syncrolum/ai-studio/projects/${projectId}/integrations`, {
          method: 'POST',
          body: {
            serviceType: 'PAYMENTS',
            name: 'Passerelles de Paiements Africains & Stripe',
            enabled: payEnabled,
            configJson: { gateway: payGateway, currency: payCurrency },
          },
        }),
        api(`/api/syncrolum/ai-studio/projects/${projectId}/integrations`, {
          method: 'POST',
          body: {
            serviceType: 'AUTOMATION',
            name: 'Déclencheur Workflow Syncrolum',
            enabled: workflowEnabled,
            configJson: { workflowName },
          },
        }),
      ]);

      toast('Intégrations sauvegardées avec succès !', 'success');
    } catch {
      toast('Erreur lors de la sauvegarde des intégrations.', 'error');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex h-48 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-teal-600" />
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6">
      {/* CRM Integration Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
              <Users className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900">CRM & Contacts</h4>
              <p className="text-[10px] text-slate-500">Capture automatique des prospects</p>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={crmEnabled}
              onChange={(e) => setCrmEnabled(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-8 h-4 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-teal-600"></div>
          </label>
        </div>

        {crmEnabled && (
          <div className="space-y-2.5 pt-2 border-t border-slate-100 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Tag appliqué au contact :
              </label>
              <input
                type="text"
                value={crmTag}
                onChange={(e) => setCrmTag(e.target.value)}
                placeholder="Ex: Prospect AI Studio, VIP..."
                className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Étape dans le pipeline d&apos;opportunités :
              </label>
              <select
                value={crmPipelineStage}
                onChange={(e) => setCrmPipelineStage(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs bg-white focus:border-teal-600 focus:outline-none"
              >
                <option value="LEAD">Nouveau Lead / Prospect</option>
                <option value="QUALIFIED">Qualifié / Audit Réservé</option>
                <option value="CUSTOMER">Client Payant</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Payments Integration Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <CreditCard className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900">Passerelles de Paiements</h4>
              <p className="text-[10px] text-slate-500">Wave, Orange Money, MTN & CB</p>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={payEnabled}
              onChange={(e) => setPayEnabled(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-8 h-4 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-teal-600"></div>
          </label>
        </div>

        {payEnabled && (
          <div className="space-y-2.5 pt-2 border-t border-slate-100 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Passerelles activées :
              </label>
              <select
                value={payGateway}
                onChange={(e) => setPayGateway(e.target.value as any)}
                className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs bg-white focus:border-teal-600 focus:outline-none"
              >
                <option value="BICTORYS">Bictorys (Wave, Orange Money, MTN MoMo)</option>
                <option value="STRIPE">Stripe (Cartes Bancaires Internationales)</option>
                <option value="BOTH">Multi-passerelles (Mobile Money + CB Stripe)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Devise d&apos;encaissement :
              </label>
              <select
                value={payCurrency}
                onChange={(e) => setPayCurrency(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs bg-white focus:border-teal-600 focus:outline-none"
              >
                <option value="XOF">FCFA (Franc CFA - UEMOA)</option>
                <option value="EUR">Euro (€)</option>
                <option value="USD">Dollar Américain ($)</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Automations Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
              <GitBranch className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900">Workflows & Automatisations</h4>
              <p className="text-[10px] text-slate-500">Déclencher une séquence après action</p>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={workflowEnabled}
              onChange={(e) => setWorkflowEnabled(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-8 h-4 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-teal-600"></div>
          </label>
        </div>

        {workflowEnabled && (
          <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Workflow à exécuter :
            </label>
            <input
              type="text"
              value={workflowName}
              onChange={(e) => setWorkflowName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:border-teal-600 focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* Save Button */}
      <button
        type="button"
        disabled={saving}
        onClick={handleSaveIntegrations}
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-700 transition shadow-xs disabled:opacity-50"
      >
        {saving ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Enregistrement...</span>
          </>
        ) : (
          <>
            <Save className="h-4 w-4" />
            <span>Enregistrer les Connexions</span>
          </>
        )}
      </button>
    </div>
  );
}
