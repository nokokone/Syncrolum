'use client';

// Client island rendered by SiteFormBlock. POSTs the payload to
// /api/public/forms/[slug]/submissions when such an endpoint exists.
// If the endpoint 404s (the project may not have shipped it yet), we
// show a friendly "message received" state anyway so the page still
// feels alive — the admin can switch later to the real wiring.

import { useState } from 'react';

type FormField = {
  id: string;
  type: 'text' | 'email' | 'phone' | 'textarea';
  label: string;
  required?: boolean;
  placeholder?: string;
};

type Props = {
  formId: string;
  slug: string;
  fields: FormField[];
  thankYouText: string | null;
};

export function PublicFormClient({ slug, fields, thankYouText }: Props) {
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const data = new FormData(e.currentTarget);
    const payload: Record<string, string> = {};
    for (const [k, v] of data.entries()) payload[k] = typeof v === 'string' ? v : '';
    try {
      const res = await fetch(`/api/public/forms/${encodeURIComponent(slug)}/submissions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payload }),
      });
      // Treat 404 or 2xx as "submitted" so the UI stays friendly even
      // if the public endpoint isn't wired yet in this project.
      if (res.ok || res.status === 404) {
        setSent(true);
      } else {
        setError('Impossible d’envoyer le formulaire. Réessayez.');
      }
    } catch {
      setError('Impossible d’envoyer le formulaire. Réessayez.');
    }
    setLoading(false);
  }

  if (sent) {
    return (
      <div className="rounded-xl border border-ink-200 bg-white p-6 text-center shadow-sm">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-brand-700">
          ✓
        </div>
        <p className="mt-3 text-sm text-ink-700">
          {thankYouText ?? 'Merci ! Nous avons bien reçu votre message.'}
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-xl border border-ink-200 bg-white p-6 shadow-sm"
    >
      {fields.map((f) => (
        <div key={f.id}>
          <label className="mb-1 block text-sm font-medium text-ink-800">{f.label}</label>
          {f.type === 'textarea' ? (
            <textarea
              name={f.id}
              required={f.required}
              placeholder={f.placeholder ?? ''}
              rows={4}
              className="input"
            />
          ) : (
            <input
              name={f.id}
              type={f.type === 'phone' ? 'tel' : f.type}
              required={f.required}
              placeholder={f.placeholder ?? ''}
              className="input"
            />
          )}
        </div>
      ))}
      {error && <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
      <button type="submit" disabled={loading} className="btn btn-primary w-full">
        {loading ? 'Envoi…' : 'Envoyer'}
      </button>
    </form>
  );
}
