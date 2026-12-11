'use client';

import React, { useState, useEffect } from 'react';
import {
  FormInput,
  Plus,
  Search,
  FolderPlus,
  Trash2,
  RotateCcw,
  GripVertical,
  Copy,
  Check,
  Folder,
  ArrowRight,
  ArrowLeft,
  Eye,
  Save,
  Loader2,
  FileText,
  AlignLeft,
  List,
  Hash,
  Phone,
  Coins,
  ChevronDown,
  CheckSquare,
  CircleDot,
  Calendar,
  UploadCloud,
  FileSignature,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

interface CustomField {
  id: string;
  name: string;
  fieldKey: string;
  slug?: string;
  objectType: 'CONTACT' | 'OPPORTUNITY' | 'COMPANY';
  dataType: string;
  placeholder?: string;
  prefillValue?: string;
  requiredField: boolean;
  sortOrder: number;
  folderId?: string | null;
  folder?: { id: string; name: string } | null;
  deletedAt?: string | null;
  createdAt: string;
}

interface CustomFieldFolder {
  id: string;
  name: string;
  objectType: string;
  _count?: { fields: number };
}

const FIELD_TYPES = [
  // Saisie texte
  {
    family: 'Saisie texte',
    types: [
      { id: 'SINGLE_LINE', label: 'Ligne simple', icon: FileText, preview: 'input' },
      { id: 'MULTI_LINE', label: 'Zone multi-lignes', icon: AlignLeft, preview: 'textarea' },
      { id: 'TEXT_BOX_LIST', label: 'Liste de valeurs texte', icon: List, preview: 'list' },
    ],
  },
  // Valeurs
  {
    family: 'Valeurs chiffrées & Coordonnées',
    types: [
      { id: 'NUMBER', label: 'Nombre numérique', icon: Hash, preview: 'number' },
      { id: 'PHONE', label: 'Numéro de téléphone', icon: Phone, preview: 'phone' },
      { id: 'MONETARY', label: 'Monétaire (Devise)', icon: Coins, preview: 'money' },
    ],
  },
  // Options de choix
  {
    family: 'Options & Sélections',
    types: [
      {
        id: 'DROPDOWN_SINGLE',
        label: 'Liste déroulante simple',
        icon: ChevronDown,
        preview: 'select',
      },
      { id: 'DROPDOWN_MULTIPLE', label: 'Sélection multiple', icon: List, preview: 'multi-select' },
      { id: 'RADIO', label: 'Boutons radio (Choix unique)', icon: CircleDot, preview: 'radio' },
      { id: 'CHECKBOX', label: 'Case à cocher (Oui/Non)', icon: CheckSquare, preview: 'checkbox' },
      { id: 'DATE_PICKER', label: 'Sélecteur de date', icon: Calendar, preview: 'date' },
    ],
  },
  // Autres
  {
    family: 'Fichiers & Documents',
    types: [
      {
        id: 'FILE_UPLOAD',
        label: 'Fichier à téléverser (PDF, image)',
        icon: UploadCloud,
        preview: 'file',
      },
      { id: 'SIGNATURE', label: 'Signature manuscrite', icon: FileSignature, preview: 'signature' },
    ],
  },
];

export function CustomFieldsClient() {
  const { toast } = useToast();
  const [tab, setTab] = useState<'all' | 'folders' | 'deleted'>('all');
  const [objectFilter, setObjectFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const [fields, setFields] = useState<CustomField[]>([]);
  const [folders, setFolders] = useState<CustomFieldFolder[]>([]);
  const [loading, setLoading] = useState(true);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // New Field Modal (2 Steps)
  const [showModal, setShowModal] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedType, setSelectedType] = useState('SINGLE_LINE');
  const [fieldForm, setFieldForm] = useState({
    name: '',
    fieldKey: '',
    objectType: 'CONTACT',
    folderId: '',
    placeholder: '',
    prefillValue: '',
    requiredField: false,
  });
  const [savingField, setSavingField] = useState(false);

  // New Folder Modal
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [folderObjectType, setFolderObjectType] = useState('CONTACT');
  const [savingFolder, setSavingFolder] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [fRes, foldRes] = await Promise.all([
        api<{ fields: CustomField[] }>(
          `/api/syncrolum/settings/custom-fields?view=${tab}&objectType=${objectFilter}&search=${encodeURIComponent(search)}`,
        ),
        api<{ folders: CustomFieldFolder[] }>(
          `/api/syncrolum/settings/custom-fields/folders?objectType=${objectFilter}`,
        ),
      ]);
      setFields(fRes?.fields || []);
      setFolders(foldRes?.folders || []);
    } catch {
      toast('Impossible de charger les champs personnalisés', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    setCurrentPage(1);
  }, [tab, objectFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void loadData();
  };

  const openNewFieldWizard = () => {
    setStep(1);
    setSelectedType('SINGLE_LINE');
    setFieldForm({
      name: '',
      fieldKey: '',
      objectType: objectFilter === 'ALL' ? 'CONTACT' : objectFilter,
      folderId: '',
      placeholder: '',
      prefillValue: '',
      requiredField: false,
    });
    setShowModal(true);
  };

  const handleNameChange = (val: string) => {
    const slug = val
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9_]/g, '_')
      .replace(/^_+|_+$/g, '');
    setFieldForm({
      ...fieldForm,
      name: val,
      fieldKey: slug,
    });
  };

  const handleCreateField = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fieldForm.name.trim() || !fieldForm.fieldKey.trim()) {
      toast('Le nom et la clé unique sont requis', 'error');
      return;
    }
    setSavingField(true);
    try {
      await api('/api/syncrolum/settings/custom-fields', {
        method: 'POST',
        body: {
          name: fieldForm.name,
          fieldKey: fieldForm.fieldKey,
          objectType: fieldForm.objectType,
          folderId: fieldForm.folderId || null,
          dataType: selectedType,
          placeholder: fieldForm.placeholder || null,
          prefillValue: fieldForm.prefillValue || null,
          requiredField: fieldForm.requiredField,
        },
      });
      toast('Champ personnalisé créé avec succès !', 'success');
      setShowModal(false);
      void loadData();
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la création du champ', 'error');
    } finally {
      setSavingField(false);
    }
  };

  const handleDeleteField = async (id: string, permanent: boolean = false) => {
    const msg = permanent
      ? 'Voulez-vous supprimer définitivement ce champ ?'
      : 'Voulez-vous placer ce champ dans la corbeille ?';
    if (!confirm(msg)) return;
    try {
      await api(`/api/syncrolum/settings/custom-fields?id=${id}&permanent=${permanent}`, {
        method: 'DELETE',
      });
      toast(
        permanent ? 'Champ supprimé définitivement' : 'Champ placé dans la corbeille',
        'success',
      );
      void loadData();
    } catch (err: any) {
      toast(err?.message || 'Impossible de supprimer', 'error');
    }
  };

  const handleRestoreField = async (id: string) => {
    try {
      await api('/api/syncrolum/settings/custom-fields', {
        method: 'PATCH',
        body: { id, action: 'restore' },
      });
      toast('Champ restauré avec succès !', 'success');
      void loadData();
    } catch (err: any) {
      toast(err?.message || 'Impossible de restaurer', 'error');
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!folderName.trim()) return;
    setSavingFolder(true);
    try {
      await api('/api/syncrolum/settings/custom-fields/folders', {
        method: 'POST',
        body: { name: folderName, objectType: folderObjectType },
      });
      toast('Dossier créé avec succès !', 'success');
      setShowFolderModal(false);
      setFolderName('');
      void loadData();
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la création du dossier', 'error');
    } finally {
      setSavingFolder(false);
    }
  };

  const handleDeleteFolder = async (id: string) => {
    if (!confirm('Supprimer ce dossier ? Les champs qu’il contient resteront conservés.')) return;
    try {
      await api(`/api/syncrolum/settings/custom-fields/folders?id=${id}`, {
        method: 'DELETE',
      });
      toast('Dossier supprimé', 'success');
      void loadData();
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la suppression', 'error');
    }
  };

  // Pagination slice
  const totalPages = Math.ceil(fields.length / pageSize) || 1;
  const pagedFields = fields.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FormInput className="w-5 h-5 text-teal-700" />
            <span>Champs Personnalisés</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Étendez vos fiches CRM en créant des propriétés sur-mesure (Contacts, Opportunités et
            Entreprises).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFolderModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg shadow-sm transition"
          >
            <FolderPlus className="w-4 h-4 text-slate-500" />
            <span>Ajouter un dossier</span>
          </button>
          <button
            type="button"
            onClick={openNewFieldWizard}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span>+ Ajouter un champ</span>
          </button>
        </div>
      </div>

      {/* Tabs: Tous les champs | Dossiers | Champs supprimés */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          onClick={() => setTab('all')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition ${
            tab === 'all'
              ? 'border-teal-600 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Tous les champs ({tab === 'all' ? fields.length : '...'})
        </button>
        <button
          onClick={() => setTab('folders')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition ${
            tab === 'folders'
              ? 'border-teal-600 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Dossiers ({folders.length})
        </button>
        <button
          onClick={() => setTab('deleted')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition ${
            tab === 'deleted'
              ? 'border-teal-600 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Champs supprimés (Corbeille)
        </button>
      </div>

      {/* Toolbar: Search & Filter */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 bg-white border border-slate-200 rounded-xl">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Rechercher par nom de champ ou clé unique..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
          />
        </form>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-[11px] font-medium text-slate-400">Grouper par :</span>
          <select
            value={objectFilter}
            onChange={(e) => setObjectFilter(e.target.value)}
            className="text-xs px-3 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
          >
            <option value="ALL">Tout (Tous les objets)</option>
            <option value="CONTACT">Contact</option>
            <option value="OPPORTUNITY">Opportunité</option>
            <option value="COMPANY">Entreprise</option>
          </select>
        </div>
      </div>

      {/* Main Content View */}
      {tab === 'folders' ? (
        /* Folders Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {folders.length === 0 ? (
            <div className="col-span-full py-16 text-center text-xs text-slate-500 bg-white border border-slate-200 rounded-xl">
              Aucun dossier créé. Créez des dossiers pour organiser vos champs par catégorie métier.
            </div>
          ) : (
            folders.map((f) => (
              <div
                key={f.id}
                className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm flex items-center justify-between hover:border-teal-200 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
                    <Folder className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">{f.name}</h3>
                    <p className="text-[10px] text-slate-400">
                      Objet : {f.objectType} • {f._count?.fields ?? 0} champs
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteFolder(f.id)}
                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      ) : (
        /* Table of Fields (All or Deleted) */
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          {loading ? (
            <div className="py-20 flex items-center justify-center text-teal-700">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
          ) : fields.length === 0 ? (
            <div className="py-16 text-center text-slate-500 text-xs">
              {tab === 'deleted'
                ? 'La corbeille est vide.'
                : 'Aucun champ personnalisé trouvé. Cliquez sur « + Ajouter un champ ».'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-medium">
                    <th className="py-3 px-3 w-8"></th>
                    <th className="py-3 px-4">Nom du champ</th>
                    <th className="py-3 px-4">Objet</th>
                    <th className="py-3 px-4">Dossier</th>
                    <th className="py-3 px-4">Clé unique (Merge Tag)</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Créé le</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pagedFields.map((f) => {
                    const tagKey = `{{ ${f.objectType.toLowerCase()}.${f.fieldKey || f.slug} }}`;
                    return (
                      <tr key={f.id} className="hover:bg-slate-50/60 transition">
                        <td className="py-3 px-3 text-slate-300 hover:text-slate-600 cursor-grab">
                          <GripVertical className="w-3.5 h-3.5" />
                        </td>

                        <td className="py-3 px-4">
                          <span className="font-semibold text-slate-900 block">
                            {f.name || f.slug}
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                            {f.objectType}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-slate-600">
                          {f.folder?.name ? (
                            <span className="inline-flex items-center gap-1 text-[11px] text-teal-800 bg-teal-50 px-2 py-0.5 rounded">
                              <Folder className="w-3 h-3" />
                              <span>{f.folder.name}</span>
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">Aucun</span>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-slate-100 rounded text-[11px] font-mono text-slate-700">
                            <span>{tagKey}</span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(tagKey);
                                toast('Clé copiée !', 'success');
                              }}
                              className="hover:text-teal-700"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <span className="text-[11px] text-slate-600 font-medium">
                            {f.dataType}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-slate-400 text-[11px]">
                          {new Date(f.createdAt).toLocaleDateString('fr-FR')}
                        </td>

                        <td className="py-3 px-4 text-right">
                          {tab === 'deleted' ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleRestoreField(f.id)}
                                className="p-1.5 text-teal-700 hover:bg-teal-50 rounded-lg transition"
                                title="Restaurer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteField(f.id, true)}
                                className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition"
                                title="Supprimer définitivement"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleDeleteField(f.id, false)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                              title="Déplacer vers la corbeille"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Footer */}
          {fields.length > pageSize && (
            <div className="p-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
              <span>
                Page {currentPage} sur {totalPages} ({fields.length} champs au total)
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => p - 1)}
                  className="px-2.5 py-1 border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40"
                >
                  Précédent
                </button>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => p + 1)}
                  className="px-2.5 py-1 border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40"
                >
                  Suivant
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2-Step New Custom Field Wizard Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-2xl space-y-6 max-h-[92vh] overflow-y-auto">
            {/* Header Steps */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {step === 1
                    ? 'Étape 1 : Choisissez le type de champ'
                    : 'Étape 2 : Configuration du champ'}
                </h2>
                <p className="text-[11px] text-slate-500">
                  {step === 1
                    ? 'Sélectionnez le format de données puis visualisez l’aperçu dynamique à droite.'
                    : 'Renseignez le libellé, l’objet de rattachement et les préférences.'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                    step === 1 ? 'bg-teal-600 text-white' : 'bg-teal-100 text-teal-800'
                  }`}
                >
                  1
                </div>
                <span className="w-4 h-0.5 bg-slate-200" />
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                    step === 2 ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  2
                </div>
              </div>
            </div>

            {/* STEP 1: Type Selection + Live Preview */}
            {step === 1 && (
              <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
                {/* Families & Types */}
                <div className="md:col-span-3 space-y-4 max-h-[50vh] overflow-y-auto pr-2">
                  {FIELD_TYPES.map((fam) => (
                    <div key={fam.family} className="space-y-1.5">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        {fam.family}
                      </div>
                      <div className="space-y-1">
                        {fam.types.map((t) => {
                          const Icon = t.icon;
                          const selected = selectedType === t.id;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => setSelectedType(t.id)}
                              className={`w-full flex items-center gap-3 p-2.5 rounded-xl border text-left text-xs transition ${
                                selected
                                  ? 'border-teal-600 bg-teal-50/70 text-teal-900 font-semibold shadow-xs'
                                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <div
                                className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                                  selected
                                    ? 'bg-teal-600 text-white'
                                    : 'bg-slate-100 text-slate-500'
                                }`}
                              >
                                <Icon className="w-4 h-4" />
                              </div>
                              <span className="flex-1">{t.label}</span>
                              {selected && <Check className="w-4 h-4 text-teal-700" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Right: Live Preview Box */}
                <div className="md:col-span-2 p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-1.5 text-slate-800 text-xs font-bold mb-3">
                      <Eye className="w-4 h-4 text-teal-700" />
                      <span>Aperçu en Direct</span>
                    </div>

                    <div className="p-4 bg-white border border-slate-200 rounded-lg space-y-2">
                      <label className="block text-xs font-semibold text-slate-800">
                        Exemple de libellé de champ
                      </label>

                      {selectedType === 'SINGLE_LINE' && (
                        <input
                          type="text"
                          disabled
                          placeholder="Texte court..."
                          className="w-full text-xs px-3 py-1.5 border border-slate-200 rounded-md bg-slate-50"
                        />
                      )}
                      {selectedType === 'MULTI_LINE' && (
                        <textarea
                          rows={3}
                          disabled
                          placeholder="Zone de texte détaillée..."
                          className="w-full text-xs p-2 border border-slate-200 rounded-md bg-slate-50"
                        />
                      )}
                      {selectedType === 'NUMBER' && (
                        <input
                          type="number"
                          disabled
                          placeholder="12345"
                          className="w-full text-xs px-3 py-1.5 border border-slate-200 rounded-md bg-slate-50"
                        />
                      )}
                      {selectedType === 'MONETARY' && (
                        <div className="relative">
                          <input
                            type="text"
                            disabled
                            placeholder="50 000"
                            className="w-full text-xs pl-3 pr-12 py-1.5 border border-slate-200 rounded-md bg-slate-50"
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold">
                            XOF
                          </span>
                        </div>
                      )}
                      {selectedType === 'PHONE' && (
                        <input
                          type="text"
                          disabled
                          placeholder="+225 07 00 00 00"
                          className="w-full text-xs px-3 py-1.5 border border-slate-200 rounded-md bg-slate-50"
                        />
                      )}
                      {selectedType === 'DROPDOWN_SINGLE' && (
                        <select
                          disabled
                          className="w-full text-xs px-3 py-1.5 border border-slate-200 rounded-md bg-slate-50"
                        >
                          <option>Option A</option>
                          <option>Option B</option>
                        </select>
                      )}
                      {selectedType === 'CHECKBOX' && (
                        <label className="flex items-center gap-2 text-xs text-slate-600">
                          <input
                            type="checkbox"
                            disabled
                            checked
                            className="text-teal-600 rounded"
                          />
                          <span>Case cochée</span>
                        </label>
                      )}
                      {selectedType === 'DATE_PICKER' && (
                        <input
                          type="date"
                          disabled
                          className="w-full text-xs px-3 py-1.5 border border-slate-200 rounded-md bg-slate-50"
                        />
                      )}
                      {selectedType === 'FILE_UPLOAD' && (
                        <div className="p-4 border-2 border-dashed border-slate-200 rounded-lg text-center text-xs text-slate-400">
                          Glissez-déposez votre document ici
                        </div>
                      )}
                      {selectedType === 'SIGNATURE' && (
                        <div className="h-16 border border-slate-200 rounded-lg bg-slate-50 flex items-center justify-center text-xs text-slate-400 italic">
                          Zone de signature tactile
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-200 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg shadow-sm transition"
                    >
                      <span>Continuer</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: Name, Object, Folder & Options */}
            {step === 2 && (
              <form onSubmit={handleCreateField} className="space-y-4">
                <div className="p-3 bg-teal-50 border border-teal-100 rounded-xl text-xs text-teal-800 flex items-center justify-between">
                  <span>
                    Type sélectionné : <strong>{selectedType}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-teal-700 hover:underline font-semibold"
                  >
                    Changer de type
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nom du champ (Libellé affiché) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Numéro WhatsApp Secondaire, Budget Prévu..."
                      value={fieldForm.name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Clé unique (Merge Tag / Variable) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: numero_whatsapp_secondaire"
                      value={fieldForm.fieldKey}
                      onChange={(e) => setFieldForm({ ...fieldForm, fieldKey: e.target.value })}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Objet de rattachement
                    </label>
                    <select
                      value={fieldForm.objectType}
                      onChange={(e) => setFieldForm({ ...fieldForm, objectType: e.target.value })}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                    >
                      <option value="CONTACT">Contact (Fiche Client)</option>
                      <option value="OPPORTUNITY">Opportunité (Deal / Transaction)</option>
                      <option value="COMPANY">Entreprise (Compte B2B)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Dossier de rangement (Optionnel)
                    </label>
                    <select
                      value={fieldForm.folderId}
                      onChange={(e) => setFieldForm({ ...fieldForm, folderId: e.target.value })}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                    >
                      <option value="">Aucun dossier (Racine)</option>
                      {folders
                        .filter((f) => f.objectType === fieldForm.objectType)
                        .map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Texte indicatif (Placeholder)
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Saisissez la valeur..."
                      value={fieldForm.placeholder}
                      onChange={(e) => setFieldForm({ ...fieldForm, placeholder: e.target.value })}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Pré-remplissage (Formulaires & Sondages)
                    </label>
                    <input
                      type="text"
                      placeholder="Valeur par défaut si vide"
                      value={fieldForm.prefillValue}
                      onChange={(e) => setFieldForm({ ...fieldForm, prefillValue: e.target.value })}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={fieldForm.requiredField}
                      onChange={(e) =>
                        setFieldForm({ ...fieldForm, requiredField: e.target.checked })
                      }
                      className="w-4 h-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500"
                    />
                    <span>Champ obligatoire lors de la saisie manuelle dans le CRM</span>
                  </label>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-100"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Retour à l'étape 1</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowModal(false)}
                      className="px-3.5 py-2 border border-slate-200 text-xs font-semibold rounded-lg hover:bg-slate-100"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      disabled={savingField}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg shadow-sm transition disabled:opacity-50"
                    >
                      {savingField ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Save className="w-3.5 h-3.5" />
                      )}
                      <span>Enregistrer le champ</span>
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* New Folder Modal */}
      {showFolderModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateFolder}
            className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FolderPlus className="w-4 h-4 text-teal-700" />
              <span>Nouveau dossier de champs</span>
            </h3>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nom du dossier *
              </label>
              <input
                type="text"
                required
                placeholder="Ex: Données Financières, Préférences..."
                value={folderName}
                onChange={(e) => setFolderName(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Objet concerné
              </label>
              <select
                value={folderObjectType}
                onChange={(e) => setFolderObjectType(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value="CONTACT">Contact</option>
                <option value="OPPORTUNITY">Opportunité</option>
                <option value="COMPANY">Entreprise</option>
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowFolderModal(false)}
                className="px-3 py-1.5 border border-slate-200 text-xs font-semibold rounded-lg hover:bg-slate-100"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={savingFolder}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
              >
                {savingFolder ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>Créer le dossier</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
