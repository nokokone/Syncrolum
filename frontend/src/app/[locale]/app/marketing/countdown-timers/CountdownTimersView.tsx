'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Timer,
  Plus,
  Trash2,
  Pencil,
  Copy,
  Check,
  Loader2,
  Clock,
  Code2,
  ExternalLink,
  X,
  AlertCircle,
  Eye,
} from 'lucide-react';

interface CountdownTimerItem {
  id: string;
  name: string;
  type: 'FIXED' | 'RECURRING' | 'DYNAMIC';
  endAt?: string | null;
  durationMin?: number | null;
  timezone: string;
  expiredAction: 'HIDE' | 'REDIRECT' | 'MESSAGE';
  expiredValue?: string | null;
  styleJson?: Record<string, any>;
  createdAt: string;
}

function calculateTimeLeft(timer: CountdownTimerItem) {
  if (timer.type === 'FIXED' && timer.endAt) {
    const diff = new Date(timer.endAt).getTime() - Date.now();
    if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    return { days, hours, minutes, seconds, expired: false };
  } else if (timer.durationMin) {
    const totalMinutes = timer.durationMin;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return { days: 0, hours, minutes, seconds: 0, expired: false };
  }
  return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: false };
}

export function CountdownTimersView() {
  const [timers, setTimers] = useState<CountdownTimerItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Modales
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingTimer, setEditingTimer] = useState<CountdownTimerItem | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<'FIXED' | 'RECURRING' | 'DYNAMIC'>('FIXED');
  const [endAt, setEndAt] = useState('');
  const [durationMin, setDurationMin] = useState(60);
  const [timezone, setTimezone] = useState('Africa/Abidjan');
  const [expiredAction, setExpiredAction] = useState<'HIDE' | 'REDIRECT' | 'MESSAGE'>('HIDE');
  const [expiredValue, setExpiredValue] = useState('');
  const [saving, setSaving] = useState(false);

  // Embed Modal
  const [embedTimer, setEmbedTimer] = useState<CountdownTimerItem | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Live ticking state
  const [, setTick] = useState(0);

  useEffect(() => {
    const timerId = setInterval(() => {
      setTick((t) => t + 1);
    }, 1000);
    return () => clearInterval(timerId);
  }, []);

  const loadTimers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/syncrolum/marketing/countdown-timers');
      if (res.ok) {
        const data = await res.json();
        setTimers(data.items || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTimers();
  }, [loadTimers]);

  const handleOpenEditor = (t?: CountdownTimerItem) => {
    if (t) {
      setEditingTimer(t);
      setName(t.name);
      setType(t.type);
      setEndAt(t.endAt ? new Date(t.endAt).toISOString().slice(0, 16) : '');
      setDurationMin(t.durationMin || 60);
      setTimezone(t.timezone || 'Africa/Abidjan');
      setExpiredAction(t.expiredAction);
      setExpiredValue(t.expiredValue || '');
    } else {
      setEditingTimer(null);
      setName('');
      setType('FIXED');
      // Default to tomorrow 23:59
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(23, 59, 0, 0);
      setEndAt(tomorrow.toISOString().slice(0, 16));
      setDurationMin(60);
      setTimezone('Africa/Abidjan');
      setExpiredAction('MESSAGE');
      setExpiredValue("L'offre spéciale est maintenant terminée.");
    }
    setIsEditorOpen(true);
  };

  const handleSaveTimer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const payload = {
        name,
        type,
        endAt: type === 'FIXED' && endAt ? new Date(endAt).toISOString() : null,
        durationMin: type !== 'FIXED' ? Number(durationMin) : null,
        timezone,
        expiredAction,
        expiredValue: expiredValue || null,
      };

      if (editingTimer) {
        const res = await fetch(`/api/syncrolum/marketing/countdown-timers/${editingTimer.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          setIsEditorOpen(false);
          void loadTimers();
        }
      } else {
        const res = await fetch('/api/syncrolum/marketing/countdown-timers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          setIsEditorOpen(false);
          void loadTimers();
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTimer = async (id: string) => {
    if (!confirm('Supprimer ce compte à rebours ?')) return;
    try {
      const res = await fetch(`/api/syncrolum/marketing/countdown-timers/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setTimers((prev) => prev.filter((t) => t.id !== id));
      }
    } catch {
      alert('Erreur lors de la suppression');
    }
  };

  const copyToClipboard = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCode(key);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-teal-50 border border-teal-200 text-teal-700">
              <Timer className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Compteurs à Rebours (Countdowns)</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Générez de l&apos;urgence éthique pour vos offres, webinaires et lancements. Intégrables
            sur vos sites, pages de vente et emails.
          </p>
        </div>

        <button
          onClick={() => handleOpenEditor()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>+ Nouveau compte à rebours</span>
        </button>
      </div>

      {/* Liste des Compteurs */}
      {loading ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin text-teal-600 mx-auto mb-2" />
          Chargement de vos compteurs...
        </div>
      ) : timers.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center">
          <Clock className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-800">Aucun compte à rebours créé</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Créez un compte à rebours pour stimuler les conversions lors de vos lancements ou
            promotions limitées.
          </p>
          <button
            onClick={() => handleOpenEditor()}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Créer mon premier compteur</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {timers.map((t) => {
            const timeLeft = calculateTimeLeft(t);
            return (
              <div
                key={t.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-teal-300 hover:shadow-md transition flex flex-col justify-between group"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 group-hover:text-teal-700 transition">
                        {t.name}
                      </h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            t.type === 'FIXED'
                              ? 'bg-teal-50 text-teal-700 border border-teal-200'
                              : t.type === 'DYNAMIC'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-sky-50 text-sky-700 border border-sky-200'
                          }`}
                        >
                          {t.type === 'FIXED'
                            ? 'Date fixe'
                            : t.type === 'DYNAMIC'
                              ? 'Evergreen / Relatif'
                              : 'Récurrent'}
                        </span>
                        {timeLeft.expired && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                            Expiré
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition">
                      <button
                        onClick={() => handleOpenEditor(t)}
                        className="p-1 text-slate-400 hover:text-teal-600 rounded-lg hover:bg-slate-50 transition"
                        title="Modifier"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteTimer(t.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-50 transition"
                        title="Supprimer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Aperçu Cadran Ticking */}
                  <div className="bg-slate-900 text-white rounded-xl p-4 text-center">
                    {timeLeft.expired ? (
                      <div className="text-xs text-rose-300 font-bold py-2">
                        {t.expiredValue || 'Compte à rebours expiré'}
                      </div>
                    ) : (
                      <div className="grid grid-cols-4 gap-2">
                        <div className="bg-slate-800/80 rounded-lg p-2 border border-slate-700">
                          <span className="text-lg font-mono font-bold block text-teal-400">
                            {String(timeLeft.days).padStart(2, '0')}
                          </span>
                          <span className="text-[9px] uppercase tracking-wider text-slate-400">
                            Jours
                          </span>
                        </div>
                        <div className="bg-slate-800/80 rounded-lg p-2 border border-slate-700">
                          <span className="text-lg font-mono font-bold block text-teal-400">
                            {String(timeLeft.hours).padStart(2, '0')}
                          </span>
                          <span className="text-[9px] uppercase tracking-wider text-slate-400">
                            Heures
                          </span>
                        </div>
                        <div className="bg-slate-800/80 rounded-lg p-2 border border-slate-700">
                          <span className="text-lg font-mono font-bold block text-teal-400">
                            {String(timeLeft.minutes).padStart(2, '0')}
                          </span>
                          <span className="text-[9px] uppercase tracking-wider text-slate-400">
                            Min
                          </span>
                        </div>
                        <div className="bg-slate-800/80 rounded-lg p-2 border border-slate-700">
                          <span className="text-lg font-mono font-bold block text-teal-400">
                            {String(timeLeft.seconds).padStart(2, '0')}
                          </span>
                          <span className="text-[9px] uppercase tracking-wider text-slate-400">
                            Sec
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="text-[11px] text-slate-500 space-y-1">
                    <div className="flex items-center justify-between">
                      <span>Action à expiration :</span>
                      <span className="font-bold text-slate-700">
                        {t.expiredAction === 'HIDE'
                          ? 'Masquer'
                          : t.expiredAction === 'REDIRECT'
                            ? 'Redirection URL'
                            : 'Message'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <button
                    onClick={() => setEmbedTimer(t)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-800 transition cursor-pointer"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    <span>Intégrer / Code</span>
                  </button>
                  <span className="text-[10px] font-mono text-slate-400">{`{{countdown:${t.id.slice(0, 8)}}}...`}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modale Code d'intégration */}
      {embedTimer && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Intégration du compte à rebours
                </h3>
                <p className="text-xs text-slate-500">{embedTimer.name}</p>
              </div>
              <button
                onClick={() => setEmbedTimer(null)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Shortcode Email / Campaign */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  1. Shortcode Email / Campagnes
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={`{{countdown:${embedTimer.id}}}`}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs text-slate-700"
                  />
                  <button
                    onClick={() => copyToClipboard(`{{countdown:${embedTimer.id}}}`, 'shortcode')}
                    className="px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    {copiedCode === 'shortcode' ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedCode === 'shortcode' ? 'Copié' : 'Copier'}</span>
                  </button>
                </div>
              </div>

              {/* Script HTML pour Sites & Landings */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  2. Code Script pour Sites Web & Tunnels
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={`<script src="${typeof window !== 'undefined' ? window.location.origin : ''}/api/public/timers/${embedTimer.id}"></script>`}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs text-slate-700"
                  />
                  <button
                    onClick={() =>
                      copyToClipboard(
                        `<script src="${window.location.origin}/api/public/timers/${embedTimer.id}"></script>`,
                        'script',
                      )
                    }
                    className="px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    {copiedCode === 'script' ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedCode === 'script' ? 'Copié' : 'Copier'}</span>
                  </button>
                </div>
              </div>

              {/* Endpoint JSON public */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  3. Endpoint API JSON public
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={`${typeof window !== 'undefined' ? window.location.origin : ''}/api/public/timers/${embedTimer.id}`}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs text-slate-700"
                  />
                  <button
                    onClick={() =>
                      copyToClipboard(
                        `${window.location.origin}/api/public/timers/${embedTimer.id}`,
                        'api',
                      )
                    }
                    className="px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    {copiedCode === 'api' ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedCode === 'api' ? 'Copié' : 'Copier'}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEmbedTimer(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modale Création / Édition */}
      {isEditorOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {editingTimer ? 'Modifier le compte à rebours' : 'Créer un compte à rebours'}
              </h3>
              <button
                onClick={() => setIsEditorOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTimer} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Nom du compte à rebours *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Clôture Masterclass Immobilière"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Type de compte à rebours
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                  >
                    <option value="FIXED">Date & Heure Fixe</option>
                    <option value="DYNAMIC">Evergreen / Relatif</option>
                    <option value="RECURRING">Récurrent</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Fuseau horaire</label>
                  <input
                    type="text"
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              {type === 'FIXED' ? (
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Date et heure de fin *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={endAt}
                    onChange={(e) => setEndAt(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              ) : (
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Durée du compte à rebours (en minutes) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={durationMin}
                    onChange={(e) => setDurationMin(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    Ex: 15 min pour une offre flash, ou 1440 min pour 24 heures.
                  </span>
                </div>
              )}

              <div className="space-y-3 pt-2 border-t border-slate-100">
                <label className="font-bold text-slate-700 block">Comportement à expiration</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setExpiredAction('HIDE')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition cursor-pointer ${
                      expiredAction === 'HIDE'
                        ? 'bg-teal-50 border-teal-500 text-teal-700'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    Masquer
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpiredAction('MESSAGE')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition cursor-pointer ${
                      expiredAction === 'MESSAGE'
                        ? 'bg-teal-50 border-teal-500 text-teal-700'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    Message
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpiredAction('REDIRECT')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition cursor-pointer ${
                      expiredAction === 'REDIRECT'
                        ? 'bg-teal-50 border-teal-500 text-teal-700'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    Rediriger
                  </button>
                </div>

                {expiredAction === 'REDIRECT' && (
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      URL de redirection *
                    </label>
                    <input
                      type="url"
                      required
                      placeholder="https://monsite.com/offre-terminee"
                      value={expiredValue}
                      onChange={(e) => setExpiredValue(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                )}

                {expiredAction === 'MESSAGE' && (
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Message d&apos;expiration *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Les inscriptions sont closes."
                      value={expiredValue}
                      onChange={(e) => setExpiredValue(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingTimer ? 'Mettre à jour' : 'Créer le compteur'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
