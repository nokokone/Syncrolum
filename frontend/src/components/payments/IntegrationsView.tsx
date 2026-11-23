'use client';

import React, { useState } from 'react';
import {
  CreditCard,
  Smartphone,
  Building2,
  Settings,
  Zap,
  Globe,
  Lock,
  X,
  Loader2,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

export interface GatewayConfigItem {
  provider: 'BICTORYS' | 'SASPAY' | 'STRIPE' | 'PAYPAL' | 'MANUAL';
  id?: string | null;
  mode: 'LIVE' | 'SANDBOX';
  isEnabled: boolean;
  isDefault: boolean;
  credentials?: Record<string, string>;
  settings?: Record<string, unknown>;
  updatedAt?: string | null;
}

interface IntegrationsViewProps {
  configs: GatewayConfigItem[];
  onRefresh: () => void;
}

const GATEWAY_METADATA = {
  BICTORYS: {
    name: 'Bictorys Mobile Money',
    category: 'Afrique de l’Ouest & Centrale',
    description: 'Acceptez Wave, Orange Money, MTN MoMo et Free Money en XOF sans friction.',
    icon: Smartphone,
    color: 'text-teal-600 bg-teal-50 border-teal-200',
    fields: [
      { key: 'apiKey', label: 'Clé API publique (Public Key)' },
      { key: 'secretKey', label: 'Clé secrète (Secret Key)' },
      { key: 'webhookSecret', label: 'Secret Webhook' },
    ],
    docUrl: 'https://docs.bictorys.com',
  },
  SASPAY: {
    name: 'SasPay Gateway',
    category: 'Mobile Money alternatif',
    description:
      'Passerelle multi-opérateurs Moov Money, MTN, Orange Money pour l’UEMOA et la CEMAC.',
    icon: Zap,
    color: 'text-amber-600 bg-amber-50 border-amber-200',
    fields: [
      { key: 'merchantId', label: 'ID Marchand (Merchant ID)' },
      { key: 'apiKey', label: 'Clé API' },
      { key: 'secretKey', label: 'Clé secrète' },
    ],
    docUrl: 'https://saspay.me',
  },
  STRIPE: {
    name: 'Stripe Checkout & Billing',
    category: 'Cartes bancaires internationales',
    description: 'Encaissez Visa, Mastercard, Apple Pay et Google Pay dans plus de 135 devises.',
    icon: CreditCard,
    color: 'text-slate-700 bg-slate-100 border-slate-200',
    fields: [
      { key: 'publishableKey', label: 'Clé publiable (pk_live / pk_test)' },
      { key: 'secretKey', label: 'Clé secrète (sk_live / sk_test)' },
      { key: 'webhookSecret', label: 'Secret de signature Webhook (whsec_...)' },
    ],
    docUrl: 'https://dashboard.stripe.com/apikeys',
  },
  PAYPAL: {
    name: 'PayPal Commerce',
    category: 'Portefeuille mondial',
    description:
      'Paiements rapides via compte PayPal et cartes bancaires pour clients internationaux.',
    icon: Globe,
    color: 'text-sky-600 bg-sky-50 border-sky-200',
    fields: [
      { key: 'clientId', label: 'Client ID' },
      { key: 'clientSecret', label: 'Secret Key' },
    ],
    docUrl: 'https://developer.paypal.com',
  },
  MANUAL: {
    name: 'Paiements Manuels & Virements',
    category: 'Hors ligne / Direct',
    description:
      'Encaissez par virement bancaire, chèque ou espèces à la livraison avec validation manuelle.',
    icon: Building2,
    color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
    fields: [
      { key: 'bankDetails', label: 'Coordonnées bancaires (IBAN, BIC, Titulaire)' },
      { key: 'instructions', label: 'Instructions transmises au client sur la facture' },
    ],
    docUrl: '#',
  },
} as const;

export function IntegrationsView({ configs, onRefresh }: IntegrationsViewProps) {
  const [selectedProvider, setSelectedProvider] = useState<keyof typeof GATEWAY_METADATA | null>(
    null,
  );

  // Form states inside modal
  const [mode, setMode] = useState<'LIVE' | 'SANDBOX'>('SANDBOX');
  const [isEnabled, setIsEnabled] = useState(false);
  const [isDefault, setIsDefault] = useState(false);
  const [credentials, setCredentials] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openConfigModal = (prov: keyof typeof GATEWAY_METADATA) => {
    const existing = configs.find((c) => c.provider === prov);
    setSelectedProvider(prov);
    setMode(existing?.mode || 'SANDBOX');
    setIsEnabled(existing?.isEnabled ?? false);
    setIsDefault(existing?.isDefault ?? false);
    setCredentials(existing?.credentials || {});
    setError(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProvider) return;

    setSaving(true);
    setError(null);

    try {
      const res = await fetch('/api/syncrolum/payments/integrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: selectedProvider,
          mode,
          isEnabled,
          isDefault,
          credentials,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Erreur lors de la configuration');
      }

      setSelectedProvider(null);
      onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur imprévue');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-bold text-slate-900">
          Passerelles de Paiement & Encaissements
        </h2>
        <p className="text-xs text-slate-500">
          Connectez vos comptes marchands pour activer les paiements Mobile Money (Wave, Orange
          Money), cartes et virements
        </p>
      </div>

      {/* Cartes Passerelles */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {(Object.keys(GATEWAY_METADATA) as Array<keyof typeof GATEWAY_METADATA>).map((prov) => {
          const meta = GATEWAY_METADATA[prov];
          const Icon = meta.icon;
          const conf = configs.find((c) => c.provider === prov);
          const isConfigured = Boolean(conf?.isEnabled);

          return (
            <div
              key={prov}
              className={`bg-white rounded-2xl border p-6 flex flex-col justify-between shadow-sm transition-all hover:shadow-md ${
                conf?.isDefault ? 'border-teal-500 ring-2 ring-teal-500/20' : 'border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center border ${meta.color}`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {conf?.isDefault && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 uppercase tracking-wide">
                        Par défaut
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                        isConfigured
                          ? conf?.mode === 'LIVE'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {isConfigured
                        ? conf?.mode === 'LIVE'
                          ? 'En direct (Live)'
                          : 'Test (Sandbox)'
                        : 'Non connecté'}
                    </span>
                  </div>
                </div>

                <h3 className="text-sm font-bold text-slate-900 mb-1">{meta.name}</h3>
                <p className="text-[11px] font-semibold text-teal-700 uppercase tracking-wider mb-2">
                  {meta.category}
                </p>
                <p className="text-xs text-slate-600 line-clamp-3 mb-4">{meta.description}</p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <a
                  href={meta.docUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1"
                >
                  Documentation <ExternalLink className="w-3 h-3" />
                </a>

                <button
                  type="button"
                  onClick={() => openConfigModal(prov)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors flex items-center gap-1.5 cursor-pointer ${
                    isConfigured
                      ? 'border-slate-300 hover:bg-slate-50 text-slate-800'
                      : 'border-teal-600 bg-teal-50 hover:bg-teal-100 text-teal-800'
                  }`}
                >
                  <Settings className="w-3.5 h-3.5" />
                  {isConfigured ? 'Configurer' : 'Connecter'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal de Configuration Passerelle */}
      {selectedProvider && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto"
          onClick={() => setSelectedProvider(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 max-w-lg w-full text-slate-800 space-y-5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Configuration {GATEWAY_METADATA[selectedProvider].name}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Identifiants de sécurité chiffrés AES-256
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedProvider(null)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              {/* Statut & Mode */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800">Activer cette passerelle</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isEnabled}
                      onChange={(e) => setIsEnabled(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-teal-600"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                  <span className="font-semibold text-slate-800">
                    Environnement d&apos;exécution
                  </span>
                  <div className="flex gap-1 p-0.5 bg-slate-200/70 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setMode('SANDBOX')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                        mode === 'SANDBOX' ? 'bg-white text-teal-800 shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      Test (Sandbox)
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('LIVE')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                        mode === 'LIVE' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      Production (Live)
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                  <span className="font-semibold text-slate-800">Passerelle par défaut</span>
                  <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-600">
                    <input
                      type="checkbox"
                      checked={isDefault}
                      onChange={(e) => setIsDefault(e.target.checked)}
                      className="rounded text-teal-600 focus:ring-teal-500"
                    />
                    Sélectionnée en priorité
                  </label>
                </div>
              </div>

              {/* Champs de clés API */}
              <div className="space-y-3">
                {GATEWAY_METADATA[selectedProvider].fields.map((f) => (
                  <div key={f.key}>
                    <label className="block font-semibold text-slate-700 mb-1">{f.label}</label>
                    <input
                      type="text"
                      value={credentials[f.key] || ''}
                      onChange={(e) => setCredentials({ ...credentials, [f.key]: e.target.value })}
                      placeholder={
                        credentials[f.key]?.includes('••••')
                          ? 'Identifiant déjà configuré'
                          : 'Saisir la clé...'
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 font-mono text-[11px]"
                    />
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setSelectedProvider(null)}
                  className="px-3 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-semibold shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  Enregistrer les paramètres
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
