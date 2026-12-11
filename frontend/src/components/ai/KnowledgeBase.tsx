'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Database,
  UploadCloud,
  FileText,
  Trash2,
  CheckCircle2,
  Clock,
  BrainCircuit,
  Search,
  Sparkles,
  Loader2,
  AlertCircle,
  Folder,
  FolderPlus,
  Globe,
  Video,
  FileSpreadsheet,
  HelpCircle,
  Plus,
  X,
  Table as TableIcon,
  Filter,
} from 'lucide-react';
import { uploadAndIngestPDF, addManualQA } from '@/app/actions/knowledge';

export type DocType = 'PDF' | 'FAQ_MANUELLE' | 'TXT' | 'WEB' | 'YOUTUBE' | 'DOCX' | 'XLSX';
export type DocStatus =
  | 'VECTORIZED'
  | 'READY'
  | 'PROCESSING'
  | 'QUEUED'
  | 'NEEDS_REVIEW'
  | 'FAILED'
  | 'ERROR';

export interface KnowledgeFolderItem {
  id: string;
  name: string;
  _count?: { documents: number; agentAccess: number };
}

export interface KnowledgeDoc {
  id: string;
  title: string;
  type: DocType;
  status: DocStatus;
  chunks: number;
  date: string;
  folderId?: string | null;
  errorMessage?: string | null;
  question?: string | null;
  answer?: string | null;
}

interface KnowledgeBaseProps {
  embedded?: boolean;
  organizationId?: string;
}

type QuickFilterType = 'ALL' | 'WEB' | 'FAQ' | 'TABLE' | 'FILES';

