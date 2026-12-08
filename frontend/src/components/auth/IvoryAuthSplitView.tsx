// src/components/auth/IvoryAuthSplitView.tsx
'use client';

import React, { useState } from 'react';
import { Check, ArrowRight, Eye, EyeOff, Mail, Lock, User, Building2 } from 'lucide-react';
import { BUTTON_CLASSES } from '@/config/syncrolumDesignSystem';

interface IvoryAuthSplitViewProps {
  mode: 'login' | 'register';
  onSwitchMode: (nextMode: 'login' | 'register') => void;
  onSuccess?: (email: string) => void;
}

export function IvoryAuthSplitView({ mode, onSwitchMode, onSuccess }: IvoryAuthSplitViewProps) {
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const isRegister = mode === 'register';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return;
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      onSuccess?.(email.trim());
    }, 250);
  };

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl bg-white rounded-[20px] border border-[#E3DDD2] shadow-[0_18px_40px_-16px_rgba(14,21,18,0.12)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Colonne gauche : Formulaire ivoire / blanc */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between space-y-6">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-[#0E1512] text-[#1FD67A] font-mono text-xs font-bold flex items-center justify-center">
                  S
                </span>
                <span className="text-base font-bold tracking-tight text-[#0E1512]">Syncrolum</span>
              </div>
              <span className="text-[11px] font-mono text-[#6E7A74]">OS V2</span>
            </div>

            <div className="space-y-1.5">
              <h1 className="text-2xl font-bold tracking-tight text-[#0E1512]">
                {isRegister ? 'Créez votre espace de travail.' : 'Bon retour parmi nous.'}
              </h1>
              <p className="text-xs sm:text-sm text-[#4A5550]">
                {isRegister
                  ? 'Démarrez avec un environnement standard prêt pour tous les métiers.'
                  : 'Connectez-vous à votre tableau de bord et à vos sous-comptes.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {isRegister && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label htmlFor="auth-fullname" className="block font-semibold text-[#0E1512]">
                      Nom complet
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#6E7A74] absolute start-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="auth-fullname"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Prénom & Nom"
                        className="w-full h-10 ps-9 pe-3 rounded-[10px] bg-[#FAF8F4] border border-[#E3DDD2] text-[#0E1512] focus:bg-white focus:outline-none focus:border-[#0E1512]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="auth-company" className="block font-semibold text-[#0E1512]">
                      Organisation / Entreprise
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-[#6E7A74] absolute start-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="auth-company"
                        type="text"
                        required
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="Nom de votre structure"
                        className="w-full h-10 ps-9 pe-3 rounded-[10px] bg-[#FAF8F4] border border-[#E3DDD2] text-[#0E1512] focus:bg-white focus:outline-none focus:border-[#0E1512]"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label htmlFor="auth-email" className="block font-semibold text-[#0E1512]">
                  Adresse e-mail professionnelle
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#6E7A74] absolute start-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nom@entreprise.com"
                    className="w-full h-10 ps-9 pe-3 rounded-[10px] bg-[#FAF8F4] border border-[#E3DDD2] text-[#0E1512] focus:bg-white focus:outline-none focus:border-[#0E1512]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="auth-password" className="block font-semibold text-[#0E1512]">
                  Mot de passe
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#6E7A74] absolute start-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full h-10 ps-9 pe-10 rounded-[10px] bg-[#FAF8F4] border border-[#E3DDD2] text-[#0E1512] focus:bg-white focus:outline-none focus:border-[#0E1512]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label="Afficher ou masquer le mot de passe"
                    className="text-[#6E7A74] hover:text-[#0E1512] absolute end-3 top-1/2 -translate-y-1/2"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {isRegister && (
                <label className="flex items-center gap-2 text-xs text-[#4A5550] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    required
                    className="accent-[#0E1512] rounded"
                  />
                  <span>
                    J&apos;accepte les conditions d&apos;utilisation et la politique de
                    confidentialité.
                  </span>
                </label>
              )}

              <button
                type="submit"
                disabled={submitting}
                className={`${BUTTON_CLASSES.primary} w-full h-10 text-xs`}
              >
                <span>
                  {submitting
                    ? 'Connexion en cours...'
                    : isRegister
                      ? 'Créer mon compte'
                      : 'Se connecter'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          <div className="pt-4 border-t border-[#E3DDD2] flex items-center justify-between text-xs text-[#4A5550]">
            <span>{isRegister ? 'Déjà inscrit ?' : 'Pas encore de compte ?'}</span>
            <button
              type="button"
              onClick={() => onSwitchMode(isRegister ? 'login' : 'register')}
              className="font-semibold text-[#0E1512] underline underline-offset-4 hover:text-[#0B5D35]"
            >
              {isRegister ? 'Se connecter' : 'Créer un compte'}
            </button>
          </div>
        </div>

        {/* Colonne droite : Panneau sombre verdâtre stratégique */}
        <aside className="lg:col-span-5 bg-[#0E1512] text-[#F4F1EA] p-6 sm:p-10 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1FD67A]/15 text-[#1FD67A] text-[11px] font-mono font-semibold">
              <span>PLATEFORME UNIFIÉE</span>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white leading-snug">
              Pilotez vos opérations et votre croissance depuis un seul espace.
            </h2>

            <p className="text-xs sm:text-sm text-[#9AA6A0] leading-relaxed">
              Gérez plusieurs sous-comptes, vos campagnes, vos automatisations et votre relation
              client avec une interface sobre et rapide.
            </p>

            <ul className="space-y-2.5 pt-2 text-xs text-[#F4F1EA]">
              {[
                'Sous-comptes multi-métiers indépendants',
                'Planification éditoriale et campagnes centralisées',
                'Séquences automatisées et suivi en temps réel',
                'Modules spécialisés activables à la demande',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <span className="w-4 h-4 rounded-full bg-[#1FD67A] text-[#0E1512] flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" strokeWidth={2.5} />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl bg-[#151F1B] border border-[#1F2B26] p-4 flex items-center justify-between text-xs">
            <div>
              <p className="font-semibold text-white">Espace opérationnel actif</p>
              <p className="text-[11px] text-[#9AA6A0]">Accès multi-appareils sécurisé</p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#1FD67A]/15 text-[#1FD67A] font-mono text-[11px] font-semibold">
              Actif
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
