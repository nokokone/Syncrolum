'use client';

import { useState } from 'react';
import { Star, CheckCircle2 } from 'lucide-react';

export function PublicTestimonialForm({ orgSlug }: { orgSlug: string }) {
  const [authorName, setAuthorName] = useState('');
  const [authorRole, setAuthorRole] = useState('');
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/public/testimonials/${encodeURIComponent(orgSlug)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName,
          ...(authorRole ? { authorRole } : {}),
          rating,
          body,
        }),
      });
      if (res.status === 429) {
        setError("Trop d'envois depuis votre connexion. Réessayez plus tard.");
      } else if (res.status === 404) {
        setError("Cette page de collecte n'existe plus.");
      } else if (!res.ok) {
        setError('Envoi impossible. Vérifiez les champs puis réessayez.');
      } else {
        setSent(true);
      }
    } catch {
      setError('Envoi impossible. Vérifiez votre connexion.');
    }
    setLoading(false);
  }

  if (sent) {
    return (
      <div className="card p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success/10 text-success">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <h2 className="mt-5 text-xl font-bold text-ink-900">Merci !</h2>
        <p className="mt-2 text-sm text-ink-600">
          Votre témoignage a bien été envoyé. Il sera publié après modération.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-4 p-6">
      <div>
        <label className="mb-1 block text-sm font-medium text-ink-800">Votre nom</label>
        <input
          required
          type="text"
          className="input"
          value={authorName}
          onChange={(e) => setAuthorName(e.target.value)}
          maxLength={120}
          placeholder="Prénom Nom"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-ink-800">
          Votre fonction / entreprise (optionnel)
        </label>
        <input
          type="text"
          className="input"
          value={authorRole}
          onChange={(e) => setAuthorRole(e.target.value)}
          maxLength={120}
          placeholder="CEO, cliente depuis 2024…"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-ink-800">Note sur 5</label>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              className={`rounded-md p-1 ${
                n <= rating ? 'text-amber-500' : 'text-ink-300 hover:text-amber-400'
              }`}
              aria-label={`${n} étoile${n > 1 ? 's' : ''}`}
            >
              <Star className="h-7 w-7 fill-current" />
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-ink-800">Votre témoignage</label>
        <textarea
          required
          className="input"
          rows={5}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          minLength={10}
          maxLength={2000}
          placeholder="Qu'avez-vous apprécié ? Qu'est-ce qui a changé pour vous ?"
        />
        <p className="mt-1 text-xs text-ink-500">10 caractères minimum.</p>
      </div>
      {error && <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
      <button
        type="submit"
        disabled={loading || body.length < 10}
        className="btn btn-primary w-full"
      >
        {loading ? 'Envoi…' : 'Envoyer mon témoignage'}
      </button>
    </form>
  );
}
