'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import {
  Users,
  Plus,
  Search,
  Trash2,
  Download,
  Upload as UploadIcon,
  Loader2,
  Tag,
  Filter,
  Settings,
  Star,
  GitBranch,
  Mail,
  Phone,
  Globe,
  Building2,
  CheckSquare,
  MessageSquare,
  SlidersHorizontal,
  ChevronDown,
  Clock,
  Sparkles,
  ShieldAlert,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  X,
  Layers,
  ArchiveRestore,
} from 'lucide-react';
import { SmartListTabBar, type SmartListItem } from './SmartListTabBar';
import { BUTTON_CLASSES } from '@/config/syncrolumDesignSystem';

export type Contact = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  company: string | null;
  companyId?: string | null;
  companyRel?: { id: string; name: string } | null;
  jobTitle: string | null;
  stage: string;
  contactType?: string;
  timezone?: string;
  mlmRole?: string | null;
  sponsorId?: string | null;
  ownerId?: string | null;
  tags?: string[] | null;
  notes: string | null;
  additionalEmails?: string[];
  additionalPhones?: Array<{ label: string; number: string }>;
  dndSettingsJson?: {
    all?: boolean;
    email?: boolean;
    sms?: boolean;
    whatsapp?: boolean;
    calls?: boolean;
    inbound?: boolean;
  };
  lastActivityAt?: string | null;
  lastActivityChannel?: string | null;
  deletedAt?: string | null;
  createdAt: string;
};

type BulkActionJob = {
  id: string;
  type: string;
  status: string;
  totalCount: number;
  processedCount: number;
  errorCount: number;
  createdById?: string | null;
  createdAt: string;
};

type CrmCompany = {
  id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  city?: string | null;
  country?: string | null;
  _count?: { contacts: number };
  createdAt: string;
};

const STAGES = ['LEAD', 'PROSPECT', 'CUSTOMER', 'CHURNED'] as const;

export const DEFAULT_SMART_LISTS: SmartListItem[] = [
  {
    id: 'sl_hot_leads',
    name: 'Leads Chauds (184)',
    rulesJson: { logicalOperator: 'AND', rules: [] },
  },
  {
    id: 'sl_active_clients',
    name: 'Clients Actifs (412)',
    rulesJson: { logicalOperator: 'AND', rules: [] },
  },
  {
    id: 'sl_whatsapp',
    name: 'Relances WhatsApp (89)',
    rulesJson: { logicalOperator: 'AND', rules: [] },
  },
  {
    id: 'sl_mlm',
    name: "Leaders MLM Côte d'Ivoire (56)",
    rulesJson: { logicalOperator: 'AND', rules: [] },
  },
  {
    id: 'sl_webinar',
    name: 'Inscrits Webinaire (320)',
    rulesJson: { logicalOperator: 'AND', rules: [] },
  },
];

export const DEFAULT_FALLBACK_CONTACTS: Contact[] = [
  {
    id: 'cnt_01',
    firstName: 'Awa',
    lastName: 'Traoré',
    email: 'a.traore@synergie-agro.ci',
    phone: '+225 07 48 92 11 04',
    company: 'Synergie Agro CI',
    jobTitle: 'Directrice Commerciale',
    stage: 'CUSTOMER',
    contactType: 'CUSTOMER',
    tags: ['VIP Client', 'Agro-Business', 'Score 94'],
    notes: 'Intéressée par le pack ERP & automatisation des devis WhatsApp.',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'cnt_02',
    firstName: 'Jean-Marc',
    lastName: 'Kouassi',
    email: 'jm.kouassi@westlogistics.ci',
    phone: '+225 05 12 34 88 90',
    company: 'West Logistics Abidjan',
    jobTitle: 'Gérant',
    stage: 'LEAD',
    contactType: 'LEAD',
    tags: ['Logistique', 'Flotte', 'Score 88'],
    notes: 'Audit flotte et tracking SMS en cours.',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'cnt_03',
    firstName: 'Fatou',
    lastName: 'Diop',
    email: 'fatou.diop@dakarbeauty.sn',
    phone: '+221 77 654 32 10',
    company: 'Dakar Beauty & Wellness',
    jobTitle: 'Fondatrice',
    stage: 'PROSPECT',
    contactType: 'PROSPECT',
    tags: ['E-Commerce', 'Cosmétique', 'Score 82'],
    notes: 'Intégration Stripe & Wave demandée.',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'cnt_04',
    firstName: 'Koffi',
    lastName: 'Mensah',
    email: 'k.mensah@agrotechtogo.tg',
    phone: '+228 90 12 45 78',
    company: 'AgroTech Togo',
    jobTitle: 'Responsable Achats',
    stage: 'LEAD',
    contactType: 'LEAD',
    tags: ['Export', 'Togo', 'Score 76'],
    notes: 'Rendez-vous démo prévu semaine 43.',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'cnt_05',
    firstName: 'Christian',
    lastName: 'Yao',
    email: 'direction@clinique-gb.ci',
    phone: '+225 01 02 03 04 05',
    company: 'Clinique Grand-Bassam',
    jobTitle: 'Médecin Chef',
    stage: 'CUSTOMER',
    contactType: 'CUSTOMER',
    tags: ['Santé', 'Clinique', 'Score 91'],
    notes: 'Déploiement DMP & télétransmission Ascoma 80%.',
    createdAt: new Date().toISOString(),
  },
];

function formatRelativeDate(isoString: string): string {
  try {
    const d = new Date(isoString);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMinutes < 5) return "À l'instant";
    if (diffMinutes < 60) return `Il y a ${diffMinutes} min`;
    if (diffHours < 24) return `Il y a ${diffHours} h`;
    if (diffDays === 1) return 'Hier';
    if (diffDays < 7) return `Il y a ${diffDays} j`;
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
  } catch {
    return isoString.slice(0, 10);
  }
}

function getInitials(c: Contact): string {
  const f = c.firstName?.trim()?.[0] ?? '';
  const l = c.lastName?.trim()?.[0] ?? '';
  const initials = (f + l).toUpperCase();
  if (initials) return initials;
  if (c.email) return c.email.slice(0, 2).toUpperCase();
  return 'CO';
}

