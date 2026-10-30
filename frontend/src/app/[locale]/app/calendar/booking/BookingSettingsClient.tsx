'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import {
  ArrowLeft,
  CalendarCheck,
  Copy,
  Check,
  Save,
  Loader2,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

type Day = { open: string; close: string; enabled: boolean };
type Weekly = {
  monday: Day;
  tuesday: Day;
  wednesday: Day;
  thursday: Day;
  friday: Day;
  saturday: Day;
  sunday: Day;
};
type Settings = {
  id: string;
  enabled: boolean;
  pageTitle: string | null;
  pageDescription: string | null;
  slotMinutes: number;
  bufferMinutes: number;
  maxDaysAhead: number;
  minHoursNotice: number;
  timezone: string;
  weekly: Weekly;
};

const DEFAULT_WEEKLY: Weekly = {
  monday: { open: '09:00', close: '17:00', enabled: true },
  tuesday: { open: '09:00', close: '17:00', enabled: true },
  wednesday: { open: '09:00', close: '17:00', enabled: true },
  thursday: { open: '09:00', close: '17:00', enabled: true },
  friday: { open: '09:00', close: '17:00', enabled: true },
  saturday: { open: '09:00', close: '13:00', enabled: false },
  sunday: { open: '09:00', close: '13:00', enabled: false },
};

const DAY_LABEL: Array<[keyof Weekly, string]> = [
  ['monday', 'Lundi'],
  ['tuesday', 'Mardi'],
  ['wednesday', 'Mercredi'],
  ['thursday', 'Jeudi'],
  ['friday', 'Vendredi'],
  ['saturday', 'Samedi'],
  ['sunday', 'Dimanche'],
];

type Toast = { kind: 'success' | 'error'; text: string } | null;

