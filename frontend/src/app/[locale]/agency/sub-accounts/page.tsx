'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Building2,
  Search,
  Plus,
  ArrowRightLeft,
  Settings,
  MoreVertical,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Trash2,
  Filter,
  ExternalLink,
  Users,
  Layers,
  MapPin,
  Phone,
  Calendar,
  X,
  Loader2,
  Sparkles,
} from 'lucide-react';

function SubAccountsListContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [subAccounts, setSubAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAgencyOwn, setShowAgencyOwn] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('createdAt');

  // Wizard Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState<1 | 2>(1);
  const [selectedSnapshotId, setSelectedSnapshotId] = useState<string>('blank');
  const [snapshots, setSnapshots] = useState<any[]>([]);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    legalName: '',
    businessNiche: 'Marketing & Vente',
    accountType: 'CLIENT',
    billingMode: 'REGULAR',
    phone: '',
    website: '',
    address: '',
    city: 'Abidjan',
    country: 'Côte d’Ivoire',
    userLimit: 5,
    contactLimit: 10000,
    includeSampleData: true,
  });
  const [submitting, setSubmitting] = useState(false);

  // Check URL query param to open modal automatically
  useEffect(() => {
    if (searchParams.get('create') === 'true') {
      setIsModalOpen(true);
    }
  }, [searchParams]);

  // Load sub-accounts
  async function loadSubAccounts() {
    setLoading(true);
    try {
      const query = new URLSearchParams({
        search,
        showAgencyOwn: String(showAgencyOwn),
        status: statusFilter,
        sortBy,
      });
      const res = await fetch(`/api/syncrolum/agency/sub-accounts?${query.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setSubAccounts(json.subAccounts || []);
      }
    } catch (e) {
      console.error('Failed to load sub-accounts', e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSubAccounts();
  }, [search, showAgencyOwn, statusFilter, sortBy]);

  // Load snapshots for wizard
  useEffect(() => {
    if (!isModalOpen) return;
    async function loadSnapshots() {
      try {
        const res = await fetch('/api/syncrolum/agency/snapshots');
        if (res.ok) {
          const json = await res.json();
          setSnapshots(json.snapshots || []);
        }
      } catch (e) {
        console.error('Failed to load snapshots for wizard', e);
      }
    }
    loadSnapshots();
  }, [isModalOpen]);

  async function handleSwitchToSubAccount(subAccountId: string) {
    try {
      const res = await fetch('/api/syncrolum/agency/context/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: 'SUB_ACCOUNT', subAccountId }),
      });
      if (res.ok) {
        const json = await res.json();
        window.location.href = json.redirectUrl || '/fr/app/dashboard';
      }
    } catch (e) {
      console.error('Switch error', e);
    }
  }

  async function handleAction(subAccountId: string, action: 'PAUSE' | 'RESUME' | 'DELETE') {
    try {
      const res = await fetch(`/api/syncrolum/agency/sub-accounts/${subAccountId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      if (res.ok) {
        loadSubAccounts();
      }
    } catch (e) {
      console.error('Action error', e);
    }
  }

  async function handleCreateSubAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!formData.name.trim()) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/syncrolum/agency/sub-accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          snapshotId: selectedSnapshotId !== 'blank' ? selectedSnapshotId : undefined,
        }),
      });

      if (res.ok) {
        setIsModalOpen(false);
        setWizardStep(1);
        setFormData({
          name: '',
          legalName: '',
          businessNiche: 'Marketing & Vente',
          accountType: 'CLIENT',
          billingMode: 'REGULAR',
          phone: '',
          website: '',
          address: '',
          city: 'Abidjan',
          country: 'Côte d’Ivoire',
          userLimit: 5,
          contactLimit: 10000,
          includeSampleData: true,
        });
        loadSubAccounts();
      }
    } catch (err) {
      console.error('Creation error', err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Sous-Comptes Clients & Espaces Dédiés
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Gérez l'ensemble des environnements de vos clients avec isolation multi-tenant stricte.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setIsModalOpen(true);
            setWizardStep(1);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-teal-700 transition"
        >
          <Plus className="h-4 w-4" />
          + Créer un Sous-Compte
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Rechercher par nom, ville, téléphone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 focus:border-teal-500 focus:outline-none"
          >
            <option value="ALL">Tous les statuts</option>
            <option value="ACTIVE">Actif</option>
            <option value="PAUSED">En pause</option>
          </select>

          {/* Toggle Agency Own */}
          <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none px-2">
            <input
              type="checkbox"
              checked={showAgencyOwn}
              onChange={(e) => setShowAgencyOwn(e.target.checked)}
              className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <span>Comptes agence</span>
          </label>
        </div>
      </div>

      {/* Sub-Accounts Grid / Cards */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-slate-400">
          <Loader2 className="h-8 w-8 animate-spin text-teal-600 mb-2" />
          <p className="text-xs">Chargement des sous-comptes...</p>
        </div>
      ) : subAccounts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600 mb-3">
            <Building2 className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">Aucun sous-compte trouvé</h3>
          <p className="text-xs text-slate-500 max-w-sm mt-1">
            Créez votre premier sous-compte client ou appliquez un filtre différent.
          </p>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 transition"
          >
            <Plus className="h-3.5 w-3.5" /> Créer un Sous-Compte
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {subAccounts.map((account) => {
            const isPaused = account.status === 'PAUSED';

            return (
              <div
                key={account.id}
                className={`relative flex flex-col justify-between rounded-xl border bg-white p-5 shadow-sm transition hover:shadow-md ${
                  isPaused ? 'border-amber-200 bg-amber-50/20' : 'border-slate-200 hover:border-teal-300'
                }`}
              >
                <div>
                  {/* Top Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-bold text-sm shadow-sm ${
                          account.accountType === 'AGENCY_OWN'
                            ? 'bg-gradient-to-br from-teal-600 to-teal-700 text-white'
                            : 'bg-teal-50 text-teal-700 border border-teal-200'
                        }`}
                      >
                        {account.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate font-bold text-slate-900 text-sm">
                          {account.name}
                        </h3>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="h-3 w-3 text-slate-400" />
                          {account.city || 'Abidjan'}, {account.country || 'Côte d’Ivoire'}
                        </p>
                      </div>
                    </div>

                    {/* Status Badge */}
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isPaused
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {isPaused ? <PauseCircle className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                      {isPaused ? 'En pause' : 'Actif'}
                    </span>
                  </div>

                  {/* Niche & Contacts count */}
                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2.5 text-center text-xs border border-slate-100">
                    <div>
                      <p className="text-[10px] text-slate-400">Contacts</p>
                      <p className="font-bold text-slate-800">{account.contactsCount || 0}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">Pipelines</p>
                      <p className="font-bold text-slate-800">{account.pipelinesCount || 0}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">Membres</p>
                      <p className="font-bold text-slate-800">{account.membersCount || 1}</p>
                    </div>
                  </div>
                </div>

                {/* Bottom Actions */}
                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleSwitchToSubAccount(account.id)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-100 transition border border-teal-200"
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5" />
                    Basculer
                  </button>

                  <Link
                    href={`/fr/agency/sub-accounts/${account.id}`}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                  >
                    <Settings className="h-3.5 w-3.5 text-slate-400" />
                    Gérer
                  </Link>

                  {isPaused ? (
                    <button
                      type="button"
                      onClick={() => handleAction(account.id, 'RESUME')}
                      title="Réactiver le compte"
                      className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                    >
                      <PlayCircle className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleAction(account.id, 'PAUSE')}
                      title="Mettre en pause"
                      className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg transition"
                    >
                      <PauseCircle className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Creation Wizard Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {wizardStep === 1
                    ? 'Étape 1/2 : Choisir un modèle de départ (Snapshot)'
                    : 'Étape 2/2 : Détails du Sous-Compte'}
                </h2>
                <p className="text-xs text-slate-500">
                  {wizardStep === 1
                    ? 'Démarrez avec un modèle vierge ou un template métier prêt à l’emploi.'
                    : 'Configurez l’identité de l’entreprise cliente et ses paramètres régionaux.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleCreateSubAccount}>
              {wizardStep === 1 ? (
                <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Blank Snapshot */}
                    <div
                      onClick={() => setSelectedSnapshotId('blank')}
                      className={`cursor-pointer rounded-xl border p-4 transition ${
                        selectedSnapshotId === 'blank'
                          ? 'border-teal-500 bg-teal-50/30 ring-2 ring-teal-500/20'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700 mb-2">
                        <Building2 className="h-5 w-5" />
                      </div>
                      <h4 className="text-xs font-bold text-slate-900">Espace Vierge</h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Pipeline par défaut, sans automatisations ni formulaires pré-chargés.
                      </p>
                    </div>

                    {/* Snapshots from DB */}
                    {snapshots.map((snap) => (
                      <div
                        key={snap.id}
                        onClick={() => setSelectedSnapshotId(snap.id)}
                        className={`cursor-pointer rounded-xl border p-4 transition ${
                          selectedSnapshotId === snap.id
                            ? 'border-teal-500 bg-teal-50/30 ring-2 ring-teal-500/20'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-100 text-teal-700 mb-2">
                          <Layers className="h-5 w-5" />
                        </div>
                        <h4 className="text-xs font-bold text-slate-900">{snap.name}</h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {snap.industry || 'Multi-activités'} • v{snap.version}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="pt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setWizardStep(2)}
                      className="rounded-lg bg-teal-600 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-700 shadow-sm"
                    >
                      Continuer vers les détails →
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Nom du Sous-Compte *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ex: Clinique Esthétique Cocody"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Raison sociale (Nom légal)
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: SARL Clinique Esthétique"
                        value={formData.legalName}
                        onChange={(e) => setFormData({ ...formData, legalName: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Secteur d'activité / Niche
                      </label>
                      <input
                        type="text"
                        value={formData.businessNiche}
                        onChange={(e) => setFormData({ ...formData, businessNiche: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Téléphone
                      </label>
                      <input
                        type="tel"
                        placeholder="+225 07 00 00 00"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Ville & Pays
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={formData.city}
                          onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                          className="w-1/2 rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={formData.country}
                          onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                          className="w-1/2 rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Type de compte
                      </label>
                      <select
                        value={formData.accountType}
                        onChange={(e) => setFormData({ ...formData, accountType: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                      >
                        <option value="CLIENT">Compte Client</option>
                        <option value="AGENCY_OWN">Mon Propre Compte (Agence)</option>
                      </select>
                    </div>
                  </div>

                  <div className="rounded-lg bg-teal-50/50 p-3 border border-teal-100 flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="sampleData"
                      checked={formData.includeSampleData}
                      onChange={(e) =>
                        setFormData({ ...formData, includeSampleData: e.target.checked })
                      }
                      className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                    />
                    <label htmlFor="sampleData" className="text-xs text-teal-900 cursor-pointer">
                      Inclure des données d'exemple (contacts démo, opportunités types)
                    </label>
                  </div>

                  {/* Buttons */}
                  <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setWizardStep(1)}
                      className="text-xs font-medium text-slate-600 hover:underline"
                    >
                      ← Retour au choix du Snapshot
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsModalOpen(false)}
                        className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                      >
                        Annuler
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50 shadow-sm"
                      >
                        {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        Créer le Sous-Compte
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SubAccountsListPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 max-w-7xl mx-auto flex flex-col items-center justify-center py-16 text-slate-400">
          <Loader2 className="h-8 w-8 animate-spin text-teal-600 mb-2" />
          <p className="text-xs">Chargement...</p>
        </div>
      }
    >
      <SubAccountsListContent />
    </Suspense>
  );
}
