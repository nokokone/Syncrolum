/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState } from 'react';
import {
  Key,
  Plus,
  Copy,
  Check,
  Trash2,
  Globe,
  Send,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { BUTTON_CLASSES } from '@/config/syncrolumDesignSystem';

interface ApiKeyItem {
  id: string;
  name: string;
  prefix: string;
  keyFull?: string;
  createdAt: string;
  lastUsedAt: string | null;
  status: 'ACTIVE' | 'REVOKED';
}

interface WebhookItem {
  id: string;
  targetUrl: string;
  events: string[];
  status: 'ACTIVE' | 'PAUSED';
  secret: string;
  createdAt: string;
}

const INITIAL_KEYS: ApiKeyItem[] = [
  {
    id: 'key-1',
    name: 'Passerelle Intégration Zapier',
    prefix: 'sk_live_sync_8921',
    keyFull: 'sk_live_sync_8921984210491823901248102941',
    createdAt: '10 Nov 2026',
    lastUsedAt: 'Il y a 14 min',
    status: 'ACTIVE',
  },
  {
    id: 'key-2',
    name: 'Connecteur ERP Externe',
    prefix: 'sk_live_erp_4021',
    keyFull: 'sk_live_erp_4021980219401824901820491824',
    createdAt: '22 Nov 2026',
    lastUsedAt: 'Hier à 17:30',
    status: 'ACTIVE',
  },
];

const INITIAL_WEBHOOKS: WebhookItem[] = [
  {
    id: 'wh-1',
    targetUrl: 'https://api.erp-partenaire.ci/syncrolum/events',
    events: ['contact.created', 'opportunity.stage_changed'],
    status: 'ACTIVE',
    secret: 'whsec_991823019284019284',
    createdAt: '15 Nov 2026',
  },
  {
    id: 'wh-2',
    targetUrl: 'https://hooks.zapier.com/hooks/catch/904128/sync',
    events: ['appointment.booked', 'payment.succeeded'],
    status: 'ACTIVE',
    secret: 'whsec_481029481029481029',
    createdAt: '24 Nov 2026',
  },
];

export function ApiKeysSettingsClient() {
  const { toast } = useToast();
  const [keys, setKeys] = useState<ApiKeyItem[]>(INITIAL_KEYS);
  const [webhooks, setWebhooks] = useState<WebhookItem[]>(INITIAL_WEBHOOKS);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modal Clé API
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');

  // Modal Webhook
  const [showWhModal, setShowWhModal] = useState(false);
  const [whUrl, setWhUrl] = useState('');
  const [selectedEvents, setSelectedEvents] = useState<string[]>(['contact.created']);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast('Clé copiée dans le presse-papier !', 'info');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCreateKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;

    const randomSuffix = Math.random().toString(36).substring(2, 10);
    const generatedKey = `sk_live_${randomSuffix}_${Date.now()}`;
    const newKey: ApiKeyItem = {
      id: `key-${Date.now()}`,
      name: newKeyName.trim(),
      prefix: generatedKey.substring(0, 16),
      keyFull: generatedKey,
      createdAt: 'Aujourd’hui',
      lastUsedAt: 'Jamais',
      status: 'ACTIVE',
    };

    setKeys([newKey, ...keys]);
    setNewKeyName('');
    setShowKeyModal(false);
    toast(`Clé API « ${newKey.name} » générée !`, 'success');
  };

  const handleRevokeKey = (id: string, name: string) => {
    setKeys(keys.map((k) => (k.id === id ? { ...k, status: 'REVOKED' } : k)));
    toast(`Clé API « ${name} » révoquée.`, 'info');
  };

  const handleCreateWebhook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!whUrl.trim()) return;

    const newWh: WebhookItem = {
      id: `wh-${Date.now()}`,
      targetUrl: whUrl.trim(),
      events: selectedEvents,
      status: 'ACTIVE',
      secret: `whsec_${Math.random().toString(36).substring(2, 16)}`,
      createdAt: 'Aujourd’hui',
    };

    setWebhooks([newWh, ...webhooks]);
    setWhUrl('');
    setShowWhModal(false);
    toast('Endpoint Webhook enregistré !', 'success');
  };

  const handleTestPing = (url: string) => {
    toast(`Ping de test envoyé vers ${url} (HTTP 200 OK)`, 'success');
  };

  return (
    <div className="space-y-8">
      {/* En-tête */}
      <div className="pb-4 border-b border-[#E3DDD2]">
        <h1 className="text-xl font-bold text-[#0E1512] flex items-center gap-2">
          <Key className="w-5 h-5 text-[#0B5D35]" />
          <span>Clés API & Webhooks</span>
        </h1>
        <p className="text-xs text-[#6E7A74] mt-0.5">
          Générez des identifiants d’accès programmatique sécurisés et recevez des notifications
          temps réel pour vos sous-comptes.
        </p>
      </div>

      {/* Section 1 : Clés API */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#0E1512]">Clés Secrètes du Sous-Compte</h2>
            <p className="text-xs text-[#6E7A74]">
              Utilisez ces clés dans le header <code>Authorization: Bearer sk_live_...</code> de vos
              appels HTTP.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowKeyModal(true)}
            className={`${BUTTON_CLASSES.primary} h-9 px-4 text-xs`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Générer une clé</span>
          </button>
        </div>

        <div className="bg-white border border-[#E3DDD2] rounded-[16px] overflow-hidden shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] text-xs">
          <div className="divide-y divide-[#E3DDD2]/70">
            {keys.map((k) => (
              <div
                key={k.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF8F4] transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#0E1512]">{k.name}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        k.status === 'ACTIVE'
                          ? 'bg-[#1FD67A]/15 text-[#0B5D35]'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {k.status === 'ACTIVE' ? 'Actif' : 'Révoqué'}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-[#4A5550] mt-1 flex items-center gap-2">
                    <span>{k.prefix}••••••••••••••••</span>
                    {k.status === 'ACTIVE' && (
                      <button
                        type="button"
                        onClick={() => handleCopy(k.id, k.keyFull || k.prefix)}
                        className="text-[#0B5D35] hover:underline inline-flex items-center gap-1 font-sans font-semibold text-[11px]"
                      >
                        {copiedId === k.id ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedId === k.id ? 'Copié' : 'Copier'}</span>
                      </button>
                    )}
                  </div>
                  <div className="text-[11px] text-[#6E7A74] mt-1">
                    Créée le {k.createdAt} • Dernier usage : {k.lastUsedAt || 'Jamais'}
                  </div>
                </div>

                {k.status === 'ACTIVE' && (
                  <button
                    type="button"
                    onClick={() => handleRevokeKey(k.id, k.name)}
                    className="self-start sm:self-center px-3 py-1.5 rounded-[10px] border border-rose-200 text-rose-700 hover:bg-rose-50 font-medium text-xs transition-colors"
                  >
                    Révoquer
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Section 2 : Endpoints Webhooks */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#0E1512]">Endpoints Webhooks</h2>
            <p className="text-xs text-[#6E7A74]">
              Recevez les événements Syncrolum (nouveau contact, changement d’étape, réservation,
              paiement) sur vos serveurs.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowWhModal(true)}
            className={`${BUTTON_CLASSES.secondary} h-9 px-4 text-xs`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Ajouter un webhook</span>
          </button>
        </div>

        <div className="bg-white border border-[#E3DDD2] rounded-[16px] overflow-hidden shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] text-xs">
          <div className="divide-y divide-[#E3DDD2]/70">
            {webhooks.map((wh) => (
              <div
                key={wh.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF8F4] transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Globe className="w-3.5 h-3.5 text-[#0B5D35]" />
                    <span className="font-mono font-semibold text-[#0E1512]">{wh.targetUrl}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#1FD67A]/15 text-[#0B5D35]">
                      Actif
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {wh.events.map((ev) => (
                      <span
                        key={ev}
                        className="px-2 py-0.5 rounded-full font-mono text-[10px] bg-[#FAF8F4] border border-[#E3DDD2] text-[#4A5550]"
                      >
                        {ev}
                      </span>
                    ))}
                  </div>
                  <div className="text-[11px] text-[#6E7A74]">
                    Signature secrète :{' '}
                    <code className="font-mono text-[#0E1512]">
                      {wh.secret.substring(0, 10)}••••
                    </code>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-center">
                  <button
                    type="button"
                    onClick={() => handleTestPing(wh.targetUrl)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#FAF8F4] border border-[#E3DDD2] text-[#0E1512] hover:bg-white font-medium text-xs transition-colors"
                  >
                    <Send className="w-3.5 h-3.5 text-[#0B5D35]" />
                    <span>Tester le ping</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal Création Clé API */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-[#E3DDD2] rounded-[20px] max-w-md w-full p-6 space-y-4 shadow-2xl text-xs">
            <h2 className="text-base font-bold text-[#0E1512]">Générer une Clé Secrète</h2>
            <form onSubmit={handleCreateKey} className="space-y-4">
              <div className="space-y-1">
                <label className="block font-semibold text-[#0E1512]">
                  Nom de l’application ou intégration *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Zapier Prod, Make CRM, Export Comptabilité..."
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  className="w-full px-3 py-2 rounded-[10px] bg-[#FAF8F4] border border-[#E3DDD2] text-[#0E1512]"
                />
              </div>

              <div className="p-3 rounded-[12px] bg-[#FAF8F4] border border-[#E3DDD2] text-[11px] text-[#4A5550] space-y-1">
                <div className="font-semibold text-[#0E1512] flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0B5D35]" />
                  <span>Portée et sécurité</span>
                </div>
                <p>
                  Cette clé aura accès aux contacts, opportunités et déclencheurs de ce sous-compte
                  uniquement.
                </p>
              </div>

              <div className="pt-3 border-t border-[#E3DDD2] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowKeyModal(false)}
                  className={`${BUTTON_CLASSES.secondary} h-9 px-4 text-xs`}
                >
                  Annuler
                </button>
                <button type="submit" className={`${BUTTON_CLASSES.primary} h-9 px-4 text-xs`}>
                  Créer la clé
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Création Webhook */}
      {showWhModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-[#E3DDD2] rounded-[20px] max-w-md w-full p-6 space-y-4 shadow-2xl text-xs">
            <h2 className="text-base font-bold text-[#0E1512]">Ajouter un Endpoint Webhook</h2>
            <form onSubmit={handleCreateWebhook} className="space-y-4">
              <div className="space-y-1">
                <label className="block font-semibold text-[#0E1512]">
                  URL de destination (HTTPS) *
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://mon-serveur.com/api/syncrolum-webhook"
                  value={whUrl}
                  onChange={(e) => setWhUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-[10px] bg-[#FAF8F4] border border-[#E3DDD2] text-[#0E1512]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-semibold text-[#0E1512]">
                  Événements déclencheurs
                </label>
                <div className="space-y-1 max-h-36 overflow-y-auto p-2 rounded-[10px] bg-[#FAF8F4] border border-[#E3DDD2]">
                  {[
                    { id: 'contact.created', label: 'Contact créé' },
                    { id: 'contact.updated', label: 'Contact mis à jour' },
                    { id: 'opportunity.stage_changed', label: 'Changement d’étape pipeline' },
                    { id: 'appointment.booked', label: 'Rendez-vous planifié' },
                    { id: 'payment.succeeded', label: 'Paiement réussi' },
                  ].map((ev) => (
                    <label key={ev.id} className="flex items-center gap-2 cursor-pointer py-0.5">
                      <input
                        type="checkbox"
                        checked={selectedEvents.includes(ev.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedEvents([...selectedEvents, ev.id]);
                          } else {
                            setSelectedEvents(selectedEvents.filter((item) => item !== ev.id));
                          }
                        }}
                        className="accent-[#0E1512] w-3.5 h-3.5"
                      />
                      <span className="text-[11px] text-[#0E1512] font-mono">{ev.id}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-[#E3DDD2] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowWhModal(false)}
                  className={`${BUTTON_CLASSES.secondary} h-9 px-4 text-xs`}
                >
                  Annuler
                </button>
                <button type="submit" className={`${BUTTON_CLASSES.primary} h-9 px-4 text-xs`}>
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
