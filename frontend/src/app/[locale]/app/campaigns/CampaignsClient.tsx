'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import {
  Megaphone,
  Plus,
  Pencil,
  Trash2,
  Mail,
  MessageSquare,
  Smartphone,
  Send,
  Loader2,
} from 'lucide-react';

type Campaign = {
  id: string;
  name: string;
  channel: 'EMAIL' | 'SMS' | 'WHATSAPP';
  status: string;
  subject: string | null;
  content: string | null;
  scheduledAt: string | null;
  sentAt: string | null;
  createdAt: string;
};

const CHANNEL_ICON = { EMAIL: Mail, SMS: Smartphone, WHATSAPP: MessageSquare } as const;
const STATUS_COLORS: Record<string, string> = {
  DRAFT: 'bg-ink-100 text-ink-700',
  SCHEDULED: 'bg-brand-50 text-brand-700',
  SENDING: 'bg-amber-100 text-amber-700',
  SENT: 'bg-success/10 text-success',
  PAUSED: 'bg-amber-100 text-amber-700',
  CANCELLED: 'bg-danger/10 text-danger',
};

export function CampaignsClient() {
  const [items, setItems] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [deleting, setDeleting] = useState<Campaign | null>(null);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [confirmSend, setConfirmSend] = useState<Campaign | null>(null);
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  function flash(t: typeof toast) {
    setToast(t);
    if (t) window.setTimeout(() => setToast(null), 3500);
  }

  async function sendNow(c: Campaign) {
    setSendingId(c.id);
    try {
      const res = await api<{ recipientCount: number }>(`/api/syncrolum/campaigns/${c.id}/send`, {
        method: 'POST',
      });
      flash({
        kind: 'success',
        text: `Campagne envoyée à ${res.recipientCount} destinataire${res.recipientCount > 1 ? 's' : ''}.`,
      });
      void load();
    } catch (err) {
      let msg = "Impossible d'envoyer la campagne.";
      if (err instanceof ApiError) {
        if (err.code === 'NO_RECIPIENTS')
          msg = 'Aucun contact avec email dans votre CRM pour cette campagne.';
        else if (err.code === 'MISSING_SUBJECT_OR_CONTENT') msg = 'Objet ou contenu manquant.';
        else if (err.code === 'ALREADY_SENT') msg = 'Cette campagne a déjà été envoyée.';
        else if (err.code === 'CHANNEL_NOT_SUPPORTED')
          msg = 'Seules les campagnes Email sont envoyables pour le moment.';
      }
      flash({ kind: 'error', text: msg });
    } finally {
      setSendingId(null);
      setConfirmSend(null);
    }
  }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ items: Campaign[] }>('/api/syncrolum/campaigns');
      setItems(data.items);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function handleDelete() {
    if (!deleting) return;
    try {
      await api(`/api/syncrolum/campaigns/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      void load();
    } catch {
      /* silent */
    }
  }

  return (
    <div className="p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Campagnes</h1>
          <p className="mt-1 text-sm text-ink-600">
            Email, SMS et WhatsApp — préparez et planifiez vos campagnes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
          className="btn btn-primary"
        >
          <Plus className="h-4 w-4" />
          Nouvelle campagne
        </button>
      </div>

      {toast && (
        <div
          role="status"
          className={`mt-5 rounded-md px-3 py-2 text-sm ${
            toast.kind === 'success' ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'
          }`}
        >
          {toast.text}
        </div>
      )}

      <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <strong>Mode brouillon&nbsp;:</strong> l'envoi réel sera activé en même temps que
        l'intégration SMS / WhatsApp. Les campagnes email, elles, s'enverront via Resend à
        l'activation. En attendant, vous pouvez préparer vos campagnes et leur contenu.
      </div>

      {loading ? (
        <div className="card mt-6 p-12 text-center text-ink-500">Chargement…</div>
      ) : items.length === 0 ? (
        <div className="card mt-6 flex flex-col items-center justify-center p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <Megaphone className="h-6 w-6" />
          </div>
          <h2 className="mt-5 text-lg font-semibold text-ink-900">Aucune campagne</h2>
          <p className="mt-2 text-sm text-ink-600">
            Créez votre première campagne pour toucher vos contacts.
          </p>
        </div>
      ) : (
        <ul className="mt-6 space-y-2">
          {items.map((c) => {
            const Icon = CHANNEL_ICON[c.channel] || Mail;
            return (
              <li key={c.id} className="card group flex items-start gap-4 p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-ink-900">{c.name}</p>
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[c.status]}`}
                    >
                      {c.status}
                    </span>
                    <span className="rounded-full bg-ink-100 px-2 py-0.5 text-xs font-medium text-ink-600">
                      {c.channel}
                    </span>
                  </div>
                  {c.subject && (
                    <p className="mt-1 text-xs text-ink-600">
                      <span className="font-medium">Objet&nbsp;:</span> {c.subject}
                    </p>
                  )}
                  {c.content && (
                    <p className="mt-1 line-clamp-2 text-xs text-ink-500">{c.content}</p>
                  )}
                  <p className="mt-2 text-xs text-ink-500">
                    Créée le {new Date(c.createdAt).toLocaleDateString('fr-FR')}
                    {c.scheduledAt &&
                      ` · Programmée le ${new Date(c.scheduledAt).toLocaleString('fr-FR')}`}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {c.channel === 'EMAIL' && c.status !== 'SENT' && c.status !== 'SENDING' && (
                    <button
                      type="button"
                      onClick={() => setConfirmSend(c)}
                      disabled={sendingId === c.id}
                      className="inline-flex items-center gap-1 rounded-md bg-brand-600 px-2.5 py-1 text-xs font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-50"
                      title="Envoyer maintenant"
                    >
                      {sendingId === c.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      Envoyer
                    </button>
                  )}
                  <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(c);
                        setShowForm(true);
                      }}
                      className="rounded p-1.5 text-ink-500 hover:bg-ink-100 hover:text-ink-900"
                      aria-label="Éditer"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(c)}
                      className="rounded p-1.5 text-ink-500 hover:bg-danger/10 hover:text-danger"
                      aria-label="Supprimer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <CampaignForm
        open={showForm}
        onClose={() => setShowForm(false)}
        campaign={editing}
        onSaved={() => {
          setShowForm(false);
          void load();
        }}
      />
      <ConfirmDelete
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        itemLabel={deleting?.name || 'cette campagne'}
      />
      <Modal
        open={!!confirmSend}
        onClose={() => setConfirmSend(null)}
        title="Envoyer la campagne ?"
      >
        <p className="text-sm text-ink-700">
          La campagne <strong>{confirmSend?.name}</strong> sera envoyée à{' '}
          <strong>tous les contacts de votre CRM qui ont une adresse email</strong>. Cette action
          est irréversible.
        </p>
        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={() => setConfirmSend(null)}
            className="btn btn-secondary flex-1"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={() => confirmSend && sendNow(confirmSend)}
            disabled={!!sendingId}
            className="btn btn-primary flex-1"
          >
            {sendingId ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Envoyer
          </button>
        </div>
      </Modal>
    </div>
  );
}

