'use client';

import { useState } from 'react';
import {
  FileCode,
  FileText,
  Save,
  Download,
  Copy,
  Check,
  Code2,
  RefreshCw,
  FolderOpen,
} from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';

type ProjectFile = {
  id?: string;
  path: string;
  content: string;
  fileType: string;
};

export function AIStudioCodeEditor({
  projectId,
  files,
  onFilesUpdated,
}: {
  projectId: string;
  files: ProjectFile[];
  onFilesUpdated: (updatedFiles: ProjectFile[]) => void;
}) {
  const { toast } = useToast();
  const [fileList, setFileList] = useState<ProjectFile[]>(files || []);
  const [activeFilePath, setActiveFilePath] = useState<string>(
    files?.[0]?.path || 'index.html'
  );
  const [copied, setCopied] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const activeFile = fileList.find((f) => f.path === activeFilePath) || fileList[0];

  function handleContentChange(newContent: string) {
    setFileList((prev) =>
      prev.map((f) => (f.path === activeFilePath ? { ...f, content: newContent } : f))
    );
  }

  function handleCopyCode() {
    if (!activeFile) return;
    navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    toast('Code copié dans le presse-papier !', 'success');
    setTimeout(() => setCopied(false), 2000);
  }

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

  async function handleSaveAndApply() {
    setIsSaving(true);
    try {
      onFilesUpdated(fileList);
      toast('Modifications du code appliquées au Canvas live !', 'success');
    } catch {
      toast('Erreur lors de la sauvegarde du code.', 'error');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="flex h-full flex-1 bg-slate-900 text-slate-100 overflow-hidden font-mono">
      {/* File Tree Left Sidebar */}
      <div className="w-56 border-r border-slate-800 bg-slate-950 p-3 space-y-3 shrink-0 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 px-2 py-1 text-slate-400 text-xs font-bold uppercase tracking-wider">
            <FolderOpen className="h-3.5 w-3.5 text-teal-500" />
            <span>Fichiers Projet</span>
          </div>

          <div className="mt-2 space-y-1">
            {fileList.map((file) => {
              const isActive = file.path === activeFilePath;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setActiveFilePath(file.path)}
                  className={`w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs transition ${
                    isActive
                      ? 'bg-teal-950/80 text-teal-300 font-bold border border-teal-800/80'
                      : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                  }`}
                >
                  <FileCode className="h-3.5 w-3.5 text-teal-400" />
                  <span className="truncate">{file.path}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Export / Download CTA */}
        <div className="border-t border-slate-800 pt-3">
          <button
            type="button"
            onClick={handleDownloadExport}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-slate-300 hover:bg-slate-800 hover:text-white transition"
          >
            <Download className="h-3 w-3" />
            <span>Exporter {activeFile?.path}</span>
          </button>
        </div>
      </div>

      {/* Editor Body */}
      <div className="flex flex-1 flex-col overflow-hidden bg-slate-900">
        {/* Editor Tab Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-4 py-2">
          <div className="flex items-center gap-2 text-xs text-slate-300 font-bold">
            <Code2 className="h-4 w-4 text-teal-400" />
            <span>{activeFile?.path}</span>
            <span className="text-[10px] text-slate-500">
              ({activeFile?.content.length || 0} caractères)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-1 text-xs text-slate-300 hover:bg-slate-700 transition"
              title="Copier le code"
            >
              {copied ? <Check className="h-3 w-3 text-teal-400" /> : <Copy className="h-3 w-3" />}
              <span>{copied ? 'Copié' : 'Copier'}</span>
            </button>

            <button
              type="button"
              disabled={isSaving}
              onClick={handleSaveAndApply}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1 text-xs font-bold text-white hover:bg-teal-700 transition shadow-xs disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Appliquer au Canvas</span>
            </button>
          </div>
        </div>

        {/* Textarea Code Body */}
        <div className="flex-1 overflow-auto p-4">
          <textarea
            value={activeFile?.content || ''}
            onChange={(e) => handleContentChange(e.target.value)}
            spellCheck={false}
            className="h-full w-full resize-none border-0 bg-transparent text-xs text-teal-300 placeholder:text-slate-600 focus:outline-none focus:ring-0 leading-relaxed font-mono"
          />
        </div>
      </div>
    </div>
  );
}
