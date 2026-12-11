'use client';

import { useState, useEffect } from 'react';
import {
  CreditCard,
  Smartphone,
  CheckCircle,
  ShieldCheck,
  Lock,
  Loader2,
  AlertCircle,
} from 'lucide-react';

interface ProductInfo {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  currency: string;
  isRecurring: boolean;
  organization: {
    id: string;
    name: string;
    slug: string;
  };
}

export function SiteCheckoutBlock({
  productId,
  title,
  subtitle,
  successRedirectUrl,
}: {
  productId: string;
  title?: string;
  subtitle?: string;
  successRedirectUrl?: string;
}) {
  const [product, setProduct] = useState<ProductInfo | null>(null);
  const [loadingProduct, setLoadingProduct] = useState(true);
  const [productError, setProductError] = useState<string | null>(null);

  // Form states
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [gateway, setGateway] = useState<'BICTORYS' | 'STRIPE' | 'MANUAL'>('BICTORYS');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successOrder, setSuccessOrder] = useState<{ orderId: string; checkoutUrl: string } | null>(
    null,
  );

  useEffect(() => {
    if (!productId) {
      setLoadingProduct(false);
      setProductError('Aucun produit configuré sur ce bloc de vente.');
      return;
    }

    let isMounted = true;
    fetch(`/api/public/products/${encodeURIComponent(productId)}`)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error('Produit introuvable ou indisponible.');
        }
        return res.json();
      })
      .then((data) => {
        if (isMounted) {
          setProduct(data.product);
          setLoadingProduct(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setProductError(err.message || 'Impossible de charger le produit.');
          setLoadingProduct(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [productId]);

  function formatPrice(amountCents: number, currency: string) {
    if (currency.toUpperCase() === 'XOF') {
      return `${amountCents.toLocaleString('fr-FR')} FCFA`;
    }
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(amountCents / 100);
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!buyerName.trim() || !buyerEmail.trim() || !buyerPhone.trim()) {
      setError('Veuillez renseigner tous les champs obligatoires.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/public/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId,
          buyerName: buyerName.trim(),
          buyerEmail: buyerEmail.trim().toLowerCase(),
          buyerPhone: buyerPhone.trim(),
          gateway,
          successUrl: successRedirectUrl,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.message || data.error || 'Échec de création de la commande.');
      }

      setSuccessOrder({ orderId: data.orderId, checkoutUrl: data.checkoutUrl });

      // If redirect URL is provided and valid, proceed
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur inattendue est survenue.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingProduct) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-ink-200 bg-white p-8 text-center shadow-lg">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-brand-600" />
        <p className="mt-3 text-sm text-ink-600">Chargement de votre offre sécurisée...</p>
      </div>
    );
  }

  if (productError || !product) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-danger/30 bg-danger/5 p-6 text-center text-ink-800">
        <AlertCircle className="mx-auto h-8 w-8 text-danger" />
        <p className="mt-2 text-sm font-semibold text-danger">
          {productError ?? 'Offre indisponible'}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-xl">
      {/* Header */}
      <div className="border-b border-ink-100 bg-gradient-to-r from-ink-900 via-brand-950 to-ink-900 px-6 py-6 text-white">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/20 px-2.5 py-0.5 text-xs font-semibold text-brand-300 backdrop-blur-sm">
            <Lock className="h-3 w-3" /> Paiement 100% Sécurisé
          </span>
          <span className="text-xs text-ink-300">{product.organization.name}</span>
        </div>
        <h3 className="mt-3 text-2xl font-bold tracking-tight">{title || product.name}</h3>
        {subtitle && <p className="mt-1 text-sm text-ink-300">{subtitle}</p>}

        <div className="mt-4 flex items-baseline gap-2">
          <span className="text-3xl font-extrabold text-white">
            {formatPrice(product.priceCents, product.currency)}
          </span>
          {product.isRecurring && <span className="text-xs font-medium text-ink-300">/ mois</span>}
        </div>
      </div>

      {/* Form Body */}
      <form onSubmit={handleCheckout} className="p-6 space-y-5">
        {error && (
          <div className="rounded-lg bg-danger/10 p-3 text-sm text-danger flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successOrder && (
          <div className="rounded-lg bg-success/10 p-4 text-sm text-success text-center space-y-2">
            <CheckCircle className="mx-auto h-6 w-6 text-success" />
            <p className="font-semibold">Commande validée avec succès !</p>
            <p className="text-xs text-ink-600">
              Redirection vers votre espace de paiement en cours...
            </p>
          </div>
        )}

        {/* Coordonnées acheteur */}
        <div className="space-y-3">
          <label className="text-xs font-bold uppercase tracking-wider text-ink-500">
            Vos Coordonnées
          </label>
          <div>
            <label className="block text-xs font-medium text-ink-700">Nom complet *</label>
            <input
              type="text"
              required
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              placeholder="Ex: Amadou Diallo"
              className="mt-1 block w-full rounded-lg border border-ink-200 px-3 py-2 text-sm text-ink-900 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-ink-700">Adresse Email *</label>
              <input
                type="email"
                required
                value={buyerEmail}
                onChange={(e) => setBuyerEmail(e.target.value)}
                placeholder="amadou@example.com"
                className="mt-1 block w-full rounded-lg border border-ink-200 px-3 py-2 text-sm text-ink-900 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-700">Téléphone (SMS) *</label>
              <input
                type="tel"
                required
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
                placeholder="+221 77 000 00 00"
                className="mt-1 block w-full rounded-lg border border-ink-200 px-3 py-2 text-sm text-ink-900 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
          </div>
        </div>

        {/* Sélecteur Hybride de Paiement */}
        <div className="space-y-3 pt-2 border-t border-ink-100">
          <label className="text-xs font-bold uppercase tracking-wider text-ink-500">
            Moyen de Règlement
          </label>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setGateway('BICTORYS')}
              className={`flex flex-col items-center justify-center rounded-xl border p-3.5 text-center transition ${
                gateway === 'BICTORYS'
                  ? 'border-brand-600 bg-brand-50/50 text-brand-900 ring-2 ring-brand-500/20'
                  : 'border-ink-200 bg-white text-ink-700 hover:bg-ink-50'
              }`}
            >
              <Smartphone className="h-5 w-5 text-brand-600" />
              <span className="mt-1.5 text-xs font-bold">Mobile Money</span>
              <span className="text-[10px] text-ink-500">Wave / Orange / MTN</span>
            </button>

            <button
              type="button"
              onClick={() => setGateway('STRIPE')}
              className={`flex flex-col items-center justify-center rounded-xl border p-3.5 text-center transition ${
                gateway === 'STRIPE'
                  ? 'border-brand-600 bg-brand-50/50 text-brand-900 ring-2 ring-brand-500/20'
                  : 'border-ink-200 bg-white text-ink-700 hover:bg-ink-50'
              }`}
            >
              <CreditCard className="h-5 w-5 text-brand-600" />
              <span className="mt-1.5 text-xs font-bold">Carte Bancaire</span>
              <span className="text-[10px] text-ink-500">Visa / Mastercard</span>
            </button>

            <button
              type="button"
              onClick={() => setGateway('MANUAL')}
              className={`col-span-2 sm:col-span-1 flex flex-col items-center justify-center rounded-xl border p-3.5 text-center transition ${
                gateway === 'MANUAL'
                  ? 'border-brand-600 bg-brand-50/50 text-brand-900 ring-2 ring-brand-500/20'
                  : 'border-ink-200 bg-white text-ink-700 hover:bg-ink-50'
              }`}
            >
              <ShieldCheck className="h-5 w-5 text-brand-600" />
              <span className="mt-1.5 text-xs font-bold">Espèces / Virement</span>
              <span className="text-[10px] text-ink-500">Sur validation</span>
            </button>
          </div>
        </div>

        {/* CTA Button */}
        <button
          type="submit"
          disabled={submitting || !!successOrder}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 py-3.5 text-base font-bold text-white shadow-lg transition hover:from-brand-700 hover:to-brand-600 disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>Initialisation sécurisée...</span>
            </>
          ) : (
            <>
              <Lock className="h-4 w-4" />
              <span>Payer {formatPrice(product.priceCents, product.currency)} maintenant</span>
            </>
          )}
        </button>

        {/* Trust Badges */}
        <div className="flex items-center justify-center gap-4 text-[11px] text-ink-500 pt-2">
          <span className="flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-success" /> Chiffrement SSL 256-bit
          </span>
          <span className="flex items-center gap-1">
            <CheckCircle className="h-3.5 w-3.5 text-success" /> Reçu instantané par email & SMS
          </span>
        </div>
      </form>
    </div>
  );
}