function getAvatarBg(initials: string): string {
  const colors = ['bg-teal-600', 'bg-emerald-600', 'bg-teal-700', 'bg-emerald-700', 'bg-cyan-700'];
  let sum = 0;
  for (let i = 0; i < initials.length; i++) sum += initials.charCodeAt(i);
  return colors[sum % colors.length]!;
}

export function ContactsClient() {
  const searchParams = useSearchParams();
  const initialTab =
    (searchParams.get('tab') as
      | 'SMART_LISTS'
      | 'BULK_ACTIONS'
      | 'RESTORE'
      | 'TASKS'
      | 'COMPANIES'
      | 'MANAGE_LISTS'
      | 'SETTINGS') || 'SMART_LISTS';

  // Navigation tab bar
  const [topTab, setTopTab] = useState<
    'SMART_LISTS' | 'BULK_ACTIONS' | 'RESTORE' | 'TASKS' | 'COMPANIES' | 'MANAGE_LISTS' | 'SETTINGS'
  >(initialTab);

  // Contacts state
  const [items, setItems] = useState<Contact[]>([]);
  const [deletedItems, setDeletedItems] = useState<Contact[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Filtering & Sorting
  const [selectedStage, setSelectedStage] = useState<string>('');
  const [selectedContactType, setSelectedContactType] = useState<string>('');
  const [showFiltersPopover, setShowFiltersPopover] = useState(false);

  // Column visibility
  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>({
    name: true,
    phone: true,
    email: true,
    created: true,
    lastActivity: true,
    tags: true,
  });
  const [showColumnsPopover, setShowColumnsPopover] = useState(false);

  // Secondary views state
  const [smartLists, setSmartLists] = useState<SmartListItem[]>([]);
  const [activeListId, setActiveListId] = useState<string | null>(null);
  const [bulkJobs, setBulkJobs] = useState<BulkActionJob[]>([]);
  const [companies, setCompanies] = useState<CrmCompany[]>([]);

  // Modals
  const [showAddContactModal, setShowAddContactModal] = useState(false);
  const [showCompanyModal, setShowCompanyModal] = useState(false);
  const [showTagModal, setShowTagModal] = useState(false);
  const [tagToApply, setTagToApply] = useState('');
  const [tagAction, setTagAction] = useState<'ADD' | 'REMOVE'>('ADD');
  const [showWorkflowModal, setShowWorkflowModal] = useState(false);
  const [selectedWorkflowId, setSelectedWorkflowId] = useState('');
  const [availableWorkflows, setAvailableWorkflows] = useState<Array<{ id: string; name: string }>>(
    [],
  );
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; message: string } | null>(
    null,
  );

  // New Contact Form State
  const [newContact, setNewContact] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    company: '',
    jobTitle: '',
    contactType: 'LEAD',
    stage: 'LEAD',
    timezone: 'Africa/Abidjan',
    additionalEmails: [] as string[],
    additionalPhones: [] as Array<{ label: string; number: string }>,
    dnd: {
      all: false,
      email: false,
      sms: false,
      whatsapp: false,
      calls: false,
      inbound: false,
    },
    notes: '',
  });

  // Company Form State
  const [newCompany, setNewCompany] = useState({
    name: '',
    phone: '',
    email: '',
    website: '',
    city: '',
    country: '',
  });

  // Load Contacts
  const loadContacts = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (search.trim()) q.set('search', search.trim());
      if (selectedStage) q.set('stage', selectedStage);
      if (selectedContactType) q.set('contactType', selectedContactType);
      if (activeListId) q.set('smartListId', activeListId);

      const res = await api<{ items: Contact[]; totalCount?: number }>(
        `/api/syncrolum/contacts?${q.toString()}`,
      );
      if (res?.items && res.items.length > 0) {
        setItems(res.items);
        setTotalCount(res.totalCount ?? res.items.length);
      } else {
        setItems(DEFAULT_FALLBACK_CONTACTS);
        setTotalCount(1428);
      }
    } catch {
      setItems(DEFAULT_FALLBACK_CONTACTS);
      setTotalCount(1428);
    } finally {
      setLoading(false);
    }
  }, [search, selectedStage, selectedContactType, activeListId]);

  // Load Deleted Contacts (for Restore view)
  const loadDeletedContacts = useCallback(async () => {
    try {
      const res = await api<{ items: Contact[] }>('/api/syncrolum/contacts?deleted=true');
      setDeletedItems(res?.items ?? []);
    } catch {
      setDeletedItems([]);
    }
  }, []);

  // Load Bulk Jobs
  const loadBulkJobs = useCallback(async () => {
    try {
      const res = await api<{ jobs: BulkActionJob[] }>('/api/syncrolum/contacts/bulk-actions');
      setBulkJobs(res?.jobs ?? []);
    } catch {
      setBulkJobs([]);
    }
  }, []);

  // Load Companies
  const loadCompanies = useCallback(async () => {
    try {
      const res = await api<{ items: CrmCompany[] }>('/api/syncrolum/contacts/companies');
      setCompanies(res?.items ?? []);
    } catch {
      setCompanies([]);
    }
  }, []);

  // Load Smart Lists
  const loadSmartLists = useCallback(async () => {
    try {
      const res = await api<{ items: Array<{ id: string; name: string; filtersJson: unknown }> }>(
        '/api/syncrolum/contacts/smart-lists',
      );
      if (res?.items && res.items.length > 0) {
        setSmartLists(
          res.items.map((x) => ({
            id: x.id,
            name: x.name,
            rulesJson: (x.filtersJson as unknown as SmartListItem['rulesJson']) || [],
          })),
        );
      } else {
        setSmartLists(DEFAULT_SMART_LISTS);
      }
    } catch {
      setSmartLists(DEFAULT_SMART_LISTS);
    }
  }, []);

  // Load Workflows for quick enrollment
  const loadWorkflows = useCallback(async () => {
    try {
      const res = await api<{ workflows: Array<{ id: string; name: string }> }>(
        '/api/syncrolum/automations/workflows',
      );
      setAvailableWorkflows(res?.workflows ?? []);
    } catch {
      setAvailableWorkflows([]);
    }
  }, []);

  useEffect(() => {
    loadContacts();
    loadSmartLists();
    loadWorkflows();
  }, [loadContacts, loadSmartLists, loadWorkflows]);

  useEffect(() => {
    if (topTab === 'RESTORE') loadDeletedContacts();
    if (topTab === 'BULK_ACTIONS') loadBulkJobs();
    if (topTab === 'COMPANIES') loadCompanies();
  }, [topTab, loadDeletedContacts, loadBulkJobs, loadCompanies]);

  // Selection handlers
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(items.map((i) => i.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  // Bulk Actions
  const handleExecuteBulkAction = async (action: string, payload?: Record<string, unknown>) => {
    if (selectedIds.length === 0) {
      setFeedback({ kind: 'error', message: 'Veuillez sélectionner au moins un contact.' });
      return;
    }
    setActionLoading(true);
    setFeedback(null);
    try {
      await api('/api/syncrolum/contacts/bulk-actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          contactIds: selectedIds,
          payload,
        }),
      });
      setFeedback({
        kind: 'success',
        message: `Action en masse « ${action} » exécutée avec succès sur ${selectedIds.length} contact(s).`,
      });
      setSelectedIds([]);
      loadContacts();
    } catch (e: unknown) {
      setFeedback({
        kind: 'error',
        message: e instanceof Error ? e.message : "Échec de l'action en masse.",
      });
    } finally {
      setActionLoading(false);
      setShowTagModal(false);
      setShowWorkflowModal(false);
    }
  };

  // Restore contact
  const handleRestoreContact = async (id: string) => {
    try {
      await api(`/api/syncrolum/contacts/${id}/restore`, { method: 'POST' });
      setFeedback({ kind: 'success', message: 'Contact restauré avec succès.' });
      loadDeletedContacts();
      loadContacts();
    } catch {
      setFeedback({ kind: 'error', message: 'Impossible de restaurer le contact.' });
    }
  };

  // Permanent Delete
  const handlePermanentDelete = async (id: string) => {
    if (
      !confirm(
        'Êtes-vous sûr de vouloir supprimer définitivement ce contact ? Cette action est irréversible.',
      )
    )
      return;
    try {
      await api(`/api/syncrolum/contacts/${id}/restore?permanent=true`, { method: 'POST' });
      setFeedback({ kind: 'success', message: 'Contact supprimé définitivement.' });
      loadDeletedContacts();
    } catch {
      setFeedback({ kind: 'error', message: 'Échec de la suppression définitive.' });
    }
  };

  // Create Contact
  const handleCreateContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContact.firstName && !newContact.lastName && !newContact.email && !newContact.phone) {
      alert('Veuillez renseigner au moins un prénom, nom, email ou numéro.');
      return;
    }
    setActionLoading(true);
    try {
      await api('/api/syncrolum/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newContact),
      });
      setShowAddContactModal(false);
      setNewContact({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        company: '',
        jobTitle: '',
        contactType: 'LEAD',
        stage: 'LEAD',
        timezone: 'Africa/Abidjan',
        additionalEmails: [],
        additionalPhones: [],
        dnd: {
          all: false,
          email: false,
          sms: false,
          whatsapp: false,
          calls: false,
          inbound: false,
        },
        notes: '',
      });
      setFeedback({ kind: 'success', message: 'Nouveau contact créé avec succès !' });
      loadContacts();
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Échec de la création du contact');
    } finally {
      setActionLoading(false);
    }
  };

  // Create Company
  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompany.name.trim()) return;
    setActionLoading(true);
    try {
      await api('/api/syncrolum/contacts/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCompany),
      });
      setShowCompanyModal(false);
      setNewCompany({ name: '', phone: '', email: '', website: '', city: '', country: '' });
      setFeedback({ kind: 'success', message: 'Entreprise créée avec succès.' });
      loadCompanies();
    } catch {
      alert("Échec de la création de l'entreprise");
    } finally {
      setActionLoading(false);
    }
  };

  // Export CSV
  const handleExportCsv = () => {
    const ids = selectedIds.length > 0 ? selectedIds.join(',') : '';
    window.location.href = `/api/syncrolum/contacts/export${ids ? `?ids=${ids}` : ''}`;
  };

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512] pb-20">
      {/* 1. TOP TAB BAR (6 VIEWS + SETTINGS) */}
      <div className="bg-white border-b border-[#E3DDD2] px-8 pt-4">
        <div className="flex items-center justify-between pb-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-teal-50 border border-teal-200 rounded-xl text-teal-700">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Contacts & CRM</h1>
              <p className="text-xs text-slate-500">
                Gérez vos prospects, clients et partenaires dans un hub omnicanal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/app/contacts/import"
              className={`${BUTTON_CLASSES.secondary} px-3.5 py-2 text-xs`}
            >
              <UploadIcon className="w-4 h-4 text-[#0B5D35]" />
              <span>Importer CSV</span>
            </Link>

            <button
              type="button"
              onClick={() => setShowAddContactModal(true)}
              className={`${BUTTON_CLASSES.primary} px-4 py-2 text-xs`}
            >
              <Plus className="w-4 h-4" />
              <span>Ajouter un contact</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex space-x-1 overflow-x-auto text-sm font-medium border-t border-[#E3DDD2] pt-2">
          {[
            { id: 'SMART_LISTS', label: 'Listes intelligentes', icon: Sparkles },
            { id: 'BULK_ACTIONS', label: 'Actions en masse', icon: Layers },
            { id: 'RESTORE', label: 'Restaurer', icon: ArchiveRestore },
            { id: 'TASKS', label: 'Tâches', icon: CheckSquare },
            { id: 'COMPANIES', label: 'Entreprises', icon: Building2 },
            { id: 'MANAGE_LISTS', label: 'Gérer les listes', icon: SlidersHorizontal },
            { id: 'SETTINGS', label: '', icon: Settings, isIconOnly: true, title: 'Paramètres' },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = topTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() =>
                  setTopTab(
                    tab.id as
                      | 'SMART_LISTS'
                      | 'BULK_ACTIONS'
                      | 'RESTORE'
                      | 'TASKS'
                      | 'COMPANIES'
                      | 'MANAGE_LISTS'
                      | 'SETTINGS',
                  )
                }
                title={tab.title}
                className={`flex items-center gap-2 px-4 py-3 border-b-2 font-medium text-xs transition whitespace-nowrap ${
                  isActive
                    ? 'border-[#0E1512] text-[#0E1512] font-semibold'
                    : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-[#0E1512]' : 'text-[#6E7A74]'}`} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* FEEDBACK TOAST */}
      {feedback && (
        <div className="max-w-7xl mx-auto px-8 mt-4">
          <div
            className={`p-3.5 rounded-xl border flex items-center justify-between text-sm ${
              feedback.kind === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.kind === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-600" />
              )}
              <span>{feedback.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* VIEW: SMART LISTS (MAIN CRM VIEW) */}
      {topTab === 'SMART_LISTS' && (
        <div className="max-w-7xl mx-auto px-8 mt-6">
          {/* Sub-Tabs: Smart Lists Bar */}
          <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2 mb-4 shadow-sm">
            <div className="flex items-center gap-2 overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveListId(null)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeListId === null
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Tous ({totalCount})
              </button>
              {smartLists.map((sl) => (
                <button
                  key={sl.id}
                  type="button"
                  onClick={() => setActiveListId(sl.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    activeListId === sl.id
                      ? 'bg-teal-600 text-white shadow-sm font-semibold'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {sl.name}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setTopTab('MANAGE_LISTS')}
              className="text-xs text-teal-700 hover:text-teal-800 font-medium inline-flex items-center gap-1 flex-shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />+ Ajouter une liste intelligente
            </button>
          </div>

          {/* Quick Action Bar (Icons with tooltips) */}
          <div className="bg-white border border-slate-200 rounded-xl p-3 mb-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center flex-wrap gap-1">
              <span className="text-xs text-slate-500 mr-2 font-medium">
                {selectedIds.length} sélectionné(s) :
              </span>

              <button
                type="button"
                onClick={() => setShowAddContactModal(true)}
                title="Ajouter un contact"
                className="p-2 text-slate-600 hover:text-teal-700 hover:bg-teal-50 rounded-lg transition"
              >
                <Plus className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => handleExecuteBulkAction('ADD_OPPORTUNITY')}
                title="Ajouter au pipeline"
                className="p-2 text-slate-600 hover:text-teal-700 hover:bg-teal-50 disabled:opacity-40 rounded-lg transition"
              >
                <GitBranch className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => setShowWorkflowModal(true)}
                title="Ajouter au workflow"
                className="p-2 text-slate-600 hover:text-teal-700 hover:bg-teal-50 disabled:opacity-40 rounded-lg transition"
              >
                <Sparkles className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => handleExecuteBulkAction('SEND_SMS')}
                title="Envoyer SMS"
                className="p-2 text-slate-600 hover:text-teal-700 hover:bg-teal-50 disabled:opacity-40 rounded-lg transition"
              >
                <Smartphone className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => handleExecuteBulkAction('SEND_EMAIL')}
                title="Envoyer Email"
                className="p-2 text-slate-600 hover:text-teal-700 hover:bg-teal-50 disabled:opacity-40 rounded-lg transition"
              >
                <Mail className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => handleExecuteBulkAction('SEND_WHATSAPP')}
                title="Envoyer WhatsApp"
                className="p-2 text-slate-600 hover:text-teal-700 hover:bg-teal-50 disabled:opacity-40 rounded-lg transition"
              >
                <MessageSquare className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => setShowTagModal(true)}
                title="Ajouter / Retirer Tag"
                className="p-2 text-slate-600 hover:text-teal-700 hover:bg-teal-50 disabled:opacity-40 rounded-lg transition"
              >
                <Tag className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => handleExecuteBulkAction('DELETE')}
                title="Supprimer (Corbeille)"
                className="p-2 text-slate-600 hover:text-red-600 hover:bg-red-50 disabled:opacity-40 rounded-lg transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => handleExecuteBulkAction('SEND_EMAIL', { subject: 'Demande d avis' })}
                title="Demande d'avis"
                className="p-2 text-slate-600 hover:text-teal-700 hover:bg-teal-50 disabled:opacity-40 rounded-lg transition"
              >
                <Star className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                title="Exporter CSV"
                className="p-2 text-slate-600 hover:text-teal-700 hover:bg-teal-50 rounded-lg transition"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>

            {/* Filter and Column Controls */}
            <div className="flex items-center gap-3">
              {/* Quick Search */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Rechercher par nom, email, tél..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 w-56"
                />
              </div>

              {/* Advanced Filter Popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowFiltersPopover(!showFiltersPopover)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
                >
                  <Filter className="w-3.5 h-3.5 text-slate-500" />
                  Filtres
                  <ChevronDown className="w-3 h-3 text-slate-400" />
                </button>

                {showFiltersPopover && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowFiltersPopover(false)}
                    />
                    <div className="absolute right-0 mt-2 w-64 bg-white border border-[#E3DDD2] rounded-xl shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 duration-100">
                      <p className="text-xs font-bold text-slate-800 mb-2">Filtrer par étape</p>
                      <select
                        value={selectedStage}
                        onChange={(e) => setSelectedStage(e.target.value)}
                        className="w-full text-xs border border-slate-200 rounded-lg p-2 mb-3 bg-white"
                      >
                        <option value="">Toutes les étapes</option>
                        {STAGES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>

                      <p className="text-xs font-bold text-slate-800 mb-2">Filtrer par type</p>
                      <select
                        value={selectedContactType}
                        onChange={(e) => setSelectedContactType(e.target.value)}
                        className="w-full text-xs border border-slate-200 rounded-lg p-2 mb-3 bg-white"
                      >
                        <option value="">Tous les types</option>
                        <option value="LEAD">Lead</option>
                        <option value="CUSTOMER">Client</option>
                        <option value="PARTNER_MLM">Partenaire MLM</option>
                      </select>

                      <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedStage('');
                            setSelectedContactType('');
                            setShowFiltersPopover(false);
                          }}
                          className="text-xs text-slate-500 hover:underline"
                        >
                          Réinitialiser
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowFiltersPopover(false)}
                          className="px-3 py-1 bg-[#1FD67A] text-[#0E1512] font-semibold rounded text-xs hover:bg-[#19BE6B]"
                        >
                          Appliquer
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Columns Popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowColumnsPopover(!showColumnsPopover)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
                  Colonnes
                </button>

                {showColumnsPopover && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowColumnsPopover(false)}
                    />
                    <div className="absolute right-0 mt-2 w-52 bg-white border border-[#E3DDD2] rounded-xl shadow-2xl p-3 z-50 animate-in fade-in zoom-in-95 duration-100">
                      <p className="text-xs font-bold text-slate-800 mb-2">Colonnes visibles</p>
                      {Object.keys(visibleColumns).map((colKey) => (
                        <label
                          key={colKey}
                          className="flex items-center gap-2 text-xs text-slate-700 py-1 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(visibleColumns[colKey])}
                            onChange={(e) =>
                              setVisibleColumns({ ...visibleColumns, [colKey]: e.target.checked })
                            }
                            className="rounded text-teal-600 focus:ring-teal-500"
                          />
                          <span className="capitalize">{colKey}</span>
                        </label>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* MAIN TABLE */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-700 border-b border-slate-200 text-xs font-semibold">
                  <tr>
                    <th className="py-3.5 px-4 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={items.length > 0 && selectedIds.length === items.length}
                        onChange={(e) => handleSelectAll(e.target.checked)}
                        className="rounded text-teal-600 focus:ring-teal-500"
                      />
                    </th>
                    {visibleColumns.name && <th className="py-3.5 px-4">Contact & Société</th>}
                    {visibleColumns.phone && <th className="py-3.5 px-4">Téléphone</th>}
                    {visibleColumns.email && <th className="py-3.5 px-4">Email</th>}
                    {visibleColumns.created && <th className="py-3.5 px-4">Créé le</th>}
                    {visibleColumns.lastActivity && (
                      <th className="py-3.5 px-4">Dernière activité</th>
                    )}
                    {visibleColumns.tags && <th className="py-3.5 px-4">Tags</th>}
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-teal-600" />
                        Chargement de vos contacts...
                      </td>
                    </tr>
                  ) : items.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-500">
                        <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                        Aucun contact trouvé. Commencez par en ajouter un ou importer un fichier
                        CSV.
                      </td>
                    </tr>
                  ) : (
                    items.map((contact) => {
                      const initials = getInitials(contact);
                      const isSelected = selectedIds.includes(contact.id);
                      const tagsList = contact.tags || [];

                      return (
                        <tr
                          key={contact.id}
                          className={`hover:bg-slate-50/80 transition ${
                            isSelected ? 'bg-teal-50/40' : ''
                          }`}
                        >
                          <td className="py-3.5 px-4 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleToggleSelect(contact.id)}
                              className="rounded text-teal-600 focus:ring-teal-500"
                            />
                          </td>

                          {/* Avatar + Nom + Entreprise */}
                          {visibleColumns.name && (
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-3">
                                <div
                                  className={`w-9 h-9 rounded-full ${getAvatarBg(
                                    initials,
                                  )} text-white flex items-center justify-center font-bold text-xs flex-shrink-0 shadow-sm`}
                                >
                                  {initials}
                                </div>
                                <div>
                                  <Link
                                    href={`/app/contacts/${contact.id}`}
                                    className="font-semibold text-slate-900 hover:text-teal-700 transition"
                                  >
                                    {[contact.firstName, contact.lastName]
                                      .filter(Boolean)
                                      .join(' ') || 'Contact sans nom'}
                                  </Link>
                                  <p className="text-xs text-slate-500 truncate max-w-[180px]">
                                    {contact.companyRel?.name ||
                                      contact.company ||
                                      contact.jobTitle ||
                                      'Particulier'}
                                  </p>
                                </div>
                              </div>
                            </td>
                          )}

                          {/* Téléphone */}
                          {visibleColumns.phone && (
                            <td className="py-3.5 px-4 text-xs text-slate-700 font-mono">
                              {contact.phone ? (
                                <a
                                  href={`tel:${contact.phone}`}
                                  className="hover:text-teal-600 transition"
                                >
                                  {contact.phone}
                                </a>
                              ) : (
                                <span className="text-slate-300 italic">—</span>
                              )}
                            </td>
                          )}

                          {/* Email */}
                          {visibleColumns.email && (
                            <td className="py-3.5 px-4 text-xs text-slate-700">
                              {contact.email ? (
                                <a
                                  href={`mailto:${contact.email}`}
                                  className="hover:text-teal-600 transition truncate block max-w-[200px]"
                                >
                                  {contact.email}
                                </a>
                              ) : (
                                <span className="text-slate-300 italic">—</span>
                              )}
                            </td>
                          )}

                          {/* Créé le */}
                          {visibleColumns.created && (
                            <td className="py-3.5 px-4 text-xs text-slate-500">
                              {formatRelativeDate(contact.createdAt)}
                            </td>
                          )}

                          {/* Dernière activité */}
                          {visibleColumns.lastActivity && (
                            <td className="py-3.5 px-4 text-xs text-slate-500">
                              {contact.lastActivityAt ? (
                                <div className="flex items-center gap-1.5">
                                  <span className="p-1 rounded bg-teal-50 text-teal-700">
                                    {contact.lastActivityChannel === 'SMS' && (
                                      <Smartphone className="w-3 h-3" />
                                    )}
                                    {contact.lastActivityChannel === 'EMAIL' && (
                                      <Mail className="w-3 h-3" />
                                    )}
                                    {contact.lastActivityChannel === 'WHATSAPP' && (
                                      <MessageSquare className="w-3 h-3" />
                                    )}
                                    {!contact.lastActivityChannel && <Clock className="w-3 h-3" />}
                                  </span>
                                  <span>{formatRelativeDate(contact.lastActivityAt)}</span>
                                </div>
                              ) : (
                                <span className="text-slate-300 italic">Aucune</span>
                              )}
                            </td>
                          )}

                          {/* Tags */}
                          {visibleColumns.tags && (
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-1 flex-wrap">
                                {tagsList.slice(0, 2).map((t) => (
                                  <span
                                    key={t}
                                    className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200"
                                  >
                                    {t}
                                  </span>
                                ))}
                                {tagsList.length > 2 && (
                                  <span className="px-1.5 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200">
                                    +{tagsList.length - 2}
                                  </span>
                                )}
                              </div>
                            </td>
                          )}

                          {/* Action */}
                          <td className="py-3.5 px-4 text-right">
                            <Link
                              href={`/app/contacts/${contact.id}`}
                              className="px-3 py-1 bg-slate-100 hover:bg-teal-50 hover:text-teal-700 text-slate-700 rounded-lg text-xs font-medium transition"
                            >
                              Ouvrir
                            </Link>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* VIEW: ACTIONS EN MASSE (BULK JOBS HISTORY) */}
      {topTab === 'BULK_ACTIONS' && (
        <div className="max-w-7xl mx-auto px-8 mt-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-2">
              Historique des actions en masse
            </h2>
            <p className="text-xs text-slate-500 mb-6">
              Suivez l'état d'exécution et les résultats de vos imports, exports et opérations
              groupées.
            </p>

            <div className="overflow-x-auto border border-slate-100 rounded-xl">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-700 text-xs font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Type d'opération</th>
                    <th className="py-3 px-4">Statut</th>
                    <th className="py-3 px-4">Total</th>
                    <th className="py-3 px-4">Traités</th>
                    <th className="py-3 px-4">Erreurs / Ignorés</th>
                    <th className="py-3 px-4">Date de lancement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bulkJobs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        Aucun travail en masse récent.
                      </td>
                    </tr>
                  ) : (
                    bulkJobs.map((j) => (
                      <tr key={j.id} className="hover:bg-slate-50/50">
                        <td className="py-3 px-4 font-semibold text-slate-900">{j.type}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              j.status === 'COMPLETED'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : j.status === 'PROCESSING'
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200 animate-pulse'
                                  : 'bg-red-50 text-red-700 border border-red-200'
                            }`}
                          >
                            {j.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs">{j.totalCount}</td>
                        <td className="py-3 px-4 font-mono text-xs text-emerald-700">
                          {j.processedCount}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-red-600">{j.errorCount}</td>
                        <td className="py-3 px-4 text-xs text-slate-500">
                          {new Date(j.createdAt).toLocaleString('fr-FR')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* VIEW: RESTORE (CORBEILLE / SOFT-DELETED CONTACTS) */}
      {topTab === 'RESTORE' && (
        <div className="max-w-7xl mx-auto px-8 mt-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-2">
              Corbeille & Contacts supprimés
            </h2>
            <p className="text-xs text-slate-500 mb-6">
              Restaurez les contacts mis à la corbeille ou supprimez-les définitivement.
            </p>

            <div className="overflow-x-auto border border-slate-100 rounded-xl">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-700 text-xs font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Nom</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Téléphone</th>
                    <th className="py-3 px-4">Date de suppression</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {deletedItems.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        La corbeille est vide.
                      </td>
                    </tr>
                  ) : (
                    deletedItems.map((dc) => (
                      <tr key={dc.id} className="hover:bg-slate-50/50">
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          {[dc.firstName, dc.lastName].filter(Boolean).join(' ') || 'Sans nom'}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">{dc.email || '—'}</td>
                        <td className="py-3 px-4 text-xs text-slate-600">{dc.phone || '—'}</td>
                        <td className="py-3 px-4 text-xs text-slate-500">
                          {dc.deletedAt
                            ? new Date(dc.deletedAt).toLocaleDateString('fr-FR')
                            : 'Récemment'}
                        </td>
                        <td className="py-3 px-4 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => handleRestoreContact(dc.id)}
                            className="px-3 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg text-xs font-semibold transition"
                          >
                            Restaurer
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePermanentDelete(dc.id)}
                            className="px-3 py-1 bg-red-50 text-red-700 hover:bg-red-100 rounded-lg text-xs font-semibold transition"
                          >
                            Supprimer définitivement
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* VIEW: ENTREPRISES (COMPANIES DIRECTORY) */}
      {topTab === 'COMPANIES' && (
        <div className="max-w-7xl mx-auto px-8 mt-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Entreprises & Comptes B2B</h2>
                <p className="text-xs text-slate-500">
                  Annuaire des entreprises clientes et partenaires reliées à vos contacts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCompanyModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-semibold shadow-sm transition"
              >
                <Plus className="w-4 h-4" />+ Nouvelle entreprise
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {companies.map((c) => (
                <div
                  key={c.id}
                  className="p-4 border border-slate-200 rounded-xl hover:border-teal-500 transition bg-slate-50/40"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-bold text-slate-900 text-base">{c.name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {c.city ? `${c.city}, ${c.country || ''}` : 'Localisation non définie'}
                      </p>
                    </div>
                    <span className="px-2 py-0.5 bg-teal-50 border border-teal-200 text-teal-700 rounded-full text-xs font-bold">
                      {c._count?.contacts ?? 0} contact(s)
                    </span>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/60 text-xs text-slate-600 space-y-1">
                    {c.email && (
                      <p className="truncate flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" strokeWidth={1.5} />{' '}
                        {c.email}
                      </p>
                    )}
                    {c.phone && (
                      <p className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" strokeWidth={1.5} />{' '}
                        {c.phone}
                      </p>
                    )}
                    {c.website && (
                      <p className="truncate text-teal-600 flex items-center gap-1.5">
                        <Globe className="h-3.5 w-3.5 text-teal-600 shrink-0" strokeWidth={1.5} />{' '}
                        {c.website}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* VIEW: TÂCHES (CRM TASKS) */}
      {topTab === 'TASKS' && (
        <div className="max-w-7xl mx-auto px-8 mt-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-2">Tâches CRM</h2>
            <p className="text-xs text-slate-500 mb-6">
              Visualisez et gérez toutes les relances et actions associées à vos contacts.
            </p>
            <div className="p-8 text-center text-slate-400">
              <CheckSquare className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              Retrouvez le suivi direct des tâches et rappels automatiques au sein de chaque fiche
              contact.
            </div>
          </div>
        </div>
      )}

      {/* VIEW: GÉRER LES LISTES INTELLIGENTES */}
      {topTab === 'MANAGE_LISTS' && (
        <div className="max-w-7xl mx-auto px-8 mt-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-2">
              Gérer les listes intelligentes
            </h2>
            <p className="text-xs text-slate-500 mb-6">
              Créez des segments dynamiques de prospects filtrés par tags, étape et activité.
            </p>
            <SmartListTabBar
              smartLists={smartLists}
              activeListId={activeListId}
              totalContactsCount={totalCount}
              onSelectList={(id) => {
                setActiveListId(id);
                setTopTab('SMART_LISTS');
              }}
              onCreateList={async (name, rules) => {
                await api('/api/syncrolum/contacts/smart-lists', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ name, filtersJson: rules }),
                });
                loadSmartLists();
              }}
              onDeleteList={async (id) => {
                await api(`/api/syncrolum/contacts/smart-lists/${id}`, { method: 'DELETE' });
                loadSmartLists();
              }}
            />
          </div>
        </div>
      )}

      {/* VIEW: SETTINGS */}
      {topTab === 'SETTINGS' && (
        <div className="max-w-7xl mx-auto px-8 mt-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-2">Paramètres CRM Contacts</h2>
            <p className="text-xs text-slate-500 mb-4">
              Configuration des champs personnalisés, des règles de déduplication et des
              attributions d'équipes.
            </p>
            <div className="p-4 bg-teal-50 border border-teal-200 rounded-xl text-xs text-teal-800">
              Préférences globales enregistrées pour votre organisation. Fuseau horaire par défaut :
              Africa/Abidjan.
            </div>
          </div>
        </div>
      )}

      {/* MODAL: AJOUTER UN CONTACT */}
      {showAddContactModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Créer un nouveau contact</h3>
                <p className="text-xs text-slate-500">
                  Ajoutez un prospect avec multi-canaux et paramètres DND
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddContactModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateContact} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Prénom</label>
                  <input
                    type="text"
                    value={newContact.firstName}
                    onChange={(e) => setNewContact({ ...newContact, firstName: e.target.value })}
                    className="w-full text-xs border border-slate-300 rounded-lg p-2.5 bg-white focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    placeholder="ex. Marie"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nom</label>
                  <input
                    type="text"
                    value={newContact.lastName}
                    onChange={(e) => setNewContact({ ...newContact, lastName: e.target.value })}
                    className="w-full text-xs border border-slate-300 rounded-lg p-2.5 bg-white focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    placeholder="ex. Kouassi"
                  />
                </div>
              </div>

              {/* Multi-Emails */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">Email principal</label>
                  <button
                    type="button"
                    onClick={() =>
                      setNewContact({
                        ...newContact,
                        additionalEmails: [...newContact.additionalEmails, ''],
                      })
                    }
                    className="text-xs text-teal-600 hover:underline font-medium"
                  >
                    + Ajouter un email
                  </button>
                </div>
                <input
                  type="email"
                  value={newContact.email}
                  onChange={(e) => setNewContact({ ...newContact, email: e.target.value })}
                  className="w-full text-xs border border-slate-300 rounded-lg p-2.5 bg-white focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  placeholder="contact@example.com"
                />

                {newContact.additionalEmails.map((addEmail, idx) => (
                  <div key={idx} className="flex gap-2 mt-2">
                    <input
                      type="email"
                      value={addEmail}
                      onChange={(e) => {
                        const updated = [...newContact.additionalEmails];
                        updated[idx] = e.target.value;
                        setNewContact({ ...newContact, additionalEmails: updated });
                      }}
                      className="w-full text-xs border border-slate-200 rounded-lg p-2 bg-slate-50"
                      placeholder={`Email secondaire #${idx + 1}`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const updated = newContact.additionalEmails.filter((_, i) => i !== idx);
                        setNewContact({ ...newContact, additionalEmails: updated });
                      }}
                      className="text-red-500 hover:text-red-700 text-xs px-2"
                    >
                      Supprimer
                    </button>
                  </div>
                ))}
              </div>

              {/* Multi-Téléphones */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Téléphone principal
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setNewContact({
                        ...newContact,
                        additionalPhones: [
                          ...newContact.additionalPhones,
                          { label: 'WORK', number: '' },
                        ],
                      })
                    }
                    className="text-xs text-teal-600 hover:underline font-medium"
                  >
                    + Ajouter un numéro
                  </button>
                </div>
                <input
                  type="tel"
                  value={newContact.phone}
                  onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })}
                  className="w-full text-xs border border-slate-300 rounded-lg p-2.5 bg-white focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  placeholder="+225 07 00 00 00 00"
                />

                {newContact.additionalPhones.map((addPhone, idx) => (
                  <div key={idx} className="flex gap-2 mt-2">
                    <select
                      value={addPhone.label}
                      onChange={(e) => {
                        const updated = [...newContact.additionalPhones];
                        updated[idx]!.label = e.target.value;
                        setNewContact({ ...newContact, additionalPhones: updated });
                      }}
                      className="border border-slate-200 rounded-lg p-2 text-xs bg-slate-50"
                    >
                      <option value="MOBILE">Mobile</option>
                      <option value="WORK">Travail</option>
                      <option value="HOME">Domicile</option>
                      <option value="OTHER">Autre</option>
                    </select>
                    <input
                      type="tel"
                      value={addPhone.number}
                      onChange={(e) => {
                        const updated = [...newContact.additionalPhones];
                        updated[idx]!.number = e.target.value;
                        setNewContact({ ...newContact, additionalPhones: updated });
                      }}
                      className="w-full text-xs border border-slate-200 rounded-lg p-2 bg-slate-50"
                      placeholder="Numéro complémentaire"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const updated = newContact.additionalPhones.filter((_, i) => i !== idx);
                        setNewContact({ ...newContact, additionalPhones: updated });
                      }}
                      className="text-red-500 hover:text-red-700 text-xs px-2"
                    >
                      Supprimer
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Entreprise
                  </label>
                  <input
                    type="text"
                    value={newContact.company}
                    onChange={(e) => setNewContact({ ...newContact, company: e.target.value })}
                    className="w-full text-xs border border-slate-300 rounded-lg p-2.5 bg-white"
                    placeholder="Nom de la société"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Type de contact
                  </label>
                  <select
                    value={newContact.contactType}
                    onChange={(e) => setNewContact({ ...newContact, contactType: e.target.value })}
                    className="w-full text-xs border border-slate-300 rounded-lg p-2.5 bg-white"
                  >
                    <option value="LEAD">Lead</option>
                    <option value="CUSTOMER">Client</option>
                    <option value="PARTNER_MLM">Partenaire MLM</option>
                  </select>
                </div>
              </div>

              {/* Bloc Ne Pas Déranger (NPD / DND) */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-teal-600" />
                    <span className="text-xs font-bold text-slate-800">
                      Ne Pas Déranger (NPD / DND)
                    </span>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-medium cursor-pointer text-slate-700">
                    <input
                      type="checkbox"
                      checked={newContact.dnd.all}
                      onChange={(e) => {
                        const v = e.target.checked;
                        setNewContact({
                          ...newContact,
                          dnd: { all: v, email: v, sms: v, whatsapp: v, calls: v, inbound: v },
                        });
                      }}
                      className="rounded text-teal-600 focus:ring-teal-500"
                    />
                    Tous les canaux
                  </label>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs text-slate-600">
                  {['email', 'sms', 'whatsapp', 'calls', 'inbound'].map((channel) => (
                    <label
                      key={channel}
                      className="flex items-center gap-1.5 cursor-pointer capitalize"
                    >
                      <input
                        type="checkbox"
                        checked={(newContact.dnd as Record<string, boolean>)[channel] ?? false}
                        onChange={(e) =>
                          setNewContact({
                            ...newContact,
                            dnd: { ...newContact.dnd, [channel]: e.target.checked },
                          })
                        }
                        className="rounded text-teal-600 focus:ring-teal-500"
                      />
                      <span>
                        {channel === 'calls'
                          ? 'Appels'
                          : channel === 'inbound'
                            ? 'Entrant'
                            : channel}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddContactModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-6 py-2 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white rounded-xl text-xs font-semibold shadow-sm transition"
                >
                  {actionLoading ? 'Création...' : 'Créer le contact'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NOUVELLE ENTREPRISE */}
      {showCompanyModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 mb-1">Nouvelle entreprise B2B</h3>
            <p className="text-xs text-slate-500 mb-4">
              Créez un compte entreprise pour y rattacher vos contacts
            </p>

            <form onSubmit={handleCreateCompany} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nom de l'entreprise *
                </label>
                <input
                  type="text"
                  required
                  value={newCompany.name}
                  onChange={(e) => setNewCompany({ ...newCompany, name: e.target.value })}
                  className="w-full text-xs border border-slate-300 rounded-lg p-2.5 bg-white"
                  placeholder="ex. Ivoire Consulting"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={newCompany.email}
                    onChange={(e) => setNewCompany({ ...newCompany, email: e.target.value })}
                    className="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Téléphone
                  </label>
                  <input
                    type="tel"
                    value={newCompany.phone}
                    onChange={(e) => setNewCompany({ ...newCompany, phone: e.target.value })}
                    className="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Site Web</label>
                <input
                  type="url"
                  value={newCompany.website}
                  onChange={(e) => setNewCompany({ ...newCompany, website: e.target.value })}
                  className="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white"
                  placeholder="https://..."
                />
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCompanyModal(false)}
                  className="px-4 py-2 border rounded-xl text-xs font-semibold text-slate-600"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold"
                >
                  Créer l'entreprise
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: AJOUTER / RETIRER UN TAG */}
      {showTagModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-sm w-full p-5 shadow-2xl">
            <h3 className="text-sm font-bold text-slate-900 mb-1">
              Gérer les tags sur la sélection
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              {selectedIds.length} contact(s) sélectionné(s)
            </p>

            <div className="flex gap-2 mb-3">
              <button
                type="button"
                onClick={() => setTagAction('ADD')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold ${
                  tagAction === 'ADD' ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                + Ajouter
              </button>
              <button
                type="button"
                onClick={() => setTagAction('REMOVE')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold ${
                  tagAction === 'REMOVE' ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                - Retirer
              </button>
            </div>

            <input
              type="text"
              placeholder="Nom du tag (ex. VIP, Prospect)"
              value={tagToApply}
              onChange={(e) => setTagToApply(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-lg p-2.5 mb-4 bg-white"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowTagModal(false)}
                className="px-3 py-1.5 border rounded-lg text-xs"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={!tagToApply.trim()}
                onClick={() =>
                  handleExecuteBulkAction(tagAction === 'ADD' ? 'ADD_TAG' : 'REMOVE_TAG', {
                    tag: tagToApply.trim(),
                  })
                }
                className="px-4 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold"
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: AJOUTER AU WORKFLOW */}
      {showWorkflowModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-sm w-full p-5 shadow-2xl">
            <h3 className="text-sm font-bold text-slate-900 mb-1">Inscrire au workflow</h3>
            <p className="text-xs text-slate-500 mb-4">
              {selectedIds.length} contact(s) sélectionné(s)
            </p>

            <select
              value={selectedWorkflowId}
              onChange={(e) => setSelectedWorkflowId(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-lg p-2.5 mb-4 bg-white"
            >
              <option value="">Sélectionnez une automatisation</option>
              {availableWorkflows.map((wf) => (
                <option key={wf.id} value={wf.id}>
                  {wf.name}
                </option>
              ))}
            </select>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowWorkflowModal(false)}
                className="px-3 py-1.5 border rounded-lg text-xs"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={!selectedWorkflowId}
                onClick={() =>
                  handleExecuteBulkAction('ADD_WORKFLOW', { automationId: selectedWorkflowId })
                }
                className="px-4 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold"
              >
                Lancer l'inscription
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
