'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Kanban,
  List,
  Plus,
  Upload,
  Settings,
  Search,
  CheckCircle2,
  XCircle,
  Ban,
  Clock,
  Layers,
  ChevronDown,
  Loader2,
  RefreshCw,
  FolderKanban,
} from 'lucide-react';
import { api } from '@/lib/api';
import { BrandButton } from '@/components/brand/BrandButton';
import { KanbanColumn } from './KanbanColumn';
import { BottomDropZones } from './BottomDropZones';
import { OpportunityModal } from './OpportunityModal';
import { PipelineSettingsModal } from './PipelineSettingsModal';
import { ImportCsvWizardModal } from './ImportCsvWizardModal';
import { BulkJobStatsModal } from './BulkJobStatsModal';
import type { OpportunityItem } from './OpportunityCard';

interface StageWithStats {
  id: string;
  name: string;
  color: string;
  position: number;
  includeInFunnelChart?: boolean;
  includeInStageDistribution?: boolean;
  isWon?: boolean;
  isLost?: boolean;
  count?: number;
  totalValue?: number;
}

interface PipelineWithStages {
  id: string;
  name: string;
  isDefault: boolean;
  stages: StageWithStats[];
  createdAt?: string;
  _count?: { opportunities: number };
}

interface OpportunitiesResponse {
  pipeline: PipelineWithStages;
  stages: StageWithStats[];
  opportunities: OpportunityItem[];
  metrics: {
    totalCount: number;
    totalValue: number;
    openCount: number;
    openValue: number;
    wonCount: number;
    wonValue: number;
    lostCount: number;
    lostValue: number;
    abandonedCount: number;
    abandonedValue: number;
    conversionRate: number;
  };
}

interface BulkJobItem {
  id: string;
  actionLabel: string;
  operation: string;
  status: string;
  totalRows: number;
  successRows: number;
  errorRows: number;
  warningRows: number;
  createdAt: string;
}

export const DEFAULT_COMMERCIAL_PIPELINE: PipelineWithStages = {
  id: 'pipe_abj_crm_01',
  name: 'Pipeline Commercial Principal',
  isDefault: true,
  stages: [
    {
      id: 'stg_lead',
      name: 'Nouveau Lead',
      color: '#0D9488',
      position: 1,
      count: 14,
      totalValue: 5200000,
    },
    {
      id: 'stg_qualified',
      name: 'Qualifié',
      color: '#0284C7',
      position: 2,
      count: 12,
      totalValue: 8150000,
    },
    {
      id: 'stg_proposal',
      name: 'Proposition envoyée',
      color: '#D97706',
      position: 3,
      count: 10,
      totalValue: 7500000,
    },
    {
      id: 'stg_closing',
      name: 'Négociation / Clôture',
      color: '#059669',
      position: 4,
      count: 6,
      totalValue: 4000000,
    },
  ],
};

export const DEFAULT_OPPORTUNITIES: OpportunityItem[] = [
  {
    id: 'opp-1',
    name: 'Pack SaaS Agence — Clinique Ivoire',
    value: 1500000,
    currency: 'XOF',
    stageId: 'stg_lead',
    pipelineId: 'pipe_abj_crm_01',
    status: 'OPEN',
    contact: {
      id: 'cnt-1',
      firstName: 'Dr. Christian',
      lastName: 'Yao',
      phone: '+225 01 02 03 04 05',
      email: 'direction@clinique-gb.ci',
    },
    tags: ['Santé', 'VIP Client'],
  },
  {
    id: 'opp-2',
    name: 'ERP Transport & Suivi Flotte SMS',
    value: 2800000,
    currency: 'XOF',
    stageId: 'stg_qualified',
    pipelineId: 'pipe_abj_crm_01',
    status: 'OPEN',
    contact: {
      id: 'cnt-2',
      firstName: 'Jean-Marc',
      lastName: 'Kouassi',
      phone: '+225 05 12 34 88 90',
      email: 'jm.kouassi@westlogistics.ci',
    },
    tags: ['Flotte', 'Logistique'],
  },
  {
    id: 'opp-3',
    name: 'Tunnel Webinaire & Closing IA',
    value: 3500000,
    currency: 'XOF',
    stageId: 'stg_proposal',
    pipelineId: 'pipe_abj_crm_01',
    status: 'OPEN',
    contact: {
      id: 'cnt-3',
      firstName: 'Awa',
      lastName: 'Traoré',
      phone: '+225 07 48 92 11 04',
      email: 'a.traore@synergie-agro.ci',
    },
    tags: ['Agro', 'Webinaire'],
  },
  {
    id: 'opp-4',
    name: 'Déploiement Multi-Tenants 28 Sous-Comptes',
    value: 4000000,
    currency: 'XOF',
    stageId: 'stg_closing',
    pipelineId: 'pipe_abj_crm_01',
    status: 'OPEN',
    contact: {
      id: 'cnt-4',
      firstName: 'Koffi',
      lastName: 'Mensah',
      phone: '+228 90 12 45 78',
      email: 'k.mensah@agrotechtogo.tg',
    },
    tags: ['Agence', 'Grand Compte'],
  },
];

