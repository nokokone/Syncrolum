'use client';

import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Link as LinkIcon, Copy, Check, Code, QrCode, Sparkles, ExternalLink } from 'lucide-react';

interface ShareModalProps {
  open: boolean;
  onClose: () => void;
  calendar: {
    id: string;
    name: string;
    slug: string;
  } | null;
}

export function ShareModal({ open, onClose, calendar }: ShareModalProps) {
  const [tab, setTab] = useState<'DIRECT' | 'PERMANENT' | 'ONE_TIME' | 'EMBED' | 'QR'>('DIRECT');
  const [copied, setCopied] = useState<string | null>(null);
  const [dbOneTimeToken, setDbOneTimeToken] = useState<string | null>(null);
  const [generatingToken, setGeneratingToken] = useState(false);

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://syncrolum.com';
  const directUrl = calendar ? `${baseUrl}/widget/bookings/${calendar.slug}` : '';
  const permanentUrl = calendar ? `${baseUrl}/widget/bookings/${calendar.id}` : '';
  const activeToken = dbOneTimeToken || 'ot_preview';
  const oneTimeUrl = `${directUrl}?token=${activeToken}`;
  const embedCode = `<iframe src="${directUrl}" width="100%" height="750" frameborder="0" style="border:none; border-radius:16px; overflow:hidden;" allow="camera; microphone; autoplay"></iframe>`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(
    directUrl,
  )}`;

  const generateOneTimeLink = async () => {
    if (!calendar) return;
    setGeneratingToken(true);
    try {
      const res = await fetch(`/api/syncrolum/calendars/${calendar.id}/one-time-links`, {
        method: 'POST',
      });
      if (res.ok) {
        const data = await res.json();
        setDbOneTimeToken(data.token);
      }
    } finally {
      setGeneratingToken(false);
    }
  };

  if (!calendar) return null;

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(null), 2500);
    } catch {
      /* ignore */
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Partager le calendrier" maxWidth="lg">
      <div className="space-y-6">
        <div>
          <p className="text-xs text-ink-500">
            Partagez votre calendrier <strong>{calendar.name}</strong> avec vos prospects et clients
            selon le mode adapté à votre tunnel ou canal.
          </p>

          {/* Onglets 5 en 1 */}
          <div className="mt-4 flex flex-wrap gap-1.5 p-1 bg-ink-50 rounded-xl border border-ink-100">
            <button
              type="button"
              onClick={() => setTab('DIRECT')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                tab === 'DIRECT'
                  ? 'bg-white text-brand-600 shadow-xs'
                  : 'text-ink-600 hover:text-ink-900'
              }`}
            >
              <LinkIcon className="h-3.5 w-3.5" /> Lien Direct
            </button>
            <button
              type="button"
              onClick={() => setTab('PERMANENT')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                tab === 'PERMANENT'
                  ? 'bg-white text-brand-600 shadow-xs'
                  : 'text-ink-600 hover:text-ink-900'
              }`}
            >
              Lien Permanent (ID)
            </button>
            <button
              type="button"
              onClick={() => setTab('ONE_TIME')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                tab === 'ONE_TIME'
                  ? 'bg-white text-brand-600 shadow-xs'
                  : 'text-ink-600 hover:text-ink-900'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-500" /> Lien Unique
            </button>
            <button
              type="button"
              onClick={() => setTab('EMBED')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                tab === 'EMBED'
                  ? 'bg-white text-brand-600 shadow-xs'
                  : 'text-ink-600 hover:text-ink-900'
              }`}
            >
              <Code className="h-3.5 w-3.5" /> Intégration iFrame
            </button>
            <button
              type="button"
              onClick={() => setTab('QR')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                tab === 'QR'
                  ? 'bg-white text-brand-600 shadow-xs'
                  : 'text-ink-600 hover:text-ink-900'
              }`}
            >
              <QrCode className="h-3.5 w-3.5" /> QR Code
            </button>
          </div>
        </div>

        {tab === 'DIRECT' && (
          <div className="space-y-3">
            <p className="text-xs text-ink-600">
              Lien public standard basé sur le slug. Idéal pour votre bio Instagram, WhatsApp, ou
              bouton de tunnel de vente.
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={directUrl}
                className="input text-xs font-mono select-all bg-ink-50/50 flex-1"
              />
              <button
                type="button"
                onClick={() => copyToClipboard(directUrl, 'direct')}
                className="btn btn-secondary text-xs flex items-center gap-1"
              >
                {copied === 'direct' ? (
                  <Check className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copied === 'direct' ? 'Copié !' : 'Copier'}
              </button>
              <a
                href={directUrl}
                target="_blank"
                rel="noreferrer"
                className="p-2 rounded-xl border border-ink-200 text-ink-600 hover:bg-ink-50"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>
        )}

        {tab === 'PERMANENT' && (
          <div className="space-y-3">
            <p className="text-xs text-ink-600">
              Lien immuable utilisant l&apos;identifiant unique de la base. Même si vous changez le
              nom ou le slug du calendrier, ce lien ne se cassera jamais.
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={permanentUrl}
                className="input text-xs font-mono select-all bg-ink-50/50 flex-1"
              />
              <button
                type="button"
                onClick={() => copyToClipboard(permanentUrl, 'permanent')}
                className="btn btn-secondary text-xs flex items-center gap-1"
              >
                {copied === 'permanent' ? (
                  <Check className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copied === 'permanent' ? 'Copié !' : 'Copier'}
              </button>
            </div>
          </div>
        )}

        {tab === 'ONE_TIME' && (
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-100 text-xs text-amber-800 leading-relaxed">
              Ce lien contient un jeton unique à usage unique. Dès que votre prospect a réservé son
              créneau, le lien est instantanément invalidé pour empêcher toute double réservation.
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={oneTimeUrl}
                className="input text-xs font-mono select-all bg-ink-50/50 flex-1"
              />
              <button
                type="button"
                onClick={() => copyToClipboard(oneTimeUrl, 'onetime')}
                className="btn btn-secondary text-xs flex items-center gap-1"
              >
                {copied === 'onetime' ? (
                  <Check className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copied === 'onetime' ? 'Copié !' : 'Copier'}
              </button>
            </div>
            <div className="pt-1">
              <button
                type="button"
                onClick={generateOneTimeLink}
                disabled={generatingToken}
                className="btn btn-outline text-xs py-1 px-3 flex items-center gap-1.5"
              >
                <Sparkles className="h-3.5 w-3.5 text-brand-600" />
                {generatingToken ? 'Génération...' : 'Générer un nouveau lien à usage unique'}
              </button>
            </div>
          </div>
        )}

        {tab === 'EMBED' && (
          <div className="space-y-3">
            <p className="text-xs text-ink-600">
              Copiez ce code HTML pour intégrer votre widget de réservation directement au sein de
              vos tunnels de vente Syncrolum ou sur n&apos;importe quel site externe.
            </p>
            <textarea
              readOnly
              rows={4}
              value={embedCode}
              className="w-full rounded-xl border border-ink-200 bg-ink-50/50 p-3 text-xs font-mono select-all"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => copyToClipboard(embedCode, 'embed')}
                className="btn btn-secondary text-xs flex items-center gap-1"
              >
                {copied === 'embed' ? (
                  <Check className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copied === 'embed' ? 'Copié !' : 'Copier le code iFrame'}
              </button>
            </div>
          </div>
        )}

        {tab === 'QR' && (
          <div className="flex flex-col items-center justify-center space-y-4 py-2">
            <p className="text-xs text-ink-600 text-center max-w-sm">
              Faites scanner ce QR Code lors de vos événements physiques, webinaires ou sur vos
              cartes de visite MLM.
            </p>
            <div className="p-4 rounded-2xl bg-white border border-ink-200 shadow-md">
              <img src={qrCodeUrl} alt="QR Code Booking" className="h-44 w-44 object-contain" />
            </div>
            <a
              href={qrCodeUrl}
              download={`qr-${calendar.slug}.png`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary text-xs flex items-center gap-1.5"
            >
              Télécharger l&apos;image QR Code
            </a>
          </div>
        )}

        <div className="pt-4 border-t border-ink-100 flex justify-end">
          <button type="button" onClick={onClose} className="btn btn-secondary text-xs">
            Fermer
          </button>
        </div>
      </div>
    </Modal>
  );
}
