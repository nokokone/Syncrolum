'use client';

import React, { useState, useEffect } from 'react';
import {
  Settings,
  PhoneForwarded,
  MessageSquare,
  ShieldCheck,
  Save,
  Loader2,
  Clock,
  Mic,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

export function AdvancedSettingsTab() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Settings State
  const [voicemailAudioUrl, setVoicemailAudioUrl] = useState('');
  const [incomingTimeoutSec, setIncomingTimeoutSec] = useState(20);
  const [missedCallTextBackEnabled, setMissedCallTextBackEnabled] = useState(false);
  const [missedCallTextBackMessage, setMissedCallTextBackMessage] = useState('');
  const [smsComplianceOptOutEnabled, setSmsComplianceOptOutEnabled] = useState(true);
  const [smsOptOutKeywords, setSmsOptOutKeywords] = useState('STOP, ARRET, UNSUBSCRIBE');
  const [smsOptOutReply, setSmsOptOutReply] = useState('');

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await api<{ settings: any }>('/api/syncrolum/settings/phone/advanced');
      if (res.settings) {
        setVoicemailAudioUrl(res.settings.voicemailAudioUrl || '');
        setIncomingTimeoutSec(res.settings.incomingTimeoutSec ?? 20);
        setMissedCallTextBackEnabled(Boolean(res.settings.missedCallTextBackEnabled));
        setMissedCallTextBackMessage(res.settings.missedCallTextBackMessage || '');
        setSmsComplianceOptOutEnabled(res.settings.smsComplianceOptOutEnabled ?? true);
        setSmsOptOutKeywords(res.settings.smsOptOutKeywords || 'STOP, ARRET');
        setSmsOptOutReply(res.settings.smsOptOutReply || '');
      }
    } catch (err: any) {
      toast(err?.message || 'Erreur lors du chargement des paramètres', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api('/api/syncrolum/settings/phone/advanced', {
        method: 'PATCH',
        body: {
          voicemailAudioUrl: voicemailAudioUrl.trim() || null,
          incomingTimeoutSec,
          missedCallTextBackEnabled,
          missedCallTextBackMessage: missedCallTextBackMessage.trim() || null,
          smsComplianceOptOutEnabled,
          smsOptOutKeywords: smsOptOutKeywords.trim(),
          smsOptOutReply: smsOptOutReply.trim() || null,
        },
      });

      toast('Paramètres téléphoniques avancés enregistrés !', 'success');
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la sauvegarde', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-16 flex justify-center text-slate-400">
        <Loader2 className="h-6 w-6 animate-spin text-teal-600" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900">
          Paramètres téléphoniques avancés
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Configurez votre messagerie vocale, le renvoi automatique de SMS sur appel manqué et la
          conformité légale STOP.
        </p>
      </div>

      {/* Bloc 1 : Messagerie vocale & Délais d'appel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <Mic className="h-4 w-4 text-teal-600" />
          <h3 className="text-sm font-bold text-slate-900">
            Messagerie Vocale & Règles de sonnerie
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Fichier audio du répondeur (URL ou Enregistrement)
            </label>
            <input
              type="url"
              placeholder="https://votre-domaine.com/audio/message-accueil.mp3"
              value={voicemailAudioUrl}
              onChange={(e) => setVoicemailAudioUrl(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Format MP3 ou WAV recommandé. Ce message sera lu si aucun agent ne décroche.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Délai avant bascule vers répondeur (Secondes)
            </label>
            <input
              type="number"
              min={5}
              max={120}
              value={incomingTimeoutSec}
              onChange={(e) => setIncomingTimeoutSec(parseInt(e.target.value, 10))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Recommandé : 20 secondes (environ 4 à 5 sonneries).
            </p>
          </div>
        </div>
      </div>

      {/* Bloc 2 : Missed Call Text Back (SMS sur appel manqué) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <PhoneForwarded className="h-4 w-4 text-teal-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                SMS sur appel manqué (Missed Call Text Back)
              </h3>
              <p className="text-[11px] text-slate-500">
                Engagez immédiatement vos prospects par SMS dès qu'un appel n'obtient pas de
                réponse.
              </p>
            </div>
          </div>

          {/* Toggle */}
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={missedCallTextBackEnabled}
              onChange={(e) => setMissedCallTextBackEnabled(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600"></div>
          </label>
        </div>

        {missedCallTextBackEnabled && (
          <div className="space-y-2 pt-1 animate-in fade-in">
            <label className="block text-xs font-semibold text-slate-700">
              Message SMS envoyé automatiquement
            </label>
            <textarea
              rows={3}
              value={missedCallTextBackMessage}
              onChange={(e) => setMissedCallTextBackMessage(e.target.value)}
              placeholder="Bonjour ! Désolé d’avoir manqué votre appel. En quoi pouvons-nous vous aider aujourd’hui ?"
              className="w-full rounded-xl border border-slate-300 p-3 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
            />
            <p className="text-[11px] text-slate-400">
              Ce message sera expédié depuis le numéro sur lequel l'appel a été reçu.
            </p>
          </div>
        )}
      </div>

      {/* Bloc 3 : Conformité SMS & Gestion Opt-Out (STOP) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 text-teal-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Conformité Légale SMS (Désabonnement STOP)
              </h3>
              <p className="text-[11px] text-slate-500">
                Conformité RGPD et réglementaire pour le traitement automatique des désabonnements
                SMS.
              </p>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={smsComplianceOptOutEnabled}
              onChange={(e) => setSmsComplianceOptOutEnabled(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600"></div>
          </label>
        </div>

        {smsComplianceOptOutEnabled && (
          <div className="space-y-4 pt-1 animate-in fade-in">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mots-clés déclencheurs d'Opt-Out (séparés par des virgules)
              </label>
              <input
                type="text"
                value={smsOptOutKeywords}
                onChange={(e) => setSmsOptOutKeywords(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Message de confirmation automatique de désabonnement
              </label>
              <textarea
                rows={2}
                value={smsOptOutReply}
                onChange={(e) => setSmsOptOutReply(e.target.value)}
                placeholder="Vous avez bien été désabonné(e) de nos messages SMS. Répondez START pour vous réabonner."
                className="w-full rounded-xl border border-slate-300 p-3 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Submit Button */}
      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-teal-700 transition disabled:opacity-50"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Enregistrement en cours...</span>
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              <span>Enregistrer les paramètres avancés</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
