'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { Lock, Mail, ArrowRight, Sparkles, CheckCircle2, ShieldCheck, Key } from 'lucide-react';

export default function PortalLoginPage() {
  const params = useParams();
  const portalSlug = (params?.portalSlug as string) || 'portal';

  const [authMode, setAuthMode] = useState<'magic' | 'password' | 'code'>('magic');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [sentSuccess, setSentSuccess] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setSentSuccess(true);
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row font-sans">
      {/* Panneau Gauche : Branding & Présentation */}
      <div className="lg:w-1/2 bg-gradient-to-br from-teal-900 via-teal-800 to-teal-950 p-10 lg:p-16 flex flex-col justify-between text-white">
        <div>
          <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center font-bold text-lg text-teal-300">
            S
          </div>
          <div className="mt-12 space-y-4 max-w-md">
            <span className="text-xs uppercase tracking-widest text-teal-300 font-bold bg-teal-800/80 px-2.5 py-1 rounded-full border border-teal-700/50">
              Espace Membre Sécurisé
            </span>
            <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight">
              Bienvenue sur votre espace d'apprentissage.
            </h1>
            <p className="text-xs text-teal-100/80 leading-relaxed">
              Accédez à vos modules de formation, suivez votre progression en direct, téléchargez
              vos certificats et échangez avec votre communauté.
            </p>
          </div>
        </div>

        <div className="pt-8 text-xs text-teal-200/60 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-teal-400" />
          Connexion sécurisée SSL 256-bit • Syncrolum Académie
        </div>
      </div>

      {/* Panneau Droit : Formulaire de connexion */}
      <div className="lg:w-1/2 p-8 lg:p-16 flex items-center justify-center">
        <div className="max-w-md w-full space-y-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Se connecter à votre compte</h2>
            <p className="text-xs text-slate-500 mt-1">
              Renseignez vos identifiants ou recevez un lien magique sécurisé.
            </p>
          </div>

          {/* Sélecteur de méthode */}
          <div className="flex border border-slate-200 rounded-lg p-1 bg-slate-100 text-xs font-semibold text-slate-600">
            <button
              onClick={() => {
                setAuthMode('magic');
                setSentSuccess(false);
              }}
              className={`flex-1 py-1.5 rounded-md transition ${authMode === 'magic' ? 'bg-white text-teal-700 shadow-sm' : 'hover:text-slate-900'}`}
            >
              Lien Magique
            </button>
            <button
              onClick={() => {
                setAuthMode('password');
                setSentSuccess(false);
              }}
              className={`flex-1 py-1.5 rounded-md transition ${authMode === 'password' ? 'bg-white text-teal-700 shadow-sm' : 'hover:text-slate-900'}`}
            >
              Mot de passe
            </button>
            <button
              onClick={() => {
                setAuthMode('code');
                setSentSuccess(false);
              }}
              className={`flex-1 py-1.5 rounded-md transition ${authMode === 'code' ? 'bg-white text-teal-700 shadow-sm' : 'hover:text-slate-900'}`}
            >
              Code Unique
            </button>
          </div>

          {sentSuccess ? (
            <div className="p-5 bg-teal-50 border border-teal-200 rounded-xl space-y-3 text-center">
              <div className="w-10 h-10 rounded-full bg-teal-100 text-teal-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-teal-900">Lien de connexion envoyé !</h3>
              <p className="text-xs text-teal-700 leading-relaxed">
                Un email contenant votre lien d'accès direct a été envoyé à <strong>{email}</strong>
                . Cliquez dessus pour entrer immédiatement.
              </p>
              <button
                onClick={() => setSentSuccess(false)}
                className="text-xs text-teal-800 underline font-semibold"
              >
                Renvoyer l'email
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Adresse Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    placeholder="vous@domaine.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500 bg-white"
                  />
                </div>
              </div>

              {authMode === 'password' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Mot de passe
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500 bg-white"
                    />
                  </div>
                </div>
              )}

              {authMode === 'code' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Code temporaire à 6 chiffres
                  </label>
                  <div className="relative">
                    <Key className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="123456"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500 bg-white font-mono tracking-widest text-center"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 bg-teal-600 text-white rounded-lg text-xs font-semibold hover:bg-teal-700 transition flex items-center justify-center gap-2 shadow-sm"
              >
                {authMode === 'magic' && (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    Recevoir le lien magique
                  </>
                )}
                {authMode === 'password' && (
                  <>
                    <ArrowRight className="w-3.5 h-3.5" />
                    Se connecter avec mot de passe
                  </>
                )}
                {authMode === 'code' && (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Valider le code de sécurité
                  </>
                )}
              </button>
            </form>
          )}

          <div className="pt-4 text-center">
            <a
              href={`/portal/${portalSlug}`}
              className="text-xs text-slate-500 hover:text-teal-600 transition"
            >
              ← Retour au portail public
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