export function BookingSettingsClient({ orgSlug }: { orgSlug: string }) {
  const [draft, setDraft] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<Toast>(null);

  function flash(t: Toast) {
    setToast(t);
    if (t) window.setTimeout(() => setToast(null), 3500);
  }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ settings: Settings | null }>('/api/syncrolum/booking-settings');
      setDraft(
        data.settings ?? {
          id: '',
          enabled: true,
          pageTitle: null,
          pageDescription: null,
          slotMinutes: 30,
          bufferMinutes: 0,
          maxDaysAhead: 14,
          minHoursNotice: 2,
          timezone: 'Africa/Dakar',
          weekly: DEFAULT_WEEKLY,
        },
      );
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function save() {
    if (!draft) return;
    setSaving(true);
    try {
      await api('/api/syncrolum/booking-settings', {
        method: 'PUT',
        body: {
          enabled: draft.enabled,
          pageTitle: draft.pageTitle,
          pageDescription: draft.pageDescription,
          slotMinutes: draft.slotMinutes,
          bufferMinutes: draft.bufferMinutes,
          maxDaysAhead: draft.maxDaysAhead,
          minHoursNotice: draft.minHoursNotice,
          timezone: draft.timezone,
          weekly: draft.weekly,
        },
      });
      flash({ kind: 'success', text: 'Paramètres enregistrés.' });
      void load();
    } catch {
      flash({ kind: 'error', text: 'Enregistrement impossible.' });
    } finally {
      setSaving(false);
    }
  }

  const publicUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/book/${orgSlug}`
      : `/book/${orgSlug}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* silent */
    }
  }

  if (loading || !draft) {
    return (
      <div className="flex min-h-[200px] items-center justify-center p-8 text-ink-500">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  function updateDay(key: keyof Weekly, patch: Partial<Day>) {
    setDraft((d) =>
      d ? { ...d, weekly: { ...d.weekly, [key]: { ...d.weekly[key], ...patch } } } : d,
    );
  }

  return (
    <div className="p-8">
      <Link
        href="/app/calendar"
        className="inline-flex items-center gap-1 text-sm text-ink-500 hover:text-ink-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Calendrier
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
            <CalendarCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-ink-900">Prise de rendez-vous publique</h1>
            <p className="mt-1 text-sm text-ink-600">
              Vos prospects réservent eux-mêmes sur vos créneaux disponibles.
            </p>
          </div>
        </div>
        <button type="button" onClick={save} disabled={saving} className="btn btn-primary">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Enregistrer
        </button>
      </div>

      <div className="mt-6 rounded-xl border border-brand-200 bg-brand-50/50 p-4">
        <p className="text-sm font-medium text-ink-900">Votre lien de prise de rendez-vous</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <code className="flex-1 rounded-md bg-white px-3 py-2 text-xs text-ink-700">
            {publicUrl}
          </code>
          <button type="button" onClick={copyLink} className="btn btn-secondary">
            {copied ? (
              <>
                <Check className="h-4 w-4 text-success" />
                Copié
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copier
              </>
            )}
          </button>
          <a
            href={publicUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary"
          >
            <ExternalLink className="h-4 w-4" />
            Ouvrir
          </a>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className={`mt-5 flex items-center gap-2 rounded-md px-3 py-2 text-sm ${
            toast.kind === 'success' ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'
          }`}
        >
          {toast.kind === 'success' ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          {toast.text}
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <h2 className="text-lg font-semibold text-ink-900">Général</h2>
          <div className="mt-4 space-y-4">
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={draft.enabled}
                onChange={(e) => setDraft((d) => ({ ...d!, enabled: e.target.checked }))}
                className="h-4 w-4"
              />
              <span className="text-sm font-medium text-ink-800">
                Activer la page publique de réservation
              </span>
            </label>
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-800">
                Titre de la page (optionnel)
              </label>
              <input
                type="text"
                className="input"
                value={draft.pageTitle ?? ''}
                onChange={(e) => setDraft((d) => ({ ...d!, pageTitle: e.target.value || null }))}
                maxLength={200}
                placeholder="Réservez votre appel de 30 minutes"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-800">
                Description (optionnel)
              </label>
              <textarea
                className="input"
                rows={3}
                value={draft.pageDescription ?? ''}
                onChange={(e) =>
                  setDraft((d) => ({ ...d!, pageDescription: e.target.value || null }))
                }
                maxLength={500}
                placeholder="Expliquez à votre prospect ce qui va se passer."
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-800">Fuseau horaire</label>
              <select
                className="input"
                value={draft.timezone}
                onChange={(e) => setDraft((d) => ({ ...d!, timezone: e.target.value }))}
              >
                {[
                  'Africa/Dakar',
                  'Africa/Abidjan',
                  'Africa/Lagos',
                  'Africa/Casablanca',
                  'Africa/Nairobi',
                  'Europe/Paris',
                  'Europe/London',
                  'America/New_York',
                  'America/Los_Angeles',
                  'UTC',
                ].map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section className="card p-6">
          <h2 className="text-lg font-semibold text-ink-900">Format des créneaux</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-800">Durée (minutes)</label>
              <select
                className="input"
                value={draft.slotMinutes}
                onChange={(e) => setDraft((d) => ({ ...d!, slotMinutes: Number(e.target.value) }))}
              >
                {[15, 20, 30, 45, 60, 90, 120].map((m) => (
                  <option key={m} value={m}>
                    {m} min
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-800">
                Pause entre créneaux (min)
              </label>
              <input
                type="number"
                min={0}
                max={120}
                className="input"
                value={draft.bufferMinutes}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d!,
                    bufferMinutes: Math.max(0, Math.min(120, Number(e.target.value) || 0)),
                  }))
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-800">
                Jours à l'avance
              </label>
              <input
                type="number"
                min={1}
                max={180}
                className="input"
                value={draft.maxDaysAhead}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d!,
                    maxDaysAhead: Math.max(1, Math.min(180, Number(e.target.value) || 1)),
                  }))
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-800">
                Préavis minimum (heures)
              </label>
              <input
                type="number"
                min={0}
                max={168}
                className="input"
                value={draft.minHoursNotice}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d!,
                    minHoursNotice: Math.max(0, Math.min(168, Number(e.target.value) || 0)),
                  }))
                }
              />
            </div>
          </div>
        </section>

        <section className="card p-6 lg:col-span-2">
          <h2 className="text-lg font-semibold text-ink-900">Horaires hebdomadaires</h2>
          <p className="mt-1 text-sm text-ink-600">
            Les créneaux sont générés automatiquement à l'intérieur de ces plages.
          </p>
          <div className="mt-5 space-y-2">
            {DAY_LABEL.map(([key, label]) => {
              const day = draft.weekly[key];
              return (
                <div
                  key={key}
                  className="flex flex-wrap items-center gap-3 rounded-lg border border-ink-200 p-3"
                >
                  <label className="flex min-w-[160px] items-center gap-2">
                    <input
                      type="checkbox"
                      checked={day.enabled}
                      onChange={(e) => updateDay(key, { enabled: e.target.checked })}
                      className="h-4 w-4"
                    />
                    <span className="text-sm font-medium text-ink-800">{label}</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      className="input w-28"
                      value={day.open}
                      disabled={!day.enabled}
                      onChange={(e) => updateDay(key, { open: e.target.value })}
                    />
                    <span className="text-sm text-ink-500">→</span>
                    <input
                      type="time"
                      className="input w-28"
                      value={day.close}
                      disabled={!day.enabled}
                      onChange={(e) => updateDay(key, { close: e.target.value })}
                    />
                  </div>
                  {!day.enabled && <span className="text-xs italic text-ink-500">Fermé</span>}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
