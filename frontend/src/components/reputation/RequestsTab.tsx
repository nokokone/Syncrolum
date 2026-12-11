'use client';

import { useState } from 'react';
import {
  Send,
  Mail,
  MessageSquare,
  Smartphone,
  Search,
  RotateCw,
  CheckCircle,
  AlertCircle,
  Clock,
  User,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { api } from '@/lib/api';

interface RequestItem {
  id: string;
  contactName: string;
  contactEmail: string | null;
  contactPhone: string | null;
  channel: 'EMAIL' | 'SMS' | 'WHATSAPP';
  status: 'SENT' | 'DELIVERED' | 'CLICKED' | 'REVIEWED' | 'FAILED';
  retries: number;
  sentAt: string;
  clickedAt: string | null;
  errorMessage: string | null;
  template?: { name: string } | null;
}

interface Props {
  items: RequestItem[];
  total: number;
  loading: boolean;
  page: number;
  totalPages: number;
  onPageChange: (p: number) => void;
  channelFilter: string;
  onChannelChange: (c: string) => void;
  statusFilter: string;
  onStatusChange: (s: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenSendModal: () => void;
  onReload: () => void;
}

export function RequestsTab({
  items,
  total,
  loading,
  page,
  totalPages,
  onPageChange,
  channelFilter,
  onChannelChange,
  statusFilter,
  onStatusChange,
  searchQuery,
  onSearchChange,
  onOpenSendModal,
  onReload,
}: Props) {
  const [retryingId, setRetryingId] = useState<string | null>(null);

  async function handleRetry(id: string) {
    setRetryingId(id);
    try {
      await api(`/api/syncrolum/reputation/requests/${id}/retry`, { method: 'POST' });
      onReload();
    } finally {
      setRetryingId(null);
    }
  }

  function renderStatusBadge(status: RequestItem['status']) {
    switch (status) {
      case 'REVIEWED':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full">
            <CheckCircle className="w-3 h-3 text-emerald-600" />
            Avis déposé
          </span>
        );
      case 'CLICKED':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-800 bg-teal-100 px-2.5 py-0.5 rounded-full">
            <ExternalLink className="w-3 h-3 text-teal-600" />
            Lien ouvert
          </span>
        );
      case 'DELIVERED':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-100">
            Délivré
          </span>
        );
      case 'FAILED':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-800 bg-rose-100 px-2.5 py-0.5 rounded-full">
            <AlertCircle className="w-3 h-3 text-rose-600" />
            Échec
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full">
            <Clock className="w-3 h-3 text-slate-500" />
            Envoyé
          </span>
        );
    }
  }

  function renderChannelBadge(channel: RequestItem['channel']) {
    switch (channel) {
      case 'EMAIL':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800 bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-100">
            <Mail className="w-3.5 h-3.5 text-teal-600" />
            Email
          </span>
        );
      case 'WHATSAPP':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100">
            <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
            WhatsApp
          </span>
        );
      case 'SMS':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
            <Smartphone className="w-3.5 h-3.5 text-slate-600" />
            SMS
          </span>
        );
    }
  }

  return (
    <div className="space-y-4">
      {/* Barre d'outils et filtres */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          {/* Recherche */}
          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Rechercher par nom, email..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
            />
          </div>

          {/* Filtre Canal */}
          <select
            value={channelFilter}
            onChange={(e) => onChannelChange(e.target.value)}
            className="text-xs px-3 py-1.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-700"
          >
            <option value="ALL">Tous les canaux</option>
            <option value="EMAIL">Email</option>
            <option value="WHATSAPP">WhatsApp</option>
            <option value="SMS">SMS</option>
          </select>

          {/* Filtre Statut */}
          <select
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value)}
            className="text-xs px-3 py-1.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-700"
          >
            <option value="ALL">Tous les statuts</option>
            <option value="SENT">Envoyé</option>
            <option value="DELIVERED">Délivré</option>
            <option value="CLICKED">Lien cliqué</option>
            <option value="REVIEWED">Avis déposé</option>
            <option value="FAILED">Échec</option>
          </select>
        </div>

        <button
          type="button"
          onClick={onOpenSendModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-sm transition-colors"
        >
          <Send className="w-4 h-4" />
          Envoyer une demande d'avis
        </button>
      </div>

      {/* Tableau des demandes */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 text-center space-y-2">
            <Loader2 className="w-8 h-8 text-teal-600 animate-spin mx-auto" />
            <p className="text-xs font-medium text-slate-500">Chargement des demandes...</p>
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <Send className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-800">Aucune demande d'avis trouvée</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Sollicitez vos clients récents pour obtenir vos premiers témoignages positifs et
              nourrir votre widget.
            </p>
            <button
              type="button"
              onClick={onOpenSendModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition-colors mt-2"
            >
              <Send className="w-3.5 h-3.5" />
              Envoyer ma première invitation
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 uppercase tracking-wider font-semibold">
                  <th className="py-3 px-4">Destinataire</th>
                  <th className="py-3 px-4">Coordonnées</th>
                  <th className="py-3 px-4">Canal</th>
                  <th className="py-3 px-4">Date d'envoi</th>
                  <th className="py-3 px-4">Statut</th>
                  <th className="py-3 px-4">Relances</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900 flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-[11px]">
                        {item.contactName.slice(0, 2).toUpperCase()}
                      </div>
                      <span>{item.contactName}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {item.contactEmail && (
                        <div className="font-mono text-[11px]">{item.contactEmail}</div>
                      )}
                      {item.contactPhone && (
                        <div className="text-[11px] text-slate-500">{item.contactPhone}</div>
                      )}
                      {!item.contactEmail && !item.contactPhone && (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4">{renderChannelBadge(item.channel)}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {new Date(item.sentAt).toLocaleDateString('fr-FR', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3 px-4">{renderStatusBadge(item.status)}</td>
                    <td className="py-3 px-4">
                      {item.retries > 0 ? (
                        <span className="text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full">
                          {item.retries} relance{item.retries > 1 ? 's' : ''}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">0</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => void handleRetry(item.id)}
                        disabled={retryingId === item.id}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 px-2.5 py-1 rounded-lg transition-colors disabled:opacity-50"
                      >
                        {retryingId === item.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <RotateCw className="w-3.5 h-3.5" />
                        )}
                        Relancer
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 bg-slate-50/50 text-xs text-slate-600">
            <span>
              Affichage de {items.length} sur {total} demande{total > 1 ? 's' : ''}
            </span>
            <div className="flex gap-1">
              {Array.from({ length: totalPages }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onPageChange(i + 1)}
                  className={`w-7 h-7 rounded-lg text-xs font-semibold transition-colors ${
                    page === i + 1
                      ? 'bg-teal-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
