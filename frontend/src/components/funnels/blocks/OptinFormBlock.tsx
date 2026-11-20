'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Sparkles,
  ArrowRight,
  Loader2,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';

export interface OptinFormBlockProps {
  title?: string | undefined;
  subtitle?: string | undefined;
  fields?: Array<'name' | 'phone' | 'email'> | undefined;
  submitLabel?: string | undefined;
  applyTag?: string | undefined;
  redirectUrl?: string | undefined;
  funnelId?: string | undefined;
  stepId?: string | undefined;
}

const COUNTRY_DIAL_CODES = [
  { code: '+225', label: 'Côte d’Ivoire 🇨🇮', flag: '🇨🇮' },
  { code: '+221', label: 'Sénégal 🇸🇳', flag: '🇸🇳' },
  { code: '+229', label: 'Bénin 🇧🇯', flag: '🇧🇯' },
  { code: '+226', label: 'Burkina Faso 🇧🇫', flag: '🇧🇫' },
  { code: '+223', label: 'Mali 🇲🇱', flag: '🇲🇱' },
  { code: '+228', label: 'Togo 🇹🇬', flag: '🇹🇬' },
  { code: '+237', label: 'Cameroun 🇨🇲', flag: '🇨🇲' },
  { code: '+242', label: 'Congo 🇨🇬', flag: '🇨🇬' },
  { code: '+243', label: 'RDC 🇨🇩', flag: '🇨🇩' },
  { code: '+33', label: 'France 🇫🇷', flag: '🇫🇷' },
];

export function OptinFormBlock({
  title = 'Débloquez votre accès immédiat',
  subtitle = 'Recevez vos accès de formation et votre lien exclusif directement sur WhatsApp.',
  fields = ['name', 'phone', 'email'],
  submitLabel = 'Accéder maintenant sur WhatsApp',
  applyTag,
  redirectUrl,
  funnelId,
  stepId,
}: OptinFormBlockProps) {
  const router = useRouter();
  const [dialCode, setDialCode] = useState('+225');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fields.includes('email') && !email) {
      setErrorMsg('Veuillez renseigner votre email.');
      return;
    }
    if (fields.includes('phone') && !phone) {
      setErrorMsg('Veuillez renseigner votre numéro de téléphone.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    const fullPhone = phone
      ? `${dialCode}${phone.replace(/\s+/g, '').replace(/^0+/, '')}`
      : undefined;
    const finalEmail = email || `${phone.replace(/\D/g, '') || 'contact'}@optin.syncrolum.app`;

    try {
      if (funnelId && stepId) {
        const sId =
          window.sessionStorage?.getItem('syncrolum_funnel_session') || `fs_${Date.now()}`;
        const res = await fetch('/api/public/funnels/optin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            funnelId,
            stepId,
            sessionId: sId,
            name: name || undefined,
            email: finalEmail,
            phone: fullPhone,
            applyTag: applyTag || undefined,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || data.error || 'Erreur lors de la validation.');
        }

        if (redirectUrl) {
          router.push(redirectUrl);
          return;
        } else if (data.nextStepUrl) {
          router.push(data.nextStepUrl);
          return;
        }
      }

      // Fallback
      if (redirectUrl) {
        router.push(redirectUrl);
      } else {
        setSuccess(true);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Une erreur est survenue.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-lg mx-auto bg-white rounded-3xl shadow-xl border border-slate-100 p-6 sm:p-8">
      {success ? (
        <div className="text-center py-8 space-y-4">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h3 className="text-2xl font-black text-slate-900">Accès Validé !</h3>
          <p className="text-sm text-slate-600">
            Votre inscription a bien été enregistrée. Vérifiez vos messages WhatsApp et vos emails
            pour démarrer.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="text-center mb-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Sparkles className="w-3.5 h-3.5" /> Accès WhatsApp-First
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">{title}</h3>
            {subtitle && <p className="text-xs sm:text-sm text-slate-600 mt-1">{subtitle}</p>}
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {fields.includes('name') && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Prénom & Nom
              </label>
              <input
                type="text"
                placeholder="ex: Patrick Kouamé"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-slate-900"
              />
            </div>
          )}

          {fields.includes('phone') && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Numéro WhatsApp *
              </label>
              <div className="flex gap-2">
                <select
                  value={dialCode}
                  onChange={(e) => setDialCode(e.target.value)}
                  className="px-3 py-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {COUNTRY_DIAL_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.code}
                    </option>
                  ))}
                </select>
                <input
                  type="tel"
                  required
                  placeholder="07 00 00 00 00"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="flex-1 px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-slate-900"
                />
              </div>
            </div>
          )}

          {fields.includes('email') && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Adresse Email
              </label>
              <input
                type="email"
                placeholder="patrick@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-slate-900"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-4 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-extrabold text-base shadow-xl shadow-emerald-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Validation en cours...</span>
              </>
            ) : (
              <>
                <span>{submitLabel}</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>

          <div className="flex items-center justify-center gap-2 text-xs text-slate-400 pt-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Garanti 100% sans spam · Accès immédiat</span>
          </div>
        </form>
      )}
    </div>
  );
}
