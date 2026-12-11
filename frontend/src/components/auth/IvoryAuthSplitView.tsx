// src/components/auth/IvoryAuthSplitView.tsx
//
// Syncrolum charter v2 — ivory split-view auth shell.
//
// This is the reference layout for every authentication flow (login,
// register). It is purely presentational — `onSuccess(email)` and
// `onGoogleAuth()` are the only side-effects, and the submitting state
// is managed internally with a short optimistic delay so a parent can
// swap it for a real API call without re-architecting.
//
// Charter rules the file obeys (see src/config/syncrolumDesignSystem.ts):
//   - Ivory canvas (#F4F1EA) outside, ivory shell (#F9F7F2) inside.
//   - Left column: form + OAuth + micro-reassurances.
//   - Right column: dark strategic panel (#0E1512 + radial-gradient
//     dot pattern) with benefits list + social proof + floating card.
//   - All eyebrow labels in mono-uppercase-tracked 10px, all controls
//     12px radius, signature CTA in #1FD67A with its green-tinted shadow.
'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MessageSquare,
  User,
} from 'lucide-react';

interface IvoryAuthSplitViewProps {
  mode: 'login' | 'register';
  onSwitchMode: (nextMode: 'login' | 'register') => void;
  onSuccess?: (email: string) => void;
  onGoogleAuth?: () => void;
}