export default function KnowledgeBase({ embedded = false, organizationId }: KnowledgeBaseProps) {
  const [activeFolder, setActiveFolder] = useState<string | null>(null);
  const [folders, setFolders] = useState<KnowledgeFolderItem[]>([]);
  const [documents, setDocuments] = useState<KnowledgeDoc[]>([]);
  const [totalChunks, setTotalChunks] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [quickFilter, setQuickFilter] = useState<QuickFilterType>('ALL');
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  // Modale d'importation unifiée
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importTab, setImportTab] = useState<'FILE' | 'WEB' | 'YOUTUBE' | 'QA' | 'TABLE'>('FILE');
  const [selectedFolderForImport, setSelectedFolderForImport] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  // Formulaires d'importation
  const [webUrl, setWebUrl] = useState('');
  const [webTitle, setWebTitle] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [youtubeTitle, setYoutubeTitle] = useState('');
  const [qaQuestion, setQaQuestion] = useState('');
  const [qaAnswer, setQaAnswer] = useState('');
  const [tableTitle, setTableTitle] = useState('');
  const [tableData, setTableData] = useState('');

  // Création rapide de dossier
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const inputRef = useRef<HTMLInputElement>(null);

  const showToast = (kind: 'success' | 'error', text: string) => {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchData = useCallback(async () => {
    try {
      const [docsRes, foldersRes] = await Promise.all([
        fetch('/api/syncrolum/ai-agents/knowledge-base/sources'),
        fetch('/api/syncrolum/ai/folders'),
      ]);

      if (docsRes.ok) {
        const data = await docsRes.json();
        setDocuments(data.documents || []);
        setTotalChunks(data.totalChunks || 0);
      } else {
        // Fallback vers l'ancienne route
        const oldRes = await fetch('/api/syncrolum/ai/knowledge');
        if (oldRes.ok) {
          const data = await oldRes.json();
          setDocuments(data.documents || []);
          setTotalChunks(data.totalChunks || 0);
        }
      }

      if (foldersRes.ok) {
        const fData = await foldersRes.json();
        setFolders(fData.folders || []);
      }
    } catch {
      // Silencieux
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Créer un dossier
  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;

    try {
      const res = await fetch('/api/syncrolum/ai/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newFolderName.trim() }),
      });

      if (res.ok) {
        showToast('success', `Dossier "${newFolderName}" créé avec succès.`);
        setNewFolderName('');
        setIsCreatingFolder(false);
        fetchData();
      } else {
        showToast('error', 'Erreur lors de la création du dossier.');
      }
    } catch {
      showToast('error', 'Erreur réseau.');
    }
  };

  // Suppression d'un document
  const handleDeleteDoc = async (id: string, title: string) => {
    if (!confirm(`Confirmez-vous la suppression de "${title}" ?`)) return;

    try {
      const res = await fetch(`/api/syncrolum/ai-agents/knowledge-base/sources/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        showToast('success', `Document "${title}" supprimé.`);
        fetchData();
      } else {
        showToast('error', 'Échec de la suppression.');
      }
    } catch {
      showToast('error', 'Erreur réseau lors de la suppression.');
    }
  };

  // Ingestion Fichier (PDF, TXT, DOCX, XLSX)
  const handleFileUpload = async (file: File) => {
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (organizationId) formData.append('organizationId', organizationId);
      if (selectedFolderForImport) formData.append('folderId', selectedFolderForImport);

      const res = await uploadAndIngestPDF(formData);
      if (res.success) {
        showToast('success', `Fichier "${file.name}" importé et mis en vectorisation !`);
        setIsImportModalOpen(false);
        fetchData();
      } else {
        showToast('error', res.error || 'Erreur lors du traitement du fichier.');
      }
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Erreur de transmission.');
    } finally {
      setSubmitting(false);
    }
  };

  // Ingestion Source Web ou YouTube
  const handleSourceSubmit = async (sourceType: 'WEB' | 'YOUTUBE') => {
    const sourceUrl = sourceType === 'WEB' ? webUrl : youtubeUrl;
    const title = sourceType === 'WEB' ? webTitle : youtubeTitle;

    if (!sourceUrl.trim()) {
      showToast('error', "L'URL est requise.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/syncrolum/ai-agents/knowledge-base/sources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceType,
          sourceUrl: sourceUrl.trim(),
          title: title.trim() || undefined,
          folderId: selectedFolderForImport || undefined,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        showToast('success', 'Source enregistrée et programmée pour ingestion vectorielle.');
        setWebUrl('');
        setWebTitle('');
        setYoutubeUrl('');
        setYoutubeTitle('');
        setIsImportModalOpen(false);
        fetchData();
      } else {
        showToast('error', data.message || "Échec de l'enregistrement de la source.");
      }
    } catch {
      showToast('error', 'Erreur réseau lors de la soumission.');
    } finally {
      setSubmitting(false);
    }
  };

  // Ingestion FAQ Manuelle structurée (max 1000 caractères)
  const handleQASubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qaQuestion.trim() || !qaAnswer.trim()) {
      showToast('error', 'La question et la réponse sont requises.');
      return;
    }
    if (qaQuestion.length > 1000 || qaAnswer.length > 1000) {
      showToast('error', 'La question et la réponse ne doivent pas dépasser 1000 caractères.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/syncrolum/ai-agents/knowledge-base/sources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceType: 'QA',
          question: qaQuestion.trim(),
          answer: qaAnswer.trim(),
          folderId: selectedFolderForImport || undefined,
        }),
      });

      if (res.ok) {
        showToast('success', 'Paire Q&A mémorisée avec succès.');
        setQaQuestion('');
        setQaAnswer('');
        setIsImportModalOpen(false);
        fetchData();
      } else {
        // Fallback sur server action
        const legacyRes = await addManualQA(organizationId, qaQuestion, qaAnswer);
        if (legacyRes.success) {
          showToast('success', 'Paire Q&A mémorisée avec succès.');
          setQaQuestion('');
          setQaAnswer('');
          setIsImportModalOpen(false);
          fetchData();
        } else {
          showToast('error', legacyRes.error || 'Erreur lors de la sauvegarde.');
        }
      }
    } catch {
      showToast('error', 'Erreur de communication.');
    } finally {
      setSubmitting(false);
    }
  };

  // Ingestion Tableau / Données CSV
  const handleTableSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tableData.trim()) {
      showToast('error', 'Le contenu tabulaire est requis.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/syncrolum/ai-agents/knowledge-base/sources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceType: 'TABLE',
          title: tableTitle.trim() || 'Table de données tabulaire',
          tableContent: tableData.trim(),
          folderId: selectedFolderForImport || undefined,
        }),
      });

      if (res.ok) {
        showToast('success', 'Données tabulaires enregistrées et vectorisées.');
        setTableTitle('');
        setTableData('');
        setIsImportModalOpen(false);
        fetchData();
      } else {
        showToast('error', "Échec de l'enregistrement de la table.");
      }
    } catch {
      showToast('error', 'Erreur de communication.');
    } finally {
      setSubmitting(false);
    }
  };

  // Filtrage combiné : Recherche + Dossier + Filtre Rapide
  const filteredDocs = documents.filter((doc) => {
    const matchesSearch =
      doc.title.toLowerCase().includes(search.toLowerCase()) ||
      (doc.question && doc.question.toLowerCase().includes(search.toLowerCase()));
    const matchesFolder = activeFolder ? doc.folderId === activeFolder : true;

    let matchesQuick = true;
    if (quickFilter === 'WEB') {
      matchesQuick = doc.type === 'WEB';
    } else if (quickFilter === 'FAQ') {
      matchesQuick = doc.type === 'FAQ_MANUELLE';
    } else if (quickFilter === 'TABLE') {
      matchesQuick = doc.type === 'XLSX' || doc.title.toLowerCase().includes('table');
    } else if (quickFilter === 'FILES') {
      matchesQuick = ['PDF', 'DOCX', 'TXT', 'YOUTUBE'].includes(doc.type);
    }

    return matchesSearch && matchesFolder && matchesQuick;
  });

  const getSourceIcon = (type: DocType) => {
    switch (type) {
      case 'PDF':
      case 'DOCX':
      case 'TXT':
        return <FileText className="h-5 w-5 text-teal-600" />;
      case 'XLSX':
        return <FileSpreadsheet className="h-5 w-5 text-emerald-600" />;
      case 'WEB':
        return <Globe className="h-5 w-5 text-sky-600" />;
      case 'YOUTUBE':
        return <Video className="h-5 w-5 text-red-600" />;
      case 'FAQ_MANUELLE':
        return <HelpCircle className="h-5 w-5 text-amber-600" />;
      default:
        return <FileText className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: DocStatus, errorMsg?: string | null) => {
    switch (status) {
      case 'READY':
      case 'VECTORIZED':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="h-3.5 w-3.5" /> Vectorisé
          </span>
        );
      case 'PROCESSING':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-700 border border-sky-200">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> En cours
          </span>
        );
      case 'QUEUED':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 border border-amber-200">
            <Clock className="h-3.5 w-3.5" /> En file d&apos;attente
          </span>
        );
      case 'NEEDS_REVIEW':
        return (
          <span
            title={errorMsg || 'Révision nécessaire (ex: scan sans texte)'}
            className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-800 border border-amber-300 cursor-help"
          >
            <AlertCircle className="h-3.5 w-3.5" /> À réviser
          </span>
        );
      case 'FAILED':
      case 'ERROR':
        return (
          <span
            title={errorMsg || 'Échec de traitement'}
            className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 border border-rose-200 cursor-help"
          >
            <AlertCircle className="h-3.5 w-3.5" /> Échec
          </span>
        );
    }
  };

  return (
    <div className={`space-y-6 ${embedded ? '' : 'p-6 max-w-7xl mx-auto'}`}>
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl text-sm font-medium transition ${
            toast.kind === 'success' ? 'bg-teal-700 text-white' : 'bg-rose-600 text-white'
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

      {/* En-tête & Statistiques RAG */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-600 text-white shadow-md">
            <Database className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Centre de Connaissances Multi-Sources
            </h2>
            <p className="text-sm text-gray-500">
              Gérez les documents, sites web, vidéos, tables et FAQs qui alimentent la mémoire
              vectorielle de vos agents.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 rounded-xl text-xs font-medium text-gray-700 border border-gray-200">
            <BrainCircuit className="h-4 w-4 text-teal-600" />
            <span>{totalChunks} fragments vectoriels (pgvector)</span>
          </div>
          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-teal-700 transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Importer une source
          </button>
        </div>
      </div>

      {/* Barre de filtres rapides */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-xl border border-gray-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold text-gray-500 flex items-center gap-1 mr-2">
            <Filter className="w-3.5 h-3.5" /> Type :
          </span>
          {[
            { id: 'ALL', label: 'Tout' },
            { id: 'WEB', label: 'Web Crawler' },
            { id: 'FAQ', label: 'FAQs' },
            { id: 'TABLE', label: 'Tables' },
            { id: 'FILES', label: 'Fichiers & Vidéos' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setQuickFilter(f.id as QuickFilterType)}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition cursor-pointer ${
                quickFilter === f.id
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <span className="text-xs text-gray-500 font-medium">
          {filteredDocs.length} document(s) affiché(s)
        </span>
      </div>

      {/* Disposition principale : Dossiers à gauche, Sources à droite */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Colonne Dossiers */}
        <div className="lg:col-span-1 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Dossiers de classement
            </h3>
            <button
              type="button"
              onClick={() => setIsCreatingFolder(!isCreatingFolder)}
              className="text-xs font-medium text-teal-600 hover:text-teal-700 flex items-center gap-1 cursor-pointer"
            >
              <FolderPlus className="h-3.5 w-3.5" /> Nouveau
            </button>
          </div>

          {/* Formulaire rapide création dossier */}
          {isCreatingFolder && (
            <form onSubmit={handleCreateFolder} className="flex gap-2">
              <input
                type="text"
                placeholder="Nom du dossier..."
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                className="flex-1 rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                autoFocus
              />
              <button
                type="submit"
                className="bg-teal-600 text-white rounded-lg px-2.5 py-1.5 text-xs font-medium hover:bg-teal-700 cursor-pointer"
              >
                OK
              </button>
            </form>
          )}

          <nav className="space-y-1">
            <button
              type="button"
              onClick={() => setActiveFolder(null)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                activeFolder === null
                  ? 'bg-teal-50 text-teal-700 font-semibold border border-teal-100'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4" />
                <span>Toutes les sources</span>
              </div>
              <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                {documents.length}
              </span>
            </button>

            {folders.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveFolder(f.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                  activeFolder === f.id
                    ? 'bg-teal-50 text-teal-700 font-semibold border border-teal-100'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <Folder className="h-4 w-4 text-amber-500 shrink-0" />
                  <span className="truncate">{f.name}</span>
                </div>
                <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full shrink-0">
                  {f._count?.documents ?? 0}
                </span>
              </button>
            ))}
          </nav>
        </div>

        {/* Tableau des Documents et Sources */}
        <div className="lg:col-span-3 space-y-4">
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Rechercher par titre ou question FAQ..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white py-2 pl-10 pr-4 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            {loading ? (
              <div className="py-12 flex justify-center items-center text-gray-400">
                <Loader2 className="h-6 w-6 animate-spin text-teal-600" />
              </div>
            ) : filteredDocs.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <Database className="mx-auto h-10 w-10 text-gray-300" />
                <h4 className="text-sm font-semibold text-gray-900">Aucune source trouvée</h4>
                <p className="text-xs text-gray-500 max-w-sm mx-auto">
                  Importez des fichiers, des pages web, des tables ou des FAQs pour enrichir les
                  réponses de vos agents.
                </p>
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-600 hover:text-teal-700 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Ajouter une première source
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50/50 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Source</th>
                      <th className="py-3 px-4">Dossier</th>
                      <th className="py-3 px-4">Statut</th>
                      <th className="py-3 px-4">Fragments</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-sm">
                    {filteredDocs.map((doc) => {
                      const folderObj = folders.find((f) => f.id === doc.folderId);
                      return (
                        <tr key={doc.id} className="hover:bg-gray-50/60 transition group">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              {getSourceIcon(doc.type)}
                              <div>
                                <p className="font-medium text-gray-900 line-clamp-1">
                                  {doc.title}
                                </p>
                                {doc.question && (
                                  <p className="text-xs text-gray-500 line-clamp-1">
                                    Q: {doc.question}
                                  </p>
                                )}
                                <span className="text-[11px] text-gray-400 uppercase tracking-wider">
                                  {doc.type} • {new Date(doc.date).toLocaleDateString('fr-FR')}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            {folderObj ? (
                              <span className="inline-flex items-center gap-1 text-xs text-gray-600 bg-gray-100 px-2 py-0.5 rounded-md">
                                <Folder className="h-3 w-3 text-amber-500" />
                                {folderObj.name}
                              </span>
                            ) : (
                              <span className="text-xs text-gray-400 italic">Général</span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            {getStatusBadge(doc.status, doc.errorMessage)}
                          </td>
                          <td className="py-3 px-4 text-xs font-semibold text-gray-700">
                            {doc.chunks}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteDoc(doc.id, doc.title)}
                              className="text-gray-400 hover:text-rose-600 p-1 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                              title="Supprimer la source"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modale d'importation unifiée à 5 onglets */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full border border-gray-200 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-gray-100 bg-gray-50/50">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-teal-600" />
                <h3 className="font-bold text-lg text-gray-900">Importer une nouvelle source</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Onglets de la modale */}
            <div className="flex border-b border-gray-100 px-6 pt-3 gap-2 overflow-x-auto">
              {[
                { id: 'FILE', label: 'Fichier', icon: FileText },
                { id: 'WEB', label: 'Site Web', icon: Globe },
                { id: 'YOUTUBE', label: 'YouTube', icon: Video },
                { id: 'QA', label: 'FAQ Manuelle', icon: HelpCircle },
                { id: 'TABLE', label: 'Table / CSV', icon: TableIcon },
              ].map((t) => {
                const Icon = t.icon;
                const active = importTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setImportTab(t.id as any)}
                    className={`inline-flex items-center gap-2 pb-3 px-3 text-xs font-semibold border-b-2 transition whitespace-nowrap cursor-pointer ${
                      active
                        ? 'border-teal-600 text-teal-700'
                        : 'border-transparent text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="p-6 space-y-4">
              {/* Sélecteur de dossier cible */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  Dossier de destination (optionnel)
                </label>
                <select
                  value={selectedFolderForImport}
                  onChange={(e) => setSelectedFolderForImport(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="">Aucun dossier (Général)</option>
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Onglet 1 : Fichiers */}
              {importTab === 'FILE' && (
                <div
                  onClick={() => inputRef.current?.click()}
                  className="border-2 border-dashed border-gray-200 hover:border-teal-500 rounded-2xl p-8 text-center cursor-pointer bg-gray-50/50 hover:bg-teal-50/20 transition"
                >
                  <input
                    ref={inputRef}
                    type="file"
                    accept=".pdf,.docx,.xlsx,.xls,.csv,.txt,.md"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleFileUpload(e.target.files[0]);
                      }
                    }}
                  />
                  <UploadCloud className="mx-auto h-10 w-10 text-teal-600 mb-2" />
                  <p className="text-sm font-semibold text-gray-900">
                    Cliquez ou glissez un fichier pour vectoriser
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Formats acceptés : PDF, DOCX, XLSX, CSV, TXT (Max 10 Mo)
                  </p>
                  {submitting && (
                    <div className="mt-4 flex items-center justify-center gap-2 text-xs font-semibold text-teal-600">
                      <Loader2 className="h-4 w-4 animate-spin" /> Ingestion et découpage en
                      cours...
                    </div>
                  )}
                </div>
              )}

              {/* Onglet 2 : Web */}
              {importTab === 'WEB' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      URL de la page web (Crawler sécurisé)
                    </label>
                    <input
                      type="url"
                      placeholder="https://exemple.com/conditions-commerciales"
                      value={webUrl}
                      onChange={(e) => setWebUrl(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-900 focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Titre de la source (optionnel)
                    </label>
                    <input
                      type="text"
                      placeholder="Conditions Générales de Vente"
                      value={webTitle}
                      onChange={(e) => setWebTitle(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-900 focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSourceSubmit('WEB')}
                    className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Globe className="h-4 w-4" />
                    )}
                    Programmer l&apos;exploration Web
                  </button>
                </div>
              )}

              {/* Onglet 3 : YouTube */}
              {importTab === 'YOUTUBE' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      URL de la vidéo YouTube
                    </label>
                    <input
                      type="url"
                      placeholder="https://www.youtube.com/watch?v=..."
                      value={youtubeUrl}
                      onChange={(e) => setYoutubeUrl(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-900 focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Titre personnalisé (optionnel)
                    </label>
                    <input
                      type="text"
                      placeholder="Webinaire de présentation opportunité"
                      value={youtubeTitle}
                      onChange={(e) => setYoutubeTitle(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-900 focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSourceSubmit('YOUTUBE')}
                    className="w-full rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Video className="h-4 w-4" />
                    )}
                    Extraire la transcription horodatée
                  </button>
                </div>
              )}

              {/* Onglet 4 : FAQ Manuelle avec compteurs 0/1000 */}
              {importTab === 'QA' && (
                <form onSubmit={handleQASubmit} className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-gray-700">
                        Question du prospect
                      </label>
                      <span className="text-[11px] text-gray-400 font-mono">
                        {qaQuestion.length} / 1000
                      </span>
                    </div>
                    <input
                      type="text"
                      maxLength={1000}
                      placeholder="Ex: Quel est le montant minimum d'achat pour valider sa qualification ?"
                      value={qaQuestion}
                      onChange={(e) => setQaQuestion(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-900 focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-gray-700">
                        Réponse exacte attendue
                      </label>
                      <span className="text-[11px] text-gray-400 font-mono">
                        {qaAnswer.length} / 1000
                      </span>
                    </div>
                    <textarea
                      rows={4}
                      maxLength={1000}
                      placeholder="Ex: Le montant minimum est de 50 000 FCFA avec le Pack Leader..."
                      value={qaAnswer}
                      onChange={(e) => setQaAnswer(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-900 focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting || !qaQuestion.trim() || !qaAnswer.trim()}
                    className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <HelpCircle className="h-4 w-4" />
                    )}
                    Mémoriser la réponse FAQ
                  </button>
                </form>
              )}

              {/* Onglet 5 : Données tabulaires / CSV */}
              {importTab === 'TABLE' && (
                <form onSubmit={handleTableSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Titre du jeu de données (optionnel)
                    </label>
                    <input
                      type="text"
                      placeholder="Grille tarifaire et paliers de commissions"
                      value={tableTitle}
                      onChange={(e) => setTableTitle(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-900 focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Contenu tabulaire (lignes séparées par des virgules ou tabulations)
                    </label>
                    <textarea
                      rows={5}
                      placeholder="Produit, Prix XOF, PV, Marge Distributeur&#10;Pack Démarrage, 50000, 100, 25%&#10;Pack Pro, 150000, 300, 35%"
                      value={tableData}
                      onChange={(e) => setTableData(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs font-mono text-gray-900 focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting || !tableData.trim()}
                    className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <TableIcon className="h-4 w-4" />
                    )}
                    Enregistrer et vectoriser la table
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
