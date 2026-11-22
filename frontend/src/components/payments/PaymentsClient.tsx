'use client';

import { useState } from 'react';
import { CreatePaymentLinkModal } from './CreatePaymentLinkModal';
import {
  Plus,
  Receipt,
  Link as LinkIcon,
  Copy,
  Check,
  ExternalLink,
  MessageCircle,
} from 'lucide-react';
import { Link } from '@/i18n/navigation';

export interface SerializedOrder {
  id: string;
  amount: number;
  currency: string;
  customerName: string | null;
  customerEmail: string | null;
  customerPhone?: string | null;
  paymentMethod: string | null;
  paymentUrl?: string | null;
  status: string;
  createdAt: string; // ISO date string
}

interface PaymentsClientProps {
  orders: SerializedOrder[];
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-700',
  PAID: 'bg-success/10 text-success',
  EXPIRED: 'bg-ink-100 text-ink-500',
  FAILED: 'bg-danger/10 text-danger',
  REFUNDED: 'bg-brand-50 text-brand-700',
};

function formatOrderAmount(amount: number, currency: string): string {
  // En XOF, le montant dans la base est directement en unité monétaire (pas de centimes)
  const isXof = currency.toUpperCase() === 'XOF';
  const val = isXof ? amount : amount / 100;
  return `${val.toLocaleString('fr-FR').replace(/\s/g, ' ')} ${currency}`;
}

export function PaymentsClient({ orders = [] }: PaymentsClientProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);

  const orderList = Array.isArray(orders) ? orders : [];
  const totalPaid = orderList
    .filter((o) => o.status === 'PAID')
    .reduce((sum, o) => sum + (o.currency === 'XOF' ? o.amount : o.amount / 100), 0);

  const totalPending = orderList
    .filter((o) => o.status === 'PENDING')
    .reduce((sum, o) => sum + (o.currency === 'XOF' ? o.amount : o.amount / 100), 0);

  async function handleCopyLink(orderId: string, url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedOrderId(orderId);
      setTimeout(() => setCopiedOrderId(null), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedOrderId(orderId);
      setTimeout(() => setCopiedOrderId(null), 2000);
    }
  }

  function getWhatsAppShareUrl(order: SerializedOrder): string {
    if (!order.paymentUrl) return '';
    const cleanPhone = (order.customerPhone || '').replace(/[^0-9]/g, '');
    const greeting = order.customerName ? `Bonjour ${order.customerName}, ` : 'Bonjour, ';
    const formattedAmount = formatOrderAmount(order.amount, order.currency);
    const msg = `${greeting}voici votre lien de paiement sécurisé d'un montant de ${formattedAmount} :\n\n${order.paymentUrl}`;

    if (cleanPhone) {
      return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
    }
    return `https://wa.me/?text=${encodeURIComponent(msg)}`;
  }

  return (
    <div className="p-8">
      {/* En-tête */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Paiements</h1>
          <p className="mt-1 text-sm text-ink-600">
            Générez des liens de paiement Mobile Money et suivez vos encaissements.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/app/sites" className="btn btn-secondary">
            <Plus className="h-4 w-4" />
            Créer un tunnel
          </Link>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="btn btn-primary gap-2"
          >
            <LinkIcon className="h-4 w-4" />
            Nouveau lien de paiement
          </button>
        </div>
      </div>

      {/* Cartes KPI */}
      <div className="mt-7 grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">Encaissé</p>
          <p className="mt-2 text-3xl font-bold text-ink-900">
            {totalPaid.toLocaleString('fr-FR')} XOF
          </p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">En attente</p>
          <p className="mt-2 text-3xl font-bold text-ink-900">
            {totalPending.toLocaleString('fr-FR')} XOF
          </p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
            Transactions
          </p>
          <p className="mt-2 text-3xl font-bold text-ink-900">{orders.length}</p>
        </div>
      </div>

      {/* Information Banner */}
      <div className="mt-7 rounded-lg border border-brand-200 bg-brand-50/50 p-4 text-sm text-ink-700">
        <strong>Paiements Mobile Money intégrés :</strong> Vos prospects peuvent régler
        instantanément via <strong>Wave, Orange Money ou MTN MoMo</strong> via Bictorys. La commande
        bascule automatiquement au statut <code>PAID</code> dès confirmation de l'opérateur.
      </div>

      {/* Table des transactions */}
      <div className="mt-10 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-500">
          Transactions récentes
        </h2>
        {orders.length > 0 && (
          <span className="text-xs text-ink-400">
            {orders.length} transaction{orders.length > 1 ? 's' : ''}
          </span>
        )}
      </div>

      {orders.length === 0 ? (
        <div className="card mt-3 flex flex-col items-center justify-center p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <Receipt className="h-6 w-6" />
          </div>
          <h2 className="mt-5 text-lg font-semibold text-ink-900">Aucune transaction</h2>
          <p className="mt-2 max-w-sm text-sm text-ink-600">
            Vos encaissements apparaîtront ici dès les premiers paiements traités.
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="btn btn-primary mt-6 gap-2"
          >
            <LinkIcon className="h-4 w-4" />
            Créer votre premier lien de paiement
          </button>
        </div>
      ) : (
        <div className="card mt-3 overflow-hidden">
          <table className="w-full">
            <thead className="border-b border-ink-200 bg-ink-50 text-xs font-semibold uppercase tracking-wider text-ink-500">
              <tr>
                <th className="px-5 py-3 text-left">Client</th>
                <th className="px-5 py-3 text-left">Montant</th>
                <th className="px-5 py-3 text-left">Méthode</th>
                <th className="px-5 py-3 text-left">Statut</th>
                <th className="px-5 py-3 text-left">Date</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100 text-sm">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-ink-50/60 transition-colors">
                  <td className="px-5 py-3">
                    <div className="font-medium text-ink-900">
                      {o.customerName || o.customerEmail || 'Client'}
                    </div>
                    {o.customerPhone && (
                      <div className="text-xs text-ink-400 font-mono">{o.customerPhone}</div>
                    )}
                  </td>
                  <td className="px-5 py-3 font-medium text-ink-900">
                    {formatOrderAmount(o.amount, o.currency)}
                  </td>
                  <td className="px-5 py-3 text-ink-500">
                    {o.paymentMethod || 'Mobile Money / Bictorys'}
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                        STATUS_COLORS[o.status] || STATUS_COLORS.PENDING
                      }`}
                    >
                      {o.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-ink-500">
                    {new Date(o.createdAt).toLocaleDateString('fr-FR', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {o.status === 'PENDING' && o.paymentUrl ? (
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopyLink(o.id, o.paymentUrl!)}
                          title="Copier le lien de paiement"
                          className={`btn ${
                            copiedOrderId === o.id ? 'btn-success' : 'btn-secondary'
                          } h-8 px-2 py-1 text-xs`}
                        >
                          {copiedOrderId === o.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-success" />
                              <span className="hidden sm:inline">Copié</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Copier le lien</span>
                            </>
                          )}
                        </button>
                        <a
                          href={getWhatsAppShareUrl(o)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Partager sur WhatsApp"
                          className="btn btn-secondary h-8 w-8 p-0 text-[#25D366] hover:text-[#1EBE5D] hover:bg-[#25D366]/10"
                        >
                          <MessageCircle className="h-4 w-4" />
                        </a>
                        <a
                          href={o.paymentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Ouvrir le lien"
                          className="btn btn-secondary h-8 w-8 p-0 text-ink-500"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    ) : (
                      <span className="text-xs text-ink-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modale d'ajout de lien de paiement */}
      <CreatePaymentLinkModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