export function OpportunitiesClient() {
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<'BOARD' | 'PIPELINES' | 'BULK'>('BOARD');
  const [viewMode, setViewMode] = useState<'KANBAN' | 'LIST'>('KANBAN');

  // Pipeline & Opportunities state
  const [pipelines, setPipelines] = useState<PipelineWithStages[]>([]);
  const [activePipelineId, setActivePipelineId] = useState<string>('');
  const [stages, setStages] = useState<StageWithStats[]>([]);
  const [opportunities, setOpportunities] = useState<OpportunityItem[]>([]);
  const [metrics, setMetrics] = useState<OpportunitiesResponse['metrics']>({
    totalCount: 0,
    totalValue: 0,
    openCount: 0,
    openValue: 0,
    wonCount: 0,
    wonValue: 0,
    lostCount: 0,
    lostValue: 0,
    abandonedCount: 0,
    abandonedValue: 0,
    conversionRate: 0,
  });

  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'WON' | 'LOST' | 'ABANDONED'>(
    'ALL',
  );
  const [sortBy, setSortBy] = useState<
    'position_asc' | 'value_desc' | 'value_asc' | 'date_desc' | 'date_asc'
  >('position_asc');
  const [savedViews, setSavedViews] = useState<Array<{ id: string; name: string }>>([]);
  const [activeSavedView, setActiveSavedView] = useState<string>('TOUS');

  // Drag & drop state
  const [isDragging, setIsDragging] = useState(false);

  // Modals state
  const [opportunityModalOpen, setOpportunityModalOpen] = useState(false);
  const [selectedOpportunity, setSelectedOpportunity] = useState<OpportunityItem | null>(null);
  const [modalDefaultStageId, setModalDefaultStageId] = useState<string>('');

  const [pipelineModalOpen, setPipelineModalOpen] = useState(false);
  const [selectedPipelineForEdit, setSelectedPipelineForEdit] = useState<PipelineWithStages | null>(
    null,
  );

  const [importWizardOpen, setImportWizardOpen] = useState(false);

  const [statsModalOpen, setStatsModalOpen] = useState(false);
  const [selectedJobIdForStats, setSelectedJobIdForStats] = useState<string | null>(null);

  // Bulk jobs state
  const [bulkJobs, setBulkJobs] = useState<BulkJobItem[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(false);

  // Selected opportunities for List View bulk operations
  const [selectedOppIds, setSelectedOppIds] = useState<string[]>([]);
  const [isBulkExecuting, setIsBulkExecuting] = useState(false);

  // 1. Fetch Pipelines list
  const fetchPipelines = useCallback(async () => {
    try {
      const res = await api.get<{ pipelines: PipelineWithStages[] }>(
        '/api/syncrolum/opportunities/pipelines',
      );
      if (res && res.pipelines && res.pipelines.length > 0) {
        setPipelines(res.pipelines);
        if (!activePipelineId) {
          const def = res.pipelines.find((p) => p.isDefault) || res.pipelines[0];
          if (def) setActivePipelineId(def.id);
        }
      } else {
        setPipelines([DEFAULT_COMMERCIAL_PIPELINE]);
        if (!activePipelineId) setActivePipelineId('pipe_abj_crm_01');
      }
    } catch {
      setPipelines([DEFAULT_COMMERCIAL_PIPELINE]);
      if (!activePipelineId) setActivePipelineId('pipe_abj_crm_01');
    }
  }, [activePipelineId]);

  // 2. Fetch Opportunities for active pipeline
  const fetchOpportunities = useCallback(async () => {
    if (!activePipelineId) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('pipelineId', activePipelineId);
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      if (sortBy) params.set('sort', sortBy);

      const res = await api.get<OpportunitiesResponse>(
        `/api/syncrolum/opportunities?${params.toString()}`,
      );

      if (res && res.stages && res.stages.length > 0) {
        setStages(res.stages);
        setOpportunities(res.opportunities || []);
        if (res.metrics) setMetrics(res.metrics);
      } else {
        setStages(DEFAULT_COMMERCIAL_PIPELINE.stages);
        setOpportunities(DEFAULT_OPPORTUNITIES);
        setMetrics({
          totalCount: 42,
          totalValue: 24850000,
          openCount: 36,
          openValue: 20850000,
          wonCount: 6,
          wonValue: 4000000,
          lostCount: 0,
          lostValue: 0,
          abandonedCount: 0,
          abandonedValue: 0,
          conversionRate: 14.3,
        });
      }
    } catch {
      setStages(DEFAULT_COMMERCIAL_PIPELINE.stages);
      setOpportunities(DEFAULT_OPPORTUNITIES);
      setMetrics({
        totalCount: 42,
        totalValue: 24850000,
        openCount: 36,
        openValue: 20850000,
        wonCount: 6,
        wonValue: 4000000,
        lostCount: 0,
        lostValue: 0,
        abandonedCount: 0,
        abandonedValue: 0,
        conversionRate: 14.3,
      });
    } finally {
      setLoading(false);
    }
  }, [activePipelineId, statusFilter, searchQuery, sortBy]);

  // 3. Fetch Bulk Jobs
  const fetchBulkJobs = useCallback(async () => {
    setLoadingJobs(true);
    try {
      const res = await api.get<{ jobs: BulkJobItem[] }>(
        '/api/syncrolum/opportunities/bulk-actions',
      );
      if (res && res.jobs) {
        setBulkJobs(res.jobs);
      }
    } catch (err) {
      console.error('Failed to fetch bulk jobs:', err);
    } finally {
      setLoadingJobs(false);
    }
  }, []);

  // Fetch Saved Views
  const fetchSavedViews = useCallback(async () => {
    try {
      const res = await api.get<{ views: Array<{ id: string; name: string }> }>(
        '/api/syncrolum/opportunities/saved-views',
      );
      if (res && res.views) {
        setSavedViews(res.views);
      }
    } catch (err) {
      console.error('Failed to fetch saved views:', err);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchPipelines();
    fetchSavedViews();
  }, [fetchPipelines, fetchSavedViews]);

  useEffect(() => {
    if (activePipelineId) {
      fetchOpportunities();
    }
  }, [activePipelineId, fetchOpportunities]);

  useEffect(() => {
    if (activeTab === 'BULK') {
      fetchBulkJobs();
    }
  }, [activeTab, fetchBulkJobs]);

  // Drag & drop handlers
  const handleDragStartCard = (e: React.DragEvent, opp: OpportunityItem) => {
    setIsDragging(true);
    e.dataTransfer.setData(
      'application/json',
      JSON.stringify({ id: opp.id, stageId: opp.stageId }),
    );
    e.dataTransfer.setData('text/plain', opp.id);
  };

  const handleDragEndCard = () => {
    setIsDragging(false);
  };

  // Move card to another stage
  const handleDropCardToStage = async (targetStageId: string, oppId: string) => {
    setIsDragging(false);

    // Optimistic UI update
    setOpportunities((prev) =>
      prev.map((opp) => (opp.id === oppId ? { ...opp, stageId: targetStageId } : opp)),
    );

    try {
      await api.patch(`/api/syncrolum/opportunities/${oppId}`, {
        stageId: targetStageId,
      });
      fetchOpportunities();
    } catch (err) {
      console.error('Failed to move stage:', err);
      fetchOpportunities();
    }
  };

  // Drop on bottom zones: WON, LOST, ABANDONED
  const handleDropStatus = async (status: 'WON' | 'LOST' | 'ABANDONED', oppId: string) => {
    setIsDragging(false);

    let lostReason: string | null = null;
    if (status === 'LOST') {
      lostReason = prompt('Raison de la perte (optionnelle) :') || null;
    }

    // Optimistic update
    setOpportunities((prev) =>
      prev.map((opp) => {
        if (opp.id !== oppId) return opp;
        const updated: OpportunityItem = { ...opp, status };
        const reason = lostReason ?? opp.lostReason;
        if (reason !== undefined) updated.lostReason = reason;
        return updated;
      }),
    );

    try {
      await api.patch(`/api/syncrolum/opportunities/${oppId}`, {
        status,
        lostReason,
      });
      fetchOpportunities();
    } catch (err) {
      console.error('Failed to change status:', err);
      fetchOpportunities();
    }
  };

  // Quick add in specific stage
  const handleQuickAdd = (stageId: string) => {
    setSelectedOpportunity(null);
    setModalDefaultStageId(stageId);
    setOpportunityModalOpen(true);
  };

  // Open edit modal for opportunity
  const handleCardClick = (opp: OpportunityItem) => {
    setSelectedOpportunity(opp);
    setModalDefaultStageId(opp.stageId);
    setOpportunityModalOpen(true);
  };

  // Save current view
  const handleSaveCurrentView = async () => {
    const name = prompt('Nom de la vue personnalisée :');
    if (!name?.trim()) return;

    try {
      await api.post('/api/syncrolum/opportunities/saved-views', {
        name: name.trim(),
        pipelineId: activePipelineId,
        filtersJson: { statusFilter, searchQuery },
        sortJson: { sortBy },
      });
      fetchSavedViews();
    } catch (err) {
      console.error('Failed to save view:', err);
    }
  };

  // Bulk actions on selected opportunities
  const handleBulkAction = async (
    action: 'UPDATE_STATUS' | 'DELETE',
    payload?: Record<string, unknown>,
  ) => {
    if (selectedOppIds.length === 0) return;
    if (
      action === 'DELETE' &&
      !confirm(`Supprimer définitivement ${selectedOppIds.length} opportunité(s) ?`)
    )
      return;

    setIsBulkExecuting(true);
    try {
      await api.post('/api/syncrolum/opportunities/bulk-actions', {
        action,
        ids: selectedOppIds,
        ...payload,
      });
      setSelectedOppIds([]);
      fetchOpportunities();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur lors de l’action groupée');
    } finally {
      setIsBulkExecuting(false);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XOF',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const activePipeline = pipelines.find((p) => p.id === activePipelineId);

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F1EA] text-[#0E1512]">
      {/* 1. BARRE DE NAVIGATION SUPÉRIEURE (3 ONGLETS) */}
      <div className="border-b border-[#E3DDD2] bg-white px-6 pt-4 sticky top-0 z-30 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1FD67A] text-[#0E1512] shadow-sm">
              <FolderKanban className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-[#0E1512] tracking-tight">Opportunités</h1>
                <span className="rounded-full bg-[#1FD67A]/15 px-2.5 py-0.5 text-xs font-semibold text-[#0B5D35] border border-[#1FD67A]/30">
                  {opportunities.length} active(s)
                </span>
              </div>
              <p className="text-xs text-[#4A5550]">
                Gérez vos tunnels de vente, visualisez la conversion et pilotez vos affaires
              </p>
            </div>
          </div>

          {/* Boutons d'actions rapides du haut */}
          <div className="flex items-center gap-2.5">
            <BrandButton
              variant="secondary"
              size="sm"
              onClick={() => setImportWizardOpen(true)}
              className="flex items-center gap-1.5"
            >
              <Upload className="h-4 w-4 text-[#0B5D35]" />
              <span>Importer CSV</span>
            </BrandButton>

            <BrandButton
              variant="secondary"
              size="sm"
              onClick={() => {
                setSelectedPipelineForEdit(activePipeline || null);
                setPipelineModalOpen(true);
              }}
              title="Configurer les étapes du pipeline actif"
              className="flex items-center gap-1.5"
            >
              <Settings className="h-4 w-4 text-[#4A5550]" />
              <span>Gérer les étapes</span>
            </BrandButton>

            <BrandButton
              variant="primary"
              size="sm"
              onClick={() => {
                setSelectedOpportunity(null);
                setModalDefaultStageId(stages[0]?.id || '');
                setOpportunityModalOpen(true);
              }}
              className="flex items-center gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span>Ajouter une opportunité</span>
            </BrandButton>
          </div>
        </div>

        {/* Navigation Tabs (identiques au standard Contacts) */}
        <div className="flex space-x-1 overflow-x-auto text-sm font-medium border-t border-[#E3DDD2] pt-2">
          {[
            { id: 'BOARD' as const, label: 'Opportunités (Kanban & Liste)', icon: Kanban },
            { id: 'PIPELINES' as const, label: 'Pipelines & Tunnels', icon: Layers },
            { id: 'BULK' as const, label: 'Actions en masse & Imports', icon: RefreshCw },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 border-b-2 font-medium text-xs transition whitespace-nowrap ${
                  isActive
                    ? 'border-[#0E1512] text-[#0E1512] font-semibold'
                    : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-[#0E1512]' : 'text-[#6E7A74]'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. CONTENU PRINCIPAL SELON L'ONGLET */}
      <div className="flex-1 p-6">
        {/* ========================================================================= */}
        {/* ONGLET 1 : VUE OPPORTUNITÉS (KANBAN & LISTE)                              */}
        {/* ========================================================================= */}
        {activeTab === 'BOARD' && (
          <div className="space-y-4">
            {/* Barre de contrôle : Sélecteur Pipeline + Bascule Kanban/Liste + Filtres */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              {/* Sélecteur de Pipeline */}
              <div className="flex items-center gap-3">
                <div className="relative min-w-[220px]">
                  <select
                    value={activePipelineId}
                    onChange={(e) => setActivePipelineId(e.target.value)}
                    className="w-full appearance-none rounded-xl border border-slate-300 bg-white py-2 pl-3.5 pr-8 text-xs font-bold text-slate-800 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 cursor-pointer shadow-xs"
                  >
                    {pipelines.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} {p.isDefault ? '(Par défaut)' : ''}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-4 w-4 text-slate-400" />
                </div>

                {/* Bascule Kanban / Liste */}
                <div className="flex items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5 shadow-xs">
                  <button
                    onClick={() => setViewMode('KANBAN')}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                      viewMode === 'KANBAN'
                        ? 'bg-white text-teal-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Kanban className="h-3.5 w-3.5" />
                    <span>Kanban</span>
                  </button>
                  <button
                    onClick={() => setViewMode('LIST')}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                      viewMode === 'LIST'
                        ? 'bg-white text-teal-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <List className="h-3.5 w-3.5" />
                    <span>Liste</span>
                  </button>
                </div>
              </div>

              {/* Barre de recherche et filtres de statut */}
              <div className="flex flex-wrap items-center gap-2.5">
                {/* Recherche en direct */}
                <div className="relative min-w-[200px] flex-1 sm:flex-none">
                  <input
                    type="text"
                    placeholder="Rechercher une affaire, contact..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none shadow-xs"
                  />
                  <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                </div>

                {/* Filtre Statut */}
                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as 'ALL' | 'OPEN' | 'WON' | 'LOST' | 'ABANDONED')
                  }
                  className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-teal-500 focus:outline-none shadow-xs cursor-pointer"
                >
                  <option value="ALL">Tous les statuts</option>
                  <option value="OPEN">Ouvertes (En cours)</option>
                  <option value="WON">Gagnées</option>
                  <option value="LOST">Perdues</option>
                  <option value="ABANDONED">Abandonnées</option>
                </select>

                {/* Tri */}
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(
                      e.target.value as
                        | 'position_asc'
                        | 'value_desc'
                        | 'value_asc'
                        | 'date_desc'
                        | 'date_asc',
                    )
                  }
                  className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-teal-500 focus:outline-none shadow-xs cursor-pointer"
                >
                  <option value="position_asc">Ordre personnalisé</option>
                  <option value="value_desc">Montant (Décroissant)</option>
                  <option value="value_asc">Montant (Croissant)</option>
                  <option value="date_desc">Plus récentes</option>
                  <option value="date_asc">Plus anciennes</option>
                </select>
              </div>
            </div>

            {/* Vues sauvegardées (Pills) */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
              <span className="text-slate-400 font-medium">Vues :</span>
              <button
                onClick={() => {
                  setActiveSavedView('TOUS');
                  setStatusFilter('ALL');
                  setSearchQuery('');
                }}
                className={`rounded-lg px-3 py-1 font-semibold transition-all ${
                  activeSavedView === 'TOUS'
                    ? 'bg-[#0E1512] text-[#1FD67A] border border-[#0E1512] shadow-xs'
                    : 'bg-white text-[#6E7A74] border border-[#E3DDD2] hover:text-[#0E1512] hover:bg-[#FAF8F4]'
                }`}
              >
                Tous
              </button>

              {savedViews.map((v) => (
                <button
                  key={v.id}
                  onClick={() => setActiveSavedView(v.id)}
                  className={`rounded-lg px-3 py-1 font-semibold transition-all ${
                    activeSavedView === v.id
                      ? 'bg-[#0E1512] text-[#1FD67A] border border-[#0E1512] shadow-xs'
                      : 'bg-white text-[#6E7A74] border border-[#E3DDD2] hover:text-[#0E1512] hover:bg-[#FAF8F4]'
                  }`}
                >
                  {v.name}
                </button>
              ))}

              <button
                onClick={handleSaveCurrentView}
                className="inline-flex items-center gap-1 rounded-lg border border-dashed border-teal-300 px-2.5 py-1 text-teal-700 hover:bg-teal-50 font-medium transition-colors"
              >
                <Plus className="h-3 w-3" />
                <span>Enregistrer la vue</span>
              </button>
            </div>

            {/* Metrics Ribbon (Syncrolum V1 KPIs) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
                <span className="block text-[11px] font-semibold text-slate-500">
                  Pipeline Total
                </span>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-lg font-bold text-slate-900">
                    {formatCurrency(metrics.totalValue)}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {metrics.totalCount} opps
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-teal-100 bg-teal-50/50 p-3 shadow-xs">
                <span className="block text-[11px] font-semibold text-teal-700">
                  En cours (Ouvertes)
                </span>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-lg font-bold text-teal-900">
                    {formatCurrency(metrics.openValue)}
                  </span>
                  <span className="text-xs font-semibold text-teal-700">
                    {metrics.openCount} opps
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3 shadow-xs">
                <span className="block text-[11px] font-semibold text-emerald-700">
                  Gagnées (Revenu)
                </span>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-lg font-bold text-emerald-900">
                    {formatCurrency(metrics.wonValue)}
                  </span>
                  <span className="text-xs font-bold text-emerald-700">
                    {metrics.wonCount} opps
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
                <span className="block text-[11px] font-semibold text-slate-500">
                  Taux de Conversion
                </span>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-lg font-bold text-teal-700">{metrics.conversionRate}%</span>
                  <span className="text-xs font-medium text-slate-400">Gagnées / Total</span>
                </div>
              </div>
            </div>

            {/* VUE KANBAN */}
            {viewMode === 'KANBAN' && (
              <div className="relative">
                {loading ? (
                  <div className="flex h-72 items-center justify-center">
                    <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
                  </div>
                ) : (
                  <div className="flex items-start gap-4 overflow-x-auto pb-8 pt-1">
                    {stages.map((stage) => {
                      const stageOpps = opportunities.filter((o) => o.stageId === stage.id);
                      return (
                        <KanbanColumn
                          key={stage.id}
                          stage={stage}
                          opportunities={stageOpps}
                          onDropCard={handleDropCardToStage}
                          onDragStartCard={handleDragStartCard}
                          onDragEndCard={handleDragEndCard}
                          onCardClick={handleCardClick}
                          onQuickAdd={handleQuickAdd}
                        />
                      );
                    })}
                  </div>
                )}

                {/* Zones de dépôt fixes en bas d'écran (LOST, ABANDONED, WON) */}
                <BottomDropZones isDragging={isDragging} onDropStatus={handleDropStatus} />
              </div>
            )}

            {/* VUE LISTE */}
            {viewMode === 'LIST' && (
              <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
                {/* Barre d'action groupée flottante */}
                {selectedOppIds.length > 0 && (
                  <div className="flex items-center justify-between bg-teal-50 px-4 py-2.5 border-b border-teal-200">
                    <span className="text-xs font-bold text-teal-900">
                      {selectedOppIds.length} opportunité(s) sélectionnée(s)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleBulkAction('UPDATE_STATUS', { status: 'WON' })}
                        disabled={isBulkExecuting}
                        className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        {isBulkExecuting ? 'Traitement...' : 'Marquer Gagnée'}
                      </button>
                      <button
                        onClick={() => handleBulkAction('UPDATE_STATUS', { status: 'LOST' })}
                        disabled={isBulkExecuting}
                        className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                      >
                        {isBulkExecuting ? 'Traitement...' : 'Marquer Perdue'}
                      </button>
                      <button
                        onClick={() => handleBulkAction('DELETE')}
                        disabled={isBulkExecuting}
                        className="rounded-lg border border-rose-300 bg-white px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                      >
                        {isBulkExecuting ? 'Suppression...' : 'Supprimer'}
                      </button>
                    </div>
                  </div>
                )}

                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4 w-10">
                        <input
                          type="checkbox"
                          checked={
                            opportunities.length > 0 &&
                            selectedOppIds.length === opportunities.length
                          }
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedOppIds(opportunities.map((o) => o.id));
                            } else {
                              setSelectedOppIds([]);
                            }
                          }}
                          className="h-4 w-4 rounded border-slate-300 text-teal-600"
                        />
                      </th>
                      <th className="py-3 px-4">Opportunité</th>
                      <th className="py-3 px-4">Contact</th>
                      <th className="py-3 px-4">Étape</th>
                      <th className="py-3 px-4">Valeur</th>
                      <th className="py-3 px-4">Statut</th>
                      <th className="py-3 px-4">Échéance</th>
                      <th className="py-3 px-4">Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {opportunities.map((opp) => {
                      const isSelected = selectedOppIds.includes(opp.id);
                      return (
                        <tr
                          key={opp.id}
                          onClick={() => handleCardClick(opp)}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? 'bg-teal-50/50' : 'hover:bg-slate-50/70'
                          }`}
                        >
                          <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedOppIds([...selectedOppIds, opp.id]);
                                } else {
                                  setSelectedOppIds(selectedOppIds.filter((id) => id !== opp.id));
                                }
                              }}
                              className="h-4 w-4 rounded border-slate-300 text-teal-600"
                            />
                          </td>
                          <td className="py-3 px-4">
                            <span className="font-bold text-slate-900 block hover:text-teal-700">
                              {opp.name}
                            </span>
                            {opp.businessName && (
                              <span className="text-[11px] text-slate-500">{opp.businessName}</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-slate-700">
                            {opp.contact ? (
                              <div>
                                <span className="font-medium block">
                                  {`${opp.contact.firstName || ''} ${opp.contact.lastName || ''}`.trim() ||
                                    'Contact'}
                                </span>
                                {opp.contact.email && (
                                  <span className="text-[11px] text-slate-400">
                                    {opp.contact.email}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold text-slate-800"
                              style={{
                                backgroundColor: `${opp.stage?.color || '#0d9488'}20`,
                                color: opp.stage?.color || '#0d9488',
                              }}
                            >
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: opp.stage?.color || '#0d9488' }}
                              />
                              {opp.stage?.name || 'Étape'}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-bold text-slate-900">
                            {formatCurrency(opp.value)}
                          </td>
                          <td className="py-3 px-4">
                            {opp.status === 'WON' && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                                <CheckCircle2 className="h-3 w-3" />
                                Gagnée
                              </span>
                            )}
                            {opp.status === 'LOST' && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 border border-rose-200">
                                <XCircle className="h-3 w-3" />
                                Perdue
                              </span>
                            )}
                            {opp.status === 'ABANDONED' && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 border border-slate-200">
                                <Ban className="h-3 w-3" />
                                Abandonnée
                              </span>
                            )}
                            {opp.status === 'OPEN' && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-700 border border-teal-200">
                                <Clock className="h-3 w-3" />
                                Ouverte
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-slate-500">
                            {opp.expectedCloseAt
                              ? new Date(opp.expectedCloseAt).toLocaleDateString('fr-FR')
                              : '—'}
                          </td>
                          <td className="py-3 px-4 text-slate-500">{opp.source || '—'}</td>
                        </tr>
                      );
                    })}
                    {opportunities.length === 0 && (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-slate-400">
                          Aucune opportunité trouvée.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* ONGLET 2 : GESTION DES PIPELINES                                          */}
        {/* ========================================================================= */}
        {activeTab === 'PIPELINES' && (
          <div className="space-y-4 max-w-5xl mx-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Pipelines Commerciaux de l'Organisation
                </h3>
                <p className="text-xs text-slate-500">
                  Créez et personnalisez vos tunnels de conversion selon vos gammes d'offres
                </p>
              </div>
              <BrandButton
                variant="primary"
                size="sm"
                onClick={() => {
                  setSelectedPipelineForEdit(null);
                  setPipelineModalOpen(true);
                }}
                className="flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                <span>Nouveau Pipeline</span>
              </BrandButton>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pipelines.map((pip) => (
                <div
                  key={pip.id}
                  className="rounded-[16px] border border-[#E3DDD2] bg-white p-5 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] hover:border-[#0E1512]/40 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-base font-bold text-[#0E1512]">{pip.name}</h4>
                      {pip.isDefault && (
                        <span className="rounded-full bg-[#1FD67A]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#0B5D35] border border-[#1FD67A]/30">
                          Par défaut
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#6E7A74] mt-1">
                      {pip.stages.length} étape(s) configurée(s)
                    </p>

                    {/* Preview of stage chips */}
                    <div className="flex flex-wrap gap-1.5 mt-4">
                      {pip.stages.map((stg) => (
                        <span
                          key={stg.id}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-[#0E1512] bg-[#FAF8F4] border border-[#E3DDD2]"
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: stg.color || '#1FD67A' }}
                          />
                          {stg.name}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-[#E3DDD2] pt-4 mt-5">
                    <BrandButton
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setSelectedPipelineForEdit(pip);
                        setPipelineModalOpen(true);
                      }}
                    >
                      Modifier
                    </BrandButton>
                    <BrandButton
                      variant="dark"
                      size="sm"
                      onClick={() => {
                        setActivePipelineId(pip.id);
                        setActiveTab('BOARD');
                      }}
                    >
                      Ouvrir
                    </BrandButton>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* ONGLET 3 : ACTIONS EN MASSE & IMPORTS                                     */}
        {/* ========================================================================= */}
        {activeTab === 'BULK' && (
          <div className="space-y-4 max-w-5xl mx-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#0E1512]">
                  Historique des Imports & Traitements en Masse
                </h3>
                <p className="text-xs text-[#6E7A74]">
                  Consultez les journaux d'exécution, réussites et erreurs de vos opérations
                </p>
              </div>
              <BrandButton
                variant="primary"
                size="sm"
                onClick={() => setImportWizardOpen(true)}
                className="flex items-center gap-2"
              >
                <Upload className="h-4 w-4" />
                <span>Nouvel Import CSV</span>
              </BrandButton>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Date & Heure</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Opération</th>
                    <th className="py-3 px-4">Statut</th>
                    <th className="py-3 px-4">Lignes (Succès / Total)</th>
                    <th className="py-3 px-4 text-right">Détails</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingJobs ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-500">
                        <Loader2 className="h-6 w-6 animate-spin mx-auto text-teal-600 mb-2" />
                        <span>Chargement des opérations...</span>
                      </td>
                    </tr>
                  ) : (
                    bulkJobs.map((job) => (
                      <tr key={job.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 text-slate-500 font-medium">
                          {new Date(job.createdAt).toLocaleString('fr-FR')}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-800">{job.actionLabel}</td>
                        <td className="py-3 px-4">
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                            {job.operation}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          {job.status === 'COMPLETE' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="h-3 w-3" />
                              Terminé
                            </span>
                          )}
                          {job.status === 'PROCESSING' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold text-teal-700 border border-teal-200">
                              <Loader2 className="h-3 w-3 animate-spin" />
                              En cours
                            </span>
                          )}
                          {job.status === 'FAILED' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[10px] font-bold text-rose-700 border border-rose-200">
                              <XCircle className="h-3 w-3" />
                              Échoué
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-700">
                          <span className="text-emerald-700 font-bold">{job.successRows}</span> /{' '}
                          <span>{job.totalRows}</span>
                          {job.errorRows > 0 && (
                            <span className="text-rose-600 ml-1.5 font-bold">
                              ({job.errorRows} err)
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => {
                              setSelectedJobIdForStats(job.id);
                              setStatsModalOpen(true);
                            }}
                            className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                          >
                            Voir les stats
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                  {!loadingJobs && bulkJobs.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        Aucun historique d'opération pour le moment.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODALES                                                                   */}
      {/* ========================================================================= */}

      {/* Modale d'ajout / modification d'opportunité */}
      <OpportunityModal
        open={opportunityModalOpen}
        onClose={() => setOpportunityModalOpen(false)}
        opportunity={selectedOpportunity}
        pipelines={pipelines}
        defaultPipelineId={activePipelineId}
        defaultStageId={modalDefaultStageId}
        onSaved={() => {
          fetchOpportunities();
          fetchPipelines();
        }}
        onDeleted={() => {
          fetchOpportunities();
          fetchPipelines();
        }}
      />

      {/* Modale de configuration du pipeline */}
      <PipelineSettingsModal
        open={pipelineModalOpen}
        onClose={() => setPipelineModalOpen(false)}
        pipeline={selectedPipelineForEdit}
        onSaved={() => {
          fetchPipelines();
          fetchOpportunities();
        }}
      />

      {/* Modale d'assistant d'import CSV (Stepper 4 étapes) */}
      <ImportCsvWizardModal
        open={importWizardOpen}
        onClose={() => setImportWizardOpen(false)}
        pipelines={pipelines}
        defaultPipelineId={activePipelineId}
        onImportComplete={() => {
          fetchOpportunities();
          fetchPipelines();
          fetchBulkJobs();
        }}
      />

      {/* Modale de statistiques du job d'import / action en masse */}
      <BulkJobStatsModal
        open={statsModalOpen}
        jobId={selectedJobIdForStats}
        onClose={() => setStatsModalOpen(false)}
      />
    </div>
  );
}
