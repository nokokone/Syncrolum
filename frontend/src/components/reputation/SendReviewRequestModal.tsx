'use client';

import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { api } from '@/lib/api';
import {
  Send,
  Mail,
  MessageSquare,
  Smartphone,
  User,
  Check,
  AlertCircle,
  Loader2,
  Sparkles,
} from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  reviewLinkSlug?: string | null | undefined;
}

export function SendReviewRequestModal({ open, onClose, onSuccess, reviewLinkSlug }: Props) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [channels, setChannels] = useState<Array<'EMAIL' | 'SMS' | 'WHATSAPP'>>(['EMAIL']);
  const [activePreviewChannel, setActivePreviewChannel] = useState<'EMAIL' | 'SMS' | 'WHATSAPP'>(
    'EMAIL',
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleChannel(ch: 'EMAIL' | 'SMS' | 'WHATSAPP') {
    setChannels((prev) => {
      const next = prev.includes(ch) ? prev.filter((c) => c !== ch) : [...prev, ch];
      if (next.length === 0) return [ch];
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError('Veuillez saisir le nom du destinataire.');
      return;
    }
    if (channels.includes('EMAIL') && !email.trim()) {
      setError('Une adresse email est requise pour l’envoi par Email.');
      return;
    }
    if ((channels.includes('SMS') || channels.includes('WHATSAPP')) && !phone.trim()) {
      setError('Un numéro de téléphone est requis pour SMS et WhatsApp.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await api('/api/syncrolum/reputation/requests', {
        method: 'POST',
        body: JSON.stringify({
          contactName: name.trim(),
          contactEmail: email.trim() || undefined,
          contactPhone: phone.trim() || undefined,
          channels,
        }),
      });

      setName('');
      setEmail('');
      setPhone('');
      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'envoi de la demande");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Envoyer une demande d'avis" maxWidth="lg">
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Coordonnées Destinataire */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Nom complet du contact *
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex. Alexandre Martin"
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Adresse email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alexandre@exemple.com"
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Téléphone (SMS & WhatsApp)
              </label>
              <div className="relative">
                <Smartphone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+33 6 12 34 56 78"
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Sélection des Canaux */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
            Canaux d’expédition
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => toggleChannel('EMAIL')}
              className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
                channels.includes('EMAIL')
                  ? 'border-teal-600 bg-teal-50/60 text-teal-900 ring-1 ring-teal-600'
                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <Mail
                  className={`w-4 h-4 ${channels.includes('EMAIL') ? 'text-teal-600' : 'text-slate-400'}`}
                />
                <span className="text-xs font-semibold">Email</span>
              </div>
              {channels.includes('EMAIL') && <Check className="w-4 h-4 text-teal-600" />}
            </button>

            <button
              type="button"
              onClick={() => toggleChannel('WHATSAPP')}
              className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
                channels.includes('WHATSAPP')
                  ? 'border-emerald-600 bg-emerald-50/60 text-emerald-900 ring-1 ring-emerald-600'
                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <MessageSquare
                  className={`w-4 h-4 ${channels.includes('WHATSAPP') ? 'text-emerald-600' : 'text-slate-400'}`}
                />
                <span className="text-xs font-semibold">WhatsApp</span>
              </div>
              {channels.includes('WHATSAPP') && <Check className="w-4 h-4 text-emerald-600" />}
            </button>

            <button
              type="button"
              onClick={() => toggleChannel('SMS')}
              className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
                channels.includes('SMS')
                  ? 'border-teal-600 bg-teal-50/60 text-teal-900 ring-1 ring-teal-600'
                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <Smartphone
                  className={`w-4 h-4 ${channels.includes('SMS') ? 'text-teal-600' : 'text-slate-400'}`}
                />
                <span className="text-xs font-semibold">SMS</span>
              </div>
              {channels.includes('SMS') && <Check className="w-4 h-4 text-teal-600" />}
            </button>
          </div>
        </div>

        {/* Aperçu du Modèle selon le canal sélectionné */}
        <div className="border border-slate-200 rounded-xl p-3 bg-slate-50">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-600">Aperçu du message envoyé :</span>
            <div className="flex gap-1">
              {channels.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setActivePreviewChannel(ch)}
                  className={`text-[11px] px-2 py-0.5 rounded font-medium ${
                    activePreviewChannel === ch
                      ? 'bg-teal-600 text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>
          </div>

          <div className="text-xs text-slate-700 bg-white p-3 rounded-lg border border-slate-200 font-mono whitespace-pre-wrap leading-relaxed">
            {activePreviewChannel === 'EMAIL' && (
              <>
                <div className="font-semibold text-slate-900 mb-1">
                  Objet : Votre avis compte pour nous !
                </div>
                Bonjour {name || 'Alexandre'}, merci d'avoir fait confiance à notre équipe.
                Pourriez-vous prendre 30 secondes pour partager votre avis ?{'\n\n'}
                🔗 https://app.syncrolum.com/t/{reviewLinkSlug || 'mon-entreprise'}
              </>
            )}
            {activePreviewChannel === 'WHATSAPP' && (
              <>
                Bonjour {name || 'Alexandre'}, merci pour votre confiance ! Votre avis compte
                énormément pour nous. Pourriez-vous nous laisser une note rapide ici :
                https://app.syncrolum.com/t/{reviewLinkSlug || 'mon-entreprise'} ? Merci beaucoup !
              </>
            )}
            {activePreviewChannel === 'SMS' && (
              <>
                Bonjour {name || 'Alexandre'}, merci de nous faire confiance. Partagez votre avis
                sur nos services en cliquant ici : https://app.syncrolum.com/t/
                {reviewLinkSlug || 'mon-entreprise'}
              </>
            )}
          </div>
        </div>

        {/* Boutons d'action */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-lg bg-teal-600 hover:bg-teal-700 text-white shadow-sm transition-colors disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Envoi en cours...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                Envoyer la demande
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
