'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { ConfirmDelete } from '@/components/ui/Modal';
import {
  ArrowLeft,
  Mail,
  Save,
  Trash2,
  Loader2,
  Target,
  FileText,
  ListChecks,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Clock,
  Send,
  MessageSquare,
  Smartphone,
  X,
  CreditCard,
  Calendar,
  Layers,
  Paperclip,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { TimelineEvent } from '@/app/api/syncrolum/contacts/[id]/timeline/route';

type Stage = 'LEAD' | 'PROSPECT' | 'CUSTOMER' | 'CHURNED';

type FormSubmission = {
  id: string;
  createdAt: string;
  payload: Record<string, string> | null;
  form: { name: string; slug: string };
};

type DealSummary = {
  id: string;
  title: string;
  valueCents: number | null;
  currency: string | null;
  stage: { name: string; color: string | null } | null;
};

type TaskSummary = {
  id: string;
  title: string;
  status: string;
  dueAt: string | null;
  priority: string;
};

type ContactDocument = {
  id: string;
  title: string;
  direction: 'INTERNAL' | 'SENT' | 'RECEIVED';
  fileUrl: string;
  mimeType: string | null;
  createdAt: string;
};

type Contact = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  company: string | null;
  companyId?: string | null;
  companyRel?: {
    id: string;
    name: string;
    phone?: string | null;
    email?: string | null;
    website?: string | null;
  } | null;
  jobTitle: string | null;
  stage: Stage;
  contactType?: string;
  timezone?: string;
  notes: string | null;
  tags: string[];
  source: string | null;
  ownerId?: string | null;
  followerIds?: string[];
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
  customFields: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  _count: { deals: number; submissions: number; tasks: number; documents: number };
  submissions: FormSubmission[];
  deals: DealSummary[];
  tasks: TaskSummary[];
  documents: ContactDocument[];
};

type CustomFieldDef = {
  id: string;
  slug: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'url' | 'select';
  options: string[] | null;
  requiredField: boolean;
  position: number;
};

type Toast = { kind: 'success' | 'error'; text: string } | null;

const STAGE_LABEL: Record<Stage, string> = {
  LEAD: 'Lead',
  PROSPECT: 'Prospect',
  CUSTOMER: 'Client',
  CHURNED: 'Perdu',
};

const STAGE_COLOR: Record<Stage, string> = {
  LEAD: 'bg-teal-50 text-teal-800 border-teal-200',
  PROSPECT: 'bg-amber-50 text-amber-800 border-amber-200',
  CUSTOMER: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  CHURNED: 'bg-slate-100 text-slate-600 border-slate-200',
};

