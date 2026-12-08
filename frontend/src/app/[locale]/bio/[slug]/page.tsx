/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import { useState } from 'react';
import {
  MessageCircle,
  ShoppingBag,
  Users2,
  Calendar,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  Share2,
  Check,
  Instagram,
  Video,
  Award,
  Star,
} from 'lucide-react';

export default function PublicDistributorBioPage({
  params,
}: {
  params: { slug: string; locale: string };
}) {
  const [copied, setCopied] = useState(false);

  // Formatted distributor profile based on slug
  const formattedName = params.slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  const distributorId = `SYN-${
    params.slug
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 4)
      .toUpperCase() || '4821'
  }`;

  const copyProfileLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center justify-between p-4 sm:p-6 antialiased selection:bg-teal-500 selection:text-white">
      {/* Background Glow */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-96 h-96 bg-teal-600/20 blur-[120px] rounded-full" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-emerald-600/10 blur-[140px] rounded-full" />
      </div>

      {/* Main Card Container */}
      <main className="relative z-10 w-full max-w-md mx-auto my-auto py-8 flex flex-col items-center text-center">
        {/* Distributor Avatar & Badge */}
        <div className="relative mb-4">
          <div className="w-24 h-24 rounded-full p-1 bg-gradient-to-tr from-teal-500 via-emerald-400 to-teal-200 shadow-xl">
            <div className="w-full h-full rounded-full bg-slate-800 flex items-center justify-center text-2xl font-black text-white uppercase font-mono border-2 border-slate-900">
              {formattedName.slice(0, 2)}
            </div>
          </div>
          <div className="absolute bottom-0 right-0 bg-teal-600 text-white rounded-full p-1 shadow-md border-2 border-slate-900">
            <ShieldCheck className="w-4 h-4" />
          </div>
        </div>

        {/* Name & ID */}
        <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-1.5 justify-center">
          <span>{formattedName}</span>
          <span className="text-teal-400" title="Partenaire Vérifié">
            ✓
          </span>
        </h1>

        <div className="mt-1 flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/15 px-2.5 py-0.5 text-[11px] font-bold text-teal-300 border border-teal-500/30">
            <Award className="w-3 h-3 text-teal-400" />
            Distributeur Officiel
          </span>
          <span className="font-mono text-xs text-slate-400 font-semibold">{distributorId}</span>
        </div>

        <p className="mt-3 text-xs text-slate-300 leading-relaxed max-w-xs">
          Entrepreneur Indépendant · Développement d'équipes & Distribution de solutions bien-être
          et performance.
        </p>

        {/* Action Buttons List */}
        <div className="mt-6 w-full space-y-3">
          {/* 1. WhatsApp Direct Chat */}
          <a
            href="https://wa.me/?text=Bonjour%20je%20souhaite%20en%20savoir%20plus%20sur%20votre%20opportunit%C3%A9"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg transition hover:scale-[1.02] border border-emerald-400/30"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-white/20 text-white">
                <MessageCircle className="w-4 h-4" />
              </div>
              <div className="text-left">
                <div className="text-white">Échanger sur WhatsApp</div>
                <div className="text-[10px] text-emerald-100 font-normal">
                  Réponse en moins de 15 minutes
                </div>
              </div>
            </div>
            <ExternalLink className="w-4 h-4 text-emerald-200" />
          </a>

          {/* 2. Recommander les Produits */}
          <a
            href="#products"
            className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 hover:border-teal-500/50 text-white font-bold text-xs shadow-md transition hover:scale-[1.02]"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-teal-500/20 text-teal-400">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div className="text-left">
                <div>Boutique Produits & Recommandations</div>
                <div className="text-[10px] text-slate-400 font-normal">
                  Offres exclusives & livraison rapide
                </div>
              </div>
            </div>
            <ExternalLink className="w-4 h-4 text-slate-400" />
          </a>

          {/* 3. Rejoindre l'Équipe */}
          <a
            href="#join"
            className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 hover:border-teal-500/50 text-white font-bold text-xs shadow-md transition hover:scale-[1.02]"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-teal-500/20 text-teal-400">
                <Users2 className="w-4 h-4" />
              </div>
              <div className="text-left">
                <div>Rejoindre mon Équipe de Vente</div>
                <div className="text-[10px] text-slate-400 font-normal">
                  Formation offerte + Accès Tunnels IA
                </div>
              </div>
            </div>
            <ExternalLink className="w-4 h-4 text-slate-400" />
          </a>

          {/* 4. Réserver un Appel de 15 min */}
          <a
            href="#calendar"
            className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 hover:border-teal-500/50 text-white font-bold text-xs shadow-md transition hover:scale-[1.02]"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-teal-500/20 text-teal-400">
                <Calendar className="w-4 h-4" />
              </div>
              <div className="text-left">
                <div>Planifier un Échange Stratégique</div>
                <div className="text-[10px] text-slate-400 font-normal">
                  Session découverte offerte (15 min)
                </div>
              </div>
            </div>
            <ExternalLink className="w-4 h-4 text-slate-400" />
          </a>
        </div>

        {/* Share Button */}
        <div className="mt-6 w-full flex justify-center">
          <button
            type="button"
            onClick={copyProfileLink}
            className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800/60 px-4 py-1.5 text-xs font-semibold text-slate-300 hover:text-white hover:border-slate-600 transition"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-teal-400" />
            ) : (
              <Share2 className="w-3.5 h-3.5" />
            )}
            <span>{copied ? 'Lien copié dans le presse-papiers !' : 'Partager ce profil'}</span>
          </button>
        </div>
      </main>

      {/* Powered by Syncrolum Footer */}
      <footer className="relative z-10 py-4 text-center">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
          <span>Propulsé par la plateforme</span>
          <span className="font-bold text-teal-400">Syncrolum™ V1</span>
        </div>
      </footer>
    </div>
  );
}
