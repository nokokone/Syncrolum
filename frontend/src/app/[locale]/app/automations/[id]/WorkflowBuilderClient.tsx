/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Play,
  Save,
  Sparkles,
  Plus,
  Trash2,
  Settings,
  Users,
  History,
  CheckCircle2,
  Clock,
  Mail,
  MessageSquare,
  Bot,
  Tag,
  CheckSquare,
  X,
  Send,
  Zap,
  GitBranch,
  CornerDownRight,
  BellOff,
  UserPlus,
  ZoomIn,
  ZoomOut,
  Edit2,
  Check,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Modal } from '@/components/ui/Modal';
import type {
  WorkflowGraph,
  WorkflowNode,
  WorkflowTrigger,
  WorkflowNodeType,
} from '@/lib/syncrolum/automations/recipes';

interface WorkflowData {
  id: string;
  name: string;
  status: 'DRAFT' | 'PUBLISHED' | 'PAUSED' | 'DELETED';
  recipeKey?: string | null;
  folderId?: string | null;
  graphJson: WorkflowGraph;
  settingsJson: {
    allowReEntry: boolean;
    stopOnResponse: boolean;
    timezone: string;
    senderName?: string;
    senderEmail?: string;
  };
  totalEnrolled: number;
  activeEnrolled: number;
  updatedAt: string;
}

interface EnrollmentItem {
  id: string;
  contactId: string;
  status: 'ACTIVE' | 'WAITING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  currentNodeId?: string | null;
  nextRunAt?: string | null;
  enrolledAt: string;
  contact: {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
  };
}

interface LogItem {
  id: string;
  nodeId: string;
  nodeType: string;
  nodeLabel: string;
  status: 'SUCCESS' | 'SKIPPED' | 'FAILED' | 'WAITING';
  details: string | null;
  executedAt: string;
  contact: {
    name: string;
    email: string | null;
  };
}

const NODE_DEFINITIONS: {
  type: WorkflowNodeType;
  category: 'COMMUNICATION' | 'CONTROL' | 'CRM' | 'AI';
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}[] = [
  {
    type: 'SEND_EMAIL',
    category: 'COMMUNICATION',
    label: 'Envoyer un Email',
    description: 'Envoie un email personnalisé (modèle, texte ou HTML) au contact.',
    icon: Mail,
    color: 'bg-teal-600 text-white',
  },
  {
    type: 'SEND_SMS_WHATSAPP',
    category: 'COMMUNICATION',
    label: 'Envoyer SMS / WhatsApp',
    description: 'Envoie un SMS ou message WhatsApp avec variables de personnalisation.',
    icon: MessageSquare,
    color: 'bg-emerald-600 text-white',
  },
  {
    type: 'WAIT',
    category: 'CONTROL',
    label: 'Attendre (Délai ou Événement)',
    description:
      'Suspend le flux pendant une durée précise (minutes, heures, jours) ou jusqu’à un événement.',
    icon: Clock,
    color: 'bg-amber-500 text-white',
  },
  {
    type: 'CONDITION',
    category: 'CONTROL',
    label: 'Condition Si / Alors (If/Else)',
    description: 'Branche le parcours selon les attributs ou actions du contact (Oui / Non).',
    icon: GitBranch,
    color: 'bg-blue-600 text-white',
  },
  {
    type: 'ADD_TAG',
    category: 'CRM',
    label: 'Ajouter un Tag',
    description: 'Applique un tag pour segmenter ou qualifier le contact dans le CRM.',
    icon: Tag,
    color: 'bg-teal-500 text-white',
  },
  {
    type: 'REMOVE_TAG',
    category: 'CRM',
    label: 'Supprimer un Tag',
    description: 'Retire un tag existant du profil du contact.',
    icon: Tag,
    color: 'bg-slate-500 text-white',
  },
  {
    type: 'CREATE_TASK',
    category: 'CRM',
    label: 'Créer une Tâche',
    description: 'Attribue une tâche de suivi CRM avec date d’échéance pour un collaborateur.',
    icon: CheckSquare,
    color: 'bg-cyan-600 text-white',
  },
  {
    type: 'ASSIGN_USER',
    category: 'CRM',
    label: 'Assigner à un Collaborateur',
    description: 'Délègue la responsabilité du contact à un membre de l’équipe.',
    icon: UserPlus,
    color: 'bg-teal-700 text-white',
  },
  {
    type: 'CALL_AI_AGENT',
    category: 'AI',
    label: 'Activer l’Agent IA',
    description: 'Fait intervenir l’Agent IA pour qualifier le contact ou rédiger une réponse.',
    icon: Bot,
    color: 'bg-teal-800 text-white',
  },
  {
    type: 'TOGGLE_DND',
    category: 'CRM',
    label: 'Basculer Ne pas déranger (DND)',
    description: 'Active ou désactive la restriction d’envoi de communications.',
    icon: BellOff,
    color: 'bg-rose-500 text-white',
  },
  {
    type: 'GO_TO',
    category: 'CONTROL',
    label: 'Aller à (Go To)',
    description: 'Redirige l’exécution vers un autre nœud existant (max 25 sauts sécurisés).',
    icon: CornerDownRight,
    color: 'bg-slate-700 text-white',
  },
  {
    type: 'END',
    category: 'CONTROL',
    label: 'Fin du Workflow',
    description: 'Marque explicitement la fin du parcours pour ce contact.',
    icon: CheckCircle2,
    color: 'bg-slate-800 text-white',
  },
];

