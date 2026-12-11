'use client';

import React, { useState, useEffect } from 'react';
import { PlugZap, CheckCircle2, AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

interface IntegrationItem {
  provider: string;
  name: string;
  category: string;
  status: 'CONNECTED' | 'DISCONNECTED' | 'ERROR';
  updatedAt?: string | null;
}

export function IntegrationsSettingsClient() {
  const { toast } = useToast();
  const [integrations, setIntegrations] = useState<IntegrationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadIntegrations = async () => {
    setLoading(true);
    try {
      const res = await api<{ integrations: IntegrationItem[] }>(
        '/api/syncrolum/settings/integrations',
      );
      setIntegrations(res?.integrations || []);
    } catch {
      toast('Impossible de charger les intégrations', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadIntegrations();
  }, []);

  const handleToggle = async (provider: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'CONNECTED' ? 'DISCONNECTED' : 'CONNECTED';
    try {
      await api('/api/syncrolum/settings/integrations', {
        method: 'PUT',
        body: { provider, status: nextStatus },
      });
      toast(`Intégration ${provider} mise à jour (${nextStatus})`, 'success');
      void loadIntegrations();
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la mise à jour', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <PlugZap className="w-5 h-5 text-teal-700" />
          <span>Intégrations & Passerelles Tierces</span>
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Connectez vos comptes publicitaires, passerelles de paiement, webhooks et automatisations
          externes.
        </p>
      </div>

      {loading ? (
        <div className="py-20 flex items-center justify-center text-teal-700">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {integrations.map((item) => {
            const connected = item.status === 'CONNECTED';
            return (
              <div
                key={item.provider}
                className="p-5 bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col justify-between space-y-4 hover:border-teal-200 transition"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      {item.category}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        connected
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {connected ? <CheckCircle2 className="w-3 h-3 text-emerald-600" /> : null}
                      <span>{connected ? 'Connecté' : 'Déconnecté'}</span>
                    </span>
                  </div>

                  <h3 className="text-xs font-bold text-slate-900">{item.name}</h3>
                </div>

                <div className="pt-2 border-t border-slate-100 flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleToggle(item.provider, item.status)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      connected
                        ? 'bg-slate-100 text-slate-700 hover:bg-red-50 hover:text-red-600'
                        : 'bg-teal-600 text-white hover:bg-teal-700'
                    }`}
                  >
                    {connected ? 'Déconnecter' : 'Connecter'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
