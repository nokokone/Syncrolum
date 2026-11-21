'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, Copy, Check, Loader2, X, Activity } from 'lucide-react';

export interface WebhookEndpointItem {
  id: string;
  url: string;
  events: string[];
  isActive: boolean;
  createdAt: string;
}

export function WebhooksSection() {
  const [endpoints, setEndpoints] = useState<WebhookEndpointItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [selectedEvents, setSelectedEvents] = useState<string[]>([
    'DELIVERED',
    'OPENED',
    'CLICKED',
    'BOUNCED',
    'COMPLAINED',
  ]);
  const [creating, setCreating] = useState(false);
  const [createdSecret, setCreatedSecret] = useState<string | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);

  const loadEndpoints = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/syncrolum/emails/webhooks');
      if (res.ok) {
        const d = await res.json();
        setEndpoints(d.endpoints || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEndpoints();
  }, [loadEndpoints]);

  const handleToggleEvent = (ev: string) => {
    setSelectedEvents((prev) => (prev.includes(ev) ? prev.filter((e) => e !== ev) : [...prev, ev]));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    setCreating(true);
    try {
      const res = await fetch('/api/syncrolum/emails/webhooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, events: selectedEvents }),
      });
      if (res.ok) {
        const d = await res.json();
        setCreatedSecret(d.secret);
        setUrl('');
        void loadEndpoints();
      }
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce point de terminaison webhook ?')) return;
    try {
      await fetch(`/api/syncrolum/emails/webhooks?id=${id}`, { method: 'DELETE' });
      void loadEndpoints();
    } catch {
      alert('Erreur lors de la suppression');
    }
  };

  const handleCopySecret = () => {
    if (createdSecret) {
      navigator.clipboard.writeText(createdSecret);
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2000);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <Activity className="w-4 h-4 text-indigo-600" />
            Webhooks Temps Réel (Façon Resend / Postmark)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Recevez des notifications instantanées signées HMAC-SHA256 (`X-Syncrolum-Signature`)
            pour automatiser vos tunnels dans n8n ou Zapier.
          </p>
        </div>

        <button
          onClick={() => {
            setIsAddOpen(true);
            setCreatedSecret(null);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>+ Ajouter un Webhook</span>
        </button>
      </div>

      {/* Secret nouvellement créé */}
      {createdSecret && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-2">
          <div className="flex items-center justify-between font-bold text-amber-900">
            <span>Secret de signature Webhook (HMAC-SHA256)</span>
            <span className="text-[10px] uppercase bg-amber-200 text-amber-800 px-2 py-0.5 rounded font-black">
              À copier maintenant
            </span>
          </div>
          <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-amber-200 font-mono">
            <span className="truncate">{createdSecret}</span>
            <button
              onClick={handleCopySecret}
              className="text-amber-700 hover:text-amber-900 p-1 cursor-pointer"
            >
              {copiedSecret ? (
                <Check className="w-4 h-4 text-emerald-600" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      )}

      {/* Modale d'ajout */}
      {isAddOpen && (
        <form
          onSubmit={handleCreate}
          className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/50 space-y-4 text-xs"
        >
          <div className="flex items-center justify-between">
            <span className="font-bold text-indigo-900">Configurer un nouveau webhook</span>
            <button
              type="button"
              onClick={() => setIsAddOpen(false)}
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">
              URL de destination (HTTPS requis) *
            </label>
            <input
              type="url"
              required
              placeholder="https://n8n.votredomaine.com/webhook/syncrolum-emails"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1.5">Événements déclencheurs</label>
            <div className="flex flex-wrap gap-2">
              {['DELIVERED', 'OPENED', 'CLICKED', 'BOUNCED', 'COMPLAINED', 'UNSUBSCRIBED'].map(
                (ev) => (
                  <button
                    key={ev}
                    type="button"
                    onClick={() => handleToggleEvent(ev)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                      selectedEvents.includes(ev)
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {ev}
                  </button>
                ),
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsAddOpen(false)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-white cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={creating}
              className="px-4 py-1.5 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 flex items-center gap-1 cursor-pointer"
            >
              {creating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Enregistrer le webhook</span>
            </button>
          </div>
        </form>
      )}

      {/* Liste des endpoints */}
      {loading ? (
        <div className="py-8 text-center text-slate-400 text-xs">
          <Loader2 className="w-5 h-5 animate-spin mx-auto mb-1 text-indigo-600" />
          Chargement des webhooks...
        </div>
      ) : endpoints.length === 0 ? (
        <div className="p-8 text-center text-xs text-slate-500 border border-slate-100 rounded-xl bg-slate-50">
          Aucun webhook configuré. Ajoutez une URL pour recevoir les notifications d’ouverture,
          clics et rebonds en temps réel.
        </div>
      ) : (
        <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
          {endpoints.map((ep) => (
            <div
              key={ep.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-xs font-bold text-slate-900 truncate">
                    {ep.url}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-emerald-50 text-emerald-700">
                    Actif
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  {ep.events.map((ev) => (
                    <span
                      key={ev}
                      className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600"
                    >
                      {ev}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => handleDelete(ep.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition cursor-pointer"
                  title="Supprimer ce webhook"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