export function WorkflowBuilderClient({
  locale,
  workflowId,
}: {
  locale: string;
  workflowId: string;
}) {
  const router = useRouter();

  // Données du Workflow
  const [workflow, setWorkflow] = useState<WorkflowData | null>(null);
  const [graph, setGraph] = useState<WorkflowGraph>({ triggers: [], nodes: [], edges: [] });
  const [workflowName, setWorkflowName] = useState('');
  const [isEditingName, setIsEditingName] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Onglet courant : Builder, Paramètres, Inscriptions, Logs
  const [activeTab, setActiveTab] = useState<'builder' | 'settings' | 'enrollments' | 'logs'>(
    'builder',
  );

  // Nœud / Déclencheur sélectionné pour édition contextuelle (Tiroir droit)
  const [selectedNode, setSelectedNode] = useState<WorkflowNode | null>(null);
  const [selectedTrigger, setSelectedTrigger] = useState<WorkflowTrigger | null>(null);

  // Assistant IA (Panneau gauche rétractable)
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiMessages, setAiMessages] = useState<
    Array<{ role: 'user' | 'assistant'; content: string }>
  >([
    {
      role: 'assistant',
      content:
        'Bonjour ! Je suis votre assistant Workflow IA. Décrivez les étapes que vous souhaitez ajouter, modifier ou optimiser dans ce workflow.',
    },
  ]);

  // Modale d'ajout de nœud
  const [nodePickerOpen, setNodePickerOpen] = useState(false);
  const [insertTarget, setInsertTarget] = useState<{
    afterNodeId?: string;
    branchHandle?: 'yes' | 'no';
  }>({});

  // Modale de Test
  const [testModalOpen, setTestModalOpen] = useState(false);
  const [testContacts, setTestContacts] = useState<
    Array<{ id: string; name: string; email: string }>
  >([]);
  const [selectedContactId, setSelectedContactId] = useState<string>('');
  const [testDryRun, setTestDryRun] = useState(true);
  const [testRunning, setTestRunning] = useState(false);
  const [testReport, setTestReport] = useState<{
    success?: boolean;
    executedSteps?: Array<{ nodeLabel: string; details?: string; status: string }>;
    error?: string;
  } | null>(null);

  // Données d'inscriptions et logs
  const [enrollments, setEnrollments] = useState<EnrollmentItem[]>([]);
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);

  // Zoom de canevas
  const [zoomLevel, setZoomLevel] = useState(100);

  // 1. Chargement initial du workflow
  const loadWorkflow = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api<{ ok: boolean; workflow: WorkflowData }>(
        `/api/syncrolum/automations/workflows/${workflowId}`,
      );
      if (res.ok && res.workflow) {
        setWorkflow(res.workflow);
        setWorkflowName(res.workflow.name);
        setGraph(res.workflow.graphJson || { triggers: [], nodes: [], edges: [] });
      }
    } catch {
      //
    } finally {
      setLoading(false);
    }
  }, [workflowId]);

  useEffect(() => {
    void loadWorkflow();
  }, [loadWorkflow]);

  // 2. Chargement des logs & inscriptions
  const loadLogsAndEnrollments = useCallback(async () => {
    if (activeTab !== 'enrollments' && activeTab !== 'logs') return;
    setLogsLoading(true);
    try {
      const res = await api<{
        ok: boolean;
        enrollments: EnrollmentItem[];
        logs: LogItem[];
      }>(`/api/syncrolum/automations/workflows/${workflowId}/logs`);
      if (res.ok) {
        setEnrollments(res.enrollments || []);
        setLogs(res.logs || []);
      }
    } catch {
      //
    } finally {
      setLogsLoading(false);
    }
  }, [workflowId, activeTab]);

  useEffect(() => {
    void loadLogsAndEnrollments();
  }, [loadLogsAndEnrollments]);

  // 3. Sauvegarde du Workflow
  const handleSave = async (overrideGraph?: WorkflowGraph) => {
    if (!workflow) return;
    setSaving(true);
    setSaveSuccess(false);
    try {
      const g = overrideGraph || graph;
      const res = await api<{ ok: boolean; workflow: WorkflowData }>(
        `/api/syncrolum/automations/workflows/${workflowId}`,
        {
          method: 'PATCH',
          body: {
            name: workflowName,
            graphJson: g,
            settingsJson: workflow.settingsJson,
          },
        },
      );
      if (res.ok && res.workflow) {
        setWorkflow(res.workflow);
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      }
    } finally {
      setSaving(false);
    }
  };

  // 4. Bascule statut Brouillon / Publié
  const handleTogglePublish = async () => {
    if (!workflow) return;
    const targetStatus = workflow.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    try {
      const res = await api<{ ok: boolean; workflow: WorkflowData }>(
        `/api/syncrolum/automations/workflows/${workflowId}/publish`,
        {
          method: 'POST',
          body: { status: targetStatus },
        },
      );
      if (res.ok && res.workflow) {
        setWorkflow(res.workflow);
      }
    } catch {
      //
    }
  };

  // 5. Ajout d'un nœud au canevas
  const handleAddNode = (type: WorkflowNodeType) => {
    const def = NODE_DEFINITIONS.find((d) => d.type === type);
    const newNodeId = `node_${Date.now().toString(36)}`;
    const newNode: WorkflowNode = {
      id: newNodeId,
      type,
      label: def?.label || type,
      config: getDefaultNodeConfig(type),
    };

    const newNodes = [...graph.nodes, newNode];
    const newEdges = [...graph.edges];

    const afterId = insertTarget.afterNodeId;
    const branchHandle = insertTarget.branchHandle;

    if (afterId) {
      if (branchHandle) {
        // Branchement conditionnel (yes / no)
        newEdges.push({
          id: `edge_${afterId}_${newNodeId}`,
          source: afterId,
          target: newNodeId,
          sourceHandle: branchHandle,
          label: branchHandle === 'yes' ? 'Oui' : 'Non',
        });
      } else {
        // Insertion séquentielle simple
        // Retrouver l'edge qui partait de afterId
        const existingOutEdgeIndex = newEdges.findIndex(
          (e) => e.source === afterId && !e.sourceHandle,
        );
        if (existingOutEdgeIndex !== -1) {
          const oldTarget = newEdges[existingOutEdgeIndex]!.target;
          newEdges[existingOutEdgeIndex]!.target = newNodeId;
          newEdges.push({
            id: `edge_${newNodeId}_${oldTarget}`,
            source: newNodeId,
            target: oldTarget,
          });
        } else {
          newEdges.push({
            id: `edge_${afterId}_${newNodeId}`,
            source: afterId,
            target: newNodeId,
          });
        }
      }
    } else {
      // Premier nœud après le déclencheur
      if (graph.nodes.length > 0 && graph.nodes[0]) {
        newEdges.unshift({
          id: `edge_${newNodeId}_${graph.nodes[0].id}`,
          source: newNodeId,
          target: graph.nodes[0].id,
        });
      }
    }

    const updatedGraph: WorkflowGraph = {
      ...graph,
      nodes: newNodes,
      edges: newEdges,
    };

    setGraph(updatedGraph);
    setNodePickerOpen(false);
    setSelectedNode(newNode);
    setSelectedTrigger(null);
    void handleSave(updatedGraph);
  };

  // 6. Suppression d'un nœud
  const handleDeleteNode = (nodeId: string) => {
    const nodeToDelete = graph.nodes.find((n) => n.id === nodeId);
    if (!nodeToDelete) return;

    const inEdges = graph.edges.filter((e) => e.target === nodeId);
    const outEdges = graph.edges.filter((e) => e.source === nodeId);

    const newEdges = graph.edges.filter((e) => e.source !== nodeId && e.target !== nodeId);

    // Reconnexion séquentielle si 1 entrée et 1 sortie sans handle
    if (
      inEdges.length === 1 &&
      outEdges.length === 1 &&
      !inEdges[0]?.sourceHandle &&
      !outEdges[0]?.sourceHandle
    ) {
      newEdges.push({
        id: `edge_${inEdges[0]!.source}_${outEdges[0]!.target}`,
        source: inEdges[0]!.source,
        target: outEdges[0]!.target,
      });
    }

    const updatedGraph: WorkflowGraph = {
      ...graph,
      nodes: graph.nodes.filter((n) => n.id !== nodeId),
      edges: newEdges,
    };

    setGraph(updatedGraph);
    if (selectedNode?.id === nodeId) {
      setSelectedNode(null);
    }
    void handleSave(updatedGraph);
  };

  // 7. Mise à jour de la configuration d'un nœud
  const handleUpdateNodeConfig = (key: string, value: any) => {
    if (!selectedNode) return;
    const updated = {
      ...selectedNode,
      config: { ...selectedNode.config, [key]: value },
    };
    setSelectedNode(updated);

    const updatedGraph: WorkflowGraph = {
      ...graph,
      nodes: graph.nodes.map((n) => (n.id === selectedNode.id ? updated : n)),
    };
    setGraph(updatedGraph);
  };

  // 8. Assistant IA dans le panneau latéral
  const handleSendAiPrompt = async () => {
    if (!aiPrompt.trim() || aiGenerating) return;
    const userText = aiPrompt.trim();
    setAiMessages((prev) => [...prev, { role: 'user', content: userText }]);
    setAiPrompt('');
    setAiGenerating(true);

    try {
      const res = await api<{
        ok: boolean;
        name: string;
        description: string;
        graph: WorkflowGraph;
      }>('/api/syncrolum/automations/ai-generate', {
        method: 'POST',
        body: {
          prompt: userText,
          existingGraph: graph,
        },
      });

      if (res.ok && res.graph) {
        setGraph(res.graph);
        void handleSave(res.graph);
        setAiMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: `J’ai mis à jour votre workflow ! J’ai appliqué les modifications demandées (${res.graph.nodes.length} étapes au total). Vous pouvez ajuster chaque paramètre dans le canevas.`,
          },
        ]);
      }
    } catch {
      setAiMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Désolé, une erreur est survenue lors de la mise à jour IA. Veuillez réessayer.',
        },
      ]);
    } finally {
      setAiGenerating(false);
    }
  };

  // 9. Lancement du test de workflow
  const openTestModal = async () => {
    setTestModalOpen(true);
    setTestReport(null);
    try {
      // Charger quelques contacts pour le test
      const res = await api<{
        ok: boolean;
        contacts?: Array<{ id: string; name: string; email: string }>;
      }>('/api/syncrolum/contacts?limit=10').catch(() => ({ ok: false, contacts: [] }));

      if (res.contacts && res.contacts.length > 0) {
        setTestContacts(res.contacts);
        setSelectedContactId(res.contacts[0]!.id);
      }
    } catch {
      //
    }
  };

  const handleRunTest = async () => {
    if (!selectedContactId) return;
    setTestRunning(true);
    try {
      const res = await api<{
        ok: boolean;
        report: {
          success?: boolean;
          executedSteps?: Array<{ nodeLabel: string; details?: string; status: string }>;
          error?: string;
        };
      }>(`/api/syncrolum/automations/workflows/${workflowId}/test`, {
        method: 'POST',
        body: {
          contactId: selectedContactId,
          dryRun: testDryRun,
        },
      });
      if (res.ok) {
        setTestReport(res.report);
      }
    } catch (err: unknown) {
      setTestReport({
        success: false,
        error: (err as Error)?.message || 'Erreur lors du test',
      });
    } finally {
      setTestRunning(false);
    }
  };

  // Helper config par défaut selon le type de nœud
  function getDefaultNodeConfig(type: WorkflowNodeType): Record<string, any> {
    switch (type) {
      case 'SEND_EMAIL':
        return {
          subject: 'Votre information importante',
          bodyHtml:
            '<p>Bonjour {{contact.firstName}},</p><p>Nous vous remercions pour votre confiance.</p>',
          senderName: '',
          senderEmail: '',
        };
      case 'SEND_SMS_WHATSAPP':
        return {
          channel: 'SMS',
          message: 'Bonjour {{contact.firstName}}, ceci est un message automatique de Syncrolum.',
        };
      case 'WAIT':
        return {
          type: 'DURATION',
          durationValue: 1,
          durationUnit: 'DAYS', // MINUTES | HOURS | DAYS
        };
      case 'CONDITION':
        return {
          rules: [
            {
              field: 'email',
              operator: 'IS_SET',
              value: '',
            },
          ],
        };
      case 'ADD_TAG':
        return { tag: 'PROSPECT_QUALIFIE' };
      case 'REMOVE_TAG':
        return { tag: 'NOUVEAU' };
      case 'CREATE_TASK':
        return {
          title: 'Relance téléphonique de {{contact.firstName}}',
          dueInHours: 24,
          priority: 'NORMAL',
        };
      case 'ASSIGN_USER':
        return { userId: '' };
      case 'CALL_AI_AGENT':
        return {
          prompt: 'Qualifie ce prospect et suggère la meilleure offre adaptée.',
        };
      case 'GO_TO':
        return { targetNodeId: '' };
      default:
        return {};
    }
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Zap className="h-8 w-8 animate-pulse text-teal-600" />
          <span className="text-sm font-semibold text-slate-600">Chargement du Workflow...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-50">
      {/* ========================================================================= */}
      {/* 1. BARRE SUPÉRIEURE (HEADER DU BUILDER)                                    */}
      {/* ========================================================================= */}
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
        {/* Gauche : Retour & Titre éditable */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push(`/${locale}/app/automations`)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition"
            title="Retour à la liste des workflows"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2">
            {isEditingName ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={workflowName}
                  onChange={(e) => setWorkflowName(e.target.value)}
                  onBlur={() => {
                    setIsEditingName(false);
                    void handleSave();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setIsEditingName(false);
                      void handleSave();
                    }
                  }}
                  autoFocus
                  className="rounded border border-teal-500 px-2 py-1 text-base font-bold text-slate-900 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    setIsEditingName(false);
                    void handleSave();
                  }}
                  className="rounded p-1 text-teal-600 hover:bg-teal-50"
                >
                  <Check className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div
                onClick={() => setIsEditingName(true)}
                className="group flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 hover:bg-slate-100 transition"
              >
                <h1 className="text-base font-bold text-slate-900">{workflowName}</h1>
                <Edit2 className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-600" />
              </div>
            )}

            <button
              type="button"
              onClick={handleTogglePublish}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold transition ${
                workflow?.status === 'PUBLISHED'
                  ? 'bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal-100'
                  : 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  workflow?.status === 'PUBLISHED' ? 'bg-teal-600 animate-pulse' : 'bg-slate-400'
                }`}
              />
              {workflow?.status === 'PUBLISHED' ? 'Publié' : 'Brouillon'}
            </button>
          </div>
        </div>

        {/* Centre : 4 Onglets de Navigation */}
        <div className="hidden md:flex items-center rounded-lg bg-slate-100 p-1 text-xs font-semibold text-slate-600">
          <button
            type="button"
            onClick={() => setActiveTab('builder')}
            className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 transition ${
              activeTab === 'builder'
                ? 'bg-white text-teal-700 shadow-sm font-bold'
                : 'hover:text-slate-900'
            }`}
          >
            <GitBranch className="h-3.5 w-3.5" />
            Constructeur
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 transition ${
              activeTab === 'settings'
                ? 'bg-white text-teal-700 shadow-sm font-bold'
                : 'hover:text-slate-900'
            }`}
          >
            <Settings className="h-3.5 w-3.5" />
            Paramètres
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('enrollments')}
            className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 transition ${
              activeTab === 'enrollments'
                ? 'bg-white text-teal-700 shadow-sm font-bold'
                : 'hover:text-slate-900'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Inscriptions ({workflow?.totalEnrolled || 0})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('logs')}
            className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 transition ${
              activeTab === 'logs'
                ? 'bg-white text-teal-700 shadow-sm font-bold'
                : 'hover:text-slate-900'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            Logs d'exécution
          </button>
        </div>

        {/* Droite : Boutons d'Action (Assistant IA, Test, Sauvegarde) */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAiPanelOpen(!aiPanelOpen)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              aiPanelOpen
                ? 'border-teal-400 bg-teal-50 text-teal-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-teal-600" />
            Workflow IA
          </button>

          <button
            type="button"
            onClick={openTestModal}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <Play className="h-3.5 w-3.5 text-slate-500" />
            Tester le Workflow
          </button>

          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition ${
              saveSuccess ? 'bg-emerald-600' : 'bg-teal-600 hover:bg-teal-700'
            }`}
          >
            {saveSuccess ? (
              <>
                <Check className="h-3.5 w-3.5" /> Enregistré !
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5" /> Enregistrer
              </>
            )}
          </button>
        </div>
      </header>

      {/* ========================================================================= */}
      {/* 2. ZONE CENTRALE (BUILDER / PARAMÈTRES / INSCRIPTIONS / LOGS)              */}
      {/* ========================================================================= */}
      <div className="relative flex flex-1 overflow-hidden">
        {/* ----------------------------------------------------------------------- */}
        {/* PANNEAU GAUCHE : ASSISTANT WORKFLOW IA (RÉFRACTABLE)                     */}
        {/* ----------------------------------------------------------------------- */}
        {aiPanelOpen && (
          <aside className="w-80 shrink-0 border-r border-slate-200 bg-white flex flex-col z-20 shadow-md">
            <div className="flex items-center justify-between border-b border-slate-100 p-3.5">
              <div className="flex items-center gap-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-md bg-teal-100 text-teal-700">
                  <Sparkles className="h-3.5 w-3.5" />
                </div>
                <h3 className="text-xs font-bold text-slate-900">Assistant Workflow IA</h3>
              </div>
              <button
                type="button"
                onClick={() => setAiPanelOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Historique des messages IA */}
            <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
              {aiMessages.map((m, i) => (
                <div
                  key={i}
                  className={`rounded-lg p-2.5 ${
                    m.role === 'assistant'
                      ? 'bg-slate-50 text-slate-700 border border-slate-100'
                      : 'bg-teal-600 text-white ml-4'
                  }`}
                >
                  {m.content}
                </div>
              ))}
              {aiGenerating && (
                <div className="flex items-center gap-2 text-xs text-slate-400 italic p-2">
                  <Sparkles className="h-3.5 w-3.5 animate-spin text-teal-600" />
                  Mise à jour du workflow en cours...
                </div>
              )}
            </div>

            {/* Saisie de prompt IA */}
            <div className="border-t border-slate-100 p-3">
              <div className="relative">
                <textarea
                  rows={3}
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Ex: Ajoute un email de relance 48h après si pas de réponse..."
                  className="w-full rounded-lg border border-slate-200 p-2.5 pr-8 text-xs text-slate-800 placeholder-slate-400 focus:border-teal-500 focus:outline-none"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void handleSendAiPrompt();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={handleSendAiPrompt}
                  disabled={aiGenerating || !aiPrompt.trim()}
                  className="absolute right-2 bottom-2 rounded p-1 text-teal-600 hover:bg-teal-50 disabled:opacity-30"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </aside>
        )}

        {/* ----------------------------------------------------------------------- */}
        {/* VUE 1 : CONSTRUCTEUR VISUEL (CANEVAS CENTRAL DE NŒUDS)                    */}
        {/* ----------------------------------------------------------------------- */}
        {activeTab === 'builder' && (
          <main className="relative flex-1 overflow-auto bg-slate-50/70 p-8 flex justify-center">
            {/* Canevas vertical */}
            <div
              className="flex flex-col items-center w-full max-w-xl pb-32 transition-transform duration-200"
              style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'top center' }}
            >
              {/* 1. Nœud Déclencheur au sommet */}
              <div
                onClick={() => {
                  setSelectedTrigger(graph.triggers?.[0] || null);
                  setSelectedNode(null);
                }}
                className={`group relative flex w-80 cursor-pointer flex-col rounded-xl border-2 bg-white p-4 shadow-sm transition hover:shadow-md ${
                  selectedTrigger
                    ? 'border-teal-600 ring-2 ring-teal-100'
                    : 'border-slate-200 hover:border-teal-400'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-600 text-white shadow-sm">
                      <Zap className="h-4 w-4" />
                    </span>
                    <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
                      Déclencheur
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400">Événement CRM</span>
                </div>
                <h4 className="mt-2 text-sm font-bold text-slate-900">
                  {graph.triggers?.[0]?.label || 'Déclencheur configuré'}
                </h4>
                <p className="text-xs text-slate-500">
                  Démarre le parcours dès que cet événement se produit.
                </p>
              </div>

              {/* Connecteur vertical sous le déclencheur */}
              <div className="relative my-2 flex flex-col items-center">
                <div className="h-8 w-0.5 bg-slate-300" />
                <button
                  type="button"
                  title="Ajouter une action ici"
                  onClick={() => {
                    setInsertTarget({});
                    setNodePickerOpen(true);
                  }}
                  className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-500 shadow-sm hover:border-teal-500 hover:bg-teal-50 hover:text-teal-700 transition"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <div className="h-8 w-0.5 bg-slate-300" />
              </div>

              {/* 2. Liste séquentielle des nœuds du Workflow */}
              {graph.nodes.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white/70 p-6 text-center text-xs text-slate-500 max-w-sm">
                  Aucune étape configurée. Cliquez sur le bouton{' '}
                  <span className="font-bold">+</span> pour ajouter une première action (Email,
                  Délai, Condition...).
                </div>
              ) : (
                graph.nodes.map((node) => {
                  const def = NODE_DEFINITIONS.find((d) => d.type === node.type);
                  const Icon = def?.icon || Zap;
                  const isSelected = selectedNode?.id === node.id;

                  return (
                    <div key={node.id} className="flex flex-col items-center w-full">
                      {/* Carte du Nœud */}
                      <div
                        onClick={() => {
                          setSelectedNode(node);
                          setSelectedTrigger(null);
                        }}
                        className={`group relative flex w-80 cursor-pointer flex-col rounded-xl border-2 bg-white p-4 shadow-sm transition hover:shadow-md ${
                          isSelected
                            ? 'border-teal-600 ring-2 ring-teal-100'
                            : 'border-slate-200 hover:border-teal-400'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span
                              className={`flex h-7 w-7 items-center justify-center rounded-lg shadow-sm ${
                                def?.color || 'bg-slate-700 text-white'
                              }`}
                            >
                              <Icon className="h-4 w-4" />
                            </span>
                            <span className="text-xs font-bold text-slate-900">{node.label}</span>
                          </div>

                          <button
                            type="button"
                            title="Supprimer cette étape"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteNode(node.id);
                            }}
                            className="opacity-0 group-hover:opacity-100 rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Résumé textuel contextuel */}
                        <div className="mt-2 text-xs text-slate-500">
                          {node.type === 'SEND_EMAIL' && (
                            <span className="truncate block font-medium text-slate-700">
                              Objet : {node.config.subject || 'Sans objet'}
                            </span>
                          )}
                          {node.type === 'SEND_SMS_WHATSAPP' && (
                            <span className="truncate block font-medium text-slate-700">
                              Canal : {node.config.channel || 'SMS'}
                            </span>
                          )}
                          {node.type === 'WAIT' && (
                            <span className="font-medium text-amber-700">
                              Attendre {node.config.durationValue || 1}{' '}
                              {node.config.durationUnit === 'MINUTES'
                                ? 'minute(s)'
                                : node.config.durationUnit === 'HOURS'
                                  ? 'heure(s)'
                                  : 'jour(s)'}
                            </span>
                          )}
                          {node.type === 'ADD_TAG' && (
                            <span className="font-semibold text-teal-700">
                              Tag : #{node.config.tag || 'NON_DEFINI'}
                            </span>
                          )}
                          {node.type === 'CONDITION' && (
                            <span className="font-semibold text-blue-700">
                              Branchement conditionnel If / Else
                            </span>
                          )}
                          {node.type === 'GO_TO' && (
                            <span className="font-semibold text-slate-700">
                              Saut vers : {node.config.targetNodeId || 'N/A'}
                            </span>
                          )}
                        </div>

                        {/* Branchement visuel si CONDITION (Oui / Non) */}
                        {node.type === 'CONDITION' && (
                          <div className="mt-3 flex items-center justify-around border-t border-slate-100 pt-2 text-[11px] font-bold">
                            <span className="text-emerald-600 flex items-center gap-1">
                              ✓ Branche OUI
                            </span>
                            <span className="text-rose-600 flex items-center gap-1">
                              ✗ Branche NON
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Connecteur vertical pour insérer l'étape suivante */}
                      <div className="relative my-2 flex flex-col items-center">
                        <div className="h-6 w-0.5 bg-slate-300" />
                        <button
                          type="button"
                          title="Insérer une action après cette étape"
                          onClick={() => {
                            setInsertTarget({ afterNodeId: node.id });
                            setNodePickerOpen(true);
                          }}
                          className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-500 shadow-sm hover:border-teal-500 hover:bg-teal-50 hover:text-teal-700 transition"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        <div className="h-6 w-0.5 bg-slate-300" />
                      </div>
                    </div>
                  );
                })
              )}

              {/* Nœud de Fin visuel */}
              <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-slate-300 bg-slate-100 text-[10px] font-bold text-slate-500 shadow-inner">
                FIN
              </div>
            </div>

            {/* Contrôles de Zoom en bas à gauche */}
            <div className="absolute bottom-6 left-6 flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 shadow-sm">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(50, z - 10))}
                className="rounded p-1 text-slate-500 hover:bg-slate-100"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="px-1 text-xs font-bold text-slate-700">{zoomLevel}%</span>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(150, z + 10))}
                className="rounded p-1 text-slate-500 hover:bg-slate-100"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoomLevel(100)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 text-[10px] font-bold"
              >
                100%
              </button>
            </div>
          </main>
        )}

        {/* ----------------------------------------------------------------------- */}
        {/* VUE 2 : ONGLET PARAMÈTRES DU WORKFLOW                                    */}
        {/* ----------------------------------------------------------------------- */}
        {activeTab === 'settings' && workflow && (
          <main className="flex-1 overflow-auto bg-slate-50 p-8 flex justify-center">
            <div className="w-full max-w-2xl space-y-6">
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="text-base font-bold text-slate-900">
                  Paramètres de Parcours & Réinscription
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Configurez le comportement des contacts inscrits dans cette automatisation.
                </p>

                <div className="mt-6 space-y-4">
                  {/* Réinscription */}
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        Autoriser la réinscription
                      </p>
                      <p className="text-xs text-slate-500">
                        Permet à un contact ayant déjà complété le workflow d'être réinscrit s'il
                        déclenche à nouveau l'événement.
                      </p>
                    </div>
                    <label className="relative inline-flex cursor-pointer items-center">
                      <input
                        type="checkbox"
                        checked={workflow.settingsJson.allowReEntry}
                        onChange={(e) => {
                          const updated = {
                            ...workflow,
                            settingsJson: {
                              ...workflow.settingsJson,
                              allowReEntry: e.target.checked,
                            },
                          };
                          setWorkflow(updated);
                        }}
                        className="peer sr-only"
                      />
                      <div className="peer h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:bg-teal-600 peer-checked:after:translate-x-full" />
                    </label>
                  </div>

                  {/* Arrêt sur réponse */}
                  <div className="flex items-start justify-between border-t border-slate-100 pt-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        Arrêter le workflow sur réponse du contact
                      </p>
                      <p className="text-xs text-slate-500">
                        Interrompt automatiquement les messages de relance si le prospect répond par
                        email ou SMS.
                      </p>
                    </div>
                    <label className="relative inline-flex cursor-pointer items-center">
                      <input
                        type="checkbox"
                        checked={workflow.settingsJson.stopOnResponse}
                        onChange={(e) => {
                          const updated = {
                            ...workflow,
                            settingsJson: {
                              ...workflow.settingsJson,
                              stopOnResponse: e.target.checked,
                            },
                          };
                          setWorkflow(updated);
                        }}
                        className="peer sr-only"
                      />
                      <div className="peer h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:bg-teal-600 peer-checked:after:translate-x-full" />
                    </label>
                  </div>
                </div>
              </div>

              {/* Expéditeur par défaut */}
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="text-base font-bold text-slate-900">
                  Expéditeur & Fuseau Horaire par Défaut
                </h3>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Nom de l'expéditeur :
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Équipe Syncrolum"
                      value={workflow.settingsJson.senderName || ''}
                      onChange={(e) => {
                        setWorkflow({
                          ...workflow,
                          settingsJson: {
                            ...workflow.settingsJson,
                            senderName: e.target.value,
                          },
                        });
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Email de l'expéditeur :
                    </label>
                    <input
                      type="email"
                      placeholder="contact@monentreprise.com"
                      value={workflow.settingsJson.senderEmail || ''}
                      onChange={(e) => {
                        setWorkflow({
                          ...workflow,
                          settingsJson: {
                            ...workflow.settingsJson,
                            senderEmail: e.target.value,
                          },
                        });
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700">
                      Fuseau horaire d'exécution :
                    </label>
                    <select
                      value={workflow.settingsJson.timezone || 'Africa/Abidjan'}
                      onChange={(e) => {
                        setWorkflow({
                          ...workflow,
                          settingsJson: {
                            ...workflow.settingsJson,
                            timezone: e.target.value,
                          },
                        });
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none"
                    >
                      <option value="Africa/Abidjan">Africa/Abidjan (GMT+0, Défaut)</option>
                      <option value="Europe/Paris">Europe/Paris (CET/CEST)</option>
                      <option value="America/New_York">America/New_York (EST/EDT)</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </main>
        )}

        {/* ----------------------------------------------------------------------- */}
        {/* VUE 3 : ONGLET INSCRIPTIONS (ENROLLMENTS)                                 */}
        {/* ----------------------------------------------------------------------- */}
        {activeTab === 'enrollments' && (
          <main className="flex-1 overflow-auto bg-slate-50 p-8 flex justify-center">
            <div className="w-full max-w-5xl rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="border-b border-slate-200 p-4 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Contacts Inscrits ({enrollments.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Suivi en temps réel des contacts engagés dans ce workflow.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={loadLogsAndEnrollments}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Rafraîchir
                </button>
              </div>

              {logsLoading ? (
                <div className="p-12 text-center text-xs text-slate-500">Chargement...</div>
              ) : enrollments.length === 0 ? (
                <div className="p-12 text-center text-xs text-slate-400">
                  Aucun contact n'a encore été inscrit dans ce workflow.
                </div>
              ) : (
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="border-b border-slate-200 bg-slate-50/75 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-6 py-3.5">Contact</th>
                      <th className="px-6 py-3.5">Statut</th>
                      <th className="px-6 py-3.5">Étape courante</th>
                      <th className="px-6 py-3.5">Date d'inscription</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {enrollments.map((e) => (
                      <tr key={e.id} className="hover:bg-slate-50 transition">
                        <td className="px-6 py-3.5 font-medium text-slate-900">
                          <div>{e.contact.name}</div>
                          <div className="text-xs text-slate-400">
                            {e.contact.email || e.contact.phone}
                          </div>
                        </td>
                        <td className="px-6 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              e.status === 'COMPLETED'
                                ? 'bg-emerald-50 text-emerald-700'
                                : e.status === 'WAITING'
                                  ? 'bg-amber-50 text-amber-700'
                                  : e.status === 'ACTIVE'
                                    ? 'bg-teal-50 text-teal-700'
                                    : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {e.status}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-xs text-slate-500 font-mono">
                          {e.currentNodeId || 'Terminé'}
                        </td>
                        <td className="px-6 py-3.5 text-xs text-slate-500">
                          {new Date(e.enrolledAt).toLocaleString('fr-FR')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </main>
        )}

        {/* ----------------------------------------------------------------------- */}
        {/* VUE 4 : ONGLET LOGS D'EXÉCUTION                                          */}
        {/* ----------------------------------------------------------------------- */}
        {activeTab === 'logs' && (
          <main className="flex-1 overflow-auto bg-slate-50 p-8 flex justify-center">
            <div className="w-full max-w-5xl rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="border-b border-slate-200 p-4 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Historique d'Exécution Pas-à-Pas ({logs.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Journal chronologique de toutes les actions et conditions évaluées.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={loadLogsAndEnrollments}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Rafraîchir
                </button>
              </div>

              {logsLoading ? (
                <div className="p-12 text-center text-xs text-slate-500">Chargement...</div>
              ) : logs.length === 0 ? (
                <div className="p-12 text-center text-xs text-slate-400">
                  Aucun log d'exécution pour le moment.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {logs.map((log) => (
                    <div
                      key={log.id}
                      className="p-4 hover:bg-slate-50 transition flex items-start justify-between"
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            log.status === 'SUCCESS'
                              ? 'bg-emerald-100 text-emerald-800'
                              : log.status === 'FAILED'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {log.status === 'SUCCESS' ? '✓' : log.status === 'FAILED' ? '✗' : '⏱'}
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-900 text-sm">
                              {log.nodeLabel}
                            </span>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono text-slate-600">
                              {log.nodeType}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-600">
                            {log.details || 'Exécuté avec succès'}
                          </p>
                          <p className="mt-1 text-[11px] text-slate-400">
                            Contact :{' '}
                            <span className="font-medium text-slate-700">{log.contact?.name}</span>{' '}
                            · {new Date(log.executedAt).toLocaleString('fr-FR')}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          log.status === 'SUCCESS'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {log.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </main>
        )}

        {/* ----------------------------------------------------------------------- */}
        {/* TIROIR DROIT : ÉDITION CONTEXTUELLE DU NŒUD SÉLECTIONNÉ                  */}
        {/* ----------------------------------------------------------------------- */}
        {selectedNode && (
          <aside className="w-96 shrink-0 border-l border-slate-200 bg-white flex flex-col z-20 shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-100 p-4">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-teal-50 px-2 py-1 text-xs font-bold text-teal-800">
                  {selectedNode.type}
                </span>
                <h3 className="text-sm font-bold text-slate-900 truncate">{selectedNode.label}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNode(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Formulaire d'édition selon le type de nœud */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Nom personnalisé de l'étape */}
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Nom de l'étape :
                </label>
                <input
                  type="text"
                  value={selectedNode.label}
                  onChange={(e) => {
                    const updated = { ...selectedNode, label: e.target.value };
                    setSelectedNode(updated);
                    setGraph({
                      ...graph,
                      nodes: graph.nodes.map((n) => (n.id === selectedNode.id ? updated : n)),
                    });
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
                />
              </div>

              {/* Formulaire SEND_EMAIL */}
              {selectedNode.type === 'SEND_EMAIL' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Objet de l'email :
                    </label>
                    <input
                      type="text"
                      value={selectedNode.config.subject || ''}
                      onChange={(e) => handleUpdateNodeConfig('subject', e.target.value)}
                      placeholder="Ex: Bienvenue {{contact.firstName}} !"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Corps du message (HTML ou texte) :
                    </label>
                    <textarea
                      rows={6}
                      value={selectedNode.config.bodyHtml || ''}
                      onChange={(e) => handleUpdateNodeConfig('bodyHtml', e.target.value)}
                      placeholder="<p>Bonjour {{contact.firstName}},</p>"
                      className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-xs font-mono text-slate-800 focus:border-teal-500 focus:outline-none"
                    />
                    <p className="mt-1 text-[11px] text-slate-400">
                      Balises disponibles : {'{{contact.firstName}}'}, {'{{contact.email}}'},{' '}
                      {'{{contact.phone}}'}
                    </p>
                  </div>
                </div>
              )}

              {/* Formulaire SEND_SMS_WHATSAPP */}
              {selectedNode.type === 'SEND_SMS_WHATSAPP' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Canal d'envoi :
                    </label>
                    <select
                      value={selectedNode.config.channel || 'SMS'}
                      onChange={(e) => handleUpdateNodeConfig('channel', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
                    >
                      <option value="SMS">SMS Direct</option>
                      <option value="WHATSAPP">WhatsApp Message</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Texte du message :
                    </label>
                    <textarea
                      rows={4}
                      value={selectedNode.config.message || ''}
                      onChange={(e) => handleUpdateNodeConfig('message', e.target.value)}
                      placeholder="Bonjour {{contact.firstName}}, confirmez votre présence..."
                      className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Formulaire WAIT */}
              {selectedNode.type === 'WAIT' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Durée :</label>
                      <input
                        type="number"
                        min="1"
                        value={selectedNode.config.durationValue || 1}
                        onChange={(e) =>
                          handleUpdateNodeConfig('durationValue', parseInt(e.target.value, 10) || 1)
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Unité :</label>
                      <select
                        value={selectedNode.config.durationUnit || 'DAYS'}
                        onChange={(e) => handleUpdateNodeConfig('durationUnit', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
                      >
                        <option value="MINUTES">Minute(s)</option>
                        <option value="HOURS">Heure(s)</option>
                        <option value="DAYS">Jour(s)</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Formulaire CONDITION */}
              {selectedNode.type === 'CONDITION' && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-500">
                    Définissez la règle If / Else qui orientera le contact vers la branche Oui ou
                    Non.
                  </p>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Champ contact :
                    </label>
                    <select
                      value={selectedNode.config.rules?.[0]?.field || 'email'}
                      onChange={(e) => {
                        const currentRule = selectedNode.config.rules?.[0] || {};
                        handleUpdateNodeConfig('rules', [
                          { ...currentRule, field: e.target.value },
                        ]);
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
                    >
                      <option value="email">Email</option>
                      <option value="phone">Téléphone</option>
                      <option value="tags">Tags du contact</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Opérateur :
                    </label>
                    <select
                      value={selectedNode.config.rules?.[0]?.operator || 'IS_SET'}
                      onChange={(e) => {
                        const currentRule = selectedNode.config.rules?.[0] || {};
                        handleUpdateNodeConfig('rules', [
                          { ...currentRule, operator: e.target.value },
                        ]);
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
                    >
                      <option value="IS_SET">Est renseigné</option>
                      <option value="EQUALS">Est égal à</option>
                      <option value="CONTAINS">Contient</option>
                    </select>
                  </div>
                  {selectedNode.config.rules?.[0]?.operator !== 'IS_SET' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Valeur attendue :
                      </label>
                      <input
                        type="text"
                        value={selectedNode.config.rules?.[0]?.value || ''}
                        onChange={(e) => {
                          const currentRule = selectedNode.config.rules?.[0] || {};
                          handleUpdateNodeConfig('rules', [
                            { ...currentRule, value: e.target.value },
                          ]);
                        }}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Formulaire ADD_TAG / REMOVE_TAG */}
              {(selectedNode.type === 'ADD_TAG' || selectedNode.type === 'REMOVE_TAG') && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Nom du Tag :</label>
                  <input
                    type="text"
                    placeholder="Ex: VIP, NOUVEAU_PROSPECT..."
                    value={selectedNode.config.tag || ''}
                    onChange={(e) => handleUpdateNodeConfig('tag', e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
                  />
                </div>
              )}

              {/* Formulaire CREATE_TASK */}
              {selectedNode.type === 'CREATE_TASK' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Titre de la tâche :
                    </label>
                    <input
                      type="text"
                      value={selectedNode.config.title || ''}
                      onChange={(e) => handleUpdateNodeConfig('title', e.target.value)}
                      placeholder="Relance de {{contact.firstName}}"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Échéance (en heures) :
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={selectedNode.config.dueInHours || 24}
                      onChange={(e) =>
                        handleUpdateNodeConfig('dueInHours', parseInt(e.target.value, 10) || 24)
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Formulaire GO_TO */}
              {selectedNode.type === 'GO_TO' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Nœud cible :</label>
                  <select
                    value={selectedNode.config.targetNodeId || ''}
                    onChange={(e) => handleUpdateNodeConfig('targetNodeId', e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
                  >
                    <option value="">Sélectionner une étape cible...</option>
                    {graph.nodes
                      .filter((n) => n.id !== selectedNode.id)
                      .map((n) => (
                        <option key={n.id} value={n.id}>
                          {n.label} ({n.type})
                        </option>
                      ))}
                  </select>
                </div>
              )}
            </div>

            {/* Pied du tiroir */}
            <div className="border-t border-slate-100 p-4 flex justify-between items-center">
              <button
                type="button"
                onClick={() => handleDeleteNode(selectedNode.id)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-800"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Supprimer
              </button>
              <button
                type="button"
                onClick={() => {
                  void handleSave();
                  setSelectedNode(null);
                }}
                className="rounded-lg bg-teal-600 px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-teal-700"
              >
                Valider l'étape
              </button>
            </div>
          </aside>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 3. MODALE DE CHOIX D'UNE NOUVELLE ACTION                                   */}
      {/* ========================================================================= */}
      <Modal
        open={nodePickerOpen}
        onClose={() => setNodePickerOpen(false)}
        title="Ajouter une Action au Workflow"
        description="Sélectionnez l'action à exécuter pour les contacts qui franchissent cette étape."
        maxWidth="lg"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {NODE_DEFINITIONS.map((def) => {
            const Icon = def.icon;
            return (
              <button
                key={def.type}
                type="button"
                onClick={() => handleAddNode(def.type)}
                className="group flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-teal-500 hover:bg-teal-50/40"
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg shadow-sm ${def.color}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 group-hover:text-teal-700">
                    {def.label}
                  </h4>
                  <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-2">
                    {def.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </Modal>

      {/* ========================================================================= */}
      {/* 4. MODALE DE TEST DU WORKFLOW                                              */}
      {/* ========================================================================= */}
      <Modal
        open={testModalOpen}
        onClose={() => setTestModalOpen(false)}
        title="Tester le Workflow en conditions réelles ou simulées"
        description="Sélectionnez un contact pour vérifier le bon déroulement séquentiel des étapes et l'évaluation des conditions."
        maxWidth="lg"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Choisir un contact de test :
            </label>
            <select
              value={selectedContactId}
              onChange={(e) => setSelectedContactId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
            >
              {testContacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.email || 'Sans email'})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="dryRunToggle"
              checked={testDryRun}
              onChange={(e) => setTestDryRun(e.target.checked)}
              className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <label htmlFor="dryRunToggle" className="text-xs font-medium text-slate-700">
              Mode simulation seule (Dry Run — n'envoie aucun email ni SMS réel)
            </label>
          </div>

          {/* Rapport de test */}
          {testReport && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">
                  Rapport d'exécution du test :
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    testReport.success
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {testReport.success ? 'Succès (100% exécuté)' : 'Échec ou bloqué'}
                </span>
              </div>

              {testReport.executedSteps && testReport.executedSteps.length > 0 ? (
                <div className="space-y-2 text-xs">
                  {testReport.executedSteps.map((step, idx: number) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2 bg-white p-2 rounded border border-slate-200"
                    >
                      <span className="text-teal-600 font-bold">#{idx + 1}</span>
                      <div className="flex-1">
                        <div className="font-semibold text-slate-800">{step.nodeLabel}</div>
                        <div className="text-[11px] text-slate-500">{step.details}</div>
                      </div>
                      <span className="text-[10px] rounded bg-slate-100 px-1 py-0.5 text-slate-600">
                        {step.status}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic">Aucune étape n'a été exécutée.</p>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTestModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Fermer
            </button>
            <button
              type="button"
              disabled={testRunning || !selectedContactId}
              onClick={handleRunTest}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-700 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              {testRunning ? 'Test en cours...' : 'Exécuter le test'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
