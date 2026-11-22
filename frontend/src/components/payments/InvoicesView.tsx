'use client';

import React, { useState } from 'react';
import {
  Plus,
  Search,
  Filter,
  Receipt,
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Send,
  Copy,
  Check,
  ExternalLink,
  Trash2,
  Edit,
} from 'lucide-react';
import { InvoiceEditorModal, type InvoiceFormData, type InvoiceItem } from './InvoiceEditorModal';

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  title?: string | null;
  type: string;
  status: string;
  dueDate: string;
  currency: string;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  publicToken: string;
  contact?: {
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    company?: string | null;
    email?: string | null;
    phone?: string | null;
  } | null;
  itemsJson?: unknown;
  termsHtml?: string | null;
  lateFeesJson?: unknown;
  tippingJson?: unknown;
}

export interface InvoicesKpi {
  draft: { count: number; amount: number };
  due: { count: number; amount: number };
  received: { count: number; amount: number };
  overdue: { count: number; amount: number };
}

interface InvoicesViewProps {
  initialInvoices: InvoiceRecord[];
  initialKpi: InvoicesKpi;
  subView?: 'ALL_INVOICES' | 'RECURRING' | 'TEMPLATES' | 'ESTIMATES';
  contacts: Array<{
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    email?: string | null;
    company?: string | null;
  }>;
  opportunities: Array<{ id: string; name: string; value: number }>;
  orgName?: string;
  onRefresh: () => void;
}