export function ContactDetailClient({ contactId }: { contactId: string }) {
  const router = useRouter();

  const [contact, setContact] = useState<Contact | null>(null);
  const [fieldDefs, setFieldDefs] = useState<CustomFieldDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<Toast>(null);
  const [draft, setDraft] = useState<Partial<Contact> | null>(null);
  const [customValues, setCustomValues] = useState<Record<string, string>>({});

  // Navigation between contacts
  const [allContactIds, setAllContactIds] = useState<string[]>([]);
  const currentIndex = useMemo(() => {
    return allContactIds.indexOf(contactId);
  }, [allContactIds, contactId]);

  // Left column tabs & accordions
  const [leftTab, setLeftTab] = useState<'CONTACT' | 'COMPANY'>('CONTACT');
  const [hideEmptyFields, setHideEmptyFields] = useState(false);
  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>({
    contact: true,
    general: true,
    custom: true,
    actions: true,
    portal: true,
  });

  // Center column timeline & composer
  const [timelineEvents, setTimelineEvents] = useState<TimelineEvent[]>([]);
  const [timelineFilter, setTimelineFilter] = useState<'ALL' | 'MESSAGES' | 'SYSTEM' | 'NOTES'>(
    'ALL',
  );
  const [composerChannel, setComposerChannel] = useState<
    'SMS' | 'WHATSAPP' | 'EMAIL' | 'INTERNAL_NOTE'
  >('EMAIL');
  const [composerContent, setComposerContent] = useState('');
  const [composerSubject, setComposerSubject] = useState('');
  const [composerCc, setComposerCc] = useState('');
  const [composerBcc, setComposerBcc] = useState('');
  const [composerSending, setComposerSending] = useState(false);

  // Right column active panel
  const [rightPanel, setRightPanel] = useState<
    'ACTIVITY' | 'TASKS' | 'NOTES' | 'APPOINTMENTS' | 'DOCUMENTS' | 'PAYMENTS' | 'ASSOCIATIONS'
  >('ACTIVITY');

  // Documents filter & modal
  const [docFilter, setDocFilter] = useState<'ALL' | 'INTERNAL' | 'SENT' | 'RECEIVED'>('ALL');
  const [showAddDocModal, setShowAddDocModal] = useState(false);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocUrl, setNewDocUrl] = useState('');
  const [newDocDirection, setNewDocDirection] = useState<'INTERNAL' | 'SENT' | 'RECEIVED'>(
    'INTERNAL',
  );

  // New Tag inline input
  const [newTagInput, setNewTagInput] = useState('');

  // Flash message
  function flash(t: Toast) {
    setToast(t);
    if (t) window.setTimeout(() => setToast(null), 3500);
  }

  // Load contact and sibling contacts
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [c, cf, timelineRes, contactsListRes] = await Promise.all([
        api<{ contact: Contact }>(`/api/syncrolum/contacts/${contactId}`),
        api<{ items: CustomFieldDef[] }>('/api/syncrolum/custom-fields').catch(() => ({
          items: [],
        })),
        api<{ events: TimelineEvent[] }>(`/api/syncrolum/contacts/${contactId}/timeline`).catch(
          () => ({
            events: [],
          }),
        ),
        api<{ items: Array<{ id: string }> }>('/api/syncrolum/contacts?limit=100').catch(() => ({
          items: [],
        })),
      ]);

      setContact(c.contact);
      setTimelineEvents(timelineRes?.events ?? []);
      setAllContactIds((contactsListRes?.items ?? []).map((x) => x.id));

      setDraft({
        firstName: c.contact.firstName,
        lastName: c.contact.lastName,
        email: c.contact.email,
        phone: c.contact.phone,
        company: c.contact.company,
        jobTitle: c.contact.jobTitle,
        stage: c.contact.stage,
        contactType: c.contact.contactType || 'LEAD',
        timezone: c.contact.timezone || 'Africa/Abidjan',
        notes: c.contact.notes,
        tags: c.contact.tags || [],
        additionalEmails: c.contact.additionalEmails || [],
        additionalPhones: c.contact.additionalPhones || [],
        dndSettingsJson: c.contact.dndSettingsJson || {
          all: false,
          email: false,
          sms: false,
          whatsapp: false,
          calls: false,
          inbound: false,
        },
      });

      setFieldDefs(cf.items);
      const raw = (c.contact.customFields ?? {}) as Record<string, unknown>;
      const seed: Record<string, string> = {};
      for (const def of cf.items) {
        const v = raw[def.slug];
        seed[def.slug] = v == null ? '' : String(v);
      }
      setCustomValues(seed);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setContact(null);
      }
    } finally {
      setLoading(false);
    }
  }, [contactId]);

  useEffect(() => {
    void load();
  }, [load]);

  const displayName = useMemo(() => {
    if (!contact) return '';
    const base = [contact.firstName, contact.lastName].filter(Boolean).join(' ');
    return base || contact.email || contact.phone || 'Contact sans nom';
  }, [contact]);

  // Save Contact
  async function save() {
    if (!draft) return;
    setSaving(true);
    try {
      const customFields: Record<string, unknown> = {};
      for (const def of fieldDefs) {
        const raw = customValues[def.slug] ?? '';
        if (!raw.trim()) continue;
        if (def.type === 'number') {
          const n = Number(raw);
          if (Number.isFinite(n)) customFields[def.slug] = n;
        } else {
          customFields[def.slug] = raw.trim();
        }
      }

      await api(`/api/syncrolum/contacts/${contactId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: draft.firstName ?? null,
          lastName: draft.lastName ?? null,
          email: draft.email ?? null,
          phone: draft.phone ?? null,
          company: draft.company ?? null,
          jobTitle: draft.jobTitle ?? null,
          stage: draft.stage,
          contactType: draft.contactType,
          timezone: draft.timezone,
          notes: draft.notes ?? null,
          tags: draft.tags,
          additionalEmails: draft.additionalEmails,
          additionalPhones: draft.additionalPhones,
          dndSettingsJson: draft.dndSettingsJson,
          customFields,
        }),
      });
      flash({ kind: 'success', text: 'Contact enregistré avec succès.' });
      void load();
    } catch {
      flash({ kind: 'error', text: 'Enregistrement impossible.' });
    } finally {
      setSaving(false);
    }
  }

  // Delete Contact
  async function handleDelete() {
    try {
      await api(`/api/syncrolum/contacts/${contactId}`, { method: 'DELETE' });
      router.push('/app/contacts');
    } catch {
      flash({ kind: 'error', text: 'Suppression impossible.' });
      setDeleting(false);
    }
  }

  // Send omni-channel message from composer
  async function handleSendMessage() {
    if (!composerContent.trim()) return;
    setComposerSending(true);
    try {
      await api(`/api/syncrolum/contacts/${contactId}/timeline`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel: composerChannel,
          content: composerContent.trim(),
          subject: composerChannel === 'EMAIL' ? composerSubject.trim() : undefined,
          cc: composerCc
            ? composerCc
                .split(',')
                .map((x) => x.trim())
                .filter(Boolean)
            : undefined,
          bcc: composerBcc
            ? composerBcc
                .split(',')
                .map((x) => x.trim())
                .filter(Boolean)
            : undefined,
        }),
      });

      flash({ kind: 'success', text: 'Message transmis avec succès.' });
      setComposerContent('');
      setComposerSubject('');
      setComposerCc('');
      setComposerBcc('');
      void load();
    } catch {
      flash({ kind: 'error', text: "Échec de l'envoi." });
    } finally {
      setComposerSending(false);
    }
  }

  // Add Document
  async function handleAddDocument(e: React.FormEvent) {
    e.preventDefault();
    if (!newDocTitle.trim() || !newDocUrl.trim()) return;
    try {
      await api(`/api/syncrolum/contacts/${contactId}/documents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newDocTitle.trim(),
          fileUrl: newDocUrl.trim(),
          direction: newDocDirection,
        }),
      });
      setShowAddDocModal(false);
      setNewDocTitle('');
      setNewDocUrl('');
      flash({ kind: 'success', text: 'Document attaché avec succès.' });
      void load();
    } catch {
      flash({ kind: 'error', text: "Impossible d'attacher le document." });
    }
  }

  // Tags management
  function addTag(tag: string) {
    if (!tag.trim() || !draft) return;
    const current = draft.tags || [];
    if (!current.includes(tag.trim())) {
      setDraft({ ...draft, tags: [...current, tag.trim()] });
    }
    setNewTagInput('');
  }

  function removeTag(tag: string) {
    if (!draft) return;
    setDraft({ ...draft, tags: (draft.tags || []).filter((t) => t !== tag) });
  }

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center p-8 text-slate-500">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
      </div>
    );
  }

  if (!contact || !draft) {
    return (
      <div className="p-8">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-700 shadow-sm">
          Contact introuvable.{' '}
          <Link href="/app/contacts" className="font-semibold text-teal-700 hover:underline">
            Retour à la liste des contacts
          </Link>
        </div>
      </div>
    );
  }

  const filteredTimeline = timelineEvents.filter((ev) => {
    if (timelineFilter === 'ALL') return true;
    if (timelineFilter === 'MESSAGES') return ev.type === 'MESSAGE' || !!ev.channel;
    if (timelineFilter === 'SYSTEM')
      return ev.type === 'OPPORTUNITY' || ev.type === 'APPOINTMENT' || ev.type === 'TASK';
    if (timelineFilter === 'NOTES') return ev.type === 'NOTE';
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-900 pb-12">
      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* 1. TOP HEADER : NAVIGATION & SUMMARY                          */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-30 shadow-sm">
        <div className="flex items-center gap-4">
          <Link
            href="/app/contacts"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition"
            title="Retour aux contacts"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>

          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold text-slate-900">{displayName}</h1>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${STAGE_COLOR[draft.stage || 'LEAD']}`}
              >
                {STAGE_LABEL[draft.stage || 'LEAD']}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {contact.companyRel?.name || contact.company || 'Particulier'} • Créé le{' '}
              {new Date(contact.createdAt).toLocaleDateString('fr-FR')}
            </p>
          </div>
        </div>

        {/* Center: Navigation ◀ X sur Y ▶ */}
        {allContactIds.length > 0 && (
          <div className="flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600">
            <button
              type="button"
              disabled={currentIndex <= 0}
              onClick={() => {
                if (currentIndex > 0)
                  router.push(`/app/contacts/${allContactIds[currentIndex - 1]}`);
              }}
              className="p-1 hover:text-slate-900 disabled:opacity-30"
              title="Contact précédent"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span>
              {currentIndex >= 0 ? currentIndex + 1 : 1} sur {allContactIds.length}
            </span>
            <button
              type="button"
              disabled={currentIndex >= allContactIds.length - 1}
              onClick={() => {
                if (currentIndex < allContactIds.length - 1)
                  router.push(`/app/contacts/${allContactIds[currentIndex + 1]}`);
              }}
              className="p-1 hover:text-slate-900 disabled:opacity-30"
              title="Contact suivant"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Right Actions */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setDeleting(true)}
            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
            title="Supprimer le contact"
          >
            <Trash2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={save}
            className="inline-flex items-center gap-2 px-5 py-2 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-sm transition"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Enregistrer
          </button>
        </div>
      </div>

      {/* FEEDBACK TOAST */}
      {toast && (
        <div className="max-w-7xl mx-auto px-6 mt-4 w-full">
          <div
            className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-between ${
              toast.kind === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-red-50 text-red-800 border-red-200'
            }`}
          >
            <span>{toast.text}</span>
            <button type="button" onClick={() => setToast(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* 3-COLUMN LAYOUT                                                */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <div className="max-w-[1600px] w-full mx-auto px-6 mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 items-start">
        {/* ───────────────────────────────────────────────────────────── */}
        {/* COLONNE GAUCHE (4 cols) : CONTACT / ENTREPRISE / ACCORDÉONS    */}
        {/* ───────────────────────────────────────────────────────────── */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl shadow-sm p-5 space-y-6">
          {/* Subtabs Contact / Entreprise */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setLeftTab('CONTACT')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  leftTab === 'CONTACT'
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Contact
              </button>
              <button
                type="button"
                onClick={() => setLeftTab('COMPANY')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  leftTab === 'COMPANY'
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Entreprise
              </button>
            </div>

            <label className="flex items-center gap-1.5 text-xs text-slate-500 cursor-pointer">
              <input
                type="checkbox"
                checked={hideEmptyFields}
                onChange={(e) => setHideEmptyFields(e.target.checked)}
                className="rounded text-teal-600 focus:ring-teal-500"
              />
              Masquer les vides
            </label>
          </div>

          {leftTab === 'CONTACT' ? (
            <>
              {/* Accordéon 1: Informations de contact */}
              <div className="border border-slate-100 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() =>
                    setOpenAccordions({ ...openAccordions, contact: !openAccordions.contact })
                  }
                  className="w-full bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-800 flex items-center justify-between"
                >
                  <span>INFORMATIONS DE CONTACT</span>
                  {openAccordions.contact ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>

                {openAccordions.contact && (
                  <div className="p-4 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Prénom
                        </label>
                        <input
                          type="text"
                          value={draft.firstName ?? ''}
                          onChange={(e) => setDraft({ ...draft, firstName: e.target.value })}
                          className="w-full text-xs border border-slate-200 rounded-lg p-2 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Nom
                        </label>
                        <input
                          type="text"
                          value={draft.lastName ?? ''}
                          onChange={(e) => setDraft({ ...draft, lastName: e.target.value })}
                          className="w-full text-xs border border-slate-200 rounded-lg p-2 bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-semibold text-slate-600">
                          Email principal
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              additionalEmails: [...(draft.additionalEmails || []), ''],
                            })
                          }
                          className="text-xs text-teal-600 hover:underline"
                        >
                          + Ajouter un email
                        </button>
                      </div>
                      <input
                        type="email"
                        value={draft.email ?? ''}
                        onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                        className="w-full text-xs border border-slate-200 rounded-lg p-2 bg-white"
                      />

                      {(draft.additionalEmails || []).map((em, idx) => (
                        <div key={idx} className="flex gap-2 mt-1.5">
                          <input
                            type="email"
                            value={em}
                            onChange={(e) => {
                              const updated = [...(draft.additionalEmails || [])];
                              updated[idx] = e.target.value;
                              setDraft({ ...draft, additionalEmails: updated });
                            }}
                            className="w-full text-xs border border-slate-200 rounded-lg p-1.5 bg-slate-50"
                            placeholder="Email secondaire"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const updated = (draft.additionalEmails || []).filter(
                                (_, i) => i !== idx,
                              );
                              setDraft({ ...draft, additionalEmails: updated });
                            }}
                            className="text-red-500 text-xs px-1"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-semibold text-slate-600">
                          Téléphone principal
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              additionalPhones: [
                                ...(draft.additionalPhones || []),
                                { label: 'WORK', number: '' },
                              ],
                            })
                          }
                          className="text-xs text-teal-600 hover:underline"
                        >
                          + Ajouter un numéro
                        </button>
                      </div>
                      <input
                        type="tel"
                        value={draft.phone ?? ''}
                        onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                        className="w-full text-xs border border-slate-200 rounded-lg p-2 bg-white font-mono"
                      />

                      {(draft.additionalPhones || []).map((ph, idx) => (
                        <div key={idx} className="flex gap-1.5 mt-1.5">
                          <span className="text-xs px-2 py-1 bg-slate-100 rounded text-slate-600 font-semibold">
                            {ph.label}
                          </span>
                          <input
                            type="tel"
                            value={ph.number}
                            onChange={(e) => {
                              const updated = [...(draft.additionalPhones || [])];
                              updated[idx]!.number = e.target.value;
                              setDraft({ ...draft, additionalPhones: updated });
                            }}
                            className="w-full text-xs border border-slate-200 rounded-lg p-1.5 bg-slate-50 font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const updated = (draft.additionalPhones || []).filter(
                                (_, i) => i !== idx,
                              );
                              setDraft({ ...draft, additionalPhones: updated });
                            }}
                            className="text-red-500 text-xs px-1"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Type
                        </label>
                        <select
                          value={draft.contactType || 'LEAD'}
                          onChange={(e) => setDraft({ ...draft, contactType: e.target.value })}
                          className="w-full text-xs border border-slate-200 rounded-lg p-2 bg-white"
                        >
                          <option value="LEAD">Lead</option>
                          <option value="CUSTOMER">Client</option>
                          <option value="PARTNER_MLM">Partenaire MLM</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Fuseau horaire
                        </label>
                        <input
                          type="text"
                          value={draft.timezone || 'Africa/Abidjan'}
                          onChange={(e) => setDraft({ ...draft, timezone: e.target.value })}
                          className="w-full text-xs border border-slate-200 rounded-lg p-2 bg-white"
                        />
                      </div>
                    </div>

                    {/* DND Box */}
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl mt-2">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <ShieldAlert className="w-3.5 h-3.5 text-teal-600" />
                          Ne Pas Déranger (NPD)
                        </span>
                        <label className="text-xs font-semibold text-slate-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={draft.dndSettingsJson?.all ?? false}
                            onChange={(e) => {
                              const v = e.target.checked;
                              setDraft({
                                ...draft,
                                dndSettingsJson: {
                                  all: v,
                                  email: v,
                                  sms: v,
                                  whatsapp: v,
                                  calls: v,
                                  inbound: v,
                                },
                              });
                            }}
                            className="rounded text-teal-600 focus:ring-teal-500 mr-1"
                          />
                          Tous
                        </label>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 text-xs text-slate-600">
                        {['email', 'sms', 'whatsapp', 'calls'].map((c) => (
                          <label
                            key={c}
                            className="flex items-center gap-1 cursor-pointer capitalize"
                          >
                            <input
                              type="checkbox"
                              checked={
                                (draft.dndSettingsJson as Record<string, boolean> | undefined)?.[
                                  c
                                ] ?? false
                              }
                              onChange={(e) =>
                                setDraft({
                                  ...draft,
                                  dndSettingsJson: {
                                    ...draft.dndSettingsJson,
                                    [c]: e.target.checked,
                                  },
                                })
                              }
                              className="rounded text-teal-600 focus:ring-teal-500"
                            />
                            {c === 'calls' ? 'Appels' : c}
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Accordéon 2: Informations générales */}
              <div className="border border-slate-100 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() =>
                    setOpenAccordions({ ...openAccordions, general: !openAccordions.general })
                  }
                  className="w-full bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-800 flex items-center justify-between"
                >
                  <span>INFORMATIONS GÉNÉRALES</span>
                  {openAccordions.general ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>

                {openAccordions.general && (
                  <div className="p-4 space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Entreprise
                      </label>
                      <input
                        type="text"
                        value={draft.company ?? ''}
                        onChange={(e) => setDraft({ ...draft, company: e.target.value })}
                        className="w-full text-xs border border-slate-200 rounded-lg p-2 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Poste / Fonction
                      </label>
                      <input
                        type="text"
                        value={draft.jobTitle ?? ''}
                        onChange={(e) => setDraft({ ...draft, jobTitle: e.target.value })}
                        className="w-full text-xs border border-slate-200 rounded-lg p-2 bg-white"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Section ACTIONS : Tags, Automatisations, Opportunités */}
              <div className="border border-slate-100 rounded-xl overflow-hidden">
                <div className="bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-800">
                  ACTIONS DU CONTACT
                </div>
                <div className="p-4 space-y-4">
                  {/* Tags */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Tags
                    </label>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {(draft.tags || []).map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-teal-50 text-teal-800 border border-teal-200 rounded-full text-xs font-semibold"
                        >
                          {t}
                          <button
                            type="button"
                            onClick={() => removeTag(t)}
                            className="hover:text-red-600 text-teal-600"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Nouveau tag..."
                        value={newTagInput}
                        onChange={(e) => setNewTagInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addTag(newTagInput);
                          }
                        }}
                        className="flex-1 text-xs border border-slate-200 rounded-lg p-1.5 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => addTag(newTagInput)}
                        className="px-3 py-1 bg-teal-600 text-white rounded-lg text-xs font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Opportunités liées */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-slate-700">
                        Opportunités liées
                      </label>
                      <span className="text-xs text-teal-700 font-bold">
                        {contact.deals.length}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {contact.deals.map((d) => (
                        <div
                          key={d.id}
                          className="p-2 border border-slate-100 rounded-lg bg-slate-50 text-xs flex justify-between items-center"
                        >
                          <span className="font-semibold text-slate-800">{d.title}</span>
                          <span className="font-bold text-teal-700">
                            {((d.valueCents ?? 0) / 100).toLocaleString('fr-FR')} {d.currency}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Section PORTAIL CLIENT */}
              <div className="border border-slate-100 rounded-xl overflow-hidden p-4 bg-teal-50/30">
                <h3 className="text-xs font-bold text-teal-900 mb-1">PORTAIL CLIENT</h3>
                <p className="text-xs text-slate-500 mb-2">
                  Accès aux formations et offres spéciales Syncrolum
                </p>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-xs font-semibold">
                  ✓ Espace Membre Actif
                </span>
              </div>
            </>
          ) : (
            /* Tab: ENTREPRISE */
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-3">
              <h3 className="font-bold text-slate-900 text-sm">
                {contact.companyRel?.name || contact.company || 'Aucune entreprise rattachée'}
              </h3>
              {contact.companyRel?.website && (
                <p>
                  Site Web :{' '}
                  <a
                    href={contact.companyRel.website}
                    target="_blank"
                    className="text-teal-600 underline"
                  >
                    {contact.companyRel.website}
                  </a>
                </p>
              )}
              {contact.companyRel?.phone && <p>Téléphone : {contact.companyRel.phone}</p>}
              {contact.companyRel?.email && <p>Email : {contact.companyRel.email}</p>}
            </div>
          )}
        </div>

        {/* ───────────────────────────────────────────────────────────── */}
        {/* COLONNE CENTRALE (5 cols) : FIL OMNICANAL & COMPOSITEUR        */}
        {/* ───────────────────────────────────────────────────────────── */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col min-h-[750px]">
          {/* Header Fil & Filtres */}
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-teal-600" />
              Fil d'activité unifié
            </h2>

            <div className="flex gap-1">
              {[
                { k: 'ALL', label: 'Tous' },
                { k: 'MESSAGES', label: 'Messages' },
                { k: 'SYSTEM', label: 'Système' },
                { k: 'NOTES', label: 'Notes' },
              ].map((f) => (
                <button
                  key={f.k}
                  type="button"
                  onClick={() => setTimelineFilter(f.k as 'ALL' | 'MESSAGES' | 'SYSTEM' | 'NOTES')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                    timelineFilter === f.k
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Timeline Feed */}
          <div className="p-4 flex-1 overflow-y-auto space-y-4 max-h-[500px]">
            {filteredTimeline.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs">
                Aucun événement dans le fil. Écrivez un message ci-dessous pour démarrer l'échange.
              </div>
            ) : (
              filteredTimeline.map((ev) => (
                <div key={ev.id} className="flex gap-3 text-xs">
                  <div className="mt-0.5">
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-white ${
                        ev.type === 'OPPORTUNITY'
                          ? 'bg-amber-500'
                          : ev.type === 'APPOINTMENT'
                            ? 'bg-teal-600'
                            : ev.type === 'TASK'
                              ? 'bg-blue-600'
                              : 'bg-emerald-600'
                      }`}
                    >
                      {ev.type === 'OPPORTUNITY' ? (
                        <Target className="w-3.5 h-3.5" />
                      ) : ev.type === 'APPOINTMENT' ? (
                        <Calendar className="w-3.5 h-3.5" />
                      ) : (
                        <MessageSquare className="w-3.5 h-3.5" />
                      )}
                    </span>
                  </div>

                  <div className="flex-1 bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-slate-900">{ev.title}</span>
                      <span className="text-slate-400 text-xs">
                        {new Date(ev.createdAt).toLocaleString('fr-FR', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    {ev.description && (
                      <p className="text-slate-600 mt-1 whitespace-pre-wrap">{ev.description}</p>
                    )}

                    {ev.type === 'OPPORTUNITY' && (
                      <div className="mt-2 pt-2 border-t border-slate-200/60 flex justify-end">
                        <Link
                          href="/app/opportunities"
                          className="inline-flex items-center gap-1 text-teal-700 font-bold hover:underline"
                        >
                          Voir l'opportunité
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Compositeur Omnicanal */}
          <div className="border-t border-slate-200 bg-slate-50/50 p-4 rounded-b-2xl">
            {/* Tabs Composer */}
            <div className="flex items-center gap-1 mb-3 border-b border-slate-200 pb-2">
              {[
                { k: 'SMS', label: 'SMS', icon: Smartphone },
                { k: 'WHATSAPP', label: 'WhatsApp', icon: MessageSquare },
                { k: 'EMAIL', label: 'Email', icon: Mail },
                { k: 'INTERNAL_NOTE', label: 'Commentaire interne', icon: FileText },
              ].map((c) => {
                const Icon = c.icon;
                const isActive = composerChannel === c.k;
                return (
                  <button
                    key={c.k}
                    type="button"
                    onClick={() =>
                      setComposerChannel(c.k as 'SMS' | 'WHATSAPP' | 'EMAIL' | 'INTERNAL_NOTE')
                    }
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      isActive
                        ? 'bg-teal-600 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-200/60'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {c.label}
                  </button>
                );
              })}
            </div>

            {/* Email Specific Inputs */}
            {composerChannel === 'EMAIL' && (
              <div className="space-y-2 mb-3">
                <input
                  type="text"
                  placeholder="Objet de l'email..."
                  value={composerSubject}
                  onChange={(e) => setComposerSubject(e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded-lg p-2 bg-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="CC (séparés par virgule)"
                    value={composerCc}
                    onChange={(e) => setComposerCc(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg p-1.5 bg-white"
                  />
                  <input
                    type="text"
                    placeholder="BCC (séparés par virgule)"
                    value={composerBcc}
                    onChange={(e) => setComposerBcc(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg p-1.5 bg-white"
                  />
                </div>
              </div>
            )}

            {/* Textarea */}
            <textarea
              rows={4}
              value={composerContent}
              onChange={(e) => setComposerContent(e.target.value)}
              placeholder={
                composerChannel === 'INTERNAL_NOTE'
                  ? 'Ajoutez une note interne visible uniquement par votre équipe...'
                  : `Tapez votre message ${composerChannel}...`
              }
              className="w-full text-xs border border-slate-300 rounded-xl p-3 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />

            {/* Bottom Bar: Stats + Buttons */}
            <div className="flex items-center justify-between mt-3">
              <span className="text-xs text-slate-400">
                {composerContent.length} car. •{' '}
                {composerContent.split(/\s+/).filter(Boolean).length} mots
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setComposerContent('');
                    setComposerSubject('');
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Effacer
                </button>

                <button
                  type="button"
                  disabled={composerSending || !composerContent.trim()}
                  onClick={handleSendMessage}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-sm transition"
                >
                  {composerSending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  Envoyer
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ───────────────────────────────────────────────────────────── */}
        {/* COLONNE DROITE (3 cols) : 7 PANNEAUX CONTEXTUELS               */}
        {/* ───────────────────────────────────────────────────────────── */}
        <div className="lg:col-span-3 bg-white border border-slate-200 rounded-2xl shadow-sm p-4 space-y-4">
          {/* Bar of 7 Icons */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            {[
              { id: 'ACTIVITY', icon: Clock, title: 'Activité' },
              { id: 'TASKS', icon: ListChecks, title: 'Tâches' },
              { id: 'NOTES', icon: FileText, title: 'Notes' },
              { id: 'APPOINTMENTS', icon: Calendar, title: 'Rendez-vous' },
              { id: 'DOCUMENTS', icon: Paperclip, title: 'Documents' },
              { id: 'PAYMENTS', icon: CreditCard, title: 'Paiements' },
              { id: 'ASSOCIATIONS', icon: Layers, title: 'Associations' },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = rightPanel === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() =>
                    setRightPanel(
                      tab.id as
                        | 'ACTIVITY'
                        | 'TASKS'
                        | 'NOTES'
                        | 'APPOINTMENTS'
                        | 'DOCUMENTS'
                        | 'PAYMENTS'
                        | 'ASSOCIATIONS',
                    )
                  }
                  title={tab.title}
                  className={`p-2 rounded-xl transition ${
                    isActive
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              );
            })}
          </div>

          {/* Contextual Panel Content */}
          {rightPanel === 'ACTIVITY' && (
            <div className="text-xs space-y-3">
              <h3 className="font-bold text-slate-800">Résumé d'activité</h3>
              <p className="text-slate-500">
                Dernière interaction enregistrée :{' '}
                {contact.lastActivityAt
                  ? new Date(contact.lastActivityAt).toLocaleString('fr-FR')
                  : 'Aucune'}
              </p>
            </div>
          )}

          {rightPanel === 'TASKS' && (
            <div className="text-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-800">Tâches ({contact.tasks.length})</h3>
                <span className="text-xs text-teal-600 font-semibold cursor-pointer">
                  + Ajouter
                </span>
              </div>
              <div className="space-y-2">
                {contact.tasks.length === 0 ? (
                  <p className="text-slate-400">Aucune tâche en attente.</p>
                ) : (
                  contact.tasks.map((t) => (
                    <div key={t.id} className="p-2 border border-slate-100 rounded-lg bg-slate-50">
                      <p className="font-semibold text-slate-800">{t.title}</p>
                      <p className="text-slate-500 mt-0.5">Statut : {t.status}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {rightPanel === 'DOCUMENTS' && (
            <div className="text-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-800">Documents ({contact.documents.length})</h3>
                <button
                  type="button"
                  onClick={() => setShowAddDocModal(true)}
                  className="text-xs text-teal-600 hover:underline font-semibold"
                >
                  + Ajouter
                </button>
              </div>

              {/* Filters */}
              <div className="flex gap-1">
                {['ALL', 'INTERNAL', 'SENT', 'RECEIVED'].map((df) => (
                  <button
                    key={df}
                    type="button"
                    onClick={() => setDocFilter(df as 'ALL' | 'INTERNAL' | 'SENT' | 'RECEIVED')}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      docFilter === df ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {df === 'ALL' ? 'Tous' : df}
                  </button>
                ))}
              </div>

              <div className="space-y-2 mt-2">
                {contact.documents
                  .filter((d) => docFilter === 'ALL' || d.direction === docFilter)
                  .map((doc) => (
                    <div
                      key={doc.id}
                      className="p-2 border border-slate-200 rounded-lg flex items-center justify-between"
                    >
                      <div className="truncate pr-2">
                        <p className="font-semibold text-slate-800 truncate">{doc.title}</p>
                        <p className="text-[10px] text-slate-400">{doc.direction}</p>
                      </div>
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        className="text-teal-600 hover:underline"
                      >
                        Ouvrir
                      </a>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {rightPanel === 'PAYMENTS' && (
            <div className="text-xs space-y-2">
              <h3 className="font-bold text-slate-800">Historique des paiements</h3>
              <p className="text-slate-400">
                Aucune transaction directe enregistrée pour ce contact.
              </p>
            </div>
          )}

          {rightPanel === 'ASSOCIATIONS' && (
            <div className="text-xs space-y-2">
              <h3 className="font-bold text-slate-800">Associations & Parrainage</h3>
              <p className="text-slate-500">
                Entreprise : {contact.companyRel?.name || contact.company || 'Aucune'}
              </p>
              <p className="text-slate-500">Rôle MLM : {contact.contactType || 'LEAD'}</p>
            </div>
          )}
        </div>
      </div>

      {/* CONFIRM DELETE MODAL */}
      <ConfirmDelete
        open={deleting}
        itemLabel={displayName}
        onConfirm={handleDelete}
        onClose={() => setDeleting(false)}
      />

      {/* MODAL AJOUTER UN DOCUMENT */}
      {showAddDocModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-sm w-full p-5 shadow-2xl">
            <h3 className="text-sm font-bold text-slate-900 mb-1">Attacher un document</h3>
            <p className="text-xs text-slate-500 mb-3">
              Ajoutez un lien vers une pièce jointe ou un contrat
            </p>

            <form onSubmit={handleAddDocument} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Titre du document *
                </label>
                <input
                  type="text"
                  required
                  value={newDocTitle}
                  onChange={(e) => setNewDocTitle(e.target.value)}
                  className="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white"
                  placeholder="ex. Contrat de prestation"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  URL du document *
                </label>
                <input
                  type="url"
                  required
                  value={newDocUrl}
                  onChange={(e) => setNewDocUrl(e.target.value)}
                  className="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white"
                  placeholder="https://..."
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Direction</label>
                <select
                  value={newDocDirection}
                  onChange={(e) =>
                    setNewDocDirection(e.target.value as 'INTERNAL' | 'SENT' | 'RECEIVED')
                  }
                  className="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white"
                >
                  <option value="INTERNAL">Interne</option>
                  <option value="SENT">Envoyé</option>
                  <option value="RECEIVED">Reçu</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddDocModal(false)}
                  className="px-3 py-1.5 border rounded-lg text-xs"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold"
                >
                  Attacher
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
