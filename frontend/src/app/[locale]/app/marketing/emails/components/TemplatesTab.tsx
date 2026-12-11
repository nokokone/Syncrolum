'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  FileText,
  Plus,
  Star,
  Trash2,
  Edit2,
  Code2,
  Layout,
  Loader2,
  Search,
  X,
  Eye,
} from 'lucide-react';

export interface EmailTemplateItem {
  id: string;
  name: string;
  category: string;
  tags: string[];
  editorMode: 'DESIGN' | 'CODE';
  htmlContent: string;
  isSystem: boolean;
  isFavorite: boolean;
  updatedAt: string;
  folder?: { id: string; name: string } | null;
}

export function TemplatesTab() {
  const [templates, setTemplates] = useState<EmailTemplateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modales
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplateItem | null>(null);
  const [templateName, setTemplateName] = useState('');
  const [templateCategory, setTemplateCategory] = useState('Welcome');
  const [templateMode, setTemplateMode] = useState<'DESIGN' | 'CODE'>('DESIGN');
  const [templateHtml, setTemplateHtml] = useState('');
  const [saving, setSaving] = useState(false);

  // Aperçu
  const [previewTemplate, setPreviewTemplate] = useState<EmailTemplateItem | null>(null);

  // Menu Nouveau & Modal Import URL / Campagne
  const [isNewMenuOpen, setIsNewMenuOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importUrl, setImportUrl] = useState('');
  const [importName, setImportName] = useState('');
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const loadTemplates = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/syncrolum/emails/templates');
      if (res.ok) {
        const data = await res.json();
        setTemplates(data.templates || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTemplates();
  }, [loadTemplates]);

  const handleToggleFavorite = async (template: EmailTemplateItem) => {
    try {
      await fetch(`/api/syncrolum/emails/templates/${template.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFavorite: !template.isFavorite }),
      });
      setTemplates((prev) =>
        prev.map((t) => (t.id === template.id ? { ...t, isFavorite: !t.isFavorite } : t)),
      );
    } catch {
      /* ignore */
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce modèle ?')) return;
    try {
      await fetch(`/api/syncrolum/emails/templates/${id}`, { method: 'DELETE' });
      void loadTemplates();
    } catch {
      alert('Erreur lors de la suppression');
    }
  };

  const handleOpenEditor = (tpl?: EmailTemplateItem) => {
    if (tpl) {
      setEditingTemplate(tpl);
      setTemplateName(tpl.name);
      setTemplateCategory(tpl.category);
      setTemplateMode(tpl.editorMode);
      setTemplateHtml(tpl.htmlContent);
    } else {
      setEditingTemplate(null);
      setTemplateName('');
      setTemplateCategory('Welcome');
      setTemplateMode('DESIGN');
      setTemplateHtml(
        `<h2>Bienvenue chez Syncrolum !</h2><p>Bonjour {{contact.first_name}},</p><p>Votre succès est notre priorité.</p><p><a href="{{login_url}}" style="background:#2563EB;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;">Accéder à votre compte</a></p><hr><p><small><a href="{{unsubscribe_link}}">Se désabonner</a></small></p>`,
      );
    }
    setIsEditorOpen(true);
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!templateName.trim()) return;
    setSaving(true);
    try {
      if (editingTemplate) {
        await fetch(`/api/syncrolum/emails/templates/${editingTemplate.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: templateName,
            category: templateCategory,
            editorMode: templateMode,
            htmlContent: templateHtml,
          }),
        });
      } else {
        await fetch('/api/syncrolum/emails/templates', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: templateName,
            category: templateCategory,
            editorMode: templateMode,
            htmlContent: templateHtml,
            tags: [templateCategory],
          }),
        });
      }
      setIsEditorOpen(false);
      void loadTemplates();
    } finally {
      setSaving(false);
    }
  };

  const handleImportTemplateUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importUrl || !importName) return;
    setImporting(true);
    setImportError(null);
    try {
      const res = await fetch('/api/syncrolum/marketing/emails/templates/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'URL',
          name: importName,
          url: importUrl,
          category: 'Importé',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setImportError(data.message || 'Échec de l’importation du modèle');
        return;
      }
      setIsImportModalOpen(false);
      setImportUrl('');
      setImportName('');
      void loadTemplates();
    } catch {
      setImportError('Erreur de connexion');
    } finally {
      setImporting(false);
    }
  };

  const categories = [
    'ALL',
    'Welcome',
    'Webinar',
    'Sales',
    'Newsletter',
    'Promotion',
    'Storytelling',
  ];

  const filteredTemplates = (Array.isArray(templates) ? templates : []).filter((t) => {
    const matchesCat = selectedCategory === 'ALL' || t.category === selectedCategory;
    const matchesQuery =
      !searchQuery.trim() ||
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.tags.some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesQuery;
  });

  return (
    <div className="space-y-6">
      {/* Filtres par catégories & recherche */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {cat === 'ALL'
                ? 'Tous les modèles'
                : cat === 'Welcome'
                  ? 'Bienvenue'
                  : cat === 'Webinar'
                    ? 'Webinaires'
                    : cat === 'Sales'
                      ? 'Closing & Ventes'
                      : cat === 'Newsletter'
                        ? 'Newsletters'
                        : cat === 'Promotion'
                          ? 'Promotions'
                          : 'Témoignages'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher un modèle..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 rounded-xl text-xs border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 w-56 font-medium"
            />
          </div>

          <div className="relative">
            <button
              onClick={() => setIsNewMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Nouveau modèle</span>
            </button>
            {isNewMenuOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-30">
                <button
                  onClick={() => {
                    setIsNewMenuOpen(false);
                    handleOpenEditor();
                  }}
                  className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-teal-600" />
                  <span>Modèle vierge</span>
                </button>
                <button
                  onClick={() => {
                    setIsNewMenuOpen(false);
                    setSelectedCategory('ALL');
                  }}
                  className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                >
                  <Layout className="w-3.5 h-3.5 text-teal-600" />
                  <span>Galerie de modèles</span>
                </button>
                <button
                  onClick={() => {
                    setIsNewMenuOpen(false);
                    setIsImportModalOpen(true);
                  }}
                  className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                >
                  <Code2 className="w-3.5 h-3.5 text-teal-600" />
                  <span>Importer Mailchimp / ActiveCampaign</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Grille des Modèles */}
      {loading ? (
        <div className="bg-white p-16 rounded-2xl border border-slate-200 text-center text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin text-teal-600 mx-auto mb-2" />
          Chargement de la bibliothèque de modèles...
        </div>
      ) : filteredTemplates.length === 0 ? (
        <div className="bg-white p-16 rounded-2xl border border-slate-200 text-center">
          <FileText className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-800">Aucun modèle dans cette catégorie</h3>
          <p className="text-xs text-slate-500 mt-1">
            Créez votre premier modèle d’email personnalisé.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTemplates.map((tpl) => (
            <div
              key={tpl.id}
              className="bg-white rounded-2xl border border-slate-200 hover:border-teal-300 hover:shadow-md transition flex flex-col justify-between p-5 space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-teal-50 text-teal-700 border border-teal-100">
                    {tpl.category}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleToggleFavorite(tpl)}
                      className={`p-1 rounded-lg transition cursor-pointer ${
                        tpl.isFavorite ? 'text-amber-500' : 'text-slate-300 hover:text-slate-400'
                      }`}
                      title="Mettre en favori"
                    >
                      <Star className="w-4 h-4 fill-current" />
                    </button>
                    {!tpl.isSystem && (
                      <button
                        onClick={() => handleDeleteTemplate(tpl.id)}
                        className="p-1 rounded-lg text-slate-300 hover:text-rose-600 transition cursor-pointer"
                        title="Supprimer ce modèle"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <h4 className="text-sm font-bold text-slate-900 leading-snug">{tpl.name}</h4>
                {tpl.isSystem && (
                  <span className="inline-block mt-1 text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                    Modèle Système Recommandé
                  </span>
                )}
              </div>

              {/* Aperçu miniature HTML */}
              <div
                className="h-28 overflow-hidden rounded-xl border border-slate-100 bg-slate-50/50 p-3 text-[11px] text-slate-500 pointer-events-none select-none relative"
                dangerouslySetInnerHTML={{ __html: tpl.htmlContent }}
              />

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-1">
                  {tpl.editorMode === 'DESIGN' ? (
                    <Layout className="w-3 h-3" />
                  ) : (
                    <Code2 className="w-3 h-3" />
                  )}
                  {tpl.editorMode}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setPreviewTemplate(tpl)}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition cursor-pointer"
                    title="Aperçu complet"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleOpenEditor(tpl)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 text-xs font-bold transition cursor-pointer"
                  >
                    <Edit2 className="w-3 h-3" /> Modifier
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modale Éditeur de Modèle (Design vs HTML) */}
      {isEditorOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 shrink-0">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-teal-600" />
                {editingTemplate ? 'Modifier le modèle' : 'Créer un nouveau modèle d’email'}
              </h3>
              <button
                onClick={() => setIsEditorOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveTemplate}
              className="space-y-4 text-xs overflow-y-auto flex-1 pr-1"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Nom du modèle *</label>
                  <input
                    type="text"
                    required
                    value={templateName}
                    onChange={(e) => setTemplateName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Catégorie</label>
                  <select
                    value={templateCategory}
                    onChange={(e) => setTemplateCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium"
                  >
                    <option value="Welcome">Bienvenue</option>
                    <option value="Webinar">Webinaire</option>
                    <option value="Sales">Closing & Ventes</option>
                    <option value="Newsletter">Newsletter</option>
                    <option value="Promotion">Promotion</option>
                    <option value="Storytelling">Témoignage</option>
                  </select>
                </div>
              </div>

              {/* Choix Mode : Design (16 blocs) vs Code HTML */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">Type d&apos;éditeur</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setTemplateMode('DESIGN')}
                    className={`p-3 rounded-xl border text-left flex items-start gap-3 transition cursor-pointer ${
                      templateMode === 'DESIGN'
                        ? 'border-teal-600 bg-teal-50 text-teal-900'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Layout className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold block">Éditeur Visuel de Design</span>
                      <span className="text-[11px] text-slate-500">
                        16 blocs modulaires, layouts et envoi conditionnel
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTemplateMode('CODE')}
                    className={`p-3 rounded-xl border text-left flex items-start gap-3 transition cursor-pointer ${
                      templateMode === 'CODE'
                        ? 'border-teal-600 bg-teal-50 text-teal-900'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Code2 className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold block">Éditeur HTML & CSS</span>
                      <span className="text-[11px] text-slate-500">
                        Code sur-mesure pour intégrateurs et développeurs
                      </span>
                    </div>
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700 block">Contenu HTML du modèle *</label>
                  <span className="text-[10px] text-slate-400">
                    Supporte {'{{contact.first_name}}'}, {'{{unsubscribe_link}}'}
                  </span>
                </div>
                <textarea
                  rows={8}
                  required
                  value={templateHtml}
                  onChange={(e) => setTemplateHtml(e.target.value)}
                  className="w-full px-3 py-2 font-mono text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Enregistrer le modèle</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modale Aperçu */}
      {previewTemplate && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">{previewTemplate.name}</h3>
              <button
                onClick={() => setPreviewTemplate(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 rounded-xl border border-slate-100 bg-slate-50">
              <div dangerouslySetInnerHTML={{ __html: previewTemplate.htmlContent }} />
            </div>
          </div>
        </div>
      )}

      {/* Modale Importation Modèle Externe */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Importer un modèle d&apos;email
                </h3>
                <p className="text-xs text-slate-500">
                  Depuis une URL Mailchimp, ActiveCampaign ou page HTML
                </p>
              </div>
              <button
                onClick={() => {
                  setIsImportModalOpen(false);
                  setImportError(null);
                }}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {importError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {importError}
              </div>
            )}

            <form onSubmit={handleImportTemplateUrl} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Nom du modèle *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Newsletter Mailchimp Automne"
                  value={importName}
                  onChange={(e) => setImportName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  URL publique du modèle *
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://mailchi.mp/..."
                  value={importUrl}
                  onChange={(e) => setImportUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  L&apos;URL sera analysée et nettoyée de façon sécurisée (anti-SSRF).
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={importing}
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {importing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{importing ? 'Importation en cours...' : 'Importer'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
