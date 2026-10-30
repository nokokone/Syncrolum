'use client';

import { useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { LocaleSwitcher } from '@/components/ui/LocaleSwitcher';
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  Save,
  KeyRound,
  User,
  Building2,
  Globe,
  CreditCard,
  Lock,
} from 'lucide-react';

type Props = {
  user: { email: string; name: string | null };
  org: {
    id: string;
    slug: string;
    name: string;
    plan: string;
    billingStatus: string;
    isOwner: boolean;
  } | null;
};

type Toast = { kind: 'success' | 'error'; text: string } | null;

export function SettingsClient({ user, org }: Props) {
  const [toast, setToast] = useState<Toast>(null);

  function flash(t: Toast) {
    setToast(t);
    if (t) window.setTimeout(() => setToast(null), 3500);
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-ink-900">Paramètres</h1>
      <p className="mt-1 text-sm text-ink-600">
        Votre profil, votre organisation et la sécurité de votre compte.
      </p>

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
        <aside className="lg:col-span-1">
          <nav className="card p-4 text-sm">
            <ul className="space-y-1">
              {[
                { id: 'profile', label: 'Profil', icon: User },
                { id: 'organization', label: 'Organisation', icon: Building2 },
                { id: 'security', label: 'Sécurité', icon: Lock },
                { id: 'language', label: 'Langue', icon: Globe },
                { id: 'billing', label: 'Facturation', icon: CreditCard },
              ].map((s) => {
                const Icon = s.icon;
                return (
                  <li key={s.id}>
                    <a
                      href={`#${s.id}`}
                      className="flex items-center gap-2 rounded-md px-3 py-2 text-ink-700 hover:bg-ink-50 hover:text-ink-900"
                    >
                      <Icon className="h-4 w-4 text-ink-400" />
                      {s.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>

        <div className="space-y-6 lg:col-span-2">
          <ProfileSection initial={user} onDone={flash} />
          <OrganizationSection org={org} onDone={flash} />
          <SecuritySection onDone={flash} />

          <section id="language" className="card p-6">
            <h2 className="text-lg font-semibold text-ink-900">Langue de l'interface</h2>
            <p className="mt-1 text-sm text-ink-600">
              Le changement s'applique immédiatement et persiste via cookie.
            </p>
            <div className="mt-4">
              <LocaleSwitcher />
            </div>
          </section>

          <section id="billing" className="card p-6">
            <h2 className="text-lg font-semibold text-ink-900">Facturation</h2>
            <p className="mt-2 text-sm text-ink-600">
              {org?.billingStatus === 'TRIALING'
                ? "Vous êtes en période d'essai gratuit (14 jours)."
                : `Statut actuel : ${org?.billingStatus ?? 'TRIALING'}.`}{' '}
              La facturation sera gérée par Stripe (bientôt).
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

function ProfileSection({
  initial,
  onDone,
}: {
  initial: { email: string; name: string | null };
  onDone: (t: Toast) => void;
}) {
  const [name, setName] = useState(initial.name ?? '');
  const [saving, setSaving] = useState(false);
  const dirty = (initial.name ?? '') !== name.trim();

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!dirty || !name.trim()) return;
    setSaving(true);
    try {
      await api('/api/syncrolum/profile', {
        method: 'PATCH',
        body: { name: name.trim() },
      });
      onDone({ kind: 'success', text: 'Profil mis à jour.' });
    } catch (err) {
      const msg =
        err instanceof ApiError && err.code === 'VALIDATION_FAILED'
          ? 'Nom invalide.'
          : 'Impossible de sauvegarder le profil.';
      onDone({ kind: 'error', text: msg });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section id="profile" className="card p-6">
      <h2 className="text-lg font-semibold text-ink-900">Profil</h2>
      <form onSubmit={save} className="mt-4 space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Email</label>
          <input
            type="email"
            readOnly
            value={initial.email}
            className="input bg-ink-50 text-ink-500"
          />
          <p className="mt-1 text-xs text-ink-500">
            Le changement d'email nécessite une revérification (bientôt).
          </p>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Nom affiché</label>
          <input
            type="text"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={120}
            placeholder="Votre nom"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!dirty || saving || !name.trim()}
            className="btn btn-primary"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Enregistrer
          </button>
        </div>
      </form>
    </section>
  );
}

function OrganizationSection({ org, onDone }: { org: Props['org']; onDone: (t: Toast) => void }) {
  const [name, setName] = useState(org?.name ?? '');
  const [saving, setSaving] = useState(false);
  if (!org) {
    return (
      <section id="organization" className="card p-6">
        <h2 className="text-lg font-semibold text-ink-900">Organisation</h2>
        <p className="mt-2 text-sm text-ink-600">
          Aucune organisation. Terminez l'onboarding pour en créer une.
        </p>
      </section>
    );
  }
  const dirty = org.name !== name.trim();

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!dirty || !name.trim()) return;
    setSaving(true);
    try {
      await api('/api/syncrolum/organization', {
        method: 'PATCH',
        body: { name: name.trim() },
      });
      onDone({ kind: 'success', text: 'Organisation mise à jour.' });
    } catch (err) {
      const msg =
        err instanceof ApiError && err.code === 'FORBIDDEN'
          ? "Vous n'êtes pas propriétaire de cette organisation."
          : 'Impossible de sauvegarder.';
      onDone({ kind: 'error', text: msg });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section id="organization" className="card p-6">
      <h2 className="text-lg font-semibold text-ink-900">Organisation</h2>
      <form onSubmit={save} className="mt-4 space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">
            Nom de l'organisation
          </label>
          <input
            type="text"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={120}
            disabled={!org.isOwner}
          />
          {!org.isOwner && (
            <p className="mt-1 text-xs text-ink-500">
              Seul le propriétaire peut renommer l'organisation.
            </p>
          )}
        </div>
        <dl className="grid gap-3 border-t border-ink-200 pt-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-ink-500">Slug</dt>
            <dd className="mt-0.5 font-mono text-xs text-ink-800">{org.slug}</dd>
          </div>
          <div>
            <dt className="text-ink-500">Plan</dt>
            <dd className="mt-0.5">
              <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
                {org.plan}
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-ink-500">Statut</dt>
            <dd className="mt-0.5 text-ink-800">{org.billingStatus}</dd>
          </div>
        </dl>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!dirty || saving || !name.trim() || !org.isOwner}
            className="btn btn-primary"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Enregistrer
          </button>
        </div>
      </form>
    </section>
  );
}

function SecuritySection({ onDone }: { onDone: (t: Toast) => void }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const canSubmit = current.length > 0 && next.length >= 12 && next === confirm && !saving;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setSaving(true);
    try {
      await api('/api/auth/change-password', {
        method: 'PUT',
        body: { currentPassword: current, newPassword: next },
      });
      setCurrent('');
      setNext('');
      setConfirm('');
      onDone({
        kind: 'success',
        text: 'Mot de passe changé. Les autres sessions ont été déconnectées.',
      });
    } catch (err) {
      let msg = 'Impossible de changer le mot de passe.';
      if (err instanceof ApiError) {
        if (err.code === 'INVALID_CREDENTIALS') msg = 'Mot de passe actuel incorrect.';
        else if (err.code === 'PASSWORD_PWNED')
          msg = 'Ce mot de passe apparaît dans une fuite connue. Choisissez-en un autre.';
        else if (err.code === 'PASSWORD_BANNED') msg = 'Mot de passe trop commun.';
        else if (err.code === 'PASSWORD_TOO_SHORT') msg = 'Minimum 12 caractères.';
        else if (err.code === 'LOCKED_OUT')
          msg = 'Trop de tentatives. Réessayez dans quelques minutes.';
      }
      onDone({ kind: 'error', text: msg });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section id="security" className="card p-6">
      <h2 className="text-lg font-semibold text-ink-900">Sécurité</h2>
      <p className="mt-1 text-sm text-ink-600">
        Changez votre mot de passe. Les autres sessions seront déconnectées.
      </p>
      <form onSubmit={save} className="mt-4 space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Mot de passe actuel</label>
          <input
            type="password"
            className="input"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            autoComplete="current-password"
            required
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">
              Nouveau (12 car. min)
            </label>
            <input
              type="password"
              className="input"
              value={next}
              onChange={(e) => setNext(e.target.value)}
              autoComplete="new-password"
              minLength={12}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Confirmation</label>
            <input
              type="password"
              className={`input ${confirm && confirm !== next ? 'border-danger' : ''}`}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              required
            />
            {confirm && confirm !== next && (
              <p className="mt-1 text-xs text-danger">Les mots de passe ne correspondent pas.</p>
            )}
          </div>
        </div>
        <div className="flex justify-end">
          <button type="submit" disabled={!canSubmit} className="btn btn-primary">
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <KeyRound className="h-4 w-4" />
            )}
            Changer le mot de passe
          </button>
        </div>
      </form>
    </section>
  );
}
