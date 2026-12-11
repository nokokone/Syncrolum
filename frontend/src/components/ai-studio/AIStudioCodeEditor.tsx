'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  FileCode,
  FileText,
  Save,
  Download,
  Copy,
  Check,
  Code2,
  FolderOpen,
  Plus,
  Trash2,
  Search,
  AlertTriangle,
  AlertCircle,
  Sparkles,
  Columns,
  Terminal,
  ChevronDown,
  ChevronUp,
  X,
  Wand2,
  Loader2,
  FileJson,
} from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';
import { diagnoseCode, type CodeDiagnostic } from '@/lib/ai-studio/code-editor/code-diagnostics';
import {
  formatCode,
  computeCodeDiff,
  type CodeDiffLine,
} from '@/lib/ai-studio/code-editor/code-sync';
import {
  validateFilePath,
  isProtectedProjectFile,
} from '@/lib/ai-studio/code-editor/file-validator';
import { SandboxBundler } from '@/lib/ai-studio/creation-engine/sandbox-bundler';

export type ProjectFile = {
  id?: string;
  path: string;
  filePath?: string;
  content: string;
  fileType?: string;
  language?: string;
  sizeBytes?: number;
};

export function AIStudioCodeEditor({
  projectId,
  files = [],
  onFilesUpdated,
  designDna,
}: {
  projectId: string;
  files: ProjectFile[];
  onFilesUpdated: (updatedFiles: ProjectFile[]) => void;
  designDna?: any;
}) {
  const { toast } = useToast();

  // File list & opened tabs
  const [fileList, setFileList] = useState<ProjectFile[]>(files);
  const [openTabs, setOpenTabs] = useState<string[]>(() => {
    const defaultPath = files[0]?.path || 'index.html';
    return files.length > 0 ? [defaultPath] : ['index.html'];
  });
  const [activeFilePath, setActiveFilePath] = useState<string>(files[0]?.path || 'index.html');

  // Unsaved changes tracking: path -> boolean
  const [dirtyFiles, setDirtyFiles] = useState<Record<string, boolean>>({});

  // Search within project
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewFileInput, setShowNewFileInput] = useState(false);
  const [newFileName, setNewFileName] = useState('');

  // Split view (Code + Live Iframe Preview)
  const [isSplitView, setIsSplitView] = useState(false);

  // Bottom Console / Diagnostics Drawer
  const [isConsoleOpen, setIsConsoleOpen] = useState(true);
  const [consoleTab, setConsoleTab] = useState<'PROBLEMS' | 'OUTPUT'>('PROBLEMS');

  // AI Assist Modal / Drawer
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiAction, setAiAction] = useState<'FIX_ERRORS' | 'EXPLAIN' | 'REFACTOR'>('EXPLAIN');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<{
    explanation?: string;
    suggestedCode?: string;
    diff?: CodeDiffLine[];
    summary?: string;
  } | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [, setCopied] = useState(false);

  // Sync internal file list when external files prop changes
  useEffect(() => {
    if (files && files.length > 0) {
      setFileList(files);
      if (!openTabs.includes(activeFilePath)) {
        setActiveFilePath(files[0]?.path || 'index.html');
      }
    }
  }, [files]);

  const activeFile = fileList.find((f) => f.path === activeFilePath) || fileList[0];

  // Static Diagnostics across all files
  const allDiagnostics = useMemo(() => {
    const list: CodeDiagnostic[] = [];
    fileList.forEach((file) => {
      const diags = diagnoseCode(file, fileList);
      list.push(...diags);
    });
    return list;
  }, [fileList]);

  // Live sandbox bundle for split view
  const bundledHtml = useMemo(() => {
    if (!isSplitView) return '';
    return SandboxBundler.bundle({
      pages: [],
      files: fileList as any,
      activePath: '/',
      designDna,
    });
  }, [isSplitView, fileList, designDna]);

  // Editor content update handler
  const handleContentChange = (newContent: string) => {
    if (!activeFile) return;
    setFileList((prev) =>
      prev.map((f) => (f.path === activeFilePath ? { ...f, content: newContent } : f)),
    );
    setDirtyFiles((prev) => ({ ...prev, [activeFilePath]: true }));
  };

  // Keyboard shortcut Ctrl+S / Cmd+S handler
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        void handleSaveCurrentFile();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeFile, fileList]);

  // Save active file
  async function handleSaveCurrentFile() {
    if (!activeFile) return;
    setIsSaving(true);
    try {
      if (activeFile.id) {
        await api(`/api/syncrolum/ai-studio/projects/${projectId}/files/${activeFile.id}`, {
          method: 'PATCH',
          body: {
            content: activeFile.content,
            createSnapshot: true,
            commitMessage: `Modification manuelle de ${activeFile.path}`,
          },
        });
      }
      setDirtyFiles((prev) => ({ ...prev, [activeFilePath]: false }));
      onFilesUpdated(fileList);
      toast(`Fichier "${activeFile.path}" enregistré avec succès.`, 'success');
    } catch {
      toast('Erreur lors de la sauvegarde du fichier.', 'error');
    } finally {
      setIsSaving(false);
    }
  }

  // Open file in tabs
  function handleSelectFile(path: string) {
    if (!openTabs.includes(path)) {
      setOpenTabs((prev) => [...prev, path]);
    }
    setActiveFilePath(path);
  }

  // Close tab
  function handleCloseTab(path: string, e: React.MouseEvent) {
    e.stopPropagation();
    const remaining = openTabs.filter((t) => t !== path);
    setOpenTabs(remaining);
    if (activeFilePath === path && remaining.length > 0) {
      setActiveFilePath(remaining[remaining.length - 1] || 'index.html');
    }
  }

  // Create new file
  async function handleCreateNewFile() {
    if (!newFileName.trim()) {
      setShowNewFileInput(false);
      return;
    }

    const validation = validateFilePath(newFileName.trim());
    if (!validation.valid || !validation.normalizedPath) {
      toast(validation.error || 'Nom de fichier invalide.', 'error');
      return;
    }

    const normalized = validation.normalizedPath;
    if (fileList.some((f) => f.path === normalized)) {
      toast(`Le fichier "${normalized}" existe déjà.`, 'error');
      return;
    }

    try {
      const res = await api<{ success: boolean; file: ProjectFile }>(
        `/api/syncrolum/ai-studio/projects/${projectId}/files`,
        {
          method: 'POST',
          body: {
            filePath: normalized,
            content: normalized.endsWith('.html')
              ? '<!DOCTYPE html>\n<html lang="fr">\n<head>\n  <meta charset="UTF-8">\n  <title>Titre</title>\n</head>\n<body>\n  <main></main>\n</body>\n</html>'
              : normalized.endsWith('.json')
                ? '{\n  \n}'
                : '',
          },
        },
      );

      const createdFile = res.file || {
        path: normalized,
        content: '',
        fileType: validation.fileType,
      };

      const updated = [...fileList, createdFile];
      setFileList(updated);
      onFilesUpdated(updated);
      setOpenTabs((prev) => [...prev, normalized]);
      setActiveFilePath(normalized);
      setShowNewFileInput(false);
      setNewFileName('');
      toast(`Fichier "${normalized}" créé avec succès !`, 'success');
    } catch {
      toast('Erreur lors de la création du fichier.', 'error');
    }
  }

  // Delete file
  async function handleDeleteFile(file: ProjectFile, e: React.MouseEvent) {
    e.stopPropagation();
    if (isProtectedProjectFile(file.path)) {
      toast('Le fichier système "index.html" ne peut pas être supprimé.', 'error');
      return;
    }

    if (!confirm(`Voulez-vous vraiment supprimer définitivement "${file.path}" ?`)) {
      return;
    }

    try {
      if (file.id) {
        await api(`/api/syncrolum/ai-studio/projects/${projectId}/files/${file.id}`, {
          method: 'DELETE',
        });
      }

      const updated = fileList.filter((f) => f.path !== file.path);
      setFileList(updated);
      onFilesUpdated(updated);

      const updatedTabs = openTabs.filter((t) => t !== file.path);
      setOpenTabs(updatedTabs);
      if (activeFilePath === file.path && updatedTabs[0]) {
        setActiveFilePath(updatedTabs[0]);
      }

      toast(`Fichier "${file.path}" supprimé.`, 'info');
    } catch {
      toast('Erreur lors de la suppression du fichier.', 'error');
    }
  }

  // Format code
  function handleFormatCode() {
    if (!activeFile) return;
    const lang = activeFile.language || activeFile.path.split('.').pop() || 'html';
    const formatted = formatCode(activeFile.content, lang);
    handleContentChange(formatted);
    toast('Code source formaté avec succès.', 'success');
  }

  // Copy code
  function handleCopyCode() {
    if (!activeFile) return;
    navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    toast('Code copié dans le presse-papier !', 'success');
    setTimeout(() => setCopied(false), 2000);
  }

  // Download file
  function handleDownloadExport() {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.path;
    a.click();
    URL.revokeObjectURL(url);
    toast(`Fichier ${activeFile.path} téléchargé.`, 'success');
  }

  // Trigger AI Assist (Fix, Explain, Refactor)
  async function triggerAiAssist(action: 'FIX_ERRORS' | 'EXPLAIN' | 'REFACTOR') {
    if (!activeFile) return;
    setAiAction(action);
    setAiModalOpen(true);
    setAiLoading(true);
    setAiResult(null);

    try {
      const res = await api<{
        success: boolean;
        action: string;
        explanation?: string;
        suggestedCode?: string;
        diff?: CodeDiffLine[];
        summary?: string;
      }>(`/api/syncrolum/ai-studio/projects/${projectId}/files/ai-assist`, {
        method: 'POST',
        body: {
          fileId: activeFile.id || activeFile.path,
          action,
        },
      });

      setAiResult(res);
    } catch {
      toast('Erreur lors de l’assistance IA.', 'error');
      setAiModalOpen(false);
    } finally {
      setAiLoading(false);
    }
  }

  // Apply AI Suggestion
  function handleApplyAiSuggestedCode() {
    if (!aiResult?.suggestedCode || !activeFile) return;
    handleContentChange(aiResult.suggestedCode);
    setAiModalOpen(false);
    toast('Code suggéré par l’IA appliqué au fichier !', 'success');
  }

  // Search Results
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    const results: Array<{ path: string; line: number; snippet: string }> = [];

    fileList.forEach((file) => {
      const lines = file.content.split('\n');
      lines.forEach((l, idx) => {
        if (l.toLowerCase().includes(q)) {
          results.push({
            path: file.path,
            line: idx + 1,
            snippet: l.trim(),
          });
        }
      });
    });

    return results.slice(0, 50);
  }, [searchQuery, fileList]);

  // Language icon helper
  const getFileIcon = (filePath: string) => {
    if (filePath.endsWith('.html') || filePath.endsWith('.htm'))
      return <FileCode className="h-3.5 w-3.5 text-orange-500" />;
    if (filePath.endsWith('.css')) return <FileCode className="h-3.5 w-3.5 text-teal-500" />;
    if (filePath.endsWith('.js') || filePath.endsWith('.ts'))
      return <Code2 className="h-3.5 w-3.5 text-amber-500" />;
    if (filePath.endsWith('.json')) return <FileJson className="h-3.5 w-3.5 text-emerald-500" />;
    return <FileText className="h-3.5 w-3.5 text-slate-400" />;
  };

  const isDirty = dirtyFiles[activeFilePath];

  return (
    <div className="flex h-full flex-1 flex-col bg-slate-900 text-slate-100 overflow-hidden font-mono text-xs">
      {/* ───────── Main Editor Layout (Sidebar + Editor + Preview) ───────── */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left: File Tree & Project Search */}
        <div className="w-64 border-r border-slate-800 bg-slate-950 flex flex-col shrink-0 overflow-hidden">
          {/* File Explorer Header */}
          <div className="flex items-center justify-between border-b border-slate-800 p-2.5">
            <div className="flex items-center gap-1.5 text-slate-300 font-bold uppercase tracking-wider text-[11px]">
              <FolderOpen className="h-3.5 w-3.5 text-teal-400" />
              <span>Explorateur</span>
            </div>
            <button
              type="button"
              onClick={() => setShowNewFileInput(true)}
              className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-800 bg-slate-900 text-slate-300 hover:bg-teal-600 hover:text-white transition"
              title="Créer un nouveau fichier"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Search Box */}
          <div className="p-2 border-b border-slate-800">
            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 px-2 py-1">
              <Search className="h-3 w-3 text-slate-500 mr-1.5 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher dans le code..."
                className="w-full bg-transparent text-[11px] text-slate-200 placeholder-slate-600 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-slate-500 hover:text-slate-300"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          {/* New file input row */}
          {showNewFileInput && (
            <div className="p-2 border-b border-teal-900 bg-teal-950/40">
              <input
                type="text"
                autoFocus
                value={newFileName}
                onChange={(e) => setNewFileName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreateNewFile();
                  if (e.key === 'Escape') setShowNewFileInput(false);
                }}
                onBlur={handleCreateNewFile}
                placeholder="ex: styles/theme.css"
                className="w-full rounded-md border border-teal-600 bg-slate-900 px-2 py-1 text-[11px] text-teal-200 focus:outline-none"
              />
            </div>
          )}

          {/* File Tree or Search Results List */}
          <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5 scrollbar-thin">
            {searchQuery ? (
              // Search results view
              <div className="space-y-1">
                <div className="text-[10px] uppercase font-bold text-slate-500 px-2 py-1">
                  Résultats ({searchResults.length})
                </div>
                {searchResults.map((res, i) => (
                  <button
                    key={`${res.path}-${res.line}-${i}`}
                    type="button"
                    onClick={() => handleSelectFile(res.path)}
                    className="w-full text-left rounded-md p-1.5 hover:bg-slate-900 transition block text-[11px]"
                  >
                    <div className="flex items-center gap-1.5 text-teal-400 font-bold truncate">
                      {getFileIcon(res.path)}
                      <span>{res.path}</span>
                      <span className="text-slate-500 text-[10px]">L{res.line}</span>
                    </div>
                    <div className="text-slate-400 truncate pl-5 text-[10px] mt-0.5">
                      {res.snippet}
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              // Normal File Tree
              fileList.map((file) => {
                const isActive = file.path === activeFilePath;
                const fileDiags = allDiagnostics.filter((d) => d.file === file.path);
                const hasErrors = fileDiags.some((d) => d.severity === 'error');

                return (
                  <div
                    key={file.path}
                    onClick={() => handleSelectFile(file.path)}
                    className={`group flex items-center justify-between rounded-lg px-2 py-1.5 cursor-pointer transition ${
                      isActive
                        ? 'bg-teal-950/80 text-teal-300 font-bold border border-teal-800/80'
                        : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      {getFileIcon(file.path)}
                      <span className="truncate">{file.path}</span>
                      {dirtyFiles[file.path] && (
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-400 shrink-0" />
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      {hasErrors && (
                        <span title="Erreurs détectées">
                          <AlertCircle className="h-3.5 w-3.5 text-danger shrink-0" />
                        </span>
                      )}
                      {!isProtectedProjectFile(file.path) && (
                        <button
                          type="button"
                          onClick={(e) => handleDeleteFile(file, e)}
                          className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-slate-500 hover:text-rose-400 transition"
                          title="Supprimer ce fichier"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Left Footer Export */}
          <div className="border-t border-slate-800 p-2.5">
            <button
              type="button"
              onClick={handleDownloadExport}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 py-1.5 text-[11px] font-bold text-slate-300 hover:bg-slate-800 hover:text-white transition"
            >
              <Download className="h-3 w-3" />
              <span>Télécharger {activeFile?.path}</span>
            </button>
          </div>
        </div>

        {/* Center: Tabs + Code Editor */}
        <div className="flex flex-1 flex-col overflow-hidden bg-slate-900">
          {/* File Tabs Bar & Action Toolbar */}
          <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-2 shrink-0 overflow-x-auto">
            {/* Opened Tabs */}
            <div className="flex items-center gap-1 overflow-x-auto py-1 scrollbar-none">
              {openTabs.map((tabPath) => {
                const isActive = tabPath === activeFilePath;
                const isTabDirty = dirtyFiles[tabPath];

                return (
                  <button
                    key={tabPath}
                    type="button"
                    onClick={() => setActiveFilePath(tabPath)}
                    className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs transition shrink-0 ${
                      isActive
                        ? 'bg-slate-900 text-teal-300 font-bold border border-slate-700/80'
                        : 'text-slate-400 hover:bg-slate-900 hover:text-slate-300'
                    }`}
                  >
                    {getFileIcon(tabPath)}
                    <span>{tabPath}</span>
                    {isTabDirty && <span className="text-amber-400 font-bold">•</span>}
                    {openTabs.length > 1 && (
                      <span
                        onClick={(e) => handleCloseTab(tabPath, e)}
                        className="p-0.5 rounded hover:bg-slate-800 hover:text-white text-slate-500 ml-1"
                      >
                        <X className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Quick Actions (AI, Split View, Format, Save) */}
            <div className="flex items-center gap-1 py-1 shrink-0">
              {/* AI Assistance Buttons */}
              <div className="flex items-center rounded-md border border-slate-800 bg-slate-900 p-0.5">
                <button
                  type="button"
                  onClick={() => triggerAiAssist('EXPLAIN')}
                  className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold text-slate-300 hover:bg-slate-800 hover:text-teal-300 transition"
                  title="Expliquer ce fichier avec l'IA"
                >
                  <Sparkles className="h-3 w-3 text-teal-400" />
                  <span className="hidden sm:inline">Expliquer</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerAiAssist('REFACTOR')}
                  className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold text-slate-300 hover:bg-slate-800 hover:text-teal-300 transition"
                  title="Refactoriser et optimiser ce fichier"
                >
                  <Wand2 className="h-3 w-3 text-teal-400" />
                  <span className="hidden sm:inline">Refactoriser</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerAiAssist('FIX_ERRORS')}
                  className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold text-slate-300 hover:bg-slate-800 hover:text-teal-300 transition"
                  title="Corriger les erreurs avec l'IA"
                >
                  <AlertTriangle className="h-3 w-3 text-amber-400" />
                  <span className="hidden sm:inline">Corriger</span>
                </button>
              </div>

              {/* Format button */}
              <button
                type="button"
                onClick={handleFormatCode}
                className="flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800 hover:text-white transition"
                title="Formater le code"
              >
                <span>Formater</span>
              </button>

              {/* Split View Toggle */}
              <button
                type="button"
                onClick={() => setIsSplitView(!isSplitView)}
                className={`flex items-center gap-1 rounded-md border border-slate-800 px-2 py-1 text-[11px] transition ${
                  isSplitView
                    ? 'bg-teal-600 text-white font-bold'
                    : 'bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
                title="Afficher l'aperçu scindé"
              >
                <Columns className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Aperçu Scindé</span>
              </button>

              {/* Save Button */}
              <button
                type="button"
                disabled={isSaving}
                onClick={handleSaveCurrentFile}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-bold transition shadow-xs ${
                  isDirty
                    ? 'bg-teal-600 text-white hover:bg-teal-700'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'
                }`}
              >
                {isSaving ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Save className="h-3 w-3" />
                )}
                <span>{isDirty ? 'Enregistrer (Ctrl+S)' : 'Sauvegardé'}</span>
              </button>
            </div>
          </div>

          {/* Central Code Area with Line Numbers & Tab support */}
          <div className="flex flex-1 overflow-hidden relative">
            {activeFile ? (
              <div className="flex flex-1 h-full overflow-hidden">
                {/* Line Numbers Column */}
                <div className="w-12 bg-slate-950/70 border-r border-slate-800/80 p-3 select-none text-right font-mono text-[11px] text-slate-600 overflow-hidden shrink-0">
                  {activeFile.content.split('\n').map((_, idx) => (
                    <div key={idx} className="leading-5">
                      {idx + 1}
                    </div>
                  ))}
                </div>

                {/* Textarea code editor */}
                <textarea
                  value={activeFile.content}
                  onChange={(e) => handleContentChange(e.target.value)}
                  onKeyDown={(e) => {
                    // Support touche Tab pour indentation 2 espaces
                    if (e.key === 'Tab') {
                      e.preventDefault();
                      const target = e.currentTarget;
                      const start = target.selectionStart;
                      const end = target.selectionEnd;
                      const val = target.value;
                      target.value = val.substring(0, start) + '  ' + val.substring(end);
                      target.selectionStart = target.selectionEnd = start + 2;
                      handleContentChange(target.value);
                    }
                  }}
                  spellCheck={false}
                  className="flex-1 h-full bg-slate-900 p-3 font-mono text-[11px] leading-5 text-slate-100 resize-none focus:outline-none overflow-auto scrollbar-thin selection:bg-teal-700/60"
                />
              </div>
            ) : (
              <div className="flex h-full items-center justify-center text-slate-500">
                Aucun fichier sélectionné.
              </div>
            )}

            {/* Split View: Live Sandbox Iframe on Right (50%) */}
            {isSplitView && (
              <div className="w-1/2 h-full border-l-2 border-slate-700 bg-white flex flex-col">
                <div className="flex items-center justify-between bg-slate-100 border-b border-slate-300 px-3 py-1.5 text-[11px] text-slate-700 font-semibold">
                  <span>Aperçu Sandbox Live</span>
                  <span className="text-[10px] text-teal-700 font-bold">
                    Synchronisé en temps réel
                  </span>
                </div>
                <iframe
                  title="Split Preview Sandbox"
                  srcDoc={bundledHtml}
                  sandbox="allow-scripts allow-forms"
                  className="flex-1 w-full border-none bg-white"
                />
              </div>
            )}
          </div>

          {/* ───────── Bottom Console & Diagnostics Drawer ───────── */}
          <div
            className={`border-t border-slate-800 bg-slate-950 transition-all flex flex-col shrink-0 ${
              isConsoleOpen ? 'h-44' : 'h-8'
            }`}
          >
            {/* Console Drawer Header */}
            <div className="flex h-8 items-center justify-between px-3 border-b border-slate-800 bg-slate-950 select-none">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsConsoleOpen(!isConsoleOpen)}
                  className="flex items-center gap-1.5 text-slate-300 hover:text-white font-bold"
                >
                  <Terminal className="h-3 w-3 text-teal-400" />
                  <span>Terminal & Diagnostics</span>
                  {isConsoleOpen ? (
                    <ChevronDown className="h-3 w-3 text-slate-500" />
                  ) : (
                    <ChevronUp className="h-3 w-3 text-slate-500" />
                  )}
                </button>

                {isConsoleOpen && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setConsoleTab('PROBLEMS')}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold transition ${
                        consoleTab === 'PROBLEMS'
                          ? 'bg-slate-800 text-teal-300'
                          : 'text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      Problèmes ({allDiagnostics.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setConsoleTab('OUTPUT')}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold transition ${
                        consoleTab === 'OUTPUT'
                          ? 'bg-slate-800 text-teal-300'
                          : 'text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      Console Aperçu
                    </button>
                  </div>
                )}
              </div>

              {/* Status pills */}
              <div className="flex items-center gap-2 text-[10px]">
                {allDiagnostics.some((d) => d.severity === 'error') ? (
                  <span className="flex items-center gap-1 text-danger font-bold">
                    <AlertCircle className="h-3 w-3" />
                    {allDiagnostics.filter((d) => d.severity === 'error').length} erreur(s)
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-emerald-400 font-bold">
                    <Check className="h-3 w-3" />0 erreur
                  </span>
                )}
              </div>
            </div>

            {/* Console Drawer Body */}
            {isConsoleOpen && (
              <div className="flex-1 overflow-y-auto p-2 scrollbar-thin">
                {consoleTab === 'PROBLEMS' ? (
                  allDiagnostics.length === 0 ? (
                    <div className="text-slate-500 p-2 text-[11px]">
                      Aucun problème détecté dans les fichiers du projet. Code propre et valide.
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {allDiagnostics.map((diag, idx) => (
                        <div
                          key={idx}
                          onClick={() => handleSelectFile(diag.file)}
                          className="flex items-center justify-between rounded p-1.5 hover:bg-slate-900 cursor-pointer text-[11px] transition"
                        >
                          <div className="flex items-center gap-2 truncate">
                            {diag.severity === 'error' ? (
                              <AlertCircle className="h-3.5 w-3.5 text-danger shrink-0" />
                            ) : (
                              <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                            )}
                            <span className="text-teal-400 font-bold truncate">
                              {diag.file}
                              {diag.line ? `:${diag.line}` : ''}
                            </span>
                            <span className="text-slate-300 truncate">{diag.message}</span>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectFile(diag.file);
                              triggerAiAssist('FIX_ERRORS');
                            }}
                            className="inline-flex items-center gap-1 rounded bg-teal-600/20 px-2 py-0.5 text-[10px] font-bold text-teal-300 hover:bg-teal-600 hover:text-white transition shrink-0 ml-2"
                          >
                            <Sparkles className="h-3 w-3" />
                            <span>Corriger avec l&apos;IA</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )
                ) : (
                  <div className="text-slate-400 p-2 text-[11px] space-y-1">
                    <div className="text-slate-500 font-mono">
                      [INFO] Sandbox prête. Écoute des flux de sortie de l&apos;iframe...
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ───────── AI Assistance Modal / Diff Drawer ───────── */}
      {aiModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-slate-950 border border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 p-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-teal-400" />
                <h3 className="text-sm font-bold text-white">
                  Assistance IA —{' '}
                  {aiAction === 'EXPLAIN'
                    ? 'Explication du code'
                    : aiAction === 'FIX_ERRORS'
                      ? 'Correction des anomalies'
                      : 'Refactorisation & Optimisation'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAiModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-900 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
              {aiLoading ? (
                <div className="py-12 text-center space-y-3">
                  <Loader2 className="mx-auto h-7 w-7 animate-spin text-teal-400" />
                  <p className="text-xs text-slate-400">
                    L&apos;IA de Syncrolum analyse le fichier {activeFile?.path}...
                  </p>
                </div>
              ) : aiResult ? (
                <div className="space-y-4">
                  {/* Summary badge */}
                  {aiResult.summary && (
                    <div className="rounded-xl border border-teal-800 bg-teal-950/60 p-3 text-xs text-teal-200">
                      {aiResult.summary}
                    </div>
                  )}

                  {/* Explanation text */}
                  {aiResult.explanation && (
                    <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                      {aiResult.explanation}
                    </div>
                  )}

                  {/* Unified Diff View if code was changed */}
                  {aiResult.diff && aiResult.diff.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-400 uppercase">
                        Aperçu des modifications (Diff) :
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-slate-900 p-2 overflow-x-auto max-h-60 font-mono text-[11px] scrollbar-thin">
                        {aiResult.diff.map((line, idx) => (
                          <div
                            key={idx}
                            className={`px-1 py-0.5 leading-tight ${
                              line.type === 'added'
                                ? 'bg-emerald-950/70 text-emerald-300'
                                : line.type === 'removed'
                                  ? 'bg-rose-950/70 text-rose-300'
                                  : 'text-slate-400'
                            }`}
                          >
                            <span className="select-none inline-block w-4 mr-2 text-slate-600">
                              {line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' '}
                            </span>
                            {line.content}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : null}
            </div>

            {/* Footer */}
            <div className="border-t border-slate-800 bg-slate-900/60 p-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setAiModalOpen(false)}
                className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-bold text-slate-300 hover:bg-slate-700 transition"
              >
                Fermer
              </button>

              {aiResult?.suggestedCode && aiAction !== 'EXPLAIN' && (
                <button
                  type="button"
                  onClick={handleApplyAiSuggestedCode}
                  className="rounded-xl bg-teal-600 px-5 py-2 text-xs font-bold text-white hover:bg-teal-700 transition shadow-xs flex items-center gap-1.5"
                >
                  <Check className="h-4 w-4" />
                  <span>Appliquer les modifications</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
