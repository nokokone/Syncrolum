'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  Zap,
  Plus,
  Trash2,
  FolderPlus,
  Pause,
  ArrowRight,
  Sparkles,
  Search,
  Copy,
  Folder,
  RotateCcw,
  Settings,
  Clock,
  Mail,
  ChevronRight,
  ExternalLink,
  Edit2,
  AlertTriangle,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Modal } from '@/components/ui/Modal';
import { AUTOMATION_RECIPES, type WorkflowGraph } from '@/lib/syncrolum/automations/recipes';
import { WorkflowWaterfallTelemetry } from '@/components/part6/marketing/WorkflowWaterfallTelemetry';
import { WhatsAppReminderAutomator } from '@/components/part6/community/WhatsAppReminderAutomator';

type WorkflowSummary = {
  id: string;
  name: string;
  status: 'DRAFT' | 'PUBLISHED' | 'PAUSED' | 'DELETED';
  recipeKey?: string | null;
  folderId?: string | null;
  folder?: { id: string; name: string } | null;
  totalEnrolled: number;
  activeEnrolled: number;
  updatedAt: string;
  createdAt: string;
  _count?: { enrollments: number; logs: number };
};

type FolderItem = {
  id: string;
  name: string;
  workflowCount: number;
  createdAt: string;
};

type PauseSchedule = {
  id: string;
  name: string;
  startAt: string;
  endAt: string;
  annually: boolean;
  workflowIds: string[];
};

type GlobalSettings = {
  id?: string;
  errorNotifyEnabled: boolean;
  errorNotifyUserIds: string[];
  errorNotifyExtraEmails: string[];
  pauseSchedulesJson: PauseSchedule[];
};