export function InvoicesView({
  initialInvoices,
  initialKpi,
  subView = 'ALL_INVOICES',
  contacts,
  opportunities,
  orgName,
  onRefresh,
}: InvoicesViewProps) {
  const [invoices, setInvoices] = useState<InvoiceRecord[]>(initialInvoices);
  const kpi = initialKpi;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentSubView, setCurrentSubView] = useState<
    'ALL_INVOICES' | 'RECURRING' | 'TEMPLATES' | 'ESTIMATES'
  >(subView);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<InvoiceFormData | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const formatCurrency = (val: number, cur = 'XOF') => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: cur,
      maximumFractionDigits: cur === 'XOF' ? 0 : 2,
    }).format(val);
  };

  const list = Array.isArray(invoices) ? invoices : [];
  const filteredInvoices = list.filter((inv) => {
    // Filter by subView
    if (currentSubView === 'ESTIMATES' && inv.type !== 'ESTIMATE') return false;
    if (currentSubView === 'RECURRING' && inv.type !== 'RECURRING_TEMPLATE') return false;
    if (currentSubView === 'TEMPLATES' && inv.type !== 'RECURRING_TEMPLATE') return false;
    if (currentSubView === 'ALL_INVOICES' && inv.type === 'RECURRING_TEMPLATE') return false;

    // Filter by status
    if (statusFilter !== 'ALL' && inv.status !== statusFilter) return false;

    // Filter by search
    if (search.trim()) {
      const q = search.toLowerCase();
      const numMatch = inv.invoiceNumber.toLowerCase().includes(q);
      const titleMatch = (inv.title || '').toLowerCase().includes(q);
      const contactMatch =
        (inv.contact?.firstName || '').toLowerCase().includes(q) ||
        (inv.contact?.lastName || '').toLowerCase().includes(q) ||
        (inv.contact?.company || '').toLowerCase().includes(q);
      return numMatch || titleMatch || contactMatch;
    }

    return true;
  });

  const handleCopyLink = async (invoice: InvoiceRecord) => {
    const url = `${window.location.origin}/pay/${invoice.publicToken}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(invoice.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSendInvoice = async (invoiceId: string) => {
    try {
      const res = await fetch(`/api/syncrolum/payments/invoices/${invoiceId}/send`, {
        method: 'POST',
      });
      if (res.ok) {
        onRefresh();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteInvoice = async (invoiceId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette facture ?')) return;
    try {
      const res = await fetch(`/api/syncrolum/payments/invoices/${invoiceId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setInvoices((prev) => (Array.isArray(prev) ? prev.filter((i) => i.id !== invoiceId) : []));
        onRefresh();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PAID':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
            Payée
          </span>
        );
      case 'DUE':
      case 'SENT':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
            À payer
          </span>
        );
      case 'OVERDUE':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">
            En retard
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
            Annulée
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
            Brouillon
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* 4 Cartes KPI en haut */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Brouillons */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Brouillons
            </span>
            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">
            {formatCurrency(kpi.draft.amount)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {kpi.draft.count} document(s) en préparation
          </p>
        </div>

        {/* À payer */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-600 uppercase tracking-wider">
              À payer (En attente)
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{formatCurrency(kpi.due.amount)}</p>
          <p className="text-xs text-slate-500 mt-1">{kpi.due.count} facture(s) transmise(s)</p>
        </div>

        {/* Reçues */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">
              Reçues & Encaissées
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">
            {formatCurrency(kpi.received.amount)}
          </p>
          <p className="text-xs text-slate-500 mt-1">{kpi.received.count} facture(s) réglée(s)</p>
        </div>

        {/* En retard */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-600 uppercase tracking-wider">
              En retard
            </span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">
            {formatCurrency(kpi.overdue.amount)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {kpi.overdue.count} facture(s) en dépassement
          </p>
        </div>
      </div>

      {/* Barre de Filtres et Sous-Onglets */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-4">
        {/* Sous-onglets */}
        <div className="flex items-center justify-between flex-wrap gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
            {[
              { id: 'ALL_INVOICES', label: 'Toutes les factures' },
              { id: 'RECURRING', label: 'Factures récurrentes' },
              { id: 'TEMPLATES', label: 'Modèles' },
              { id: 'ESTIMATES', label: 'Devis' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setCurrentSubView(tab.id as typeof currentSubView)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  currentSubView === tab.id
                    ? 'bg-white text-teal-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => {
              setEditingInvoice(null);
              setEditorOpen(true);
            }}
            className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {currentSubView === 'ESTIMATES' ? 'Créer un devis' : 'Nouvelle facture'}
          </button>
        </div>

        {/* Barre de recherche & filtre statut */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Rechercher par numéro, client, société..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs px-3 py-1.5 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 bg-white"
            >
              <option value="ALL">Tous les statuts</option>
              <option value="DRAFT">Brouillon</option>
              <option value="SENT">Envoyée / À payer</option>
              <option value="PAID">Payée</option>
              <option value="OVERDUE">En retard</option>
              <option value="CANCELLED">Annulée</option>
            </select>
          </div>
        </div>

        {/* Tableau des Factures */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold text-[11px] bg-slate-50/50">
                <th className="py-3 px-4">Numéro</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Client</th>
                <th className="py-3 px-4 text-right">Montant</th>
                <th className="py-3 px-4">Échéance</th>
                <th className="py-3 px-4 text-center">Statut</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    <Receipt className="w-8 h-8 mx-auto mb-2 opacity-40 text-teal-600" />
                    Aucun document ne correspond à vos critères de recherche.
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-mono font-semibold text-teal-800">
                      {inv.invoiceNumber}
                      {inv.title && (
                        <p className="text-[11px] font-normal text-slate-500 truncate max-w-xs">
                          {inv.title}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                        {inv.type === 'ESTIMATE'
                          ? 'Devis'
                          : inv.type === 'RECURRING_TEMPLATE'
                            ? 'Récurrent'
                            : 'Facture'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-800">
                        {inv.contact
                          ? `${inv.contact.firstName || ''} ${inv.contact.lastName || ''}`.trim() ||
                            'Client'
                          : '—'}
                      </p>
                      {inv.contact?.company && (
                        <p className="text-[11px] text-slate-500">{inv.contact.company}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">
                      {formatCurrency(inv.totalAmount, inv.currency)}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {inv.dueDate ? new Date(inv.dueDate).toLocaleDateString('fr-FR') : '—'}
                    </td>
                    <td className="py-3 px-4 text-center">{getStatusBadge(inv.status)}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Copier le lien public */}
                        <button
                          onClick={() => handleCopyLink(inv)}
                          title="Copier le lien public de règlement"
                          className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded-lg transition-colors cursor-pointer"
                        >
                          {copiedId === inv.id ? (
                            <Check className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>

                        {/* Voir page publique */}
                        <a
                          href={`/pay/${inv.publicToken}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Ouvrir la page de paiement client"
                          className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded-lg transition-colors"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>

                        {/* Transmettre / Envoyer */}
                        {inv.status === 'DRAFT' && (
                          <button
                            onClick={() => handleSendInvoice(inv.id)}
                            title="Transmettre au client"
                            className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Send className="w-4 h-4" />
                          </button>
                        )}

                        {/* Éditer */}
                        <button
                          onClick={() => {
                            setEditingInvoice({
                              id: inv.id,
                              contactId: inv.contact?.id || '',
                              type: inv.type as 'INVOICE' | 'ESTIMATE' | 'RECURRING_TEMPLATE',
                              title: inv.title || '',
                              dueDate: inv.dueDate,
                              currency: inv.currency,
                              items: (inv.itemsJson as InvoiceItem[]) || [],
                              discountAmount: inv.discountAmount,
                              taxAmount: inv.taxAmount,
                              lateFees: (inv.lateFeesJson as InvoiceFormData['lateFees']) || {
                                enabled: false,
                                ratePercentage: 5,
                                fixedAmount: 0,
                                graceDays: 7,
                              },
                              tipping: (inv.tippingJson as InvoiceFormData['tipping']) || {
                                enabled: false,
                                suggestions: [5, 10, 15],
                              },
                              termsHtml: inv.termsHtml || '',
                            });
                            setEditorOpen(true);
                          }}
                          title="Modifier"
                          className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                        >
                          <Edit className="w-4 h-4" />
                        </button>

                        {/* Supprimer */}
                        <button
                          onClick={() => handleDeleteInvoice(inv.id)}
                          title="Supprimer"
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modale d'édition scindée */}
      {editorOpen && (
        <InvoiceEditorModal
          open={editorOpen}
          onClose={() => setEditorOpen(false)}
          onSaved={() => {
            onRefresh();
          }}
          initialInvoice={editingInvoice}
          contacts={contacts}
          opportunities={opportunities}
          orgName={orgName}
        />
      )}
    </div>
  );
}
