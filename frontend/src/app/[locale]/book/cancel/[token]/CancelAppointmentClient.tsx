'use client';

import { useState } from 'react';
import { CalendarX, CheckCircle2, Loader2, ArrowLeft } from 'lucide-react';

export function CancelAppointmentClient({
  token,
  title,
  calendarName,
  calendarSlug,
  startAtIso,
  timezone,
  isAlreadyCancelled,
}: {
  token: string;
  title: string;
  calendarName: string;
  calendarSlug: string;
  startAtIso: string;
  timezone: string;
  isAlreadyCancelled: boolean;
}) {
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [cancelled, setCancelled] = useState(isAlreadyCancelled);
  const [error, setError] = useState<string | null>(null);

  const formattedDate = new Date(startAtIso).toLocaleString('fr-FR', {
    timeZone: timezone || 'Africa/Abidjan',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const handleCancel = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/syncrolum/appointments/self-service', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'CANCEL',
          token,
          reason: reason || undefined,
        }),
      });

      if (res.ok) {
        setCancelled(true);
      } else {
        const d = await res.json();
        setError(d.error || "Impossible d'annuler le rendez-vous");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-ink-50">
      <div className="card max-w-lg w-full p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="h-12 w-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <CalendarX className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold text-ink-900">Annulation de rendez-vous</h1>
          <p className="text-xs text-ink-500">
            {calendarName} — {title}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-ink-50/70 border border-ink-100 text-xs space-y-1.5">
          <div className="flex justify-between">
            <span className="text-ink-500">Date prévue :</span>
            <span className="font-semibold text-ink-800">{formattedDate}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-500">Fuseau horaire :</span>
            <span className="font-medium text-ink-700">{timezone}</span>
          </div>
        </div>

        {cancelled ? (
          <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-100 text-center space-y-3">
            <CheckCircle2 className="h-8 w-8 text-emerald-600 mx-auto" />
            <h2 className="text-sm font-bold text-emerald-900">Rendez-vous annulé</h2>
            <p className="text-xs text-emerald-700">
              Votre rendez-vous a bien été annulé. Une notification de confirmation vous a été
              envoyée.
            </p>
            {calendarSlug && (
              <a
                href={`/widget/bookings/${calendarSlug}`}
                className="btn btn-primary text-xs py-2 px-4 inline-flex items-center gap-1.5 mt-2"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Réserver un autre créneau
              </a>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                {error}
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-ink-700 block mb-1">
                Motif d&apos;annulation (facultatif)
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Ex: Contrat déjà signé, indisponibilité de dernière minute..."
                className="input text-xs w-full"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              {calendarSlug && (
                <a href={`/widget/bookings/${calendarSlug}`} className="btn btn-secondary text-xs">
                  Garder mon créneau
                </a>
              )}
              <button
                type="button"
                onClick={handleCancel}
                disabled={loading}
                className="btn btn-danger text-xs flex items-center gap-1.5"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Confirmer l&apos;annulation
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