export function AutomationsClient({ locale }: { locale?: string }) {
  const router = useRouter();
  const params = useParams();
  const currentLocale = (locale || params?.locale || 'fr') as string;

  // Onglet principal (Workflows, Paramètres Globaux, Télémétrie Waterfall, WhatsApp J+2)
  const [activeMainTab, setActiveMainTab] = useState<
    'workflows' | 'settings' | 'telemetry' | 'whatsapp'
  >('workflows');

  // Filtres de la liste des workflows
  const [workflowTab, setWorkflowTab] = useState<'ALL' | 'DRAFT' | 'DELETED'>('ALL');
  const [selectedFolderId, setSelectedFolderId] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Données
  const [workflows, setWorkflows] = useState<WorkflowSummary[]>([]);
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [globalSettings, setGlobalSettings] = useState<GlobalSettings | null>(null);
  const [loading, setLoading] = useState(true);

  // Bloc de création rapide "Si ceci se produit -> Faire cela"
  const [quickTrigger, setQuickTrigger] = useState('CONTACT_CREATED');
  const [quickAction, setQuickAction] = useState('SEND_EMAIL');
  const [quickCreating, setQuickCreating] = useState(false);

  // Modales
  const [showAiModal, setShowAiModal] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [showFolderModal, setShowFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [folderSubmitting, setFolderSubmitting] = useState(false);

  const [renameModalItem, setRenameModalItem] = useState<WorkflowSummary | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const [deletingItem, setDeletingItem] = useState<WorkflowSummary | null>(null);

  // Paramètres Globaux - Formulaire d'ajout de pause
  const [newPauseName, setNewPauseName] = useState('');
  const [newPauseStart, setNewPauseStart] = useState('');
  const [newPauseEnd, setNewPauseEnd] = useState('');
  const [newPauseAnnually, setNewPauseAnnually] = useState(false);
  const [pauseScheduleError, setPauseScheduleError] = useState<string | null>(null);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [newExtraEmail, setNewExtraEmail] = useState('');

  // Chargement des données
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [wfRes, foldersRes, settingsRes] = await Promise.all([
        api<{ ok: boolean; workflows: WorkflowSummary[] }>(
          `/api/syncrolum/automations/workflows?status=${workflowTab}&folderId=${selectedFolderId}&search=${encodeURIComponent(
            searchQuery,
          )}`,
        ).catch(() => ({ ok: false, workflows: [] })),
        api<{ ok: boolean; folders: FolderItem[] }>('/api/syncrolum/automations/folders').catch(
          () => ({ ok: false, folders: [] }),
        ),
        api<{ ok: boolean; settings: GlobalSettings }>(
          '/api/syncrolum/automations/global-settings',
        ).catch(() => ({ ok: false, settings: null })),
      ]);

      if (wfRes.ok && wfRes.workflows) {
        setWorkflows(wfRes.workflows);
      }
      if (foldersRes.ok && foldersRes.folders) {
        setFolders(foldersRes.folders);
      }
      if (settingsRes.ok && settingsRes.settings) {
        setGlobalSettings(settingsRes.settings);
      }
    } finally {
      setLoading(false);
    }
  }, [workflowTab, selectedFolderId, searchQuery]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Création rapide "Si ceci -> Faire cela"
  const handleQuickCreate = async () => {
    setQuickCreating(true);
    try {
      const triggerLabels: Record<string, string> = {
        CONTACT_CREATED: 'Nouveau Contact',
        FORM_SUBMITTED: 'Formulaire Soumis',
        DEAL_STAGE_CHANGED: 'Changement Stade Opportunité',
        TAG_ADDED: 'Nouveau Tag',
        MLM_SPONSORED: 'Nouveau Filleul MLM',
      };
      const actionLabels: Record<string, string> = {
        SEND_EMAIL: 'Email',
        SEND_SMS_WHATSAPP: 'SMS / WhatsApp',
        ADD_TAG: 'Tag',
        CALL_AI_AGENT: 'Agent IA',
        CREATE_TASK: 'Tâche',
        ASSIGN_USER: 'Assignation',
      };

      const name = `Workflow : ${triggerLabels[quickTrigger] || quickTrigger} → ${
        actionLabels[quickAction] || quickAction
      }`;

      const res = await api<{ ok: boolean; workflow: WorkflowSummary }>(
        '/api/syncrolum/automations/workflows',
        {
          method: 'POST',
          body: {
            name,
            triggerType: quickTrigger,
            actionType: quickAction,
          },
        },
      );

      if (res.ok && res.workflow?.id) {
        router.push(`/${currentLocale}/app/automations/${res.workflow.id}`);
      }
    } finally {
      setQuickCreating(false);
    }
  };

  // Création d'un workflow vierge
  const handleCreateBlank = async () => {
    try {
      const res = await api<{ ok: boolean; workflow: WorkflowSummary }>(
        '/api/syncrolum/automations/workflows',
        {
          method: 'POST',
          body: {
            name: 'Nouveau Workflow sans titre',
          },
        },
      );
      if (res.ok && res.workflow?.id) {
        router.push(`/${currentLocale}/app/automations/${res.workflow.id}`);
      }
    } catch {
      //
    }
  };

  // Instanciation depuis une recette
  const handleInstantiateRecipe = async (recipeKey: string, recipeName: string) => {
    try {
      const res = await api<{ ok: boolean; workflow: WorkflowSummary }>(
        '/api/syncrolum/automations/workflows',
        {
          method: 'POST',
          body: {
            name: `${recipeName} (Modèle)`,
            recipeKey,
          },
        },
      );
      if (res.ok && res.workflow?.id) {
        router.push(`/${currentLocale}/app/automations/${res.workflow.id}`);
      }
    } catch {
      //
    }
  };

  // Génération par IA
  const handleAiGenerate = async () => {
    if (!aiPrompt.trim()) return;
    setAiGenerating(true);
    setAiError(null);
    try {
      const aiRes = await api<{
        ok: boolean;
        name: string;
        description: string;
        graph: WorkflowGraph;
      }>('/api/syncrolum/automations/ai-generate', {
        method: 'POST',
        body: { prompt: aiPrompt },
      });

      if (!aiRes.ok || !aiRes.graph) {
        throw new Error('Échec de la génération du workflow par IA');
      }

      // Créer le workflow directement avec le graphe retourné
      const wfRes = await api<{ ok: boolean; workflow: WorkflowSummary }>(
        '/api/syncrolum/automations/workflows',
        {
          method: 'POST',
          body: {
            name: aiRes.name || 'Workflow Généré par IA',
            graphJson: aiRes.graph,
          },
        },
      );

      setShowAiModal(false);
      setAiPrompt('');
      if (wfRes.ok && wfRes.workflow?.id) {
        router.push(`/${currentLocale}/app/automations/${wfRes.workflow.id}`);
      }
    } catch (err: unknown) {
      setAiError((err as Error)?.message || 'Erreur lors de la génération. Réessayez.');
    } finally {
      setAiGenerating(false);
    }
  };

  // Création de dossier
  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    setFolderSubmitting(true);
    try {
      await api('/api/syncrolum/automations/folders', {
        method: 'POST',
        body: { name: newFolderName.trim() },
      });
      setNewFolderName('');
      setShowFolderModal(false);
      void loadData();
    } finally {
      setFolderSubmitting(false);
    }
  };

  // Renommer un workflow
  const handleRenameSubmit = async () => {
    if (!renameModalItem || !renameValue.trim()) return;
    try {
      await api(`/api/syncrolum/automations/workflows/${renameModalItem.id}`, {
        method: 'PATCH',
        body: { name: renameValue.trim() },
      });
      setRenameModalItem(null);
      void loadData();
    } catch {
      //
    }
  };

  // Dupliquer un workflow
  const handleDuplicate = async (wf: WorkflowSummary) => {
    try {
      await api('/api/syncrolum/automations/workflows', {
        method: 'POST',
        body: {
          name: `${wf.name} (Copie)`,
          folderId: wf.folderId,
        },
      });
      void loadData();
    } catch {
      //
    }
  };

  // Supprimer / Mettre en corbeille
  const handleDeleteConfirm = async () => {
    if (!deletingItem) return;
    try {
      const isPermanent = deletingItem.status === 'DELETED';
      await api(
        `/api/syncrolum/automations/workflows/${deletingItem.id}${
          isPermanent ? '?permanent=true' : ''
        }`,
        {
          method: 'DELETE',
        },
      );
      setDeletingItem(null);
      void loadData();
    } catch {
      //
    }
  };

  // Restaurer un workflow supprimé
  const handleRestore = async (id: string) => {
    try {
      await api(`/api/syncrolum/automations/workflows/${id}`, {
        method: 'PATCH',
        body: { status: 'DRAFT' },
      });
      void loadData();
    } catch {
      //
    }
  };

  // Basculer Brouillon / Publié
  const handleTogglePublish = async (wf: WorkflowSummary) => {
    try {
      const targetStatus = wf.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
      await api(`/api/syncrolum/automations/workflows/${wf.id}/publish`, {
        method: 'POST',
        body: { status: targetStatus },
      });
      void loadData();
    } catch {
      //
    }
  };

  // Sauvegarde des Paramètres Globaux
  const handleSaveGlobalSettings = async (override?: Partial<GlobalSettings>) => {
    if (!globalSettings) return;
    setSettingsSaving(true);
    setPauseScheduleError(null);
    try {
      const payload = {
        errorNotifyEnabled: override?.errorNotifyEnabled ?? globalSettings.errorNotifyEnabled,
        errorNotifyUserIds: override?.errorNotifyUserIds ?? globalSettings.errorNotifyUserIds,
        errorNotifyExtraEmails:
          override?.errorNotifyExtraEmails ?? globalSettings.errorNotifyExtraEmails,
        pauseSchedulesJson: override?.pauseSchedulesJson ?? globalSettings.pauseSchedulesJson,
      };

      const res = await api<{ ok: boolean; settings: GlobalSettings; message?: string }>(
        '/api/syncrolum/automations/global-settings',
        {
          method: 'PATCH',
          body: payload,
        },
      );

      if (res.ok && res.settings) {
        setGlobalSettings(res.settings);
      }
    } catch (err: unknown) {
      setPauseScheduleError(
        (err as Error)?.message || 'Erreur lors de la mise à jour des paramètres',
      );
    } finally {
      setSettingsSaving(false);
    }
  };

  // Ajouter une plage de pause
  const handleAddPauseSchedule = () => {
    if (!globalSettings) return;
    setPauseScheduleError(null);

    if (!newPauseStart || !newPauseEnd) {
      setPauseScheduleError('Veuillez renseigner les dates de début et de fin de pause.');
      return;
    }

    const start = new Date(newPauseStart).getTime();
    const end = new Date(newPauseEnd).getTime();

    if (end <= start) {
      setPauseScheduleError('La date de fin doit être postérieure à la date de début.');
      return;
    }

    const maxMs = 15 * 24 * 60 * 60 * 1000;
    if (end - start > maxMs) {
      setPauseScheduleError(
        'La durée d’une plage de pause ne peut pas excéder 15 jours consécutifs.',
      );
      return;
    }

    const existing = globalSettings.pauseSchedulesJson || [];
    if (existing.length >= 15) {
      setPauseScheduleError('Vous avez atteint la limite maximale de 15 plages de pause.');
      return;
    }

    const newSchedule: PauseSchedule = {
      id: Math.random().toString(36).substring(2, 9),
      name: newPauseName.trim() || 'Pause planifiée',
      startAt: new Date(newPauseStart).toISOString(),
      endAt: new Date(newPauseEnd).toISOString(),
      annually: newPauseAnnually,
      workflowIds: [],
    };

    const updatedSchedules = [...existing, newSchedule];
    void handleSaveGlobalSettings({ pauseSchedulesJson: updatedSchedules });

    // Réinitialiser le formulaire
    setNewPauseName('');
    setNewPauseStart('');
    setNewPauseEnd('');
    setNewPauseAnnually(false);
  };

  // Supprimer une plage de pause
  const handleRemovePauseSchedule = (scheduleId: string) => {
    if (!globalSettings) return;
    const updated = (globalSettings.pauseSchedulesJson || []).filter((s) => s.id !== scheduleId);
    void handleSaveGlobalSettings({ pauseSchedulesJson: updated });
  };

  // Ajouter un email de notification d'erreur
  const handleAddExtraEmail = () => {
    if (!globalSettings || !newExtraEmail.trim()) return;
    const email = newExtraEmail.trim().toLowerCase();
    if (!email.includes('@')) return;
    const current = globalSettings.errorNotifyExtraEmails || [];
    if (!current.includes(email)) {
      const updated = [...current, email];
      void handleSaveGlobalSettings({ errorNotifyExtraEmails: updated });
      setNewExtraEmail('');
    }
  };

  // Supprimer un email de notification d'erreur
  const handleRemoveExtraEmail = (email: string) => {
    if (!globalSettings) return;
    const updated = (globalSettings.errorNotifyExtraEmails || []).filter((e) => e !== email);
    void handleSaveGlobalSettings({ errorNotifyExtraEmails: updated });
  };

  return (
    <div className="min-h-screen bg-slate-50/60 pb-16">
      {/* En-tête principal Syncrolum */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
                <Zap className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  Automatisations & Workflows
                </h1>
                <p className="text-sm text-slate-500">
                  Concevez, automatisez et orchestrez vos tunnels CRM, marketing et MLM.
                </p>
              </div>
            </div>

            {/* Boutons d'action principaux */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAiModal(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-semibold text-teal-800 shadow-sm transition hover:bg-teal-100"
              >
                <Sparkles className="h-4 w-4 text-teal-600" />
                Créer avec l'IA
              </button>
              <button
                type="button"
                onClick={handleCreateBlank}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
              >
                <Plus className="h-4 w-4" />+ Créer un Workflow
              </button>
            </div>
          </div>

          {/* Onglets Principaux : Workflows | Paramètres Globaux */}
          <div className="mt-6 flex border-b border-slate-200">
            <button
              type="button"
              onClick={() => setActiveMainTab('workflows')}
              className={`flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-medium transition ${
                activeMainTab === 'workflows'
                  ? 'border-teal-600 text-teal-700 font-semibold'
                  : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700'
              }`}
            >
              <Zap className="h-4 w-4" />
              Workflows
              <span className="ml-1.5 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                {workflows.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveMainTab('settings')}
              className={`flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-medium transition ${
                activeMainTab === 'settings'
                  ? 'border-teal-600 text-teal-700 font-semibold'
                  : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700'
              }`}
            >
              <Settings className="h-4 w-4" />
              Paramètres Globaux
              {(globalSettings?.pauseSchedulesJson?.length ?? 0) > 0 && (
                <span className="ml-1.5 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                  {globalSettings?.pauseSchedulesJson.length} pause(s)
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveMainTab('telemetry')}
              className={`flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-medium transition ${
                activeMainTab === 'telemetry'
                  ? 'border-teal-600 text-teal-700 font-semibold'
                  : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700'
              }`}
            >
              <Sparkles className="h-4 w-4 text-teal-600" />
              Télémétrie Waterfall (Partie 6)
            </button>
            <button
              type="button"
              onClick={() => setActiveMainTab('whatsapp')}
              className={`flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-medium transition ${
                activeMainTab === 'whatsapp'
                  ? 'border-emerald-600 text-emerald-700 font-semibold'
                  : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700'
              }`}
            >
              <Clock className="h-4 w-4 text-emerald-600" />
              Rappels WhatsApp J+2
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        {/* ========================================================================= */}
        {/* ONGLET 1 : WORKFLOWS & CRÉATION RAPIDE                                    */}
        {/* ========================================================================= */}
        {activeMainTab === 'workflows' && (
          <div className="space-y-8">
            {/* 1. Bloc de Création Rapide "Si ceci se produit -> Faire cela" */}
            <div className="rounded-xl border border-teal-200 bg-gradient-to-r from-teal-50/70 via-white to-emerald-50/50 p-5 shadow-sm sm:p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                    <Zap className="h-3.5 w-3.5" /> Création Rapide Express
                  </div>
                  <h2 className="mt-1.5 text-lg font-bold text-slate-900">
                    Si ceci se produit <span className="text-teal-600">→</span> Faire cela
                  </h2>
                  <p className="text-xs text-slate-500 sm:text-sm">
                    Configurez votre déclencheur et votre première action en 5 secondes.
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Si :
                    </span>
                    <select
                      value={quickTrigger}
                      onChange={(e) => setQuickTrigger(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                    >
                      <option value="CONTACT_CREATED">Nouveau contact créé</option>
                      <option value="FORM_SUBMITTED">Formulaire de capture soumis</option>
                      <option value="DEAL_STAGE_CHANGED">Changement de stade d'opportunité</option>
                      <option value="TAG_ADDED">Nouveau tag appliqué</option>
                      <option value="MLM_SPONSORED">Nouveau distributeur MLM parrainé</option>
                    </select>
                  </div>

                  <ArrowRight className="hidden h-5 w-5 text-teal-600 lg:block" />

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Alors :
                    </span>
                    <select
                      value={quickAction}
                      onChange={(e) => setQuickAction(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                    >
                      <option value="SEND_EMAIL">Envoyer un Email automatique</option>
                      <option value="SEND_SMS_WHATSAPP">Envoyer un SMS / WhatsApp</option>
                      <option value="ADD_TAG">Ajouter un Tag au contact</option>
                      <option value="CALL_AI_AGENT">Activer l'Agent IA</option>
                      <option value="CREATE_TASK">Créer une Tâche CRM</option>
                      <option value="ASSIGN_USER">Assigner à un conseiller</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={handleQuickCreate}
                    disabled={quickCreating}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:opacity-50"
                  >
                    {quickCreating ? 'Création...' : 'Continuer'}
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* 2. Galerie de Recettes Prêtes à l'Emploi */}
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                    Recettes & Modèles Recommandés
                  </h2>
                  <p className="text-xs text-slate-500">
                    Démarrez instantanément avec des flux préconfigurés pour le CRM, marketing et
                    MLM.
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {AUTOMATION_RECIPES.map((recipe) => (
                  <div
                    key={recipe.key}
                    className="group relative flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-400 hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="rounded-md bg-teal-50 px-2 py-1 text-xs font-semibold text-teal-700">
                          {recipe.category}
                        </span>
                        <span className="text-xs text-slate-400">
                          {recipe.graph.nodes.length} étapes
                        </span>
                      </div>
                      <h3 className="mt-3 text-base font-bold text-slate-900 group-hover:text-teal-700">
                        {recipe.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500 line-clamp-2">
                        {recipe.description}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <div className="flex -space-x-1">
                        {recipe.graph.nodes.slice(0, 3).map((n, idx) => (
                          <div
                            key={idx}
                            title={n.label}
                            className="flex h-6 w-6 items-center justify-center rounded-full border border-white bg-slate-100 text-slate-600"
                          >
                            {n.type === 'SEND_EMAIL' ? (
                              <Mail className="h-3 w-3" strokeWidth={1.5} />
                            ) : n.type === 'WAIT' ? (
                              <Clock className="h-3 w-3" strokeWidth={1.5} />
                            ) : (
                              <Settings className="h-3 w-3" strokeWidth={1.5} />
                            )}
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleInstantiateRecipe(recipe.key, recipe.name)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:text-teal-800"
                      >
                        Utiliser la recette
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. Liste des Workflows Existants */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
              {/* Barre de filtres et recherche */}
              <div className="flex flex-col gap-4 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
                {/* Onglets de statut */}
                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 text-xs font-semibold text-slate-600">
                  <button
                    type="button"
                    onClick={() => setWorkflowTab('ALL')}
                    className={`rounded-md px-3 py-1.5 transition ${
                      workflowTab === 'ALL'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'hover:text-slate-900'
                    }`}
                  >
                    Tous les Workflows
                  </button>
                  <button
                    type="button"
                    onClick={() => setWorkflowTab('DRAFT')}
                    className={`rounded-md px-3 py-1.5 transition ${
                      workflowTab === 'DRAFT'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'hover:text-slate-900'
                    }`}
                  >
                    À vérifier (Brouillons)
                  </button>
                  <button
                    type="button"
                    onClick={() => setWorkflowTab('DELETED')}
                    className={`rounded-md px-3 py-1.5 transition ${
                      workflowTab === 'DELETED'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'hover:text-slate-900'
                    }`}
                  >
                    Supprimés
                  </button>
                </div>

                {/* Recherche & Filtre Dossier */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Rechercher un workflow..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="rounded-lg border border-slate-300 py-1.5 pl-9 pr-3 text-sm text-slate-800 placeholder-slate-400 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                    />
                  </div>

                  <select
                    value={selectedFolderId}
                    onChange={(e) => setSelectedFolderId(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                  >
                    <option value="ALL">Tous les dossiers</option>
                    <option value="NONE">Sans dossier</option>
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.workflowCount})
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => setShowFolderModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <FolderPlus className="h-3.5 w-3.5 text-slate-500" />+ Dossier
                  </button>
                </div>
              </div>

              {/* Tableau des Workflows */}
              {loading ? (
                <div className="p-12 text-center text-sm text-slate-500">
                  Chargement des workflows...
                </div>
              ) : workflows.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-12 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                    <Zap className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-800">
                    Aucun workflow correspondant
                  </h3>
                  <p className="mt-1 max-w-sm text-xs text-slate-500">
                    Créez un nouveau workflow à partir de zéro, utilisez l'IA ou sélectionnez une
                    recette recommandée ci-dessus.
                  </p>
                  <button
                    type="button"
                    onClick={handleCreateBlank}
                    className="mt-5 inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
                  >
                    <Plus className="h-4 w-4" />
                    Créer mon premier workflow
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-slate-600">
                    <thead className="border-b border-slate-200 bg-slate-50/75 text-xs font-semibold uppercase text-slate-500">
                      <tr>
                        <th className="px-6 py-3.5">Nom du Workflow</th>
                        <th className="px-6 py-3.5">Dossier</th>
                        <th className="px-6 py-3.5">Statut</th>
                        <th className="px-6 py-3.5 text-center">Inscrits Totaux</th>
                        <th className="px-6 py-3.5 text-center">Actifs</th>
                        <th className="px-6 py-3.5">Dernière mise à jour</th>
                        <th className="px-6 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {workflows.map((wf) => (
                        <tr key={wf.id} className="hover:bg-slate-50/75 transition">
                          <td className="px-6 py-4 font-medium text-slate-900">
                            <button
                              type="button"
                              onClick={() =>
                                router.push(`/${currentLocale}/app/automations/${wf.id}`)
                              }
                              className="text-left font-bold text-slate-900 hover:text-teal-700 transition"
                            >
                              {wf.name}
                            </button>
                          </td>
                          <td className="px-6 py-4 text-xs text-slate-500">
                            {wf.folder ? (
                              <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                                <Folder className="h-3 w-3 text-slate-400" />
                                {wf.folder.name}
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <button
                              type="button"
                              onClick={() => handleTogglePublish(wf)}
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold transition ${
                                wf.status === 'PUBLISHED'
                                  ? 'bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal-100'
                                  : wf.status === 'DELETED'
                                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                    : 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200'
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  wf.status === 'PUBLISHED'
                                    ? 'bg-teal-600 animate-pulse'
                                    : 'bg-slate-400'
                                }`}
                              />
                              {wf.status === 'PUBLISHED'
                                ? 'Publié'
                                : wf.status === 'DELETED'
                                  ? 'Supprimé'
                                  : 'Brouillon'}
                            </button>
                          </td>
                          <td className="px-6 py-4 text-center font-semibold text-slate-700">
                            {wf.totalEnrolled || 0}
                          </td>
                          <td className="px-6 py-4 text-center font-semibold text-teal-700">
                            {wf.activeEnrolled || 0}
                          </td>
                          <td className="px-6 py-4 text-xs text-slate-500">
                            {new Date(wf.updatedAt).toLocaleDateString('fr-FR', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                title="Ouvrir dans l'éditeur"
                                onClick={() =>
                                  router.push(`/${currentLocale}/app/automations/${wf.id}`)
                                }
                                className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              >
                                <ExternalLink className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                title="Renommer"
                                onClick={() => {
                                  setRenameModalItem(wf);
                                  setRenameValue(wf.name);
                                }}
                                className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              >
                                <Edit2 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                title="Dupliquer"
                                onClick={() => handleDuplicate(wf)}
                                className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              >
                                <Copy className="h-4 w-4" />
                              </button>
                              {wf.status === 'DELETED' ? (
                                <button
                                  type="button"
                                  title="Restaurer"
                                  onClick={() => handleRestore(wf.id)}
                                  className="rounded p-1.5 text-teal-600 hover:bg-teal-50"
                                >
                                  <RotateCcw className="h-4 w-4" />
                                </button>
                              ) : null}
                              <button
                                type="button"
                                title={
                                  wf.status === 'DELETED'
                                    ? 'Supprimer définitivement'
                                    : 'Mettre en corbeille'
                                }
                                onClick={() => setDeletingItem(wf)}
                                className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-4 w-4" />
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
          </div>
        )}

        {/* ========================================================================= */}
        {/* ONGLET 2 : PARAMÈTRES GLOBAUX & PAUSE WORKFLOW                           */}
        {/* ========================================================================= */}
        {activeMainTab === 'settings' && globalSettings && (
          <div className="space-y-8">
            {/* 1. Notifications d'Erreurs d'Exécution */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Notifications d'Erreurs d'Exécution
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Recevez une alerte immédiate lorsqu'un webhook échoue, qu'un email n'a pas pu
                    être délivré ou qu'un nœud rencontre une erreur bloquante.
                  </p>
                </div>
                <label className="relative inline-flex cursor-pointer items-center">
                  <input
                    type="checkbox"
                    checked={globalSettings.errorNotifyEnabled}
                    onChange={(e) =>
                      handleSaveGlobalSettings({ errorNotifyEnabled: e.target.checked })
                    }
                    className="peer sr-only"
                  />
                  <div className="peer h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-teal-600 peer-checked:after:translate-x-full" />
                </label>
              </div>

              {globalSettings.errorNotifyEnabled && (
                <div className="mt-5 border-t border-slate-100 pt-5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Emails supplémentaires à alerter :
                  </label>
                  <div className="mt-2 flex max-w-md items-center gap-2">
                    <input
                      type="email"
                      placeholder="alertes@monentreprise.com"
                      value={newExtraEmail}
                      onChange={(e) => setNewExtraEmail(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                    />
                    <button
                      type="button"
                      onClick={handleAddExtraEmail}
                      className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
                    >
                      Ajouter
                    </button>
                  </div>

                  {globalSettings.errorNotifyExtraEmails.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {globalSettings.errorNotifyExtraEmails.map((email) => (
                        <span
                          key={email}
                          className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                        >
                          <Mail className="h-3 w-3 text-slate-400" />
                          {email}
                          <button
                            type="button"
                            onClick={() => handleRemoveExtraEmail(email)}
                            className="text-slate-400 hover:text-rose-600"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 2. Mettre en pause les Workflows (Pause Workflow) */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="border-b border-slate-200 pb-4">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
                    <Pause className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Mettre en pause les Workflows (Pause Schedules)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Suspendez automatiquement l'envoi de messages et les actions automatiques
                      pendant les congés ou périodes de maintenance.
                    </p>
                  </div>
                </div>
              </div>

              {/* Formulaire d'ajout de plage */}
              <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50/75 p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Ajouter une plage de pause planifiée
                </h4>

                {pauseScheduleError && (
                  <div className="mt-3 flex items-center gap-2 rounded-lg bg-rose-50 p-3 text-xs font-medium text-rose-700 border border-rose-200">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                    {pauseScheduleError}
                  </div>
                )}

                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600">
                      Motif ou Libellé :
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Vacances de fin d'année"
                      value={newPauseName}
                      onChange={(e) => setNewPauseName(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-teal-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600">
                      Date & Heure de début :
                    </label>
                    <input
                      type="datetime-local"
                      value={newPauseStart}
                      onChange={(e) => setNewPauseStart(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-teal-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600">
                      Date & Heure de fin (max 15 jours) :
                    </label>
                    <input
                      type="datetime-local"
                      value={newPauseEnd}
                      onChange={(e) => setNewPauseEnd(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-teal-500 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col justify-end">
                    <div className="flex items-center gap-2 mb-2">
                      <input
                        type="checkbox"
                        id="pauseAnnually"
                        checked={newPauseAnnually}
                        onChange={(e) => setNewPauseAnnually(e.target.checked)}
                        className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                      />
                      <label htmlFor="pauseAnnually" className="text-xs text-slate-600">
                        Répéter annuellement
                      </label>
                    </div>

                    <button
                      type="button"
                      disabled={settingsSaving}
                      onClick={handleAddPauseSchedule}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-700 disabled:opacity-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {settingsSaving ? 'Enregistrement...' : 'Programmer la pause'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Liste des plages de pause actives */}
              <div className="mt-6">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Plages de pause enregistrées ({globalSettings.pauseSchedulesJson?.length || 0} /
                  15) :
                </h4>

                {(globalSettings.pauseSchedulesJson || []).length === 0 ? (
                  <p className="mt-2 text-xs text-slate-400 italic">
                    Aucune plage de pause programmée. Vos workflows s'exécutent en continu selon
                    leurs déclencheurs.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {globalSettings.pauseSchedulesJson.map((s) => (
                      <div
                        key={s.id}
                        className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-amber-50 text-amber-700">
                            <Clock className="h-4 w-4" />
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-slate-900">{s.name}</p>
                            <p className="text-xs text-slate-500">
                              Du {new Date(s.startAt).toLocaleString('fr-FR')} au{' '}
                              {new Date(s.endAt).toLocaleString('fr-FR')}
                              {s.annually && ' · Récurrent chaque année'}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemovePauseSchedule(s.id)}
                          className="self-end rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 sm:self-center"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* ONGLET 3 : TÉLÉMÉTRIE WATERFALL (PARTIE 6)                                */}
        {/* ========================================================================= */}
        {activeMainTab === 'telemetry' && <WorkflowWaterfallTelemetry />}

        {/* ========================================================================= */}
        {/* ONGLET 4 : RAPPELS AUTOMATIQUES WHATSAPP J+2 (PARTIE 6)                   */}
        {/* ========================================================================= */}
        {activeMainTab === 'whatsapp' && <WhatsAppReminderAutomator />}
      </div>

      {/* ========================================================================= */}
      {/* MODALES                                                                   */}
      {/* ========================================================================= */}

      {/* 1. Modale Créer avec l'IA */}
      <Modal
        open={showAiModal}
        onClose={() => setShowAiModal(false)}
        title="Créer un Workflow complet avec l'IA"
        description="Décrivez simplement votre objectif métier ou tunnel, l'IA Syncrolum construira l'intégralité du graphe et des actions."
        maxWidth="lg"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Votre consigne ou objectif :
            </label>
            <textarea
              rows={4}
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="Ex: Quand un prospect remplit le formulaire de capture MLM, lui envoyer un email de bienvenue immédiat, attendre 24h, puis envoyer un SMS de relance et créer une tâche pour le parrain."
              className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-800 placeholder-slate-400 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
            />
          </div>

          <div>
            <span className="text-xs font-medium text-slate-500">Exemples rapides :</span>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {[
                "Séquence d'onboarding MLM pour nouveaux distributeurs avec SMS et plan d'action 48h",
                'Tunnel de confirmation RDV avec rappels H-24 et H-1 et tag de présence',
                'Relance de leads inactifs depuis 30 jours avec offre spéciale réactivation',
              ].map((ex, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setAiPrompt(ex)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-600 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>

          {aiError && (
            <div className="rounded-lg bg-rose-50 p-3 text-xs font-medium text-rose-700 border border-rose-200">
              {aiError}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAiModal(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={aiGenerating || !aiPrompt.trim()}
              onClick={handleAiGenerate}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 disabled:opacity-50"
            >
              {aiGenerating ? (
                <>
                  <Sparkles className="h-4 w-4 animate-spin text-teal-200" />
                  Génération en cours...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Générer le Workflow
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>

      {/* 2. Modale Créer un dossier */}
      <Modal
        open={showFolderModal}
        onClose={() => setShowFolderModal(false)}
        title="Créer un nouveau dossier de workflows"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Nom du dossier :</label>
            <input
              type="text"
              placeholder="Ex: Tunnels MLM, Campagnes Noël..."
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowFolderModal(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={folderSubmitting || !newFolderName.trim()}
              onClick={handleCreateFolder}
              className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 disabled:opacity-50"
            >
              Créer le dossier
            </button>
          </div>
        </div>
      </Modal>

      {/* 3. Modale Renommer */}
      <Modal
        open={!!renameModalItem}
        onClose={() => setRenameModalItem(null)}
        title="Renommer le workflow"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Nouveau nom :</label>
            <input
              type="text"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setRenameModalItem(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={handleRenameSubmit}
              className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
            >
              Enregistrer
            </button>
          </div>
        </div>
      </Modal>

      {/* 4. Modale Confirmation de Suppression */}
      <Modal
        open={!!deletingItem}
        onClose={() => setDeletingItem(null)}
        title={
          deletingItem?.status === 'DELETED'
            ? 'Supprimer définitivement ce workflow ?'
            : 'Mettre ce workflow à la corbeille ?'
        }
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            {deletingItem?.status === 'DELETED'
              ? 'Cette action est irréversible. Toutes les données d’inscriptions et de logs associées seront définitivement effacées.'
              : 'Le workflow sera désactivé et déplacé dans l’onglet « Supprimés ». Vous pourrez le restaurer à tout moment.'}
          </p>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDeletingItem(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={handleDeleteConfirm}
              className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-rose-700"
            >
              {deletingItem?.status === 'DELETED'
                ? 'Supprimer définitivement'
                : 'Mettre en corbeille'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
