'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Building2,
  ArrowRightLeft,
  Settings,
  MoreVertical,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Trash2,
  Sliders,
  DollarSign,
  Store,
  Shield,
  Calendar,
  Layers,
  Save,
  Plus,
  Loader2,
  Check,
  MapPin,
  Phone,
  Globe,
  User,
} from 'lucide-react';

export default function SubAccountDetailPage() {
  const params = useParams();
  const router = useRouter();
  const subAccountId = params?.id as string;

  const [activeTab, setActiveTab] = useState<
    'DETAILS' | 'FEATURES' | 'REBILLING' | 'RESELLING' | 'MARKETPLACE' | 'ADVANCED' | 'CALENDARS'
  >('DETAILS');

  const [subAccount, setSubAccount] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Tasks & Notes
  const [tasks, setTasks] = useState<any[]>([]);
  const [notes, setNotes] = useState<any[]>([]);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newNoteContent, setNewNoteContent] = useState('');

  // Reselling configs for this subaccount
  const [resellingServices, setResellingServices] = useState<any[]>([]);

  useEffect(() => {
    async function loadData() {
      try {
        const [accRes, tasksRes, notesRes, resellRes] = await Promise.all([
          fetch(`/api/syncrolum/agency/sub-accounts/${subAccountId}`),
          fetch(`/api/syncrolum/agency/sub-accounts/${subAccountId}/tasks`),
          fetch(`/api/syncrolum/agency/sub-accounts/${subAccountId}/notes`),
          fetch(`/api/syncrolum/agency/reselling?organizationId=${subAccountId}`),
        ]);

        if (accRes.ok) {
          const json = await accRes.json();
          setSubAccount(json.subAccount);
        }
        if (tasksRes.ok) {
          const json = await tasksRes.json();
          setTasks(json.tasks || []);
        }
        if (notesRes.ok) {
          const json = await notesRes.json();
          setNotes(json.notes || []);
        }
        if (resellRes.ok) {
          const json = await resellRes.json();
          setResellingServices(json.services || []);
        }
      } catch (err) {
        console.error('Error loading subaccount details', err);
      } finally {
        setLoading(false);
      }
    }
    if (subAccountId) loadData();
  }, [subAccountId]);

  async function handleSwitch() {
    try {
      const res = await fetch('/api/syncrolum/agency/context/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: 'SUB_ACCOUNT', subAccountId }),
      });
      if (res.ok) {
        const data = await res.json();
        window.location.href = data.redirectUrl || '/fr/app/dashboard';
      }
    } catch (e) {
      console.error(e);
    }
  }

  async function handleSaveDetails(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/syncrolum/agency/sub-accounts/${subAccountId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subAccount),
      });
      if (res.ok) {
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 2500);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  }

  async function handleAddTask() {
    if (!newTaskTitle.trim()) return;
    try {
      const res = await fetch(`/api/syncrolum/agency/sub-accounts/${subAccountId}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTaskTitle }),
      });
      if (res.ok) {
        const json = await res.json();
        setTasks([json.task, ...tasks]);
        setNewTaskTitle('');
      }
    } catch (e) {
      console.error(e);
    }
  }

  async function handleAddNote() {
    if (!newNoteContent.trim()) return;
    try {
      const res = await fetch(`/api/syncrolum/agency/sub-accounts/${subAccountId}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newNoteContent }),
      });
      if (res.ok) {
        const json = await res.json();
        setNotes([json.note, ...notes]);
        setNewNoteContent('');
      }
    } catch (e) {
      console.error(e);
    }
  }

  if (loading || !subAccount) {
    return (
      <div className="flex h-96 items-center justify-center text-slate-400">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600 mb-2" />
      </div>
    );
  }

  const isPaused = subAccount.status === 'PAUSED';

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Breadcrumb & Switch Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-center gap-3">
          <Link
            href="/fr/agency/sub-accounts"
            className="text-xs font-semibold text-slate-500 hover:text-slate-800"
          >
            ← Retour aux sous-comptes
          </Link>
          <span className="text-slate-300">/</span>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">{subAccount.name}</h1>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                isPaused ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {isPaused ? 'En pause' : 'Actif'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleSwitch}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 shadow-sm transition"
          >
            <ArrowRightLeft className="h-4 w-4" />
            Basculer vers le Sous-Compte
          </button>
        </div>
      </div>

      {/* 7 Tabs Bar */}
      <div className="flex gap-2 border-b border-slate-200 overflow-x-auto pb-1 text-xs">
        {[
          { key: 'DETAILS', label: '1. Détails de base', icon: Building2 },
          { key: 'FEATURES', label: '2. Fonctionnalités & Limites', icon: Sliders },
          { key: 'REBILLING', label: '3. Refacturation (Rebilling)', icon: DollarSign },
          { key: 'RESELLING', label: '4. Revente (Reselling)', icon: DollarSign },
          { key: 'MARKETPLACE', label: '5. Marketplace', icon: Store },
          { key: 'ADVANCED', label: '6. Paramètres avancés', icon: Shield },
          { key: 'CALENDARS', label: '7. Paramètres Calendriers', icon: Calendar },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex shrink-0 items-center gap-1.5 px-3 py-2 font-medium border-b-2 transition ${
                isActive
                  ? 'border-teal-600 text-teal-700 font-bold bg-teal-50/50 rounded-t-lg'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Details */}
      {activeTab === 'DETAILS' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Details Form */}
          <form
            onSubmit={handleSaveDetails}
            className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
          >
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
              Informations sur l’entreprise cliente
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nom d’affichage *
                </label>
                <input
                  type="text"
                  value={subAccount.name || ''}
                  onChange={(e) => setSubAccount({ ...subAccount, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nom légal (Raison sociale)
                </label>
                <input
                  type="text"
                  value={subAccount.legalName || ''}
                  onChange={(e) => setSubAccount({ ...subAccount, legalName: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Secteur / Niche
                </label>
                <input
                  type="text"
                  value={subAccount.businessNiche || ''}
                  onChange={(e) => setSubAccount({ ...subAccount, businessNiche: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Téléphone</label>
                <input
                  type="text"
                  value={subAccount.phone || ''}
                  onChange={(e) => setSubAccount({ ...subAccount, phone: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Site Web</label>
                <input
                  type="url"
                  value={subAccount.website || ''}
                  onChange={(e) => setSubAccount({ ...subAccount, website: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Adresse</label>
                <input
                  type="text"
                  value={subAccount.address || ''}
                  onChange={(e) => setSubAccount({ ...subAccount, address: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ville</label>
                <input
                  type="text"
                  value={subAccount.city || ''}
                  onChange={(e) => setSubAccount({ ...subAccount, city: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Pays</label>
                <input
                  type="text"
                  value={subAccount.country || ''}
                  onChange={(e) => setSubAccount({ ...subAccount, country: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
              {savedSuccess && (
                <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                  <Check className="h-4 w-4" /> Modifications enregistrées
                </span>
              )}
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                Enregistrer les détails
              </button>
            </div>
          </form>

          {/* Side: Internal Tasks & Notes for Agency Staff */}
          <div className="space-y-6">
            {/* Tasks Panel */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Tâches Internes Agence
              </h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Ex: Valider compte WhatsApp..."
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-teal-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddTask}
                  className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="max-h-40 overflow-y-auto space-y-1.5 pt-1">
                {tasks.length === 0 ? (
                  <p className="text-[11px] text-slate-400">Aucune tâche enregistrée</p>
                ) : (
                  tasks.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-lg border border-slate-100 bg-slate-50 p-2 text-xs flex items-center justify-between"
                    >
                      <span className="truncate">{t.title}</span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(t.createdAt).toLocaleDateString('fr-FR')}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Notes Panel */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Notes Internes & Historique
              </h3>
              <div className="space-y-2">
                <textarea
                  rows={2}
                  placeholder="Ajouter une note de suivi..."
                  value={newNoteContent}
                  onChange={(e) => setNewNoteContent(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 p-2 text-xs focus:border-teal-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddNote}
                  className="w-full rounded-lg bg-slate-100 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                >
                  Ajouter la note
                </button>
              </div>

              <div className="max-h-40 overflow-y-auto space-y-2 pt-1">
                {notes.length === 0 ? (
                  <p className="text-[11px] text-slate-400">Aucune note enregistrée</p>
                ) : (
                  notes.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-xs space-y-1"
                    >
                      <p className="text-slate-700">{n.content}</p>
                      <p className="text-[10px] text-slate-400">
                        {n.author?.name || 'Staff'} •{' '}
                        {new Date(n.createdAt).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Features & Limits */}
      {activeTab === 'FEATURES' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Limites de Quotas Utilisateurs & Contacts
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Définissez les plafonds accordés à ce sous-compte dans le cadre de son forfait.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Limite d’utilisateurs (Comptes membres)
              </label>
              <input
                type="number"
                value={subAccount.userLimit || 5}
                onChange={(e) =>
                  setSubAccount({ ...subAccount, userLimit: parseInt(e.target.value, 10) })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Limite de contacts CRM
              </label>
              <input
                type="number"
                value={subAccount.contactLimit || 10000}
                onChange={(e) =>
                  setSubAccount({ ...subAccount, contactLimit: parseInt(e.target.value, 10) })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="button"
              onClick={handleSaveDetails}
              className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
            >
              Enregistrer les limites
            </button>
          </div>
        </div>
      )}

      {/* Tab 4: Reselling */}
      {activeTab === 'RESELLING' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Tarifs de Revente Personnalisés pour ce Sous-Compte
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Définissez des marges spécifiques pour ce client ou conservez les tarifs agence par
              défaut.
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {resellingServices.map((srv) => (
              <div key={srv.serviceKey} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-xs font-bold text-slate-800">{srv.name}</h4>
                  <p className="text-[11px] text-slate-500">
                    Coût de gros : {srv.wholesalePriceCents} FCFA {srv.unit}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-teal-700">
                    Prix facturé : {srv.resellPriceCents} FCFA
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    Marge x{srv.markupMultiplier}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Other tabs fallback cleanly */}
      {['REBILLING', 'MARKETPLACE', 'ADVANCED', 'CALENDARS'].includes(activeTab) && (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <Settings className="h-8 w-8 text-teal-600 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-slate-900">Paramétrage Actif</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
            Les réglages de cette section sont synchronisés avec les politiques globales de votre
            agence.
          </p>
        </div>
      )}
    </div>
  );
}
