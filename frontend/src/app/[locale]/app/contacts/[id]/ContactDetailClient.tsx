'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api';
import { ConfirmDelete } from '@/components/ui/Modal';
import {
  ArrowLeft,
  Mail,
  Phone,
  Building2,
  Briefcase,
  Save,
  Trash2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Target,
  FileText,
  ListChecks,
  User as UserIcon,
} from 'lucide-react';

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

type Contact = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  company: string | null;
  jobTitle: string | null;
  stage: Stage;
  notes: string | null;
  tags: string[];
  source: string | null;
  customFields: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  _count: { deals: number; submissions: number; tasks: number };
  submissions: FormSubmission[];
  deals: DealSummary[];
  tasks: TaskSummary[];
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
  LEAD: 'bg-indigo-100 text-indigo-800',
  PROSPECT: 'bg-amber-100 text-amber-800',
  CUSTOMER: 'bg-success/10 text-success',
  CHURNED: 'bg-ink-100 text-ink-600',
};

export function ContactDetailClient({ contactId }: { contactId: string }) {
  const [contact, setContact] = useState<Contact | null>(null);
  const [fieldDefs, setFieldDefs] = useState<CustomFieldDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<Toast>(null);
  const [draft, setDraft] = useState<Partial<Contact> | null>(null);
  const [customValues, setCustomValues] = useState<Record<string, string>>({});

  function flash(t: Toast) {
    setToast(t);
    if (t) window.setTimeout(() => setToast(null), 3500);
  }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [c, cf] = await Promise.all([
        api<{ contact: Contact }>(`/api/syncrolum/contacts/${contactId}`),
        api<{ items: CustomFieldDef[] }>('/api/syncrolum/custom-fields').catch(() => ({
          items: [],
        })),
      ]);
      setContact(c.contact);
      setDraft({
        firstName: c.contact.firstName,
        lastName: c.contact.lastName,
        email: c.contact.email,
        phone: c.contact.phone,
        company: c.contact.company,
        jobTitle: c.contact.jobTitle,
        stage: c.contact.stage,
        notes: c.contact.notes,
      });
      setFieldDefs(cf.items);
      // Hydrate custom field inputs as strings; empty for missing.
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

  async function save() {
    if (!draft) return;
    setSaving(true);
    try {
      // Build customFields map, dropping empty strings (treat as "unset").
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
        body: {
          firstName: draft.firstName ?? null,
          lastName: draft.lastName ?? null,
          email: draft.email ?? null,
          phone: draft.phone ?? null,
          company: draft.company ?? null,
          jobTitle: draft.jobTitle ?? null,
          stage: draft.stage,
          notes: draft.notes ?? null,
          customFields,
        },
      });
      flash({ kind: 'success', text: 'Contact enregistré.' });
      void load();
    } catch (err) {
      let msg = 'Enregistrement impossible.';
      if (err instanceof ApiError && err.code === 'VALIDATION_FAILED')
        msg = 'Un champ est invalide (email ?).';
      flash({ kind: 'error', text: msg });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    try {
      await api(`/api/syncrolum/contacts/${contactId}`, { method: 'DELETE' });
      window.location.assign('/app/contacts');
    } catch {
      flash({ kind: 'error', text: 'Suppression impossible.' });
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[200px] items-center justify-center p-8 text-ink-500">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }
  if (!contact || !draft) {
    return (
      <div className="p-8">
        <div className="card p-6 text-center text-ink-700">
          Contact introuvable.{' '}
          <Link href="/app/contacts" className="font-medium text-brand-700 hover:underline">
            Retour à la liste
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <Link
        href="/app/contacts"
        className="inline-flex items-center gap-1 text-sm text-ink-500 hover:text-ink-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Tous les contacts
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-brand-700 text-xl font-bold text-white">
            {(displayName[0] ?? '?').toUpperCase()}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-ink-900">{displayName}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-500">
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${STAGE_COLOR[contact.stage]}`}
              >
                {STAGE_LABEL[contact.stage]}
              </span>
              {contact.source && <span>Source : {contact.source}</span>}
              <span>Créé le {new Date(contact.createdAt).toLocaleDateString('fr-FR')}</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setDeleting(true)} className="btn btn-secondary">
            <Trash2 className="h-4 w-4" />
            Supprimer
          </button>
          <button type="button" onClick={save} disabled={saving} className="btn btn-primary">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Enregistrer
          </button>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className={`mt-5 flex items-center gap-2 rounded-md px-3 py-2 text-sm ${
            toast.kind === 'success' ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'
          }`}
        >
          {toast.kind === 'success' ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          {toast.text}
        </div>
      )}

      <div className="mt-7 grid gap-6 lg:grid-cols-3">
        {/* Left column — core identity + custom fields */}
        <div className="space-y-6 lg:col-span-2">
          <section className="card p-6">
            <h2 className="text-lg font-semibold text-ink-900">Identité</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Prénom" icon={<UserIcon className="h-4 w-4" />}>
                <input
                  className="input"
                  value={draft.firstName ?? ''}
                  onChange={(e) => setDraft((d) => ({ ...d!, firstName: e.target.value }))}
                  maxLength={120}
                />
              </Field>
              <Field label="Nom" icon={<UserIcon className="h-4 w-4" />}>
                <input
                  className="input"
                  value={draft.lastName ?? ''}
                  onChange={(e) => setDraft((d) => ({ ...d!, lastName: e.target.value }))}
                  maxLength={120}
                />
              </Field>
              <Field label="Email" icon={<Mail className="h-4 w-4" />}>
                <input
                  type="email"
                  className="input"
                  value={draft.email ?? ''}
                  onChange={(e) => setDraft((d) => ({ ...d!, email: e.target.value }))}
                  maxLength={200}
                />
              </Field>
              <Field label="Téléphone" icon={<Phone className="h-4 w-4" />}>
                <input
                  type="tel"
                  className="input"
                  value={draft.phone ?? ''}
                  onChange={(e) => setDraft((d) => ({ ...d!, phone: e.target.value }))}
                  maxLength={40}
                />
              </Field>
              <Field label="Entreprise" icon={<Building2 className="h-4 w-4" />}>
                <input
                  className="input"
                  value={draft.company ?? ''}
                  onChange={(e) => setDraft((d) => ({ ...d!, company: e.target.value }))}
                  maxLength={200}
                />
              </Field>
              <Field label="Fonction" icon={<Briefcase className="h-4 w-4" />}>
                <input
                  className="input"
                  value={draft.jobTitle ?? ''}
                  onChange={(e) => setDraft((d) => ({ ...d!, jobTitle: e.target.value }))}
                  maxLength={200}
                />
              </Field>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-ink-800">Étape CRM</label>
                <select
                  className="input"
                  value={draft.stage}
                  onChange={(e) => setDraft((d) => ({ ...d!, stage: e.target.value as Stage }))}
                >
                  {(Object.keys(STAGE_LABEL) as Stage[]).map((s) => (
                    <option key={s} value={s}>
                      {STAGE_LABEL[s]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-ink-800">Notes</label>
                <textarea
                  className="input"
                  rows={4}
                  value={draft.notes ?? ''}
                  onChange={(e) => setDraft((d) => ({ ...d!, notes: e.target.value }))}
                  maxLength={5000}
                />
              </div>
            </div>
          </section>

          {fieldDefs.length > 0 && (
            <section className="card p-6">
              <h2 className="text-lg font-semibold text-ink-900">Propriétés personnalisées</h2>
              <p className="mt-1 text-xs text-ink-500">
                Les champs définis dans{' '}
                <Link href="/app/properties" className="text-brand-700 hover:underline">
                  Propriétés
                </Link>
                .
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {fieldDefs
                  .sort((a, b) => a.position - b.position)
                  .map((def) => (
                    <div key={def.id}>
                      <label className="mb-1 block text-sm font-medium text-ink-800">
                        {def.label}
                        {def.requiredField && <span className="ml-1 text-danger">*</span>}
                      </label>
                      {def.type === 'select' ? (
                        <select
                          className="input"
                          value={customValues[def.slug] ?? ''}
                          onChange={(e) =>
                            setCustomValues((v) => ({ ...v, [def.slug]: e.target.value }))
                          }
                        >
                          <option value="">—</option>
                          {(def.options ?? []).map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : def.type === 'date' ? (
                        <input
                          type="date"
                          className="input"
                          value={customValues[def.slug] ?? ''}
                          onChange={(e) =>
                            setCustomValues((v) => ({ ...v, [def.slug]: e.target.value }))
                          }
                        />
                      ) : def.type === 'number' ? (
                        <input
                          type="number"
                          className="input"
                          value={customValues[def.slug] ?? ''}
                          onChange={(e) =>
                            setCustomValues((v) => ({ ...v, [def.slug]: e.target.value }))
                          }
                        />
                      ) : def.type === 'url' ? (
                        <input
                          type="url"
                          className="input"
                          placeholder="https://…"
                          value={customValues[def.slug] ?? ''}
                          onChange={(e) =>
                            setCustomValues((v) => ({ ...v, [def.slug]: e.target.value }))
                          }
                        />
                      ) : (
                        <input
                          type="text"
                          className="input"
                          value={customValues[def.slug] ?? ''}
                          onChange={(e) =>
                            setCustomValues((v) => ({ ...v, [def.slug]: e.target.value }))
                          }
                        />
                      )}
                    </div>
                  ))}
              </div>
            </section>
          )}
        </div>

        {/* Right column — related activity (deals, submissions, tasks) */}
        <div className="space-y-6">
          <RelatedList
            icon={<Target className="h-4 w-4" />}
            title={`Opportunités (${contact._count.deals})`}
            items={contact.deals.map((d) => ({
              key: d.id,
              primary: d.title,
              secondary: d.valueCents
                ? `${(d.valueCents / 100).toFixed(2)} ${d.currency ?? ''}`.trim()
                : (d.stage?.name ?? '—'),
            }))}
            emptyLabel="Pas d'opportunité"
          />
          <RelatedList
            icon={<FileText className="h-4 w-4" />}
            title={`Soumissions (${contact._count.submissions})`}
            items={contact.submissions.map((s) => ({
              key: s.id,
              primary: s.form.name,
              secondary: new Date(s.createdAt).toLocaleDateString('fr-FR'),
            }))}
            emptyLabel="Pas de soumission"
          />
          <RelatedList
            icon={<ListChecks className="h-4 w-4" />}
            title={`Tâches (${contact._count.tasks})`}
            items={contact.tasks.map((t) => ({
              key: t.id,
              primary: t.title,
              secondary: t.dueAt ? new Date(t.dueAt).toLocaleDateString('fr-FR') : t.status,
            }))}
            emptyLabel="Pas de tâche"
          />
        </div>
      </div>

      <ConfirmDelete
        open={deleting}
        onClose={() => setDeleting(false)}
        onConfirm={handleDelete}
        itemLabel={displayName}
      />
    </div>
  );
}

function Field({
  label,
  icon,
  children,
}: {
  label: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1 flex items-center gap-1.5 text-sm font-medium text-ink-800">
        {icon && <span className="text-ink-400">{icon}</span>}
        {label}
      </label>
      {children}
    </div>
  );
}

function RelatedList({
  icon,
  title,
  items,
  emptyLabel,
}: {
  icon: React.ReactNode;
  title: string;
  items: Array<{ key: string; primary: string; secondary: string }>;
  emptyLabel: string;
}) {
  return (
    <section className="card p-5">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-ink-900">
        <span className="text-ink-400">{icon}</span>
        {title}
      </h3>
      {items.length === 0 ? (
        <p className="mt-3 text-xs text-ink-500">{emptyLabel}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {items.map((i) => (
            <li key={i.key} className="rounded-md border border-ink-100 bg-ink-50/50 px-3 py-2">
              <p className="truncate text-sm text-ink-900">{i.primary}</p>
              <p className="truncate text-xs text-ink-500">{i.secondary}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
