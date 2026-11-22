'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Smartphone,
  Building2,
  Download,
  AlertCircle,
  FileText,
  ShieldCheck,
  ChevronRight,
  Loader2,
} from 'lucide-react';

interface PayClientProps {
  initialData: {
    id: string;
    invoiceNumber?: string | undefined;
    title: string;
    status: string;
    dueDate?: string | undefined;
    currency: string;
    subtotal: number;
    discountAmount: number;
    taxAmount: number;
    totalAmount: number;
    items?:
      | Array<{
          id?: string | undefined;
          title: string;
          description?: string | undefined;
          quantity: number;
          unitPrice: number;
          taxRate?: number | undefined;
        }>
      | undefined;
    termsHtml?: string | null | undefined;
    paidAt?: string | null | undefined;
    organization?: { id: string; name: string } | null | undefined;
    contact?:
      | {
          firstName?: string | null | undefined;
          lastName?: string | null | undefined;
          email?: string | null | undefined;
          phone?: string | null | undefined;
        }
      | null
      | undefined;
    availableGateways?: Array<{ provider: string; mode: string; isDefault: boolean }> | undefined;
  };
  publicToken: string;
}

export function PayClient({ initialData, publicToken }: PayClientProps) {
  const [method, setMethod] = useState<'WAVE' | 'ORANGE_MONEY' | 'MTN_MOMO' | 'CARD' | 'MANUAL'>(
    'WAVE',
  );
  const [phone, setPhone] = useState(initialData.contact?.phone || '');
  const [email, setEmail] = useState(initialData.contact?.email || '');
  const [name, setName] = useState(
    initialData.contact
      ? `${initialData.contact.firstName || ''} ${initialData.contact.lastName || ''}`.trim()
      : '',
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paidResult, setPaidResult] = useState<{
    success: boolean;
    message: string;
    transactionId?: string | undefined;
    receiptNumber?: string | undefined;
    digitalFiles?: Array<{ name: string; url: string; size?: number | undefined }> | undefined;
  } | null>(
    initialData.status === 'PAID'
      ? {
          success: true,
          message: 'Cette facture a été intégralement réglée.',
          receiptNumber: initialData.invoiceNumber || undefined,
        }
      : null,
  );

  const formatCurrency = (val: number, cur = initialData.currency) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: cur,
      maximumFractionDigits: cur === 'XOF' ? 0 : 2,
    }).format(val);
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    let provider = 'BICTORYS';
    if (method === 'CARD') provider = 'STRIPE';
    else if (method === 'MANUAL') provider = 'MANUAL';

    try {
      const res = await fetch(`/api/public/pay/${publicToken}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          method,
          customerPhone: phone,
          customerEmail: email,
          customerName: name,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Erreur lors du traitement du paiement');
      }

      setPaidResult(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur imprévue');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8 font-sans antialiased text-slate-800">
      <div className="max-w-3xl mx-auto">
        {/* En-tête Organisation */}
        <div className="flex items-center justify-between pb-6 mb-6 border-b border-slate-200">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-teal-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
              {initialData.organization?.name?.[0]?.toUpperCase() || 'S'}
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                {initialData.organization?.name || 'Syncrolum'}
              </h1>
              <p className="text-xs text-slate-500 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Paiement sécurisé et chiffré
              </p>
            </div>
          </div>
          <div className="text-right">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                paidResult || initialData.status === 'PAID'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-teal-50 text-teal-700 border border-teal-200'
              }`}
            >
              {paidResult || initialData.status === 'PAID' ? 'Payée' : 'En attente de règlement'}
            </span>
            {initialData.invoiceNumber && (
              <p className="text-xs text-slate-500 mt-1 font-mono">{initialData.invoiceNumber}</p>
            )}
          </div>
        </div>

        {paidResult ? (
          /* Écran de Succès */
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">
              Paiement validé avec succès !
            </h2>
            <p className="text-slate-600 text-sm max-w-md mx-auto mb-6">{paidResult.message}</p>

            <div className="bg-slate-50 rounded-xl p-4 max-w-sm mx-auto text-left text-sm mb-6 border border-slate-200">
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Montant réglé :</span>
                <span className="font-semibold text-slate-900">
                  {formatCurrency(initialData.totalAmount)}
                </span>
              </div>
              {paidResult.receiptNumber && (
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Référence reçu :</span>
                  <span className="font-mono text-slate-900">{paidResult.receiptNumber}</span>
                </div>
              )}
              {paidResult.transactionId && (
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">ID Transaction :</span>
                  <span className="font-mono text-xs text-slate-700 truncate max-w-[160px]">
                    {paidResult.transactionId}
                  </span>
                </div>
              )}
            </div>

            {/* Fichiers numériques à télécharger */}
            {paidResult.digitalFiles && paidResult.digitalFiles.length > 0 && (
              <div className="mt-6 text-left max-w-md mx-auto">
                <h3 className="font-semibold text-slate-900 text-sm mb-2 flex items-center gap-1.5">
                  <Download className="w-4 h-4 text-teal-600" />
                  Vos téléchargements numériques disponibles :
                </h3>
                <div className="space-y-2">
                  {paidResult.digitalFiles.map((file, idx) => (
                    <a
                      key={idx}
                      href={file.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-3 rounded-lg border border-slate-200 hover:border-teal-500 hover:bg-teal-50 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-teal-600" />
                        <span className="text-sm font-medium text-slate-800">{file.name}</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Formulaire de paiement standard */
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            {/* Détails Facture (Gauche) */}
            <div className="md:col-span-7 bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-1">{initialData.title}</h2>
              {initialData.dueDate && (
                <p className="text-xs text-slate-500 mb-6">
                  Date d&apos;échéance :{' '}
                  <span className="font-medium text-slate-700">
                    {new Date(initialData.dueDate).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                </p>
              )}

              {/* Lignes d'articles */}
              {initialData.items && initialData.items.length > 0 && (
                <div className="divide-y divide-slate-100 border-t border-b border-slate-100 mb-6 py-2">
                  {initialData.items.map((item, idx) => (
                    <div key={idx} className="py-3 flex justify-between items-start">
                      <div>
                        <p className="text-sm font-medium text-slate-800">{item.title}</p>
                        {item.description && (
                          <p className="text-xs text-slate-500">{item.description}</p>
                        )}
                        <p className="text-xs text-slate-400 mt-0.5">
                          Quantité : {item.quantity} × {formatCurrency(item.unitPrice)}
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-slate-900">
                        {formatCurrency(item.quantity * item.unitPrice)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Totaux & Taxes */}
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Sous-total HT</span>
                  <span>{formatCurrency(initialData.subtotal)}</span>
                </div>
                {initialData.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Remise</span>
                    <span>- {formatCurrency(initialData.discountAmount)}</span>
                  </div>
                )}
                {initialData.taxAmount > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>TVA / Taxes</span>
                    <span>+ {formatCurrency(initialData.taxAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold text-slate-900 pt-3 border-t border-slate-200">
                  <span>Total à régler</span>
                  <span className="text-teal-700 text-lg">
                    {formatCurrency(initialData.totalAmount)}
                  </span>
                </div>
              </div>

              {initialData.termsHtml && (
                <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-500">
                  <p className="font-semibold text-slate-700 mb-1">Conditions de règlement :</p>
                  <p>{initialData.termsHtml}</p>
                </div>
              )}
            </div>

            {/* Règlement & Choix du moyen (Droite) */}
            <div className="md:col-span-5 bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
              <h3 className="font-bold text-slate-900 text-sm mb-4">
                Choisissez votre moyen de paiement
              </h3>

              <form onSubmit={handlePay} className="space-y-4">
                {/* Options de paiement */}
                <div className="space-y-2">
                  <label
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                      method === 'WAVE'
                        ? 'border-teal-500 bg-teal-50/50 text-teal-900 font-medium'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="payment_method"
                        checked={method === 'WAVE'}
                        onChange={() => setMethod('WAVE')}
                        className="text-teal-600 focus:ring-teal-500"
                      />
                      <div>
                        <p className="text-sm">Wave Mobile Money</p>
                        <p className="text-xs text-slate-500">Sénégal, Côte d&apos;Ivoire, Bénin</p>
                      </div>
                    </div>
                    <Smartphone className="w-5 h-5 text-teal-600" />
                  </label>

                  <label
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                      method === 'ORANGE_MONEY'
                        ? 'border-teal-500 bg-teal-50/50 text-teal-900 font-medium'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="payment_method"
                        checked={method === 'ORANGE_MONEY'}
                        onChange={() => setMethod('ORANGE_MONEY')}
                        className="text-teal-600 focus:ring-teal-500"
                      />
                      <div>
                        <p className="text-sm">Orange Money</p>
                        <p className="text-xs text-slate-500">Validation via code QR ou SMS</p>
                      </div>
                    </div>
                    <Smartphone className="w-5 h-5 text-amber-500" />
                  </label>

                  <label
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                      method === 'MTN_MOMO'
                        ? 'border-teal-500 bg-teal-50/50 text-teal-900 font-medium'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="payment_method"
                        checked={method === 'MTN_MOMO'}
                        onChange={() => setMethod('MTN_MOMO')}
                        className="text-teal-600 focus:ring-teal-500"
                      />
                      <div>
                        <p className="text-sm">MTN MoMo</p>
                        <p className="text-xs text-slate-500">
                          Bénin, Cameroun, Côte d&apos;Ivoire
                        </p>
                      </div>
                    </div>
                    <Smartphone className="w-5 h-5 text-yellow-500" />
                  </label>

                  <label
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                      method === 'CARD'
                        ? 'border-teal-500 bg-teal-50/50 text-teal-900 font-medium'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="payment_method"
                        checked={method === 'CARD'}
                        onChange={() => setMethod('CARD')}
                        className="text-teal-600 focus:ring-teal-500"
                      />
                      <div>
                        <p className="text-sm">Carte bancaire (Visa / Mastercard)</p>
                        <p className="text-xs text-slate-500">Chiffré via Stripe</p>
                      </div>
                    </div>
                    <CreditCard className="w-5 h-5 text-slate-600" />
                  </label>

                  <label
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                      method === 'MANUAL'
                        ? 'border-teal-500 bg-teal-50/50 text-teal-900 font-medium'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="payment_method"
                        checked={method === 'MANUAL'}
                        onChange={() => setMethod('MANUAL')}
                        className="text-teal-600 focus:ring-teal-500"
                      />
                      <div>
                        <p className="text-sm">Virement ou paiement manuel</p>
                        <p className="text-xs text-slate-500">Instructions par email</p>
                      </div>
                    </div>
                    <Building2 className="w-5 h-5 text-slate-600" />
                  </label>
                </div>

                {/* Coordonnées */}
                <div className="space-y-3 pt-2">
                  {(method === 'WAVE' || method === 'ORANGE_MONEY' || method === 'MTN_MOMO') && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Numéro de téléphone Mobile Money *
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+221 77 000 00 00 ou +225 07..."
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nom complet
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Votre nom"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Adresse email (pour le reçu)
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="email@exemple.com"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                    />
                  </div>
                </div>

                {error && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Bouton de paiement */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-semibold shadow-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50 mt-4 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Traitement sécurisé en cours...
                    </>
                  ) : (
                    <>Régler {formatCurrency(initialData.totalAmount)}</>
                  )}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
