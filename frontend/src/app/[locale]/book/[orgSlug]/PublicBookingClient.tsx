'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarCheck, ArrowLeft, ArrowRight, CheckCircle2, Loader2, Clock } from 'lucide-react';

type Slot = { startUtcIso: string; endUtcIso: string; label: string };
type Day = { date: string; slots: Slot[] };
type SlotsResponse = {
  organization: { name: string; timezone: string };
  slotMinutes: number;
  pageTitle: string | null;
  pageDescription: string | null;
  days: Day[];
};

type Props = {
  orgSlug: string;
  orgName: string;
  pageTitle: string | null;
  pageDescription: string | null;
};

function iso(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

export function PublicBookingClient({ orgSlug, orgName, pageTitle, pageDescription }: Props) {
  const [data, setData] = useState<SlotsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [weekStart, setWeekStart] = useState<string>(() => {
    const now = new Date();
    now.setUTCHours(0, 0, 0, 0);
    return iso(now);
  });
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [sent, setSent] = useState<{ when: string; label: string } | null>(null);

  // Guest form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d0 = new Date(`${weekStart}T00:00:00.000Z`);
      const to = new Date(d0.getTime() + 6 * 24 * 60 * 60 * 1000);
      const res = await fetch(
        `/api/public/booking/${encodeURIComponent(orgSlug)}/slots?from=${weekStart}&to=${iso(to)}`,
      );
      if (res.ok) {
        setData((await res.json()) as SlotsResponse);
      }
    } finally {
      setLoading(false);
    }
  }, [orgSlug, weekStart]);
  useEffect(() => {
    void load();
  }, [load]);

  function shiftWeek(deltaDays: number) {
    const d = new Date(`${weekStart}T00:00:00.000Z`);
    d.setUTCDate(d.getUTCDate() + deltaDays);
    const now = new Date();
    now.setUTCHours(0, 0, 0, 0);
    if (d < now) {
      setWeekStart(iso(now));
    } else {
      setWeekStart(iso(d));
    }
    setSelectedSlot(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSlot) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/public/booking/${encodeURIComponent(orgSlug)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          startUtcIso: selectedSlot.startUtcIso,
          authorName: name,
          email,
          ...(phone ? { phone } : {}),
          ...(notes ? { notes } : {}),
        }),
      });
      if (res.status === 409) {
        setError("Ce créneau vient d'être pris. Choisissez-en un autre.");
        void load();
      } else if (res.status === 400) {
        const payload = (await res.clone().json()) as { error?: string };
        if (payload.error === 'TOO_SOON') setError('Préavis minimum non respecté.');
        else if (payload.error === 'TOO_FAR_AHEAD') setError('Trop loin dans le futur.');
        else setError('Formulaire invalide.');
      } else if (res.status === 429) {
        setError('Trop de réservations depuis cette connexion. Réessayez plus tard.');
      } else if (!res.ok) {
        setError('Réservation impossible. Réessayez.');
      } else {
        const dateLabel = new Date(selectedSlot.startUtcIso).toLocaleString(
          data?.organization.timezone === 'UTC' ? 'fr-FR' : 'fr-FR',
          {
            timeZone: data?.organization.timezone,
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            hour: '2-digit',
            minute: '2-digit',
          },
        );
        setSent({ when: selectedSlot.startUtcIso, label: dateLabel });
      }
    } catch {
      setError('Réservation impossible. Vérifiez votre connexion.');
    }
    setSubmitting(false);
  }

  const days = data?.days ?? [];
  const hasAnyAvailable = useMemo(() => days.some((d) => d.slots.length > 0), [days]);

  if (sent) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-ink-50 to-white px-6 py-16">
        <div className="card max-w-md p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success/10 text-success">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h1 className="mt-5 text-2xl font-bold text-ink-900">Rendez-vous confirmé</h1>
          <p className="mt-3 text-sm text-ink-700">
            Votre rendez-vous avec <strong>{orgName}</strong> est confirmé pour :
          </p>
          <p className="mt-2 text-base font-semibold text-brand-700 capitalize">{sent.label}</p>
          <p className="mt-5 text-xs text-ink-500">
            Un email de confirmation vous sera envoyé prochainement.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-ink-50 to-white px-6 py-10">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-700">
            <CalendarCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-ink-900 sm:text-3xl">
            {pageTitle ?? `Réservez un créneau avec ${orgName}`}
          </h1>
          {pageDescription && (
            <p className="mx-auto mt-2 max-w-xl text-sm text-ink-600">{pageDescription}</p>
          )}
          {data && (
            <p className="mt-2 inline-flex items-center gap-1 text-xs text-ink-500">
              <Clock className="h-3 w-3" />
              {data.slotMinutes} min · fuseau {data.organization.timezone}
            </p>
          )}
        </div>

        <div className="card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <button type="button" onClick={() => shiftWeek(-7)} className="btn btn-secondary">
              <ArrowLeft className="h-4 w-4" />
              Semaine précédente
            </button>
            <p className="text-sm font-medium text-ink-700">
              Semaine du{' '}
              {new Date(`${weekStart}T00:00:00Z`).toLocaleDateString('fr-FR', {
                day: 'numeric',
                month: 'long',
              })}
            </p>
            <button type="button" onClick={() => shiftWeek(7)} className="btn btn-secondary">
              Suivante
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-6">
            {loading ? (
              <div className="flex items-center justify-center py-10 text-ink-500">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            ) : !hasAnyAvailable ? (
              <p className="rounded-lg bg-ink-50 py-8 text-center text-sm text-ink-500">
                Aucun créneau disponible cette semaine. Essayez la suivante.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {days.map((day) => {
                  const dateObj = new Date(`${day.date}T00:00:00Z`);
                  const dayLabel = dateObj.toLocaleDateString('fr-FR', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                  });
                  return (
                    <div key={day.date} className="rounded-lg border border-ink-200 p-3">
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-700 capitalize">
                        {dayLabel}
                      </p>
                      {day.slots.length === 0 ? (
                        <p className="text-xs text-ink-400">—</p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {day.slots.map((s) => (
                            <button
                              key={s.startUtcIso}
                              type="button"
                              onClick={() => setSelectedSlot(s)}
                              className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                                selectedSlot?.startUtcIso === s.startUtcIso
                                  ? 'border-brand-500 bg-brand-500 text-white'
                                  : 'border-ink-200 bg-white text-ink-800 hover:border-brand-500 hover:text-brand-700'
                              }`}
                            >
                              {s.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {selectedSlot && (
          <form onSubmit={submit} className="card mt-6 space-y-4 p-6">
            <h2 className="text-lg font-semibold text-ink-900">Vos coordonnées</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-ink-800">Nom complet</label>
                <input
                  required
                  type="text"
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={120}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-ink-800">Email</label>
                <input
                  required
                  type="email"
                  className="input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  maxLength={200}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-ink-800">
                  Téléphone (optionnel)
                </label>
                <input
                  type="tel"
                  className="input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  maxLength={40}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-ink-800">
                  Note (optionnel)
                </label>
                <textarea
                  className="input"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  maxLength={1000}
                  placeholder="Un contexte sur le motif de votre rendez-vous."
                />
              </div>
            </div>
            {error && (
              <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>
            )}
            <button type="submit" disabled={submitting} className="btn btn-primary w-full">
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CalendarCheck className="h-4 w-4" />
              )}
              Confirmer : {selectedSlot.label}
            </button>
          </form>
        )}

        <p className="mt-10 text-center text-xs text-ink-500">
          Propulsé par{' '}
          <a
            href="https://www.syncrolum.com"
            className="font-medium text-brand-700 hover:underline"
          >
            Syncrolum
          </a>
        </p>
      </div>
    </main>
  );
}
