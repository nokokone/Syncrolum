'use client';

import React, { useState, useEffect } from 'react';
import {
  Users2,
  Plus,
  Search,
  Copy,
  Check,
  Edit2,
  Trash2,
  ArrowLeft,
  User,
  ShieldCheck,
  Phone,
  Clock,
  Calendar,
  Save,
  Loader2,
  Sliders,
  CheckCircle2,
  Filter,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

interface StaffMember {
  id: string;
  userId: string;
  email: string;
  role: string;
  phone: string | null;
  extension: string | null;
  avatarUrl: string | null;
  restrictToAssignedOnly: boolean;
  permissions: Record<string, boolean> | null;
  callVoicemailConfig: any | null;
  availabilityConfig: any | null;
  calendarConfig: any | null;
  createdAt: string;
}

const MODULES_PERMISSIONS = [
  { id: 'ai_agents', label: 'Agents IA & Chatbots' },
  { id: 'account_settings', label: 'Paramètres du compte' },
  { id: 'account_tools', label: 'Outils du compte' },
  { id: 'automations', label: 'Automatisations & Workflows' },
  { id: 'blogs', label: 'Blogs & Articles' },
  { id: 'calendars', label: 'Calendriers & Rendez-vous' },
  { id: 'certificates', label: 'Certificats & Diplômes' },
  { id: 'communities', label: 'Communautés & Espace Membres' },
  { id: 'contacts', label: 'Contacts & CRM' },
  { id: 'conversations', label: 'Conversations & Messagerie' },
  { id: 'opportunities', label: 'Opportunités & Pipelines' },
  { id: 'payments', label: 'Paiements, Factures & Liens' },
  { id: 'sites', label: 'Sites Web & Tunnels de Vente' },
  { id: 'reports', label: 'Rapports & Statistiques' },
];

export function StaffClient() {
  const { toast } = useToast();
  const [members, setMembers] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'MANAGEMENT' | 'TEAMS'>('MANAGEMENT');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  // Editing state
  const [editingMember, setEditingMember] = useState<StaffMember | null>(null);
  const [activeEditorTab, setActiveEditorTab] = useState<
    'USER_INFO' | 'ROLES_PERMISSIONS' | 'CALLS_VOICEMAIL' | 'AVAILABILITY' | 'CALENDAR_CONFIG'
  >('USER_INFO');
  const [savingMember, setSavingMember] = useState(false);

  // New member modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newMemberForm, setNewMemberForm] = useState({
    email: '',
    phone: '',
    role: 'ACCOUNT_USER',
  });
  const [creating, setCreating] = useState(false);

  // Copy permissions modal
  const [showCopyModal, setShowCopyModal] = useState(false);
  const [sourceMemberId, setSourceMemberId] = useState('');
  const [copying, setCopying] = useState(false);

  // Perms search
  const [permSearch, setPermSearch] = useState('');

  const loadMembers = async () => {
    setLoading(true);
    try {
      const res = await api<{ members: StaffMember[] }>(
        `/api/syncrolum/settings/staff?search=${encodeURIComponent(search)}&role=${roleFilter}`,
      );
      setMembers(res?.members || []);
    } catch {
      toast('Impossible de charger les membres de l’équipe', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMembers();
  }, [roleFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void loadMembers();
  };

  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api('/api/syncrolum/settings/staff', {
        method: 'POST',
        body: newMemberForm,
      });
      toast('Membre invité avec succès !', 'success');
      setShowAddModal(false);
      setNewMemberForm({ email: '', phone: '', role: 'ACCOUNT_USER' });
      void loadMembers();
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de l’invitation', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteMember = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir retirer ce membre de l’équipe ?')) return;
    try {
      await api(`/api/syncrolum/settings/staff/${id}`, { method: 'DELETE' });
      toast('Membre retiré avec succès !', 'success');
      if (editingMember?.id === id) setEditingMember(null);
      void loadMembers();
    } catch (err: any) {
      toast(err?.message || 'Impossible de retirer le membre', 'error');
    }
  };

  const handleSaveEditor = async () => {
    if (!editingMember) return;
    setSavingMember(true);
    try {
      await api(`/api/syncrolum/settings/staff/${editingMember.id}`, {
        method: 'PATCH',
        body: {
          phone: editingMember.phone,
          extension: editingMember.extension,
          avatarUrl: editingMember.avatarUrl,
          role: editingMember.role,
          restrictToAssignedOnly: editingMember.restrictToAssignedOnly,
          permissions: editingMember.permissions,
          callVoicemailConfig: editingMember.callVoicemailConfig,
          availabilityConfig: editingMember.availabilityConfig,
          calendarConfig: editingMember.calendarConfig,
        },
      });
      toast('Informations et permissions enregistrées !', 'success');
      void loadMembers();
    } catch (err: any) {
      toast(err?.message || 'Erreur d’enregistrement', 'error');
    } finally {
      setSavingMember(false);
    }
  };

  const handleCopyPermissions = async () => {
    if (!editingMember || !sourceMemberId) return;
    setCopying(true);
    try {
      const res = await api<{ member: StaffMember }>(
        `/api/syncrolum/settings/staff/${editingMember.id}/copy-permissions`,
        {
          method: 'POST',
          body: { sourceMemberId },
        },
      );
      if (res?.member) {
        setEditingMember({
          ...editingMember,
          permissions: res.member.permissions,
          restrictToAssignedOnly: res.member.restrictToAssignedOnly,
        });
      }
      toast('Permissions copiées avec succès !', 'success');
      setShowCopyModal(false);
    } catch (err: any) {
      toast(err?.message || 'Échec de la copie des permissions', 'error');
    } finally {
      setCopying(false);
    }
  };

  const togglePermission = (modId: string) => {
    if (!editingMember) return;
    const current = editingMember.permissions || {};
    const nextVal = !current[modId];
    setEditingMember({
      ...editingMember,
      permissions: { ...current, [modId]: nextVal },
    });
  };

  // If in Member Editor Mode:
  if (editingMember) {
    return (
      <div className="space-y-6">
        {/* Editor Top Bar */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setEditingMember(null)}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                Modifier ou gérer votre équipe : {editingMember.email}
              </h1>
              <p className="text-xs text-slate-500">
                Configurez le profil, les accès granulaires, la téléphonie et les disponibilités.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setEditingMember(null)}
              className="px-3 py-1.5 border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-semibold rounded-lg transition"
            >
              Annuler
            </button>
            <button
              onClick={handleSaveEditor}
              disabled={savingMember}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg shadow-sm transition disabled:opacity-50"
            >
              {savingMember ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>Enregistrer</span>
            </button>
          </div>
        </div>

        {/* 5-section Editor Split View */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Vertical Navigation Tabs */}
          <div className="p-2 bg-white border border-slate-200 rounded-xl space-y-1 h-fit">
            {[
              { id: 'USER_INFO', label: 'Infos utilisateur', icon: User },
              { id: 'ROLES_PERMISSIONS', label: 'Rôles & Permissions', icon: ShieldCheck },
              { id: 'CALLS_VOICEMAIL', label: 'Appels & Messagerie', icon: Phone },
              { id: 'AVAILABILITY', label: 'Disponibilités', icon: Clock },
              { id: 'CALENDAR_CONFIG', label: 'Configuration Calendrier', icon: Calendar },
            ].map((s) => {
              const Icon = s.icon;
              const active = activeEditorTab === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => setActiveEditorTab(s.id as any)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg text-left transition ${
                    active
                      ? 'bg-teal-50 text-teal-800 font-semibold border-l-2 border-teal-600'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-teal-700' : 'text-slate-400'}`} />
                  <span>{s.label}</span>
                </button>
              );
            })}
          </div>

          {/* Section Content Area */}
          <div className="md:col-span-3 p-6 bg-white border border-slate-200 rounded-xl space-y-6 shadow-sm">
            {activeEditorTab === 'USER_INFO' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                  Informations Utilisateur
                </h3>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden">
                    {editingMember.avatarUrl ? (
                      <img
                        src={editingMember.avatarUrl}
                        alt="Avatar"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-8 h-8 text-slate-400" />
                    )}
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      URL de la photo (512 × 512 px)
                    </label>
                    <input
                      type="text"
                      placeholder="https://..."
                      value={editingMember.avatarUrl || ''}
                      onChange={(e) =>
                        setEditingMember({ ...editingMember, avatarUrl: e.target.value })
                      }
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                    <input
                      type="text"
                      disabled
                      value={editingMember.email}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Téléphone
                    </label>
                    <input
                      type="text"
                      placeholder="+225..."
                      value={editingMember.phone || ''}
                      onChange={(e) =>
                        setEditingMember({ ...editingMember, phone: e.target.value })
                      }
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Poste Téléphonique (Extension)
                  </label>
                  <input
                    type="text"
                    placeholder="102"
                    value={editingMember.extension || ''}
                    onChange={(e) =>
                      setEditingMember({ ...editingMember, extension: e.target.value })
                    }
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                  />
                </div>
              </div>
            )}

            {activeEditorTab === 'ROLES_PERMISSIONS' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    Rôles & Matrice des Permissions
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowCopyModal(true)}
                    className="px-2.5 py-1 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition"
                  >
                    Copier les permissions
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Rôle dans le Sous-Compte
                    </label>
                    <select
                      value={editingMember.role}
                      onChange={(e) => setEditingMember({ ...editingMember, role: e.target.value })}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                    >
                      <option value="ACCOUNT_ADMIN">
                        Administrateur du compte (ACCOUNT_ADMIN)
                      </option>
                      <option value="ACCOUNT_USER">Utilisateur standard (ACCOUNT_USER)</option>
                    </select>
                  </div>

                  <div className="flex items-center pt-5">
                    <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-800 font-medium">
                      <input
                        type="checkbox"
                        checked={editingMember.restrictToAssignedOnly}
                        onChange={(e) =>
                          setEditingMember({
                            ...editingMember,
                            restrictToAssignedOnly: e.target.checked,
                          })
                        }
                        className="w-4 h-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500"
                      />
                      <span>Restreindre la visibilité aux données assignées uniquement</span>
                    </label>
                  </div>
                </div>

                {/* Granular Permissions Matrix */}
                <div className="pt-3 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Permissions par Module
                    </span>
                    <input
                      type="text"
                      placeholder="Filtrer les permissions..."
                      value={permSearch}
                      onChange={(e) => setPermSearch(e.target.value)}
                      className="text-xs px-2.5 py-1 border border-slate-200 rounded-lg w-48"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {MODULES_PERMISSIONS.filter((m) =>
                      m.label.toLowerCase().includes(permSearch.toLowerCase()),
                    ).map((m) => {
                      const enabled = editingMember.permissions?.[m.id] ?? true;
                      return (
                        <div
                          key={m.id}
                          className="flex items-center justify-between p-2.5 border border-slate-200 rounded-lg bg-slate-50/50 hover:bg-slate-50 transition"
                        >
                          <span className="text-xs font-medium text-slate-800">{m.label}</span>
                          <button
                            type="button"
                            onClick={() => togglePermission(m.id)}
                            className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors ${
                              enabled ? 'bg-teal-600 justify-end' : 'bg-slate-300 justify-start'
                            }`}
                          >
                            <span className="w-4 h-4 bg-white rounded-full shadow-sm" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeEditorTab === 'CALLS_VOICEMAIL' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                  Appels & Messagerie Vocale du Membre
                </h3>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Numéro de transfert direct
                  </label>
                  <input
                    type="text"
                    placeholder="+225..."
                    value={editingMember.callVoicemailConfig?.forwardTo || ''}
                    onChange={(e) =>
                      setEditingMember({
                        ...editingMember,
                        callVoicemailConfig: {
                          ...editingMember.callVoicemailConfig,
                          forwardTo: e.target.value,
                        },
                      })
                    }
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Message vocal personnalisé
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Message d'accueil lorsque le collaborateur est indisponible..."
                    value={editingMember.callVoicemailConfig?.greetingMessage || ''}
                    onChange={(e) =>
                      setEditingMember({
                        ...editingMember,
                        callVoicemailConfig: {
                          ...editingMember.callVoicemailConfig,
                          greetingMessage: e.target.value,
                        },
                      })
                    }
                    className="w-full text-xs p-2.5 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
            )}

            {activeEditorTab === 'AVAILABILITY' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                  Plages de Disponibilités
                </h3>
                <p className="text-xs text-slate-500">
                  Définissez les créneaux hebdomadaires où ce collaborateur peut recevoir des
                  rendez-vous.
                </p>
                <div className="space-y-2">
                  {['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'].map((day) => (
                    <div
                      key={day}
                      className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                    >
                      <span className="font-semibold text-slate-800">{day}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-600">08:30 - 17:30</span>
                        <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[10px] font-bold">
                          Actif
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeEditorTab === 'CALENDAR_CONFIG' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                  Configuration Calendrier
                </h3>
                <p className="text-xs text-slate-500">
                  Associez ce collaborateur aux calendriers d'équipe et round-robin.
                </p>
                <div className="p-4 bg-teal-50 border border-teal-100 rounded-xl text-xs text-teal-800">
                  Ce membre est éligible à la distribution automatique des rendez-vous entrants
                  selon les algorithmes Round-Robin configurés dans la section Calendriers.
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Copy Permissions Modal */}
        {showCopyModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
              <h3 className="text-sm font-bold text-slate-900">
                Copier les permissions d'un autre membre
              </h3>
              <p className="text-xs text-slate-500">
                Sélectionnez le membre dont vous souhaitez dupliquer les permissions exactes :
              </p>
              <select
                value={sourceMemberId}
                onChange={(e) => setSourceMemberId(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value="">Sélectionner un collaborateur...</option>
                {members
                  .filter((m) => m.id !== editingMember.id)
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.email} ({m.role})
                    </option>
                  ))}
              </select>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCopyModal(false)}
                  className="px-3 py-1.5 border border-slate-200 text-xs font-semibold rounded-lg hover:bg-slate-100"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  disabled={!sourceMemberId || copying}
                  onClick={handleCopyPermissions}
                  className="px-4 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
                >
                  {copying ? 'Copie en cours...' : 'Appliquer la copie'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Normal List View:
  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Users2 className="w-5 h-5 text-teal-700" />
            <span>Mon Équipe (My Staff)</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Gérez les collaborateurs, invitez de nouveaux membres et définissez leurs permissions
            granulaires.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span>+ Ajouter un membre</span>
        </button>
      </div>

      {/* Tabs: Gestion d'équipe vs Équipes */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          onClick={() => setTab('MANAGEMENT')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition ${
            tab === 'MANAGEMENT'
              ? 'border-teal-600 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Gestion d'équipe
        </button>
        <button
          onClick={() => setTab('TEAMS')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition ${
            tab === 'TEAMS'
              ? 'border-teal-600 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Équipes & Groupes
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 bg-white border border-slate-200 rounded-xl">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Rechercher par nom ou email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
          />
        </form>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="text-xs px-3 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
          >
            <option value="ALL">Tous les rôles</option>
            <option value="ACCOUNT_ADMIN">Administrateurs</option>
            <option value="ACCOUNT_USER">Utilisateurs</option>
          </select>
        </div>
      </div>

      {/* Staff Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="py-20 flex items-center justify-center text-teal-700">
            <Loader2 className="w-8 h-8 animate-spin" />
          </div>
        ) : members.length === 0 ? (
          <div className="py-16 text-center text-slate-500 text-xs">
            Aucun membre d'équipe trouvé. Cliquez sur « + Ajouter un membre » pour commencer.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-medium">
                  <th className="py-3 px-4">Collaborateur</th>
                  <th className="py-3 px-4">ID Utilisateur</th>
                  <th className="py-3 px-4">Téléphone</th>
                  <th className="py-3 px-4">Rôle</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-teal-50 text-teal-700 font-bold flex items-center justify-center text-xs overflow-hidden">
                          {m.avatarUrl ? (
                            <img
                              src={m.avatarUrl}
                              alt="Avatar"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            m.email.slice(0, 2).toUpperCase()
                          )}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900">{m.email}</div>
                          <div className="text-[11px] text-slate-400">
                            Ajouté le {new Date(m.createdAt).toLocaleDateString('fr-FR')}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-slate-100 rounded text-[11px] font-mono text-slate-600">
                        <span>{m.userId.slice(0, 10)}...</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(m.userId);
                            toast('ID utilisateur copié !', 'success');
                          }}
                          className="hover:text-teal-700"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-slate-600">
                      {m.phone || 'Non configuré'}
                      {m.extension ? ` (Ext. ${m.extension})` : ''}
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          m.role === 'ACCOUNT_ADMIN' || m.role === 'OWNER'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {m.role}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingMember(m)}
                          className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-600 hover:text-teal-700 transition"
                          title="Modifier"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMember(m.id)}
                          className="p-1.5 hover:bg-red-50 rounded-lg text-slate-400 hover:text-red-600 transition"
                          title="Supprimer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Member Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateMember}
            className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Users2 className="w-4 h-4 text-teal-700" />
              <span>Inviter un collaborateur</span>
            </h3>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Email professionnel *
              </label>
              <input
                type="email"
                required
                placeholder="collaborateur@entreprise.com"
                value={newMemberForm.email}
                onChange={(e) => setNewMemberForm({ ...newMemberForm, email: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Numéro de téléphone
              </label>
              <input
                type="text"
                placeholder="+225..."
                value={newMemberForm.phone}
                onChange={(e) => setNewMemberForm({ ...newMemberForm, phone: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Rôle attribué</label>
              <select
                value={newMemberForm.role}
                onChange={(e) => setNewMemberForm({ ...newMemberForm, role: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
              >
                <option value="ACCOUNT_USER">Utilisateur standard (ACCOUNT_USER)</option>
                <option value="ACCOUNT_ADMIN">Administrateur (ACCOUNT_ADMIN)</option>
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-3 py-1.5 border border-slate-200 text-xs font-semibold rounded-lg hover:bg-slate-100"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={creating}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
              >
                {creating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                <span>Envoyer l'invitation</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
