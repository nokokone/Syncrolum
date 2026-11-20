'use client';

import { useState, useEffect } from 'react';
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
  CreditCard,
  Smartphone,
  User,
} from 'lucide-react';

interface CreatePaymentLinkModalProps {
  open: boolean;
  onClose: () => void;
}

interface PaymentLinkResult {
  orderId: string;
  paymentUrl: string;
  amountXof: number;
  whatsappShareUrl: string;
}

interface ContactOption {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
  email?: string | null;
}

export function CreatePaymentLinkModal({ open, onClose }: CreatePaymentLinkModalProps) {
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [amountXof, setAmountXof] = useState<number | ''>('');
  const [provider, setProvider] = useState<'BICTORYS' | 'STRIPE'>('BICTORYS');

  // Contact CRM
  const [contacts, setContacts] = useState<ContactOption[]>([]);
  const [selectedContactId, setSelectedContactId] = useState<string>('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PaymentLinkResult | null>(null);
  const [copied, setCopied] = useState(false);

  // Charger les contacts CRM à l'ouverture
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    api<{ contacts: ContactOption[] }>('/api/syncrolum/contacts?limit=50')
      .then((data) => {
        if (!cancelled && Array.isArray(data?.contacts)) {
          setContacts(data.contacts);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open]);

  function handleSelectContact(contactId: string) {
    setSelectedContactId(contactId);
    if (!contactId) return;
    const c = contacts.find((item) => item.id === contactId);
    if (c) {
      const name = [c.firstName, c.lastName].filter(Boolean).join(' ');
      if (name) setCustomerName(name);
      if (c.phone) setCustomerPhone(c.phone);
      if (c.email) setCustomerEmail(c.email);
    }
  }

  function resetForm() {
    setTitle('');
    setAmountXof('');
    setProvider('BICTORYS');
    setSelectedContactId('');
    setCustomerName('');
    setCustomerPhone('');
    setCustomerEmail('');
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
    if (!title.trim() || title.trim().length < 2) {
      setError("Le titre doit comporter au moins 2 caractères (ex. 'Pack Démarrage Leader').");
      return;
    }
    if (!numAmount || numAmount < 100 || !Number.isInteger(numAmount)) {
      setError('Le montant doit être un entier supérieur ou égal à 100 XOF.');
      return;
    }

    setLoading(true);
    try {
      const data = await api<PaymentLinkResult>('/api/syncrolum/payments/quick-link', {
        method: 'POST',
        body: {
          title: title.trim(),
          amountXof: numAmount,
          provider,
          contactId: selectedContactId || undefined,
          customerName: customerName.trim() || undefined,
          customerPhone: customerPhone.trim() || undefined,
          customerEmail: customerEmail.trim() || undefined,
        },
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

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={result ? 'Lien de paiement prêt !' : 'Nouveau lien de paiement'}
      description={
        result
          ? 'Partagez ce lien avec votre prospect ou client pour encaisser en 1 clic.'
          : 'Générez un lien d’encaissement direct Mobile Money (Wave, Orange, MTN) ou Carte bancaire.'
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
              <span>Prêt pour encaissement immédiat</span>
              <span className="rounded bg-success/20 px-2 py-0.5 font-bold">
                {result.amountXof.toLocaleString('fr-FR')} XOF
              </span>
            </div>
            <h3 className="mt-2 text-base font-semibold text-ink-900">{title}</h3>
            {customerName && <p className="mt-0.5 text-xs text-ink-600">Client : {customerName}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-500">
              Lien de paiement sécurisé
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
                    <span>Copier le lien</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <a
              href={result.whatsappShareUrl}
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
          {/* Choix Passerelle */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-500 mb-1.5">
              Passerelle de paiement
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setProvider('BICTORYS')}
                className={`flex items-center gap-2.5 p-3 rounded-lg border text-left text-sm transition-all ${
                  provider === 'BICTORYS'
                    ? 'border-brand-600 bg-brand-50/50 text-brand-900 font-medium ring-1 ring-brand-600'
                    : 'border-ink-200 hover:border-ink-300 text-ink-700'
                }`}
              >
                <Smartphone className="h-5 w-5 text-brand-600 shrink-0" />
                <div>
                  <div className="font-semibold text-xs text-ink-900">Bictorys Mobile Money</div>
                  <div className="text-[11px] text-ink-500">Wave, Orange Money, MTN</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setProvider('STRIPE')}
                className={`flex items-center gap-2.5 p-3 rounded-lg border text-left text-sm transition-all ${
                  provider === 'STRIPE'
                    ? 'border-brand-600 bg-brand-50/50 text-brand-900 font-medium ring-1 ring-brand-600'
                    : 'border-ink-200 hover:border-ink-300 text-ink-700'
                }`}
              >
                <CreditCard className="h-5 w-5 text-indigo-600 shrink-0" />
                <div>
                  <div className="font-semibold text-xs text-ink-900">Stripe</div>
                  <div className="text-[11px] text-ink-500">Cartes Visa & Mastercard</div>
                </div>
              </button>
            </div>
          </div>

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
              Minimum 100 XOF. Montant débité directement en FCFA.
            </p>
          </div>

          {/* Contact CRM Optionnel */}
          {contacts.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-ink-800 flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-ink-500" />
                <span>Sélectionner un Contact CRM (optionnel)</span>
              </label>
              <select
                value={selectedContactId}
                onChange={(e) => handleSelectContact(e.target.value)}
                className="input mt-1 w-full"
                disabled={loading}
              >
                <option value="">-- Aucun contact lié (saisie manuelle) --</option>
                {contacts.map((c) => {
                  const fullName =
                    [c.firstName, c.lastName].filter(Boolean).join(' ') || 'Sans nom';
                  const extra = [c.phone, c.email].filter(Boolean).join(' • ');
                  return (
                    <option key={c.id} value={c.id}>
                      {fullName} {extra ? `(${extra})` : ''}
                    </option>
                  );
                })}
              </select>
            </div>
          )}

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
