'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Timer, AlertTriangle } from 'lucide-react';

export interface CountdownTimerBlockProps {
  title?: string | undefined;
  mode?: 'FIXED' | 'EVERGREEN' | undefined;
  endDate?: string | undefined;
  durationMin?: number | undefined;
  onExpireAction?: 'HIDE_OFFER' | 'REDIRECT' | undefined;
  redirectUrl?: string | undefined;
}

export function CountdownTimerBlock({
  title = 'Offre exclusive limitée dans le temps :',
  mode = 'EVERGREEN',
  endDate,
  durationMin = 15,
  onExpireAction = 'HIDE_OFFER',
  redirectUrl,
}: CountdownTimerBlockProps) {
  const router = useRouter();
  const [timeLeft, setTimeLeft] = useState<{
    hours: number;
    minutes: number;
    seconds: number;
  }>({ hours: 0, minutes: durationMin, seconds: 0 });
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    let targetTime: number;

    if (mode === 'FIXED' && endDate) {
      targetTime = new Date(endDate).getTime();
    } else {
      // Mode EVERGREEN (persistance localStorage pour garder le même timer par visiteur)
      const storageKey = `syncrolum_cd_${durationMin}`;
      const saved = localStorage.getItem(storageKey);
      if (saved && !isNaN(Number(saved))) {
        targetTime = Number(saved);
      } else {
        targetTime = Date.now() + durationMin * 60 * 1000;
        localStorage.setItem(storageKey, String(targetTime));
      }
    }

    const interval = setInterval(() => {
      const now = Date.now();
      const diff = Math.max(0, targetTime - now);

      if (diff <= 0) {
        setExpired(true);
        clearInterval(interval);
        if (onExpireAction === 'REDIRECT' && redirectUrl) {
          router.push(redirectUrl);
        }
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeLeft({ hours, minutes, seconds });
    }, 1000);

    return () => clearInterval(interval);
  }, [mode, endDate, durationMin, onExpireAction, redirectUrl, router]);

  if (expired && onExpireAction === 'HIDE_OFFER') {
    return (
      <div className="w-full max-w-xl mx-auto p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-center text-amber-800 text-sm font-bold flex items-center justify-center gap-2">
        <AlertTriangle className="w-5 h-5 text-amber-600" />
        <span>Cette offre promotionnelle a expiré.</span>
      </div>
    );
  }

  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <div className="w-full max-w-xl mx-auto bg-gradient-to-r from-rose-950 via-slate-900 to-rose-950 text-white rounded-3xl p-5 sm:p-6 shadow-xl border border-rose-500/30 text-center">
      <div className="flex items-center justify-center gap-2 text-rose-400 text-xs font-bold uppercase tracking-wider mb-2">
        <Timer className="w-4 h-4 animate-pulse" />
        <span>{title}</span>
      </div>

      <div className="flex items-center justify-center gap-3 sm:gap-4 my-2">
        <div className="bg-white/10 backdrop-blur rounded-2xl p-3 w-16 sm:w-20 border border-white/10">
          <div className="text-2xl sm:text-3xl font-black font-mono text-white">
            {pad(timeLeft.hours)}
          </div>
          <div className="text-[10px] uppercase font-bold text-slate-300">Heures</div>
        </div>
        <span className="text-2xl font-black text-rose-400">:</span>
        <div className="bg-white/10 backdrop-blur rounded-2xl p-3 w-16 sm:w-20 border border-white/10">
          <div className="text-2xl sm:text-3xl font-black font-mono text-white">
            {pad(timeLeft.minutes)}
          </div>
          <div className="text-[10px] uppercase font-bold text-slate-300">Minutes</div>
        </div>
        <span className="text-2xl font-black text-rose-400">:</span>
        <div className="bg-white/10 backdrop-blur rounded-2xl p-3 w-16 sm:w-20 border border-white/10">
          <div className="text-2xl sm:text-3xl font-black font-mono text-rose-400">
            {pad(timeLeft.seconds)}
          </div>
          <div className="text-[10px] uppercase font-bold text-slate-300">Secondes</div>
        </div>
      </div>

      <p className="text-[11px] text-slate-300 mt-2">
        Passé ce délai, le tarif de lancement sera automatiquement réévalué.
      </p>
    </div>
  );
}
