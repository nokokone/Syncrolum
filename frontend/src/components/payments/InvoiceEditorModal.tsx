'use client';

import React, { useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Calendar,
  FileText,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';

export interface InvoiceItem {
  id?: string;
  title: string;
  description?: string;
  quantity: number;
  unitPrice: number;
  taxRate?: number;
}

export interface InvoiceFormData {
  id?: string;
  contactId: string;
  opportunityId?: string | null;
  type: 'INVOICE' | 'ESTIMATE' | 'RECURRING_TEMPLATE';
  title?: string;
  dueDate: string;
  currency: string;
  items: InvoiceItem[];
  discountAmount: number;
  taxAmount: number;
  lateFees: {
    enabled: boolean;
    ratePercentage: number;
    fixedAmount: number;
    graceDays: number;
  };
  tipping: {
    enabled: boolean;
    suggestions: number[];
  };
  termsHtml?: string;
}

interface InvoiceEditorModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  initialInvoice?: InvoiceFormData | null | undefined;
  contacts: Array<{
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    email?: string | null;
    company?: string | null;
  }>;
  opportunities: Array<{ id: string; name: string; value: number }>;
  orgName?: string | undefined;
}

export function InvoiceEditorModal({
  open,
  onClose,
  onSaved,
  initialInvoice,
  contacts,
  opportunities,
  orgName = 'Syncrolum',
}: InvoiceEditorModalProps) {
  const [type, setType] = useState<'INVOICE' | 'ESTIMATE' | 'RECURRING_TEMPLATE'>(
    initialInvoice?.type || 'INVOICE',
  );
  const [contactId, setContactId] = useState(initialInvoice?.contactId || contacts[0]?.id || '');
  const [linkOpportunity, setLinkOpportunity] = useState(Boolean(initialInvoice?.opportunityId));
  const [opportunityId, setOpportunityId] = useState(initialInvoice?.opportunityId || '');
  const [title, setTitle] = useState(initialInvoice?.title || '');
  const [dueDate, setDueDate] = useState(
    initialInvoice?.dueDate
      ? initialInvoice.dueDate.slice(0, 10)
      : new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
  );
  const [currency, setCurrency] = useState(initialInvoice?.currency || 'XOF');
  const [items, setItems] = useState<InvoiceItem[]>(
    initialInvoice?.items && initialInvoice.items.length > 0
      ? initialInvoice.items
      : [{ title: 'Prestation de service', quantity: 1, unitPrice: 50000, taxRate: 0 }],
  );
  const [discountAmount, setDiscountAmount] = useState(initialInvoice?.discountAmount || 0);
  const [lateFeesEnabled, setLateFeesEnabled] = useState(
    initialInvoice?.lateFees?.enabled || false,
  );
  const [lateFeesRate, setLateFeesRate] = useState(initialInvoice?.lateFees?.ratePercentage || 5);
  const graceDays = initialInvoice?.lateFees?.graceDays || 7;
  const [tippingEnabled, setTippingEnabled] = useState(initialInvoice?.tipping?.enabled || false);
  const [termsHtml, setTermsHtml] = useState(
    initialInvoice?.termsHtml ||
      'Règlement sous 15 jours par Wave, Orange Money, Carte Bancaire ou Virement.',
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  // Calculs financiers en temps réel
  const subtotal = items.reduce((sum, it) => sum + (it.quantity || 0) * (it.unitPrice || 0), 0);
  const calculatedTax = items.reduce(
    (sum, it) => sum + ((it.quantity || 0) * (it.unitPrice || 0) * (it.taxRate || 0)) / 100,
    0,
  );
  const totalAmount = Math.max(0, subtotal - discountAmount + calculatedTax);

  const selectedContact = contacts.find((c) => c.id === contactId);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency,
      maximumFractionDigits: currency === 'XOF' ? 0 : 2,
    }).format(val);
  };

  const addItem = () => {
    setItems([...items, { title: '', quantity: 1, unitPrice: 0, taxRate: 0 }]);
  };

  const updateItem = (index: number, patch: Partial<InvoiceItem>) => {
    const next = [...items];
    next[index] = { ...next[index]!, ...patch };
    setItems(next);
  };

  const removeItem = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (status: 'DRAFT' | 'SENT') => {
    if (!contactId) {
      setError('Veuillez sélectionner un contact client.');
      return;
    }
    setSaving(true);
    setError(null);

    const payload = {
      contactId,
      opportunityId: linkOpportunity && opportunityId ? opportunityId : null,
      type,
      title: title || (type === 'ESTIMATE' ? 'Devis commercial' : 'Facture commerciale'),
      dueDate: new Date(dueDate).toISOString(),
      currency,
      items,
      discountAmount,
      taxAmount: calculatedTax,
      lateFees: {
        enabled: lateFeesEnabled,
        ratePercentage: lateFeesRate,
        fixedAmount: 0,
        graceDays,
      },
      tipping: {
        enabled: tippingEnabled,
        suggestions: [5, 10, 15],
      },
      termsHtml,
    };

    try {
      const url = initialInvoice?.id
        ? `/api/syncrolum/payments/invoices/${initialInvoice.id}`
        : '/api/syncrolum/payments/invoices';
      const method = initialInvoice?.id ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const resData = await res.json();
      if (!res.ok || !resData.success) {
        throw new Error(resData.error || 'Erreur lors de l enregistrement');
      }

      // If status is SENT, call send endpoint
      if (status === 'SENT' && resData.data?.id) {
        await fetch(`/api/syncrolum/payments/invoices/${resData.data.id}/send`, { method: 'POST' });
      }

      onSaved();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden text-slate-800"
      >
        {/* En-tête Modal */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {initialInvoice?.id ? 'Modifier le document' : 'Créer une facture ou un devis'}
              </h2>
              <p className="text-xs text-slate-500">
                Éditeur écran scindé avec calculs automatiques et aperçu en direct
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Corps Scindé : Formulaire (Gauche 55%) + Aperçu Direct (Droite 45%) */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {/* Panneau Gauche : Édition */}
          <div className="lg:col-span-7 p-6 space-y-6 overflow-y-auto">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Type de Document */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Type de document
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'INVOICE', label: 'Facture standard' },
                  { id: 'ESTIMATE', label: 'Devis commercial' },
                  { id: 'RECURRING_TEMPLATE', label: 'Modèle récurrent' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setType(t.id as 'INVOICE' | 'ESTIMATE' | 'RECURRING_TEMPLATE')}
                    className={`py-2 px-3 text-xs font-semibold rounded-xl border transition-colors ${
                      type === t.id
                        ? 'border-teal-600 bg-teal-50 text-teal-800'
                        : 'border-slate-200 hover:border-slate-300 text-slate-600'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Client & Opportunité CRM */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Client destinataire *
                </label>
                <select
                  value={contactId}
                  onChange={(e) => setContactId(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 bg-white"
                >
                  <option value="">Sélectionner un contact...</option>
                  {contacts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.firstName || ''} {c.lastName || ''} {c.company ? `(${c.company})` : ''} —{' '}
                      {c.email || ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Date d&apos;échéance
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                  />
                  <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Lier une opportunité CRM */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={linkOpportunity}
                  onChange={(e) => setLinkOpportunity(e.target.checked)}
                  className="rounded text-teal-600 focus:ring-teal-500"
                />
                Lier à une opportunité du pipeline CRM
              </label>
              {linkOpportunity && (
                <select
                  value={opportunityId}
                  onChange={(e) => setOpportunityId(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 bg-white"
                >
                  <option value="">Sélectionner l&apos;opportunité...</option>
                  {opportunities.map((opp) => (
                    <option key={opp.id} value={opp.id}>
                      {opp.name} ({formatCurrency(opp.value)})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Titre & Devise */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Intitulé du document
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex : Prestation consulting & accompagnement"
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Devise</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 bg-white"
                >
                  <option value="XOF">XOF (FCFA)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="USD">USD ($)</option>
                </select>
              </div>
            </div>

            {/* Articles & Prestations */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Articles et prestations
                </h3>
                <button
                  type="button"
                  onClick={addItem}
                  className="text-xs text-teal-700 hover:text-teal-800 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Ajouter une ligne
                </button>
              </div>

              <div className="space-y-2">
                {items.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-slate-50/70 border border-slate-200 rounded-xl grid grid-cols-12 gap-2 items-center"
                  >
                    <div className="col-span-5">
                      <input
                        type="text"
                        placeholder="Description du produit ou service"
                        value={item.title}
                        onChange={(e) => updateItem(idx, { title: e.target.value })}
                        className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-teal-500"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        min="1"
                        placeholder="Qté"
                        value={item.quantity}
                        onChange={(e) => updateItem(idx, { quantity: Number(e.target.value) || 1 })}
                        className="w-full text-xs px-2 py-1.5 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-teal-500 text-center"
                      />
                    </div>
                    <div className="col-span-3">
                      <input
                        type="number"
                        min="0"
                        placeholder="Prix unitaire"
                        value={item.unitPrice}
                        onChange={(e) =>
                          updateItem(idx, { unitPrice: Number(e.target.value) || 0 })
                        }
                        className="w-full text-xs px-2 py-1.5 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-teal-500 text-right"
                      />
                    </div>
                    <div className="col-span-2 flex items-center justify-end gap-1">
                      <span className="text-xs font-semibold text-slate-800">
                        {formatCurrency(item.quantity * item.unitPrice)}
                      </span>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeItem(idx)}
                          className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Remise & Options avancées */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Remise globale ({currency})
                </label>
                <input
                  type="number"
                  min="0"
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(Number(e.target.value) || 0)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Frais de retard automatique
                </label>
                <div className="flex items-center gap-2">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={lateFeesEnabled}
                      onChange={(e) => setLateFeesEnabled(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-teal-600"></div>
                  </label>
                  {lateFeesEnabled && (
                    <div className="flex items-center gap-1 text-xs">
                      <input
                        type="number"
                        min="1"
                        max="25"
                        value={lateFeesRate}
                        onChange={(e) => setLateFeesRate(Number(e.target.value) || 5)}
                        className="w-14 px-2 py-1 border border-slate-300 rounded text-center"
                      />
                      <span className="text-slate-500">% après {graceDays}j</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Pourboires & Conditions */}
            <div className="space-y-3">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tippingEnabled}
                  onChange={(e) => setTippingEnabled(e.target.checked)}
                  className="rounded text-teal-600 focus:ring-teal-500"
                />
                Activer l&apos;option de pourboire sur la page de paiement client
              </label>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Conditions de règlement & mentions légales
                </label>
                <textarea
                  rows={2}
                  value={termsHtml}
                  onChange={(e) => setTermsHtml(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                />
              </div>
            </div>
          </div>

          {/* Panneau Droit : Aperçu en Direct Formaté */}
          <div className="lg:col-span-5 p-6 bg-slate-100 flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Aperçu en direct
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 font-semibold">
                  Vue client
                </span>
              </div>

              {/* Carte Facture Style Réel */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
                {/* Header facturation */}
                <div className="flex justify-between items-start border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">{orgName}</h3>
                    <p className="text-xs text-slate-500">Plateforme certifiée Syncrolum</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-teal-700 font-mono">
                      {type === 'ESTIMATE' ? 'DEV-2026-PREV' : 'FAC-2026-PREV'}
                    </span>
                    <p className="text-[11px] text-slate-400">Échéance : {dueDate}</p>
                  </div>
                </div>

                {/* Destinataire */}
                <div className="text-xs">
                  <p className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                    Facturé à :
                  </p>
                  <p className="font-bold text-slate-800 mt-0.5">
                    {selectedContact
                      ? `${selectedContact.firstName || ''} ${selectedContact.lastName || ''}`.trim() ||
                        'Client'
                      : 'Sélectionner un contact'}
                  </p>
                  {selectedContact?.company && (
                    <p className="text-slate-500">{selectedContact.company}</p>
                  )}
                  {selectedContact?.email && (
                    <p className="text-slate-500">{selectedContact.email}</p>
                  )}
                </div>

                {/* Tableau Articles */}
                <div className="border-t border-b border-slate-100 py-2 divide-y divide-slate-100 text-xs">
                  {items.map((it, idx) => (
                    <div key={idx} className="py-2 flex justify-between">
                      <div className="pr-2">
                        <p className="font-medium text-slate-800">
                          {it.title || 'Ligne de facture'}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {it.quantity} × {formatCurrency(it.unitPrice)}
                        </p>
                      </div>
                      <span className="font-semibold text-slate-900">
                        {formatCurrency(it.quantity * it.unitPrice)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Totaux & Taxes */}
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-500">
                    <span>Sous-total</span>
                    <span>{formatCurrency(subtotal)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-600">
                      <span>Remise</span>
                      <span>- {formatCurrency(discountAmount)}</span>
                    </div>
                  )}
                  {calculatedTax > 0 && (
                    <div className="flex justify-between text-slate-500">
                      <span>Taxes & TVA</span>
                      <span>+ {formatCurrency(calculatedTax)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-bold text-slate-900 pt-2 border-t border-slate-200">
                    <span>Net à payer</span>
                    <span className="text-teal-700 text-base">{formatCurrency(totalAmount)}</span>
                  </div>
                </div>

                {/* Bouton de simulation Payer */}
                <div className="pt-2">
                  <div className="w-full py-2.5 px-3 bg-teal-600 text-white rounded-xl text-center text-xs font-semibold shadow-sm flex items-center justify-center gap-1.5 opacity-90 cursor-default">
                    <CreditCard className="w-4 h-4" />
                    Payer {formatCurrency(totalAmount)} (Bouton Client)
                  </div>
                </div>
              </div>
            </div>

            {/* Note d'information */}
            <div className="text-[11px] text-slate-500 mt-4 text-center">
              Le lien de paiement public sera généré avec QR code Wave et encaissement sécurisé.
            </div>
          </div>
        </div>

        {/* Pied de Page d'Actions */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 rounded-xl hover:bg-slate-200 transition-colors"
          >
            Annuler
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSubmit('DRAFT')}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl shadow-sm transition-colors disabled:opacity-50"
            >
              Enregistrer en brouillon
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSubmit('SENT')}
              className="px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-sm transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              Émettre et transmettre
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