function CampaignForm({
  open,
  onClose,
  campaign,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  campaign: Campaign | null;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [channel, setChannel] = useState<Campaign['channel']>(campaign?.channel ?? 'EMAIL');

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const f = new FormData(e.currentTarget);
    const payload = {
      name: String(f.get('name') || '').trim(),
      channel: channel,
      subject: String(f.get('subject') || '').trim() || null,
      content: String(f.get('content') || '').trim() || null,
    };
    try {
      if (campaign) {
        await api(`/api/syncrolum/campaigns/${campaign.id}`, { method: 'PATCH', body: payload });
      } else {
        await api('/api/syncrolum/campaigns', { method: 'POST', body: payload });
      }
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? `Erreur: ${err.code}` : 'Une erreur est survenue.');
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={campaign ? 'Modifier la campagne' : 'Nouvelle campagne'}
      maxWidth="lg"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Nom *</label>
          <input required name="name" defaultValue={campaign?.name ?? ''} className="input" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Canal</label>
          <div className="flex gap-2">
            {(['EMAIL', 'SMS', 'WHATSAPP'] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setChannel(c)}
                className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                  channel === c
                    ? 'border-brand-500 bg-brand-50 text-brand-800'
                    : 'border-ink-200 text-ink-700 hover:border-ink-300'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        {channel === 'EMAIL' && (
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Objet</label>
            <input name="subject" defaultValue={campaign?.subject ?? ''} className="input" />
          </div>
        )}
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">
            {channel === 'EMAIL' ? 'Contenu HTML' : 'Message'}
          </label>
          <textarea
            name="content"
            rows={6}
            defaultValue={campaign?.content ?? ''}
            className="input resize-y font-mono text-xs"
            placeholder={
              channel === 'EMAIL'
                ? '<p>Bonjour {{firstName}},</p><p>Votre message…</p>'
                : 'Bonjour, …'
            }
          />
        </div>

        {error && <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn btn-secondary flex-1">
            Annuler
          </button>
          <button type="submit" disabled={saving} className="btn btn-primary flex-1">
            {saving ? 'Enregistrement…' : campaign ? 'Mettre à jour' : 'Créer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