export function IvoryAuthSplitView({
  mode,
  onSwitchMode,
  onSuccess,
  onGoogleAuth,
}: IvoryAuthSplitViewProps) {
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isRegister = mode === 'register';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return;
    if (isRegister && !acceptedTerms) return;

    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      onSuccess?.(email.trim());
    }, 250);
  };

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512] flex items-center justify-center p-4 sm:p-6 lg:p-10">
      {/* Outer ivory shell — 24px radius, soft shell shadow. */}
      <div className="w-full max-w-[1060px] bg-[#F9F7F2] rounded-[24px] border border-[#E3DDD2] shadow-[0_24px_60px_-20px_rgba(14,21,18,0.12)] p-4 sm:p-6 lg:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* =============================================================== */}
        {/* LEFT COLUMN — FORM                                              */}
        {/* =============================================================== */}
        <div className="lg:col-span-6 px-2 sm:px-5 py-2 flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            {/* Logo lockup */}
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2.5 bg-white border border-[#E3DDD2] rounded-xl px-3 py-2 shadow-2xs">
                <span className="w-6 h-6 rounded-md bg-[#0E1512] text-[#1FD67A] font-mono text-xs font-bold flex items-center justify-center">
                  S
                </span>
                <span className="text-sm font-extrabold tracking-tight text-[#0E1512]">
                  Syncrolum
                </span>
              </div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#6E7A74]">
                ALL-IN-ONE
              </span>
            </div>

            {/* Title + subtitle */}
            <div className="space-y-1.5 pt-1">
              <h1 className="text-[28px] sm:text-[32px] font-extrabold tracking-tight text-[#0E1512] leading-[1.15]">
                {isRegister ? 'Créez votre compte.' : 'Bon retour parmi nous.'}
              </h1>
              <p className="text-xs sm:text-sm text-[#4A5550]">
                {isRegister ? (
                  <>
                    14 jours d&apos;essai gratuit sur le{' '}
                    <strong className="font-semibold text-[#0E1512]">plan Essentiel</strong>. Sans
                    carte bancaire.
                  </>
                ) : (
                  'Accédez à votre espace unifié de pilotage et de croissance.'
                )}
              </p>
            </div>

            {/* Google OAuth button */}
            <button
              type="button"
              onClick={onGoogleAuth}
              className="w-full h-11 rounded-[12px] bg-white hover:bg-[#FAF8F4] border border-[#E3DDD2] text-xs sm:text-[13px] font-semibold text-[#0E1512] flex items-center justify-center gap-2.5 shadow-2xs transition-colors"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.13-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              <span>{isRegister ? "S'inscrire avec Google" : 'Se connecter avec Google'}</span>
            </button>

            {/* OR separator */}
            <div className="relative flex items-center justify-center">
              <div className="w-full border-t border-[#E3DDD2]" />
              <span className="px-3 bg-[#F9F7F2] text-[10px] font-mono uppercase tracking-widest text-[#6E7A74]">
                OU
              </span>
              <div className="w-full border-t border-[#E3DDD2]" />
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {isRegister && (
                <>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-fullname"
                      className="block text-[10px] font-mono font-semibold uppercase tracking-widest text-[#4A5550]"
                    >
                      Nom complet
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#6E7A74] absolute start-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="auth-fullname"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Léa Martin"
                        className="w-full h-11 ps-10 pe-3.5 rounded-[12px] bg-white border border-[#E3DDD2] text-xs sm:text-[13px] text-[#0E1512] placeholder:text-[#9AA6A0] focus:outline-none focus:border-[#0E1512] transition-colors"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-company"
                      className="block text-[10px] font-mono font-semibold uppercase tracking-widest text-[#4A5550]"
                    >
                      Entreprise
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-[#6E7A74] absolute start-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="auth-company"
                        type="text"
                        required
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="Maison Kaya"
                        className="w-full h-11 ps-10 pe-3.5 rounded-[12px] bg-white border border-[#E3DDD2] text-xs sm:text-[13px] text-[#0E1512] placeholder:text-[#9AA6A0] focus:outline-none focus:border-[#0E1512] transition-colors"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="auth-email"
                  className="block text-[10px] font-mono font-semibold uppercase tracking-widest text-[#4A5550]"
                >
                  E-mail professionnel
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#6E7A74] absolute start-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="vous@entreprise.com"
                    className="w-full h-11 ps-10 pe-3.5 rounded-[12px] bg-white border border-[#E3DDD2] text-xs sm:text-[13px] text-[#0E1512] placeholder:text-[#9AA6A0] focus:outline-none focus:border-[#0E1512] transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="auth-password"
                    className="block text-[10px] font-mono font-semibold uppercase tracking-widest text-[#4A5550]"
                  >
                    Mot de passe
                  </label>
                  {!isRegister && (
                    <button
                      type="button"
                      className="text-[11px] font-medium text-[#0E1512] underline underline-offset-4 hover:text-[#0B5D35]"
                    >
                      Mot de passe oublié ?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#6E7A74] absolute start-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full h-11 ps-10 pe-10 rounded-[12px] bg-white border border-[#E3DDD2] text-xs sm:text-[13px] text-[#0E1512] placeholder:text-[#9AA6A0] focus:outline-none focus:border-[#0E1512] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label="Afficher ou masquer le mot de passe"
                    className="text-[#6E7A74] hover:text-[#0E1512] absolute end-3.5 top-1/2 -translate-y-1/2"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {isRegister && (
                <label className="flex items-center gap-2.5 pt-1 text-xs text-[#4A5550] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    required
                    className="w-4 h-4 rounded border-[#E3DDD2] accent-[#1FD67A]"
                  />
                  <span>
                    J&apos;accepte les{' '}
                    <span className="font-semibold text-[#0E1512] underline underline-offset-2">
                      CGU
                    </span>{' '}
                    et la{' '}
                    <span className="font-semibold text-[#0E1512] underline underline-offset-2">
                      Politique de confidentialité
                    </span>
                    .
                  </span>
                </label>
              )}

              {/* Signature CTA — #1FD67A with green-tinted drop shadow. */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 mt-1 rounded-[12px] bg-[#1FD67A] hover:bg-[#19BE6B] text-[#0E1512] text-xs sm:text-[13px] font-bold flex items-center justify-center gap-2 shadow-[0_8px_20px_-6px_rgba(31,214,122,0.55)] transition-all disabled:opacity-50"
              >
                <span>
                  {submitting
                    ? 'Traitement en cours...'
                    : isRegister
                      ? 'Créer mon compte'
                      : 'Se connecter'}
                </span>
                <ArrowRight className="w-4 h-4" strokeWidth={2.25} />
              </button>

              {/* Micro-reassurances under the CTA */}
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 pt-1 text-[11px] text-[#4A5550]">
                {isRegister ? (
                  <>
                    <span className="inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5 text-[#0B5D35]" /> 14 jours gratuits sur
                      Essentiel
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5 text-[#0B5D35]" /> Sans carte bancaire
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5 text-[#0B5D35]" /> Résiliable en 1 clic
                    </span>
                  </>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5 text-[#0B5D35]" /> Accès instantané
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5 text-[#0B5D35]" /> Chiffrement SSL 256-bit
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5 text-[#0B5D35]" /> Support 7j/7
                    </span>
                  </>
                )}
              </div>
            </form>
          </div>

          {/* Mode toggle at the bottom */}
          <div className="pt-4 border-t border-[#E3DDD2] flex items-center justify-center gap-1.5 text-xs text-[#4A5550]">
            <span>{isRegister ? 'Déjà un compte ?' : 'Pas encore de compte ?'}</span>
            <button
              type="button"
              onClick={() => onSwitchMode(isRegister ? 'login' : 'register')}
              className="font-bold text-[#0E1512] underline underline-offset-4 hover:text-[#0B5D35]"
            >
              {isRegister ? 'Se connecter' : 'Créer un compte'}
            </button>
          </div>
        </div>

        {/* =============================================================== */}
        {/* RIGHT COLUMN — DARK STRATEGIC PANEL                             */}
        {/* =============================================================== */}
        <aside
          className="lg:col-span-6 rounded-[20px] bg-[#0E1512] text-[#F4F1EA] p-6 sm:p-8 lg:p-10 flex flex-col justify-between relative overflow-hidden"
          style={{
            backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.06) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        >
          {/* Header pill */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#1FD67A]/35 bg-[#1FD67A]/10 text-[#1FD67A] font-mono text-[10px] font-semibold tracking-wider uppercase">
              <span className="w-1.5 h-1.5 rounded-full bg-[#1FD67A]" />
              14 jours offerts • Plan Essentiel
            </span>
            <span className="font-mono text-[10px] uppercase tracking-widest text-[#9AA6A0]">
              Sans engagement
            </span>
          </div>

          {/* Title with signature-green highlight + benefits list */}
          <div className="space-y-6 my-8">
            <h2 className="text-[28px] sm:text-[34px] font-extrabold tracking-tight text-white leading-[1.15]">
              Pilotez vos ventes et opérations dès{' '}
              <span className="inline-block bg-[#1FD67A] text-[#0E1512] px-2.5 py-0.5 rounded-[10px] -rotate-1">
                aujourd&apos;hui
              </span>
              .
            </h2>

            <ul className="space-y-3.5 text-xs sm:text-[13px] text-[#F4F1EA]">
              {[
                'Boîte de réception partagée, CRM & pipelines',
                'Sous-comptes multi-métiers indépendants',
                'Campagnes, automatisations & planification sociale',
                "Jusqu'à 5 000 contacts inclus sur Essentiel",
              ].map((benefit) => (
                <li key={benefit} className="flex items-center gap-3">
                  <span className="w-5 h-5 rounded-full bg-[#1FD67A] text-[#0E1512] flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5" strokeWidth={2.75} />
                  </span>
                  <span className="font-medium">{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Social proof + floating notification card */}
          <div className="space-y-5 pt-4 border-t border-[#1F2B26]">
            <div className="flex items-center gap-3">
              <div className="flex -space-x-2">
                <span className="w-7 h-7 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-[#0E1512]">
                  LM
                </span>
                <span className="w-7 h-7 rounded-full bg-pink-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-[#0E1512]">
                  MK
                </span>
                <span className="w-7 h-7 rounded-full bg-amber-500 text-[#0E1512] text-[10px] font-bold flex items-center justify-center ring-2 ring-[#0E1512]">
                  AD
                </span>
                <span className="w-7 h-7 rounded-full bg-[#1FD67A] text-[#0E1512] text-[11px] font-bold flex items-center justify-center ring-2 ring-[#0E1512]">
                  +
                </span>
              </div>
              <p className="text-xs text-[#9AA6A0]">
                Rejoignez <strong className="text-white font-semibold">10 000+ entreprises</strong>{' '}
                qui pilotent leur croissance sur Syncrolum.
              </p>
            </div>

            {/* Floating white card slightly tilted */}
            <div className="bg-white text-[#0E1512] rounded-2xl p-3.5 shadow-xl -rotate-1 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-[#1FD67A]/15 text-[#0B5D35] flex items-center justify-center shrink-0">
                  <MessageSquare className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#0E1512] truncate">
                    Nouvelle opportunité • Campagne active
                  </p>
                  <p className="text-[11px] text-[#4A5550] truncate">via syncrolum.app/espace ✓✓</p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#1FD67A]/15 text-[#0B5D35] text-[10px] font-semibold shrink-0">
                À l&apos;instant
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
