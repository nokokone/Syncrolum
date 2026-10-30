'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import {
  Zap,
  Plus,
  Trash2,
  Play,
  Pause,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';

type Automation = {
  id: string;
  name: string;
  trigger: string;
  triggerConfig: Record<string, unknown>;
  action: string;
  actionConfig: Record<string, unknown>;
  enabled: boolean;
  runCount: number;
  lastRunAt: string | null;
  _count: { runs: number };
  runs: Array<{ createdAt: string; status: string }>;
};

type TriggerDef = {
  slug: string;
  label: string;
  description: string;
  allowsStageMatcher?: boolean;
  allowsFormMatcher?: boolean;
};
type FieldDef = {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'number' | 'select';
  options?: string[];
  required?: boolean;
  placeholder?: string;
};
type ActionDef = {
  slug: string;
  label: string;
  description: string;
  fields: FieldDef[];
};

export function AutomationsClient() {
  const [items, setItems] = useState<Automation[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [deleting, setDeleting] = useState<Automation | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ items: Automation[] }>('/api/syncrolum/automations');
      setItems(data.items);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggle(a: Automation) {
    setItems((xs) => xs.map((x) => (x.id === a.id ? { ...x, enabled: !a.enabled } : x)));
    try {
      await api(`/api/syncrolum/automations/${a.id}`, {
        method: 'PATCH',
        body: { enabled: !a.enabled },
      });
    } catch {
      setItems((xs) => xs.map((x) => (x.id === a.id ? { ...x, enabled: a.enabled } : x)));
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      await api(`/api/syncrolum/automations/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      void load();
    } catch {
      /* silent */
    }
  }

  return (
    <div className="p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-lg">
            <Zap className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-ink-900">Automatisations</h1>
            <p className="mt-1 text-sm text-ink-600">
              Déclencheurs → actions. Réagissez automatiquement aux événements CRM.
            </p>
          </div>
        </div>
        <button type="button" onClick={() => setShowForm(true)} className="btn btn-primary">
          <Plus className="h-4 w-4" />
          Nouvelle règle
        </button>
      </div>

      {loading ? (
        <div className="card mt-7 p-12 text-center text-ink-500">Chargement…</div>
      ) : items.length === 0 ? (
        <div className="card mt-7 flex flex-col items-center justify-center p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-700">
            <Zap className="h-6 w-6" />
          </div>
          <h2 className="mt-5 text-lg font-semibold text-ink-900">Aucune règle d'automatisation</h2>
          <p className="mt-2 max-w-md text-sm text-ink-600">
            Créez votre première règle pour envoyer automatiquement un email aux nouveaux contacts,
            créer une tâche quand un deal est gagné, etc.
          </p>
          <button type="button" onClick={() => setShowForm(true)} className="btn btn-primary mt-6">
            <Plus className="h-4 w-4" />
            Créer ma première règle
          </button>
        </div>
      ) : (
        <ul className="mt-7 space-y-2">
          {items.map((a) => (
            <li key={a.id} className="card group p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate text-base font-semibold text-ink-900">{a.name}</h3>
                    {a.enabled ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
                        <CheckCircle2 className="h-3 w-3" /> Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-ink-100 px-2 py-0.5 text-xs font-medium text-ink-500">
                        <Pause className="h-3 w-3" /> En pause
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                    <span className="rounded-md bg-brand-50 px-2 py-1 font-medium text-brand-800">
                      {a.trigger.replace(/_/g, ' ')}
                    </span>
                    <ArrowRight className="h-4 w-4 text-ink-400" />
                    <span className="rounded-md bg-amber-50 px-2 py-1 font-medium text-amber-800">
                      {a.action.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-ink-500">
                    {a.runCount} exécution(s)
                    {a.lastRunAt &&
                      ` · dernière le ${new Date(a.lastRunAt).toLocaleString('fr-FR')}`}
                    {a.runs[0]?.status === 'FAILED' && (
                      <span className="ml-2 inline-flex items-center gap-1 text-danger">
                        <AlertCircle className="h-3 w-3" />
                        échec récent
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggle(a)}
                    className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                      a.enabled
                        ? 'border-ink-200 text-ink-700 hover:bg-ink-50'
                        : 'border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100'
                    }`}
                  >
                    {a.enabled ? (
                      <>
                        <Pause className="mr-1 inline h-3 w-3" /> Mettre en pause
                      </>
                    ) : (
                      <>
                        <Play className="mr-1 inline h-3 w-3" /> Activer
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(a)}
                    className="rounded-md p-2 text-ink-500 hover:bg-danger/10 hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <AutomationWizard
        open={showForm}
        onClose={() => setShowForm(false)}
        onSaved={() => {
          setShowForm(false);
          void load();
        }}
      />
      <ConfirmDelete
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        itemLabel={deleting?.name || 'cette règle'}
      />
    </div>
  );
}

function AutomationWizard({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [triggers, setTriggers] = useState<TriggerDef[]>([]);
  const [actions, setActions] = useState<ActionDef[]>([]);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState('');
  const [triggerSlug, setTriggerSlug] = useState<string>('');
  const [actionSlug, setActionSlug] = useState<string>('');
  const [actionValues, setActionValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setName('');
    setTriggerSlug('');
    setActionSlug('');
    setActionValues({});
    setError(null);
    api<{ triggers: TriggerDef[]; actions: ActionDef[] }>('/api/syncrolum/automation-catalog')
      .then((r) => {
        setTriggers(r.triggers);
        setActions(r.actions);
      })
      .catch(() => {
        /* silent */
      });
  }, [open]);

  const selectedAction = actions.find((a) => a.slug === actionSlug);

  async function submit() {
    setSaving(true);
    setError(null);
    try {
      // Build actionConfig with correct types (dueInHours → number).
      const actionConfig: Record<string, unknown> = {};
      if (selectedAction) {
        for (const field of selectedAction.fields) {
          const value = actionValues[field.key];
          if (value === undefined || value === '') continue;
          actionConfig[field.key] = field.type === 'number' ? Number(value) : value;
        }
      }
      await api('/api/syncrolum/automations', {
        method: 'POST',
        body: {
          name: name || `${triggerSlug} → ${actionSlug}`,
          trigger: triggerSlug,
          action: actionSlug,
          actionConfig,
          enabled: true,
        },
      });
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? `Erreur: ${err.code}` : 'Une erreur est survenue.');
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Nouvelle automatisation" maxWidth="xl">
      <div className="mb-5 flex items-center gap-2 text-xs font-medium">
        {([1, 2, 3] as const).map((s) => (
          <div key={s} className="flex items-center gap-2">
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full ${
                step === s
                  ? 'bg-brand-600 text-white'
                  : step > s
                    ? 'bg-success text-white'
                    : 'bg-ink-100 text-ink-500'
              }`}
            >
              {step > s ? '✓' : s}
            </span>
            <span className={step === s ? 'text-ink-900' : 'text-ink-500'}>
              {s === 1 ? 'Quand ?' : s === 2 ? 'Alors ?' : 'Détails'}
            </span>
            {s < 3 && <span className="mx-2 h-px w-6 bg-ink-200" />}
          </div>
        ))}
      </div>

      {step === 1 && (
        <div>
          <label className="mb-2 block text-sm font-medium text-ink-800">
            Quand quoi se passe-t-il ?
          </label>
          <div className="grid gap-2">
            {triggers.map((t) => (
              <button
                key={t.slug}
                type="button"
                onClick={() => setTriggerSlug(t.slug)}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  triggerSlug === t.slug
                    ? 'border-brand-500 bg-brand-50'
                    : 'border-ink-200 hover:border-brand-300'
                }`}
              >
                <p className="text-sm font-semibold text-ink-900">{t.label}</p>
                <p className="mt-0.5 text-xs text-ink-600">{t.description}</p>
              </button>
            ))}
          </div>
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              disabled={!triggerSlug}
              onClick={() => setStep(2)}
              className="btn btn-primary"
            >
              Suivant <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div>
          <label className="mb-2 block text-sm font-medium text-ink-800">
            Alors on fait quoi ?
          </label>
          <div className="grid gap-2">
            {actions.map((a) => (
              <button
                key={a.slug}
                type="button"
                onClick={() => setActionSlug(a.slug)}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  actionSlug === a.slug
                    ? 'border-brand-500 bg-brand-50'
                    : 'border-ink-200 hover:border-brand-300'
                }`}
              >
                <p className="text-sm font-semibold text-ink-900">{a.label}</p>
                <p className="mt-0.5 text-xs text-ink-600">{a.description}</p>
              </button>
            ))}
          </div>
          <div className="mt-5 flex justify-between">
            <button type="button" onClick={() => setStep(1)} className="btn btn-ghost">
              ← Retour
            </button>
            <button
              type="button"
              disabled={!actionSlug}
              onClick={() => setStep(3)}
              className="btn btn-primary"
            >
              Suivant <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {step === 3 && selectedAction && (
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Nom de la règle</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={`${triggerSlug} → ${actionSlug}`}
              className="input"
            />
          </div>
          {selectedAction.fields.map((f) => (
            <div key={f.key}>
              <label className="mb-1 block text-sm font-medium text-ink-800">
                {f.label}
                {f.required && <span className="ml-1 text-danger">*</span>}
              </label>
              {f.type === 'textarea' ? (
                <textarea
                  value={actionValues[f.key] ?? ''}
                  onChange={(e) => setActionValues({ ...actionValues, [f.key]: e.target.value })}
                  placeholder={f.placeholder}
                  rows={5}
                  className="input resize-y font-mono text-xs"
                />
              ) : f.type === 'select' ? (
                <select
                  value={actionValues[f.key] ?? ''}
                  onChange={(e) => setActionValues({ ...actionValues, [f.key]: e.target.value })}
                  className="input"
                >
                  <option value="">— choisir —</option>
                  {(f.options || []).map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={f.type === 'number' ? 'number' : 'text'}
                  value={actionValues[f.key] ?? ''}
                  onChange={(e) => setActionValues({ ...actionValues, [f.key]: e.target.value })}
                  placeholder={f.placeholder}
                  className="input"
                />
              )}
            </div>
          ))}

          {error && (
            <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>
          )}

          <div className="flex justify-between pt-2">
            <button type="button" onClick={() => setStep(2)} className="btn btn-ghost">
              ← Retour
            </button>
            <button type="button" onClick={submit} disabled={saving} className="btn btn-primary">
              {saving ? 'Création…' : 'Activer la règle'}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
