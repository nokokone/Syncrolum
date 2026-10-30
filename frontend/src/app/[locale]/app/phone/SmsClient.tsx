'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import {
  Phone,
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Send,
  ShieldCheck,
  Power,
  Globe2,
  List,
  Settings2,
  ChevronUp,
  ChevronDown,
  RefreshCw,
} from 'lucide-react';

type CredentialField = {
  key: string;
  label: string;
  type: 'text' | 'password' | 'textarea';
  required: boolean;
  placeholder?: string;
  helpText?: string;
};
type ProviderDescriptor = {
  key: string;
  name: string;
  tagline: string;
  docsUrl: string;
  fromAddressLabel: string;
  coverageHint?: string;
  credentialFields: CredentialField[];
};

type ProviderConfig = {
  id: string;
  providerKey: string;
  name: string;
  fromAddress: string | null;
  allowedCountries: string[];
  priority: number;
  isActive: boolean;
  totalSent: number;
  totalFailed: number;
  lastSendAt: string | null;
  lastErrorAt: string | null;
  lastErrorMessage: string | null;
  createdAt: string;
};

type RoutingRule = {
  id: string;
  country: string;
  providers: Array<{
    id: string;
    name: string;
    providerKey: string;
    isActive: boolean;
    position: number;
  }>;
};

type SmsLog = {
  id: string;
  toNumber: string;
  fromNumber: string | null;
  country: string | null;
  body: string;
  status: 'PENDING' | 'SENT' | 'FAILED' | 'NO_ROUTE';
  attempts: number;
  errorMessage: string | null;
  providerMessageId: string | null;
  createdAt: string;
  provider: { id: string; name: string; key: string } | null;
};

type Toast = { kind: 'success' | 'error' | 'info'; text: string } | null;

const COUNTRY_OPTIONS = [
  'DEFAULT',
  'SN',
  'CI',
  'ML',
  'BF',
  'TG',
  'BJ',
  'CM',
  'GA',
  'CG',
  'CD',
  'NE',
  'MG',
  'MA',
  'DZ',
  'TN',
  'NG',
  'KE',
  'ZA',
  'FR',
  'BE',
  'CH',
  'DE',
  'GB',
  'US',
];

const COUNTRY_LABELS: Record<string, string> = {
  DEFAULT: 'Par défaut (fallback global)',
  SN: 'Sénégal',
  CI: "Côte d'Ivoire",
  ML: 'Mali',
  BF: 'Burkina Faso',
  TG: 'Togo',
  BJ: 'Bénin',
  CM: 'Cameroun',
  GA: 'Gabon',
  CG: 'Congo',
  CD: 'RD Congo',
  NE: 'Niger',
  MG: 'Madagascar',
  MA: 'Maroc',
  DZ: 'Algérie',
  TN: 'Tunisie',
  NG: 'Nigéria',
  KE: 'Kenya',
  ZA: 'Afrique du Sud',
  FR: 'France',
  BE: 'Belgique',
  CH: 'Suisse',
  DE: 'Allemagne',
  GB: 'Royaume-Uni',
  US: 'États-Unis / Canada',
};

type Tab = 'providers' | 'routing' | 'logs';

