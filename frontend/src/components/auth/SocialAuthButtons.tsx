'use client';

/**
 * V38 — Boutons Google & Facebook pour les pages /login et /signup.
 *
 * Volontairement minimaliste et neutre : on NE touche PAS à l'ancien design
 * des pages auth (card, btn, input de LoginForm/SignupForm restent intacts).
 * Un simple bloc de 2 boutons blancs bordés + séparateur "OU" s'intègre
 * au-dessus du form.
 *
 * Clic → redirect GET vers /api/auth/oauth/<provider>/start?next=... .
 * L'endpoint backend (arctic + PKCE pour Google, OAuth 2.0 pour Facebook)
 * prend le relais et 302 vers le fournisseur. Si l'env n'est pas configuré
 * côté serveur, la route 404 silencieusement (pattern env-gated) et la UI
 * affiche l'erreur de redirect dans la console du navigateur sans casser
 * la page.
 */
import React from 'react';

interface SocialAuthButtonsProps {
  /** Path to redirect to after a successful OAuth sign-in (default: /app/dashboard). */
  next?: string;
  /** Label verb: "Connexion" for login page, "Continuer" for signup page. */
  mode: 'login' | 'signup';
}

export function SocialAuthButtons({ next, mode }: SocialAuthButtonsProps): React.JSX.Element {
  const handleRedirect = (provider: 'google' | 'facebook'): void => {
    const target = next && next.startsWith('/') ? next : '/app/dashboard';
    const params = new URLSearchParams({ next: target });
    window.location.assign(`/api/auth/oauth/${provider}/start?${params.toString()}`);
  };

  const verb = mode === 'login' ? 'Connexion avec' : 'Continuer avec';

  return (
    <div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => handleRedirect('google')}
          aria-label={`${verb} Google`}
          className="flex items-center justify-center gap-2.5 rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300"
        >
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
            <path
              fill="#4285F4"
              d="M43.6 20.5H42V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34.1 6.2 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.4-.4-3.5z"
            />
            <path
              fill="#34A853"
              d="M6.3 14.6l6.6 4.8C14.7 15.9 19 13 24 13c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34.1 7 29.3 4.9 24 4.9c-7.7 0-14.3 4.4-17.7 10.7z"
            />
            <path
              fill="#FBBC05"
              d="M24 44c5.2 0 9.9-2 13.5-5.3l-6.2-5.1c-2 1.5-4.6 2.4-7.3 2.4-5.3 0-9.7-3.1-11.3-7.9l-6.5 5C9.6 39.6 16.2 44 24 44z"
            />
            <path
              fill="#EA4335"
              d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.2 5.6l6.2 5.1C41.3 35.4 44 30.1 44 24c0-1.2-.1-2.4-.4-3.5z"
            />
          </svg>
          <span>{verb} Google</span>
        </button>

        <button
          type="button"
          onClick={() => handleRedirect('facebook')}
          aria-label={`${verb} Facebook`}
          className="flex items-center justify-center gap-2.5 rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
            <rect width="24" height="24" rx="4" fill="#1877F2" />
            <path
              d="M15.3 12.75h-2.1V21h-3.3v-8.25H8.4v-2.85h1.5v-1.65c0-1.5.75-3.75 3.75-3.75l2.7.03v2.7h-1.95c-.3 0-.75.15-.75.9v1.77h2.7l-.3 2.85z"
              fill="#FFFFFF"
            />
          </svg>
          <span>{verb} Facebook</span>
        </button>
      </div>

      <div className="mt-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
          OU
        </span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>
    </div>
  );
}
