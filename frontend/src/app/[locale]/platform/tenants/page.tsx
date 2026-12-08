/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import { useState } from 'react';
import { Link } from '@/i18n/navigation';
import {
  Building2,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Send,
  MessageSquare,
  Phone,
  Shield,
  ExternalLink,
  MoreVertical,
  X,
  CreditCard,
  Calendar,
  Sparkles,
} from 'lucide-react';

interface Tenant {
  id: string;
  name: string;
  subdomain: string;
  plan: 'Starter' | 'Growth' | 'Scale' | 'Entreprise';
  mrr: number;
  status: 'active' | 'suspended' | 'unpaid';
  lastActive: string;
  contactEmail: string;
  phone: string;
  overdueAmount?: number;
}

export default function PlatformTenantsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended' | 'unpaid'>(
    'all',
  );
  const [isReminderModalOpen, setIsReminderModalOpen] = useState(false);
  const [reminderMethod, setReminderMethod] = useState<'whatsapp' | 'sms' | 'both'>('both');
  const [reminderMessage, setReminderMessage] = useState(
    "Bonjour, nous constatons un échec de paiement sur votre souscription Syncrolum. Pour éviter l'interruption de vos entonnoirs et agents IA, veuillez mettre à jour votre carte : https://syncrolum.com/billing",
  );
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const tenants: Tenant[] = [
    {
      id: 'ten_01',
      name: 'Clinique Pasteur Abidjan',
      subdomain: 'pasteur-ci',
      plan: 'Scale',
      mrr: 490,
      status: 'active',
      lastActive: 'Il y a 2 min',
      contactEmail: 'contact@clinique-pasteur.ci',
      phone: '+225 07 00 11 22 33',
    },
    {
      id: 'ten_02',
      name: 'Alpha Nutrition MLM',
      subdomain: 'alphanutrition',
      plan: 'Entreprise',
      mrr: 1200,
      status: 'active',
      lastActive: 'Il y a 5 min',
      contactEmail: 'admin@alphanutrition.org',
      phone: '+33 6 12 34 56 78',
    },
    {
      id: 'ten_03',
      name: 'Cabinet Dentaire Dr Diallo',
      subdomain: 'diallo-dentaire',
      plan: 'Growth',
      mrr: 190,
      status: 'unpaid',
      lastActive: 'Il y a 12 heures',
      contactEmail: 'diallo@dentiste-dakar.sn',
      phone: '+221 77 123 45 67',
      overdueAmount: 190,
    },
    {
      id: 'ten_04',
      name: 'Nexus Real Estate Agency',
      subdomain: 'nexus-immo',
      plan: 'Scale',
      mrr: 490,
      status: 'active',
      lastActive: 'Il y a 1 heure',
      contactEmail: 'lead@nexusimmo.com',
      phone: '+212 6 99 88 77 66',
    },
    {
      id: 'ten_05',
      name: 'BioSanté Cosmétiques Afrique',
      subdomain: 'biosante-cosmetics',
      plan: 'Growth',
      mrr: 190,
      status: 'unpaid',
      lastActive: 'Il y a 2 jours',
      contactEmail: 'finance@biosante.cm',
      phone: '+237 6 55 44 33 22',
      overdueAmount: 380,
    },
    {
      id: 'ten_06',
      name: 'E-Commerce Horizon Global',
      subdomain: 'horizon-store',
      plan: 'Starter',
      mrr: 90,
      status: 'suspended',
      lastActive: 'Il y a 14 jours',
      contactEmail: 'support@horizon-global.io',
      phone: '+33 7 89 01 23 45',
    },
  ];

  const unpaidTenants = tenants.filter((t) => t.status === 'unpaid');
  const totalUnpaidAmount = unpaidTenants.reduce((acc, t) => acc + (t.overdueAmount || 0), 0);

  const filteredTenants = tenants.filter((t) => {
    const matchesSearch =
      t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.subdomain.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.contactEmail.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleSendReminders = () => {
    setIsReminderModalOpen(false);
    setActionNotice(
      `Relance groupée envoyée avec succès par ${
        reminderMethod === 'both' ? 'WhatsApp et SMS' : reminderMethod.toUpperCase()
      } à ${unpaidTenants.length} locataires en impayé.`,
    );
    setTimeout(() => setActionNotice(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-white">
              Gestion Multi-Tenant 360° · Syncrolum™ V1
            </h1>
            <span className="rounded-full bg-teal-500/10 px-2.5 py-0.5 text-[11px] font-bold text-teal-400 border border-teal-500/30">
              Module 33
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Supervision de l'ensemble des entreprises clientes, statut de facturation et actions de
            relance groupées.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {unpaidTenants.length > 0 && (
            <button
              type="button"
              onClick={() => setIsReminderModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-600 hover:bg-amber-500 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Relance Groupée Impayés ({unpaidTenants.length})</span>
            </button>
          )}
        </div>
      </div>

      {actionNotice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/40 p-4 text-emerald-200 flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
          <div className="text-xs font-medium">{actionNotice}</div>
        </div>
      )}

      {/* 2. Overview Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-800/40 p-4">
          <div className="text-xs text-slate-400">Total Locataires Enregistrés</div>
          <div className="mt-2 text-2xl font-bold text-white tabular-nums">{tenants.length}</div>
          <p className="mt-1 text-[11px] text-teal-400">100% avec base de données dédiée</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-800/40 p-4">
          <div className="text-xs text-slate-400">Locataires en Impayé</div>
          <div className="mt-2 text-2xl font-bold text-amber-400 tabular-nums">
            {unpaidTenants.length}
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Montant total en souffrance :{' '}
            <span className="text-amber-300 font-semibold">{totalUnpaidAmount} €</span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-800/40 p-4">
          <div className="text-xs text-slate-400">Taux de Rétention & Santé Churn</div>
          <div className="mt-2 text-2xl font-bold text-emerald-400 tabular-nums">98.2%</div>
          <p className="mt-1 text-[11px] text-slate-400">Moins de 1.8% de résiliation mensuelle</p>
        </div>
      </div>

      {/* 3. Search and Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-slate-800 bg-slate-800/30 p-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Rechercher par nom, sous-domaine ou email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 pl-9 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-teal-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-400">Statut :</span>
          {(['all', 'active', 'unpaid', 'suspended'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                statusFilter === st
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {st === 'all'
                ? 'Tous'
                : st === 'active'
                  ? 'Actifs'
                  : st === 'unpaid'
                    ? 'Impayés'
                    : 'Suspendus'}
            </button>
          ))}
        </div>
      </div>

      {/* 4. Tenants Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-800/30 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-800/80 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4">Locataire & Domaine</th>
                <th className="py-3 px-3">Offre SaaS</th>
                <th className="py-3 px-3">MRR</th>
                <th className="py-3 px-3">Statut</th>
                <th className="py-3 px-3">Contact</th>
                <th className="py-3 px-3">Activité</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-200">
              {filteredTenants.map((tenant) => (
                <tr key={tenant.id} className="hover:bg-slate-800/50 transition">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-white">{tenant.name}</div>
                    <div className="text-[11px] font-mono text-teal-400 mt-0.5">
                      {tenant.subdomain}.syncrolum.com
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <span className="inline-block px-2 py-0.5 rounded text-[11px] font-medium bg-slate-800 text-slate-300 border border-slate-700">
                      {tenant.plan}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-semibold text-white tabular-nums">
                    {tenant.mrr} €/m
                  </td>
                  <td className="py-3 px-3">
                    {tenant.status === 'active' && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                        <CheckCircle2 className="h-3 w-3" /> Actif
                      </span>
                    )}
                    {tenant.status === 'unpaid' && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                        <AlertTriangle className="h-3 w-3" /> Impayé ({tenant.overdueAmount} €)
                      </span>
                    )}
                    {tenant.status === 'suspended' && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-red-400 bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20">
                        <XCircle className="h-3 w-3" /> Suspendu
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    <div className="text-slate-300">{tenant.contactEmail}</div>
                    <div className="text-[10px] text-slate-500 font-mono">{tenant.phone}</div>
                  </td>
                  <td className="py-3 px-3 text-slate-400">{tenant.lastActive}</td>
                  <td className="py-3 px-4 text-right">
                    <Link
                      href={`/admin/dashboard`}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-400 hover:text-teal-300"
                    >
                      <span>Impersonate</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Modal: Relance Groupée Impayés WhatsApp / SMS */}
      {isReminderModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-[#0B1120] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2">
                <Send className="h-5 w-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">Relance Groupée des Impayés</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsReminderModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                Vous vous apprêtez à envoyer une notification prioritaire à{' '}
                <span className="font-bold">{unpaidTenants.length} locataires</span> en impayé pour
                un montant cumulé de <span className="font-bold">{totalUnpaidAmount} €</span>.
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300">Canal d'expédition</label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setReminderMethod('whatsapp')}
                    className={`flex items-center justify-center gap-2 rounded-lg p-2.5 text-xs font-medium border ${
                      reminderMethod === 'whatsapp'
                        ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                        : 'border-slate-700 bg-slate-800 text-slate-300'
                    }`}
                  >
                    <MessageSquare className="h-4 w-4" /> WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={() => setReminderMethod('sms')}
                    className={`flex items-center justify-center gap-2 rounded-lg p-2.5 text-xs font-medium border ${
                      reminderMethod === 'sms'
                        ? 'border-teal-500 bg-teal-500/20 text-teal-300'
                        : 'border-slate-700 bg-slate-800 text-slate-300'
                    }`}
                  >
                    <Phone className="h-4 w-4" /> SMS Dédié
                  </button>
                  <button
                    type="button"
                    onClick={() => setReminderMethod('both')}
                    className={`flex items-center justify-center gap-2 rounded-lg p-2.5 text-xs font-medium border ${
                      reminderMethod === 'both'
                        ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                        : 'border-slate-700 bg-slate-800 text-slate-300'
                    }`}
                  >
                    <Sparkles className="h-4 w-4" /> Les Deux
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300">Message personnalisé</label>
                <textarea
                  rows={4}
                  value={reminderMessage}
                  onChange={(e) => setReminderMessage(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-xs text-white focus:border-teal-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-800 pt-4">
              <button
                type="button"
                onClick={() => setIsReminderModalOpen(false)}
                className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleSendReminders}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-600 hover:bg-amber-500 px-4 py-2 text-xs font-semibold text-white shadow-xs transition"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Déclencher l'envoi groupé</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
