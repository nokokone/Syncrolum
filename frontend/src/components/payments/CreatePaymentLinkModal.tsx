'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Modal } from '@/components/ui/Modal';
import { api, ApiError } from '@/lib/api';
import {
  Link as LinkIcon,
  Copy,
  Check,
  Share2,
  Loader2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';

interface CreatePaymentLinkModalProps {
  open: boolean;
  onClose: () => void;
}

interface PaymentLinkResult {
  orderId: string;
  paymentUrl: string;
  amountXof: number;
  currency: string;
  status: string;
}

export function CreatePaymentLinkModal({ open, onClose }: CreatePaymentLinkModalProps) {
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [amountXof, setAmountXof] = useState<number | ''>('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [description, setDescription] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PaymentLinkResult | null>(null);
  const [copied, setCopied] = useState(false);

  function resetForm() {
    setTitle('');
    setAmountXof('');
    setCustomerName('');
    setCustomerPhone('');
    setCustomerEmail('');
    setDescription('');
    setLoading(false);
    setError(null);
    setResult(null);
    setCopied(false);
  }

  function handleClose() {
    const shouldRefresh = Boolean(result);
    resetForm();
    onClose();
    if (shouldRefresh) {
      router.refresh();
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const numAmount = Number(amountXof);
    if (!title.trim() || title.trim().length < 3) {
      setError("Le titre doit comporter au moins 3 caractères (ex. 'Pack Démarrage').");
      return;
    }
    if (!numAmount || numAmount < 100 || !Number.isInteger(numAmount)) {
      setError('Le montant doit être un entier supérieur ou égal à 100 XOF.');
      return;
    }

    setLoading(true);
    try {
      const data = await api<PaymentLinkResult>('/api/syncrolum/payments/links', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          amountXof: numAmount,
          customerName: customerName.trim() || undefined,
          customerPhone: customerPhone.trim() || undefined,
          customerEmail: customerEmail.trim() || undefined,
          description: description.trim() || undefined,
        }),
      });

      setResult(data);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message || 'Impossible de créer le lien de paiement.');
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Une erreur inattendue est survenue.');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback si l'API Clipboard est bloquée
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  function getWhatsAppUrl(): string {
    if (!result) return '';
    const cleanPhone = customerPhone.replace(/[^0-9]/g, '');
    const greeting = customerName.trim() ? `Bonjour ${customerName.trim()}, ` : 'Bonjour, ';
    const formattedAmount = result.amountXof.toLocaleString('fr-FR');
    const msg = `${greeting}voici votre lien de paiement Mobile Money sécurisé pour « ${title.trim()} » d'un montant de ${formattedAmount} XOF :\n\n${result.paymentUrl}\n\n(Paiement direct Wave, Orange Money ou MTN MoMo)`;

    if (cleanPhone) {
      return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
    }
    return `https://wa.me/?text=${encodeURIComponent(msg)}`;
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={result ? 'Lien de paiement généré !' : 'Nouveau lien de paiement'}
      description={
        result
          ? 'Partagez ce lien avec votre prospect ou client pour encaisser en Mobile Money.'
          : 'Générez un lien d’encaissement direct Wave, Orange Money et MTN MoMo via Bictorys.'
      }
      maxWidth="lg"
    >
      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result ? (
        <div className="space-y-5">
          <div className="rounded-lg border border-success/30 bg-success/5 p-4">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-success">
              <span>Prêt pour encaissement Mobile Money</span>
              <span className="rounded bg-success/20 px-2 py-0.5 font-bold">
                {result.amountXof.toLocaleString('fr-FR')} {result.currency}
              </span>
            </div>
            <h3 className="mt-2 text-base font-semibold text-ink-900">{title}</h3>
            {customerName && <p className="mt-0.5 text-xs text-ink-600">Client : {customerName}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-500">
              Lien de paiement sécurisé (Bictorys)
            </label>
            <div className="mt-1 flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={result.paymentUrl}
                className="input flex-1 bg-ink-50 font-mono text-xs text-ink-800 selection:bg-brand-100"
                onClick={(e) => (e.target as HTMLInputElement).select()}
              />
              <button
                type="button"
                onClick={() => handleCopy(result.paymentUrl)}
                className={`btn ${copied ? 'btn-success' : 'btn-secondary'} shrink-0`}
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-success" />
                    <span>Copié !</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Copier</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <a
              href={getWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary flex-1 justify-center gap-2 bg-[#25D366] text-white hover:bg-[#1EBE5D] border-transparent"
            >
              <Share2 className="h-4 w-4" />
              <span>Envoyer sur WhatsApp</span>
            </a>
            <a
              href={result.paymentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary shrink-0 gap-1.5"
            >
              <ExternalLink className="h-4 w-4" />
              <span>Tester la page</span>
            </a>
          </div>

          <div className="border-t border-ink-100 pt-4 text-right">
            <button type="button" onClick={handleClose} className="btn btn-secondary">
              Fermer & voir la commande
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink-800">
              Titre du lien d'encaissement <span className="text-danger">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="Ex: Pack Démarrage Leader, Pack 3 Thé Détox..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input mt-1 w-full"
              maxLength={120}
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-ink-800">
              Montant à encaisser (XOF) <span className="text-danger">*</span>
            </label>
            <div className="relative mt-1">
              <input
                type="number"
                required
                min={100}
                max={10_000_000}
                step={1}
                placeholder="15000"
                value={amountXof}
                onChange={(e) =>
                  setAmountXof(e.target.value === '' ? '' : parseInt(e.target.value, 10))
                }
                className="input w-full pr-16 font-semibold"
                disabled={loading}
              />
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-bold text-ink-400">
                XOF
              </span>
            </div>
            <p className="mt-1 text-xs text-ink-500">
              Paiement direct Wave, Orange Money et MoMo (minimum 100 XOF).
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-ink-800">
                Nom du client / prospect <span className="text-xs text-ink-400">(optionnel)</span>
              </label>
              <input
                type="text"
                placeholder="Ex: Kouassi Konan"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="input mt-1 w-full"
                maxLength={120}
                disabled={loading}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink-800">
                WhatsApp / Téléphone <span className="text-xs text-ink-400">(optionnel)</span>
              </label>
              <input
                type="tel"
                placeholder="Ex: +225 07 07 07 07 07"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="input mt-1 w-full"
                maxLength={30}
                disabled={loading}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-ink-800">
              Email client <span className="text-xs text-ink-400">(optionnel)</span>
            </label>
            <input
              type="email"
              placeholder="prospect@exemple.com"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              className="input mt-1 w-full"
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-ink-800">
              Description / Notes internes <span className="text-xs text-ink-400">(optionnel)</span>
            </label>
            <textarea
              rows={2}
              placeholder="Notes sur la commande, références produit ou conditions de livraison..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input mt-1 w-full resize-none"
              maxLength={500}
              disabled={loading}
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-ink-100">
            <button
              type="button"
              onClick={handleClose}
              className="btn btn-secondary"
              disabled={loading}
            >
              Annuler
            </button>
            <button
              type="submit"
              className="btn btn-primary gap-2 min-w-[170px] justify-center"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Génération...</span>
                </>
              ) : (
                <>
                  <LinkIcon className="h-4 w-4" />
                  <span>Générer le lien</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