export function SmsClient({ encryptionConfigured }: { encryptionConfigured: boolean }) {
  const [tab, setTab] = useState<Tab>('providers');
  const [toast, setToast] = useState<Toast>(null);
  function flash(t: Toast) {
    setToast(t);
    if (t) window.setTimeout(() => setToast(null), 4000);
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-start gap-4 border-b border-ink-200 pb-6">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-700 text-white shadow-lg">
          <Phone className="h-7 w-7" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold text-ink-900">SMS multi-fournisseurs</h1>
          <p className="mt-1 max-w-3xl text-sm text-ink-600">
            Branchez un ou plusieurs opérateurs SMS (Twilio, Vonage, MessageBird, Infobip, Orange,
            Africa's Talking, Termii, ou n'importe quelle API HTTP). Choisissez par pays le route
            principal + une liste de fallback — nous basculons automatiquement sur le suivant si une
            route échoue.
          </p>
        </div>
      </div>

      {!encryptionConfigured && (
        <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>Chiffrement non configuré :</strong> ajoutez la variable d'environnement{' '}
          <code className="rounded bg-amber-100 px-1">ENCRYPTION_KEY</code> (clé AES-256 base64, 32
          octets). Sans elle, les identifiants des fournisseurs ne peuvent pas être stockés en toute
          sécurité.
        </div>
      )}

      {toast && (
        <div
          role="status"
          className={`mt-5 flex items-center gap-2 rounded-md px-3 py-2 text-sm ${
            toast.kind === 'success'
              ? 'bg-success/10 text-success'
              : toast.kind === 'error'
                ? 'bg-danger/10 text-danger'
                : 'bg-brand-50 text-brand-700'
          }`}
        >
          {toast.kind === 'success' ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : toast.kind === 'error' ? (
            <AlertCircle className="h-4 w-4" />
          ) : (
            <Settings2 className="h-4 w-4" />
          )}
          {toast.text}
        </div>
      )}

      {/* Tabs */}
      <div className="mt-6 flex gap-1 rounded-lg bg-ink-100 p-1">
        <TabBtn active={tab === 'providers'} onClick={() => setTab('providers')}>
          <Settings2 className="h-4 w-4" /> Fournisseurs
        </TabBtn>
        <TabBtn active={tab === 'routing'} onClick={() => setTab('routing')}>
          <Globe2 className="h-4 w-4" /> Routage par pays
        </TabBtn>
        <TabBtn active={tab === 'logs'} onClick={() => setTab('logs')}>
          <List className="h-4 w-4" /> Journal d'envois
        </TabBtn>
      </div>

      <div className="mt-6">
        {tab === 'providers' && (
          <ProvidersTab flash={flash} encryptionConfigured={encryptionConfigured} />
        )}
        {tab === 'routing' && <RoutingTab flash={flash} />}
        {tab === 'logs' && <LogsTab />}
      </div>
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition ${
        active ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-600 hover:text-ink-900'
      }`}
    >
      {children}
    </button>
  );
}

// -------------------- Providers tab --------------------
function ProvidersTab({
  flash,
  encryptionConfigured,
}: {
  flash: (t: Toast) => void;
  encryptionConfigured: boolean;
}) {
  const [items, setItems] = useState<ProviderConfig[]>([]);
  const [catalog, setCatalog] = useState<ProviderDescriptor[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [deleting, setDeleting] = useState<ProviderConfig | null>(null);
  const [testing, setTesting] = useState<ProviderConfig | null>(null);
  const [verifying, setVerifying] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ items: ProviderConfig[]; catalog: ProviderDescriptor[] }>(
        '/api/syncrolum/sms-providers',
      );
      setItems(data.items);
      setCatalog(data.catalog);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function toggleActive(id: string, isActive: boolean) {
    try {
      await api(`/api/syncrolum/sms-providers/${id}`, {
        method: 'PATCH',
        body: { isActive: !isActive },
      });
      void load();
    } catch {
      flash({ kind: 'error', text: 'Modification impossible.' });
    }
  }

  async function verify(id: string) {
    setVerifying(id);
    try {
      const res = await api<{ ok: boolean; error?: string; checked: boolean }>(
        `/api/syncrolum/sms-providers/${id}/verify`,
        { method: 'POST' },
      );
      if (!res.checked)
        flash({ kind: 'info', text: 'Ce fournisseur ne propose pas de check live.' });
      else if (res.ok) flash({ kind: 'success', text: 'Identifiants valides ✓' });
      else flash({ kind: 'error', text: res.error ?? 'Échec de vérification.' });
    } catch {
      flash({ kind: 'error', text: 'Vérification impossible.' });
    } finally {
      setVerifying(null);
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      await api(`/api/syncrolum/sms-providers/${deleting.id}`, { method: 'DELETE' });
      flash({ kind: 'success', text: 'Fournisseur supprimé.' });
      setDeleting(null);
      void load();
    } catch {
      flash({ kind: 'error', text: 'Suppression impossible.' });
    }
  }

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm text-ink-600">
          {items.length} fournisseur{items.length > 1 ? 's' : ''} configuré
          {items.length > 1 ? 's' : ''}.
        </p>
        <button
          type="button"
          onClick={() => setShowNew(true)}
          disabled={!encryptionConfigured}
          className="btn btn-primary"
        >
          <Plus className="h-4 w-4" />
          Ajouter un fournisseur
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12 text-ink-500">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-ink-300 bg-ink-50 p-10 text-center">
          <Phone className="mx-auto h-10 w-10 text-ink-400" />
          <p className="mt-4 text-sm font-medium text-ink-900">Aucun fournisseur SMS</p>
          <p className="mt-1 text-sm text-ink-600">
            Ajoutez-en au moins un pour envoyer des SMS depuis votre CRM.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((p) => {
            const descriptor = catalog.find((c) => c.key === p.providerKey);
            return (
              <li key={p.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-ink-900">{p.name}</p>
                      <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
                        {descriptor?.name ?? p.providerKey}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                          p.isActive ? 'bg-success/10 text-success' : 'bg-ink-100 text-ink-500'
                        }`}
                      >
                        <Power className="h-3 w-3" />
                        {p.isActive ? 'Actif' : 'Désactivé'}
                      </span>
                      <span className="rounded border border-ink-200 bg-white px-2 py-0.5 text-xs text-ink-600">
                        Priorité {p.priority}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-4 text-xs text-ink-600">
                      <span>
                        Expéditeur :{' '}
                        <code className="rounded bg-ink-50 px-1">{p.fromAddress ?? '—'}</code>
                      </span>
                      <span>
                        Pays :{' '}
                        {p.allowedCountries.length === 0
                          ? 'Tous'
                          : p.allowedCountries.map((c) => COUNTRY_LABELS[c] ?? c).join(', ')}
                      </span>
                      <span>
                        {p.totalSent} envois · {p.totalFailed} échecs
                      </span>
                    </div>
                    {p.lastErrorMessage && !p.isActive && (
                      <p className="mt-1 text-xs text-danger">
                        Dernière erreur : {p.lastErrorMessage}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      title="Vérifier les identifiants"
                      onClick={() => verify(p.id)}
                      disabled={verifying === p.id}
                      className="rounded p-2 text-ink-500 hover:bg-brand-50 hover:text-brand-700"
                    >
                      {verifying === p.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ShieldCheck className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      title="Envoyer un SMS de test"
                      onClick={() => setTesting(p)}
                      className="rounded p-2 text-ink-500 hover:bg-brand-50 hover:text-brand-700"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      title={p.isActive ? 'Désactiver' : 'Activer'}
                      onClick={() => toggleActive(p.id, p.isActive)}
                      className="rounded p-2 text-ink-500 hover:bg-brand-50 hover:text-brand-700"
                    >
                      <Power className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      title="Supprimer"
                      onClick={() => setDeleting(p)}
                      className="rounded p-2 text-ink-500 hover:bg-danger/10 hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <NewProviderModal
        open={showNew}
        catalog={catalog}
        onClose={() => setShowNew(false)}
        onDone={() => {
          setShowNew(false);
          flash({ kind: 'success', text: 'Fournisseur ajouté.' });
          void load();
        }}
      />
      <TestSendModal
        provider={testing}
        onClose={() => setTesting(null)}
        onDone={(ok, msg) => {
          setTesting(null);
          flash({ kind: ok ? 'success' : 'error', text: msg });
          void load();
        }}
      />
      <ConfirmDelete
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        itemLabel={deleting?.name ?? ''}
      />
    </div>
  );
}

function NewProviderModal({
  open,
  catalog,
  onClose,
  onDone,
}: {
  open: boolean;
  catalog: ProviderDescriptor[];
  onClose: () => void;
  onDone: () => void;
}) {
  const [step, setStep] = useState<'pick' | 'form'>('pick');
  const [selected, setSelected] = useState<ProviderDescriptor | null>(null);
  const [name, setName] = useState('');
  const [fromAddress, setFromAddress] = useState('');
  const [priority, setPriority] = useState(100);
  const [allowedCountries, setAllowedCountries] = useState<string[]>([]);
  const [credentials, setCredentials] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setStep('pick');
      setSelected(null);
      setName('');
      setFromAddress('');
      setPriority(100);
      setAllowedCountries([]);
      setCredentials({});
      setError(null);
    }
  }, [open]);

  function pick(d: ProviderDescriptor) {
    setSelected(d);
    setName(d.name);
    setStep('form');
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError(null);
    try {
      await api('/api/syncrolum/sms-providers', {
        method: 'POST',
        body: {
          providerKey: selected.key,
          name,
          credentials,
          fromAddress: fromAddress.trim() || null,
          priority,
          allowedCountries,
        },
      });
      onDone();
    } catch (err) {
      if (err instanceof ApiError) {
        const msg = (err as { message?: string }).message;
        setError(msg ?? err.code);
      } else setError('Enregistrement impossible.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={step === 'pick' ? 'Choisir un fournisseur SMS' : `Configurer ${selected?.name ?? ''}`}
    >
      {step === 'pick' ? (
        <div className="space-y-2">
          {catalog.map((d) => (
            <button
              key={d.key}
              type="button"
              onClick={() => pick(d)}
              className="w-full rounded-lg border border-ink-200 bg-white p-4 text-left transition hover:border-brand-300 hover:bg-brand-50"
            >
              <p className="text-sm font-semibold text-ink-900">{d.name}</p>
              <p className="mt-1 text-xs text-ink-600">{d.tagline}</p>
              {d.coverageHint && (
                <p className="mt-1 text-[11px] text-ink-500">Couverture : {d.coverageHint}</p>
              )}
            </button>
          ))}
        </div>
      ) : selected ? (
        <form onSubmit={submit} className="space-y-4">
          <a
            href={selected.docsUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-block text-xs text-brand-700 hover:underline"
          >
            Documentation {selected.name} ↗
          </a>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">
              Nom interne (comment vous l'appellerez)
            </label>
            <input
              required
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={`${selected.name} prod`}
              maxLength={80}
            />
          </div>

          {selected.credentialFields.map((f) => (
            <div key={f.key}>
              <label className="mb-1 block text-sm font-medium text-ink-800">
                {f.label}
                {f.required && <span className="text-danger"> *</span>}
              </label>
              {f.type === 'textarea' ? (
                <textarea
                  required={f.required}
                  className="input min-h-[80px] font-mono text-xs"
                  value={credentials[f.key] ?? ''}
                  onChange={(e) => setCredentials((c) => ({ ...c, [f.key]: e.target.value }))}
                  placeholder={f.placeholder}
                />
              ) : (
                <input
                  required={f.required}
                  type={f.type === 'password' ? 'password' : 'text'}
                  className="input"
                  value={credentials[f.key] ?? ''}
                  onChange={(e) => setCredentials((c) => ({ ...c, [f.key]: e.target.value }))}
                  placeholder={f.placeholder}
                />
              )}
              {f.helpText && <p className="mt-1 text-xs text-ink-500">{f.helpText}</p>}
            </div>
          ))}

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">
              {selected.fromAddressLabel}
            </label>
            <input
              className="input"
              value={fromAddress}
              onChange={(e) => setFromAddress(e.target.value)}
              placeholder="(facultatif)"
              maxLength={120}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-800">
                Priorité (plus bas = essayé en premier)
              </label>
              <input
                type="number"
                className="input"
                value={priority}
                onChange={(e) => setPriority(parseInt(e.target.value, 10) || 100)}
                min={0}
                max={1000}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">
              Pays servis (vide = tous)
            </label>
            <div className="flex max-h-[160px] flex-wrap gap-1.5 overflow-auto rounded border border-ink-200 bg-ink-50 p-2">
              {COUNTRY_OPTIONS.filter((c) => c !== 'DEFAULT').map((c) => {
                const on = allowedCountries.includes(c);
                return (
                  <button
                    type="button"
                    key={c}
                    onClick={() =>
                      setAllowedCountries((prev) =>
                        on ? prev.filter((x) => x !== c) : [...prev, c],
                      )
                    }
                    className={`rounded-md px-2 py-1 text-xs font-medium ${
                      on ? 'bg-brand-600 text-white' : 'bg-white text-ink-700 hover:bg-ink-100'
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
            <p className="mt-1 text-xs text-ink-500">
              Vous pourrez affiner le routage par pays dans l'onglet « Routage par pays ».
            </p>
          </div>

          {error && (
            <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setStep('pick')}
              className="btn btn-secondary flex-1"
            >
              ← Changer
            </button>
            <button type="submit" disabled={saving} className="btn btn-primary flex-1">
              {saving ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </div>
        </form>
      ) : null}
    </Modal>
  );
}

function TestSendModal({
  provider,
  onClose,
  onDone,
}: {
  provider: ProviderConfig | null;
  onClose: () => void;
  onDone: (ok: boolean, msg: string) => void;
}) {
  const [to, setTo] = useState('');
  const [body, setBody] = useState('Test SMS depuis Syncrolum ✓');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (provider) {
      setTo('');
      setBody('Test SMS depuis Syncrolum ✓');
      setError(null);
    }
  }, [provider]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!provider) return;
    setSending(true);
    setError(null);
    try {
      const res = await api<{ ok: boolean; providerMessageId?: string; message?: string }>(
        `/api/syncrolum/sms-providers/${provider.id}/test`,
        { method: 'POST', body: { to, body } },
      );
      if (res.ok) onDone(true, `SMS envoyé — ID: ${res.providerMessageId ?? '?'}`);
      else onDone(false, res.message ?? 'Échec');
    } catch (err) {
      if (err instanceof ApiError) {
        const msg = (err as { message?: string }).message;
        setError(msg ?? err.code);
      } else setError('Envoi impossible.');
    } finally {
      setSending(false);
    }
  }

  if (!provider) return null;
  return (
    <Modal open={!!provider} onClose={onClose} title={`Test — ${provider.name}`}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">
            Destinataire (format E.164)
          </label>
          <input
            required
            className="input"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="+221771234567"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Message</label>
          <textarea
            required
            className="input min-h-[80px]"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={480}
          />
          <p className="mt-1 text-xs text-ink-500">{body.length}/480 caractères</p>
        </div>
        {error && <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="btn btn-secondary flex-1">
            Annuler
          </button>
          <button type="submit" disabled={sending} className="btn btn-primary flex-1">
            {sending ? 'Envoi…' : 'Envoyer le test'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// -------------------- Routing tab --------------------
function RoutingTab({ flash }: { flash: (t: Toast) => void }) {
  const [rules, setRules] = useState<RoutingRule[]>([]);
  const [configs, setConfigs] = useState<ProviderConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingCountry, setEditingCountry] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [r, p] = await Promise.all([
        api<{ items: RoutingRule[] }>('/api/syncrolum/sms-routing'),
        api<{ items: ProviderConfig[] }>('/api/syncrolum/sms-providers'),
      ]);
      setRules(r.items);
      setConfigs(p.items);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const existingCountries = useMemo(() => new Set(rules.map((r) => r.country)), [rules]);
  const availableToAdd = useMemo(
    () => COUNTRY_OPTIONS.filter((c) => !existingCountries.has(c)),
    [existingCountries],
  );

  async function deleteRule(country: string) {
    try {
      await api(`/api/syncrolum/sms-routing/${country}`, { method: 'DELETE' });
      flash({ kind: 'success', text: 'Règle supprimée.' });
      void load();
    } catch {
      flash({ kind: 'error', text: 'Suppression impossible.' });
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-ink-500">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  if (configs.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-ink-300 bg-ink-50 p-10 text-center">
        <Globe2 className="mx-auto h-10 w-10 text-ink-400" />
        <p className="mt-4 text-sm font-medium text-ink-900">
          Ajoutez au moins un fournisseur avant de configurer le routage.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 rounded-lg border border-brand-200 bg-brand-50 p-4 text-sm text-ink-700">
        <strong className="text-ink-900">Comment ça marche :</strong> pour chaque pays, définissez
        une liste ordonnée de fournisseurs. Nous essayons le premier, puis bascule sur le suivant si
        l'envoi échoue. La règle <strong>DEFAULT</strong> s'applique à tous les pays sans règle
        explicite.
      </div>

      <ul className="space-y-3">
        {rules.map((r) => (
          <RoutingRow
            key={r.id}
            rule={r}
            configs={configs}
            onEdit={() => setEditingCountry(r.country)}
            onDelete={() => deleteRule(r.country)}
          />
        ))}
      </ul>

      {availableToAdd.length > 0 && (
        <div className="mt-4">
          <label className="mb-1 block text-sm font-medium text-ink-800">
            Ajouter une règle de pays
          </label>
          <div className="flex gap-2">
            <select
              className="input"
              value=""
              onChange={(e) => {
                if (e.target.value) setEditingCountry(e.target.value);
              }}
            >
              <option value="">Choisir un pays…</option>
              {availableToAdd.map((c) => (
                <option key={c} value={c}>
                  {COUNTRY_LABELS[c] ?? c} ({c})
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      <RoutingEditModal
        country={editingCountry}
        rule={editingCountry ? (rules.find((r) => r.country === editingCountry) ?? null) : null}
        configs={configs}
        onClose={() => setEditingCountry(null)}
        onDone={() => {
          setEditingCountry(null);
          flash({ kind: 'success', text: 'Règle enregistrée.' });
          void load();
        }}
      />
    </div>
  );
}

function RoutingRow({
  rule,
  configs,
  onEdit,
  onDelete,
}: {
  rule: RoutingRule;
  configs: ProviderConfig[];
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <li className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink-900">
            {COUNTRY_LABELS[rule.country] ?? rule.country}{' '}
            <span className="ml-2 rounded border border-ink-200 bg-white px-2 py-0.5 text-xs text-ink-600">
              {rule.country}
            </span>
          </p>
          <div className="mt-3 space-y-1.5">
            {rule.providers.map((p, i) => {
              const config = configs.find((c) => c.id === p.id);
              return (
                <div key={p.id} className="flex items-center gap-2 text-xs text-ink-700">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">
                    {i + 1}
                  </span>
                  <span className="font-medium">{p.name}</span>
                  <span className="text-ink-400">·</span>
                  <span>{p.providerKey}</span>
                  {!p.isActive && (
                    <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-700">
                      désactivé
                    </span>
                  )}
                  {config && config.totalFailed > 0 && (
                    <span className="text-ink-400">({config.totalFailed} échecs)</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={onEdit}
            className="rounded p-2 text-ink-500 hover:bg-brand-50 hover:text-brand-700"
            title="Modifier l'ordre"
          >
            <Settings2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="rounded p-2 text-ink-500 hover:bg-danger/10 hover:text-danger"
            title="Supprimer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </li>
  );
}

function RoutingEditModal({
  country,
  rule,
  configs,
  onClose,
  onDone,
}: {
  country: string | null;
  rule: RoutingRule | null;
  configs: ProviderConfig[];
  onClose: () => void;
  onDone: () => void;
}) {
  const [chain, setChain] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (country) {
      setChain(rule?.providers.map((p) => p.id) ?? []);
      setError(null);
    }
  }, [country, rule]);

  function move(idx: number, dir: -1 | 1) {
    setChain((c) => {
      const copy = [...c];
      const target = idx + dir;
      if (target < 0 || target >= copy.length) return c;
      [copy[idx], copy[target]] = [copy[target]!, copy[idx]!];
      return copy;
    });
  }
  function remove(id: string) {
    setChain((c) => c.filter((x) => x !== id));
  }
  function add(id: string) {
    setChain((c) => (c.includes(id) ? c : [...c, id]));
  }

  async function submit() {
    if (!country || chain.length === 0) {
      setError('Ajoutez au moins un fournisseur.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await api('/api/syncrolum/sms-routing', {
        method: 'PUT',
        body: { country, providerConfigIds: chain },
      });
      onDone();
    } catch {
      setError('Enregistrement impossible.');
    } finally {
      setSaving(false);
    }
  }

  if (!country) return null;
  const available = configs.filter((c) => !chain.includes(c.id));

  return (
    <Modal
      open={!!country}
      onClose={onClose}
      title={`Routage — ${COUNTRY_LABELS[country] ?? country}`}
    >
      <div className="space-y-4">
        <div className="rounded-md bg-brand-50 p-3 text-xs text-brand-900">
          Ordre d'essai : le fournisseur n°1 est tenté en premier, puis le 2, etc. Un échec enchaîne
          automatiquement sur le suivant.
        </div>

        {chain.length === 0 ? (
          <p className="rounded border border-dashed border-ink-300 bg-ink-50 p-4 text-center text-sm text-ink-600">
            Aucun fournisseur sélectionné.
          </p>
        ) : (
          <ol className="space-y-2">
            {chain.map((id, i) => {
              const config = configs.find((c) => c.id === id);
              return (
                <li
                  key={id}
                  className="flex items-center gap-2 rounded-lg border border-ink-200 bg-white p-2"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">
                    {i + 1}
                  </span>
                  <span className="flex-1 text-sm font-medium text-ink-900">
                    {config?.name ?? id}
                  </span>
                  <button
                    type="button"
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                    className="rounded p-1 text-ink-500 hover:bg-ink-100 disabled:opacity-30"
                  >
                    <ChevronUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={i === chain.length - 1}
                    onClick={() => move(i, 1)}
                    className="rounded p-1 text-ink-500 hover:bg-ink-100 disabled:opacity-30"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(id)}
                    className="rounded p-1 text-ink-500 hover:bg-danger/10 hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ol>
        )}

        {available.length > 0 && (
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-500">
              Ajouter un fournisseur
            </label>
            <div className="flex flex-wrap gap-1.5">
              {available.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => add(c.id)}
                  className="rounded-md border border-ink-200 bg-white px-2 py-1 text-xs hover:border-brand-300 hover:bg-brand-50"
                >
                  + {c.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {error && <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}

        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="btn btn-secondary flex-1">
            Annuler
          </button>
          <button
            type="button"
            onClick={() => void submit()}
            disabled={saving}
            className="btn btn-primary flex-1"
          >
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// -------------------- Logs tab --------------------
function LogsTab() {
  const [items, setItems] = useState<SmsLog[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ items: SmsLog[] }>('/api/syncrolum/sms-logs?limit=100');
      setItems(data.items);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-ink-500">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-ink-300 bg-ink-50 p-10 text-center">
        <List className="mx-auto h-10 w-10 text-ink-400" />
        <p className="mt-4 text-sm font-medium text-ink-900">Aucun SMS envoyé pour l'instant.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-ink-600">{items.length} derniers envois</p>
        <button
          type="button"
          onClick={() => void load()}
          className="btn btn-secondary"
          title="Rafraîchir"
        >
          <RefreshCw className="h-4 w-4" />
          Actualiser
        </button>
      </div>
      <ul className="space-y-2">
        {items.map((l) => (
          <li key={l.id} className="card p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`rounded-full px-2 py-0.5 font-medium ${
                      l.status === 'SENT'
                        ? 'bg-success/10 text-success'
                        : l.status === 'PENDING'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-danger/10 text-danger'
                    }`}
                  >
                    {l.status}
                  </span>
                  <span className="font-mono text-ink-800">{l.toNumber}</span>
                  {l.country && (
                    <span className="rounded border border-ink-200 bg-white px-1.5 py-0.5 text-ink-600">
                      {l.country}
                    </span>
                  )}
                  {l.provider && (
                    <span className="rounded border border-ink-200 bg-white px-1.5 py-0.5 text-ink-600">
                      via {l.provider.name}
                    </span>
                  )}
                  {l.attempts > 1 && <span className="text-ink-500">{l.attempts} tentatives</span>}
                </div>
                <p className="mt-1 line-clamp-2 text-sm text-ink-700">{l.body}</p>
                {l.errorMessage && <p className="mt-1 text-xs text-danger">⚠ {l.errorMessage}</p>}
              </div>
              <span className="shrink-0 text-xs text-ink-500">
                {new Date(l.createdAt).toLocaleString('fr-FR', {
                  day: '2-digit',
                  month: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
