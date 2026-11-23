'use client';

import React, { useState, useEffect } from 'react';
import { Sparkles, X, ArrowRight, Rocket } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface WelcomeBubbleProps {
  userName?: string | null;
}

export function WelcomeBubble({ userName }: WelcomeBubbleProps) {
  const [visible, setVisible] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    // Only show if not previously dismissed
    try {
      const dismissed = localStorage.getItem('syncrolum_welcome_dismissed');
      if (!dismissed) {
        // Small delay so it animates in smoothly
        const timer = setTimeout(() => setVisible(true), 1200);
        return () => clearTimeout(timer);
      }
    } catch {
      // Ignore localStorage access issues
    }
  }, []);

  const handleDismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem('syncrolum_welcome_dismissed', 'true');
    } catch {
      // Ignore
    }
  };

  if (!visible) return null;

  const firstName = userName ? userName.split(' ')[0] : 'sur Syncrolum';
  const locale = pathname?.split('/')[1] || 'fr';
  const launchpadUrl = `/${locale}/app/launchpad`;

  return (
    <aside
      role="complementary"
      aria-label="Message de bienvenue"
      className="fixed bottom-6 right-6 z-40 max-w-sm w-full animate-in fade-in slide-in-from-bottom-5 duration-300 pointer-events-auto"
    >
      <div className="relative rounded-2xl border border-teal-200/80 bg-white p-5 shadow-2xl ring-1 ring-teal-500/10">
        {/* Dismiss Button */}
        <button
          type="button"
          onClick={handleDismiss}
          className="absolute top-3.5 right-3.5 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          aria-label="Fermer la bulle d'accueil"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-3.5 pr-6">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 border border-teal-200 text-teal-600">
            <Rocket className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
                <Sparkles className="h-3 w-3 text-teal-600" />
                Nouveau compte
              </span>
            </div>
            <h4 className="mt-1 text-sm font-bold text-slate-900">
              👋 Bienvenue, {firstName} !
            </h4>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Votre espace de travail est prêt. Découvrez votre guide de démarrage rapide pour connecter vos premiers canaux.
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={handleDismiss}
            className="text-[11px] font-medium text-slate-400 hover:text-slate-600 transition-colors"
          >
            Ne plus afficher
          </button>
          <Link
            href={launchpadUrl}
            onClick={handleDismiss}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-teal-700 transition-colors"
          >
            <span>Démarrer le Launchpad</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </aside>
  );
}
