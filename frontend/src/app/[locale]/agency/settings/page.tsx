'use client';

import { useState, useEffect } from 'react';
import {
  Settings,
  Building2,
  Users,
  CreditCard,
  Key,
  FlaskConical,
  ShieldCheck,
  Globe,
  Save,
  Check,
  Loader2,
  ExternalLink,
  Plus,
  Mail,
  Lock,
} from 'lucide-react';

export default function AgencySettingsPage() {
  const [activeSection, setActiveSection] = useState<
    'COMPANY' | 'WHITELABEL' | 'STAFF' | 'BILLING' | 'API' | 'LABS'
  >('COMPANY');
  const [settings, setSettings] = useState<any>(null);
  const [team, setTeam] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Invite staff modal
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<'ADMIN' | 'MEMBER'>('ADMIN');
  const [inviting, setInviting] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const [settingsRes, teamRes] = await Promise.all([
        fetch('/api/syncrolum/agency/settings'),
        fetch('/api/syncrolum/agency/team'),
      ]);
      if (settingsRes.ok) {
        const json = await settingsRes.json();
        setSettings(json.settings || {});
      }
      if (teamRes.ok) {
        const json = await teamRes.json();
        setTeam(json.team || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleSaveSettings() {
    setSaving(true);
    try {
      const res = await fetch('/api/syncrolum/agency/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 2000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  }

  async function handleInviteMember(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setInviting(true);
    try {
      const res = await fetch('/api/syncrolum/agency/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: inviteEmail,
          name: inviteName,
          role: inviteRole,
        }),
      });
      if (res.ok) {
        setInviteOpen(false);
        setInviteEmail('');
        setInviteName('');
        loadData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setInviting(false);
    }
  }

  if (loading || !settings) {
    return (
      <div className="flex h-96 items-center justify-center text-slate-400">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600 mb-2" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Paramètres Généraux de l'Agence
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Gérez votre marque blanche, votre équipe administrateur et vos passerelles de paiement.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSaveSettings}
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 shadow-sm disabled:opacity-50 transition"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Sauvegarder les modifications
        </button>
      </div>

      {savedSuccess && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-800 flex items-center gap-2">
          <Check className="h-4 w-4 text-emerald-600" />
          Paramètres agence enregistrés avec succès !
        </div>
      )}

      {/* Main Layout: Sidebar & Content */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Navigation Sidebar */}
        <div className="space-y-1">
          {[
            { key: 'COMPANY', label: 'Entreprise & Profil', icon: Building2 },
            { key: 'WHITELABEL', label: 'Marque Blanche & Domaines', icon: Globe },
            { key: 'STAFF', label: 'Équipe Agence (My Staff)', icon: Users },
            { key: 'BILLING', label: 'Passerelles de Facturation', icon: CreditCard },
            { key: 'API', label: 'Clés API & Webhooks', icon: Key },
            { key: 'LABS', label: 'Fonctionnalités Bêta (Labs)', icon: FlaskConical },
          ].map((sec) => {
            const Icon = sec.icon;
            const isCurrent = activeSection === sec.key;
            return (
              <button
                key={sec.key}
                type="button"
                onClick={() => setActiveSection(sec.key as any)}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition text-left ${
                  isCurrent
                    ? 'bg-teal-50 text-teal-800 border border-teal-200'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-4 w-4 ${isCurrent ? 'text-teal-600' : 'text-slate-400'}`} />
                <span>{sec.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Panel */}
        <div className="md:col-span-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          {activeSection === 'COMPANY' && (
            <div className="space-y-4">
              <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                Identité de l'Agence
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nom de l’Agence *
                  </label>
                  <input
                    type="text"
                    value={settings.name || ''}
                    onChange={(e) => setSettings({ ...settings, name: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Identifiant unique (Slug)
                  </label>
                  <input
                    type="text"
                    disabled
                    value={settings.slug || ''}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    URL du Logo Agence
                  </label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={settings.logoUrl || ''}
                    onChange={(e) => setSettings({ ...settings, logoUrl: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {activeSection === 'WHITELABEL' && (
            <div className="space-y-4">
              <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                Nom de Domaine en Marque Blanche (CNAME)
              </h2>
              <p className="text-xs text-slate-500">
                Pointez un enregistrement DNS de type CNAME vers <code>cname.syncrolum.com</code>{' '}
                pour utiliser votre propre domaine.
              </p>

              <div className="space-y-3 max-w-md">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Domaine de l'application (ex: app.votre-agence.com)
                  </label>
                  <input
                    type="text"
                    placeholder="app.mon-agence.com"
                    value={settings.whiteLabelDomain || ''}
                    onChange={(e) => setSettings({ ...settings, whiteLabelDomain: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Domaine API personnalisé (Optionnel)
                  </label>
                  <input
                    type="text"
                    placeholder="api.mon-agence.com"
                    value={settings.apiDomain || ''}
                    onChange={(e) => setSettings({ ...settings, apiDomain: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {activeSection === 'STAFF' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h2 className="text-sm font-bold text-slate-900">
                  Membres de l'Équipe ({team.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setInviteOpen(true)}
                  className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                >
                  <Plus className="h-3.5 w-3.5" /> Ajouter un membre
                </button>
              </div>

              <div className="divide-y divide-slate-100">
                {team.map((m) => (
                  <div key={m.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-100 font-bold text-teal-800 text-xs">
                        {m.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">{m.name}</h4>
                        <p className="text-[11px] text-slate-500">{m.email}</p>
                      </div>
                    </div>
                    <span className="rounded bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold text-teal-700 border border-teal-200">
                      {m.role === 'OWNER'
                        ? 'Propriétaire'
                        : m.role === 'ADMIN'
                          ? 'Administrateur'
                          : 'Membre'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSection === 'BILLING' && (
            <div className="space-y-6">
              <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                Connexion des Passerelles de Paiement
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Stripe */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">Stripe Connect</span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600 font-medium">
                      Cartes bancaires (Visa, Mastercard)
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Encaissez les abonnements SaaS de vos clients internationaux en EUR, USD et
                    devises mondiales.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSettings({ ...settings, stripeConnected: !settings.stripeConnected });
                    }}
                    className={`w-full rounded-lg py-2 text-xs font-semibold transition ${
                      settings.stripeConnected
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-teal-600 text-white hover:bg-teal-700'
                    }`}
                  >
                    {settings.stripeConnected ? '✓ Stripe Connecté' : 'Connecter mon compte Stripe'}
                  </button>
                </div>

                {/* SasPay / Mobile Money */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">SasPay / Mobile Money</span>
                    <span className="rounded bg-emerald-50 text-emerald-700 px-2 py-0.5 text-[10px] font-bold border border-emerald-200">
                      Wave, Orange Money, MTN, Moov
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Facturez vos clients en XOF, FCFA et devises d'Afrique francophone en toute
                    simplicité.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSettings({ ...settings, saspayConnected: !settings.saspayConnected });
                    }}
                    className={`w-full rounded-lg py-2 text-xs font-semibold transition ${
                      settings.saspayConnected
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-teal-600 text-white hover:bg-teal-700'
                    }`}
                  >
                    {settings.saspayConnected ? '✓ SasPay Connecté' : 'Activer SasPay Mobile Money'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'API' && (
            <div className="space-y-4">
              <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                Clés d'API Agence
              </h2>
              <p className="text-xs text-slate-500">
                Utilisez cette clé sécurisée pour synchroniser vos outils externes ou déclencher des
                automatisations webhook.
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="password"
                  readOnly
                  value="syn_live_ag_8374928172948172938471"
                  className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-700"
                />
                <button
                  type="button"
                  onClick={() => alert('Clé API copiée dans le presse-papiers !')}
                  className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                >
                  Copier
                </button>
              </div>
            </div>
          )}

          {activeSection === 'LABS' && (
            <div className="space-y-4">
              <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                Syncrolum Labs (Bêta)
              </h2>
              <div className="space-y-3">
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input type="checkbox" defaultChecked className="rounded text-teal-600" />
                  <span>Agent conversationnel IA pour le support client de l'agence</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input type="checkbox" defaultChecked className="rounded text-teal-600" />
                  <span>Moteur de duplication instantanée vers plusieurs pays</span>
                </label>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal: Invite staff */}
      {inviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-sm font-bold text-slate-900">Inviter un Collaborateur</h2>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleInviteMember} className="p-6 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Adresse Email *
                </label>
                <input
                  type="email"
                  required
                  placeholder="collaborateur@mon-agence.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nom d’affichage
                </label>
                <input
                  type="text"
                  placeholder="Jean Dupont"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Rôle accordé
                </label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as any)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                >
                  <option value="ADMIN">Administrateur Agence (Accès complet)</option>
                  <option value="MEMBER">Membre Équipe (Accès limité)</option>
                </select>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setInviteOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs text-slate-600 hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={inviting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                >
                  {inviting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Envoyer l’invitation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
