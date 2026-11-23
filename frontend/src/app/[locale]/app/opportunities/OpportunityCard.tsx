'use client';

import Link from 'next/link';
import {
  Building2,
  Phone,
  MessageSquare,
  Tag,
  CheckCircle2,
  XCircle,
  Ban,
  Clock,
} from 'lucide-react';

export interface OpportunityItem {
  id: string;
  name: string;
  value: number;
  currency: string;
  status: 'OPEN' | 'WON' | 'LOST' | 'ABANDONED';
  lostReason?: string | null;
  stageId: string;
  pipelineId?: string;
  businessName?: string | null;
  source?: string | null;
  tags?: string[] | null;
  expectedCloseAt?: string | null;
  notes?: string | null;
  position?: number;
  contact?: {
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    email?: string | null;
    phone?: string | null;
    company?: string | null;
    tags?: string[] | null;
  } | null;
  stage?: {
    id: string;
    name: string;
    color: string;
  } | null;
  owner?: {
    id: string;
    name?: string | null;
    email?: string | null;
  } | null;
}

interface OpportunityCardProps {
  opportunity: OpportunityItem;
  onDragStart: (e: React.DragEvent, opp: OpportunityItem) => void;
  onDragEnd: (e: React.DragEvent) => void;
  onClick: (opp: OpportunityItem) => void;
}

export function OpportunityCard({
  opportunity,
  onDragStart,
  onDragEnd,
  onClick,
}: OpportunityCardProps) {
  const formatCurrency = (val: number, cur = 'XOF') => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: cur,
      maximumFractionDigits: 0,
    }).format(val);
  };

  const getInitials = (first?: string | null, last?: string | null) => {
    const f = first?.[0] || '';
    const l = last?.[0] || '';
    return (f + l).toUpperCase() || 'OP';
  };

  const contactName = opportunity.contact
    ? `${opportunity.contact.firstName || ''} ${opportunity.contact.lastName || ''}`.trim() ||
      opportunity.contact.email ||
      'Contact sans nom'
    : null;

  const parsedTags: string[] = Array.isArray(opportunity.tags)
    ? opportunity.tags
    : typeof opportunity.tags === 'string'
      ? (opportunity.tags as string)
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      : [];

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, opportunity)}
      onDragEnd={onDragEnd}
      onClick={() => onClick(opportunity)}
      className="group relative cursor-grab rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-400 hover:shadow-md active:cursor-grabbing"
    >
      {/* En-tête : Nom + Statut badge */}
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-sm font-semibold text-slate-900 line-clamp-1 group-hover:text-teal-700">
          {opportunity.name}
        </h4>
        {opportunity.status === 'WON' && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
            Gagnée
          </span>
        )}
        {opportunity.status === 'LOST' && (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-medium text-rose-700 border border-rose-200">
            <XCircle className="h-3 w-3 text-rose-600" />
            Perdue
          </span>
        )}
        {opportunity.status === 'ABANDONED' && (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 border border-slate-200">
            <Ban className="h-3 w-3 text-slate-500" />
            Abandonnée
          </span>
        )}
      </div>

      {/* Valeur financière */}
      <div className="mt-1 flex items-baseline justify-between">
        <span className="text-base font-bold text-slate-900 tracking-tight">
          {formatCurrency(opportunity.value, opportunity.currency)}
        </span>
        {opportunity.source && (
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
            {opportunity.source}
          </span>
        )}
      </div>

      {/* Contact & Entreprise */}
      {(contactName || opportunity.businessName) && (
        <div className="mt-2.5 flex items-center gap-2 border-t border-slate-100 pt-2 text-xs text-slate-600">
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-100 text-[10px] font-semibold text-teal-800">
            {getInitials(opportunity.contact?.firstName, opportunity.contact?.lastName)}
          </div>
          <div className="min-w-0 flex-1">
            {contactName && <p className="truncate font-medium text-slate-800">{contactName}</p>}
            {opportunity.businessName && (
              <p className="flex items-center gap-1 truncate text-[11px] text-slate-500">
                <Building2 className="h-3 w-3 shrink-0" />
                <span>{opportunity.businessName}</span>
              </p>
            )}
          </div>
        </div>
      )}

      {/* Tags */}
      {parsedTags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {parsedTags.slice(0, 3).map((tag, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-0.5 rounded-md bg-teal-50 px-1.5 py-0.5 text-[10px] font-medium text-teal-700 border border-teal-100"
            >
              <Tag className="h-2.5 w-2.5 text-teal-600" />
              {tag}
            </span>
          ))}
          {parsedTags.length > 3 && (
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
              +{parsedTags.length - 3}
            </span>
          )}
        </div>
      )}

      {/* Date prévisionnelle / Actions rapides */}
      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-500">
        <div className="flex items-center gap-1">
          <Clock className="h-3.5 w-3.5 text-slate-400" />
          <span>
            {opportunity.expectedCloseAt
              ? new Date(opportunity.expectedCloseAt).toLocaleDateString('fr-FR', {
                  day: 'numeric',
                  month: 'short',
                })
              : 'Date non définie'}
          </span>
        </div>

        {/* Boutons d'action rapide */}
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          {opportunity.contact?.phone && (
            <a
              href={`tel:${opportunity.contact.phone}`}
              title="Appeler"
              className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-teal-50 hover:text-teal-700 transition-colors"
            >
              <Phone className="h-3.5 w-3.5" />
            </a>
          )}
          {opportunity.contact?.id && (
            <Link
              href={`/app/conversations?contactId=${opportunity.contact.id}`}
              title="Ouvrir la conversation"
              className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-teal-50 hover:text-teal-700 transition-colors"
            >
              <MessageSquare className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
