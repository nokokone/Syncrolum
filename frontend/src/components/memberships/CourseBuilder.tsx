'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { EnrollContactModal } from './EnrollContactModal';
import { Modal } from '@/components/ui/Modal';
import { parseVideoEmbedUrl, formatDuration } from '@/lib/syncrolum/memberships/utils';
import {
  ArrowLeft,
  BookOpen,
  Plus,
  Trash2,
  Edit2,
  ExternalLink,
  Sparkles,
  Share2,
  Copy,
  Check,
  Video,
  FileText,
  Clock,
  Layers,
  Users,
  Settings as SettingsIcon,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

export interface LessonData {
  id: string;
  moduleId: string;
  title: string;
  position: number;
  videoProvider: 'YOUTUBE' | 'VIMEO' | 'CLOUDINARY' | 'BUNNY';
  videoUrl: string | null;
  durationSec: number;
  contentMd: string | null;
  attachmentUrl: string | null;
  isFreePreview: boolean;
}

export interface ModuleData {
  id: string;
  courseId: string;
  title: string;
  position: number;
  lessons: LessonData[];
}

export interface EnrollmentData {
  id: string;
  contactId: string;
  status: string;
  accessToken: string;
  progressPercent: number;
  completedLessons: number;
  totalLessons: number;
  magicLink: string;
  createdAt: string;
  contact: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    email: string | null;
    phone: string | null;
  };
}

export interface CourseDetail {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  thumbnailUrl: string | null;
  accessType: 'FREE' | 'PAID' | 'TAG_GATED';
  priceXof: number;
  requiredTag: string | null;
  isPublished: boolean;
  organization: {
    id: string;
    slug: string;
    name: string;
  };
  modules: ModuleData[];
}

interface CourseBuilderProps {
  course: CourseDetail;
  onBack: () => void;
  onUpdated: () => void;
}

export function CourseBuilder({ course, onBack, onUpdated }: CourseBuilderProps) {
  const [activeTab, setActiveTab] = useState<'curriculum' | 'enrollments' | 'settings'>(
    'curriculum',
  );

  // État Modale Module
  const [moduleModalOpen, setModuleModalOpen] = useState(false);
  const [editingModule, setEditingModule] = useState<ModuleData | null>(null);
  const [moduleTitle, setModuleTitle] = useState('');
  const [moduleSubmitting, setModuleSubmitting] = useState(false);

  // État Modale Leçon
  const [lessonModalOpen, setLessonModalOpen] = useState(false);
  const [targetModuleId, setTargetModuleId] = useState<string>('');
  const [editingLesson, setEditingLesson] = useState<LessonData | null>(null);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonProvider, setLessonProvider] = useState<
    'YOUTUBE' | 'VIMEO' | 'CLOUDINARY' | 'BUNNY'
  >('YOUTUBE');
  const [lessonVideoUrl, setLessonVideoUrl] = useState('');
  const [lessonDurationMinutes, setLessonDurationMinutes] = useState<number | ''>(5);
  const [lessonContentMd, setLessonContentMd] = useState('');
  const [lessonAttachmentUrl, setLessonAttachmentUrl] = useState('');
  const [lessonFreePreview, setLessonFreePreview] = useState(false);
  const [lessonSubmitting, setLessonSubmitting] = useState(false);

  // État Inscriptions
  const [enrollments, setEnrollments] = useState<EnrollmentData[]>([]);
  const [loadingEnrollments, setLoadingEnrollments] = useState(false);
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [copiedTokenId, setCopiedTokenId] = useState<string | null>(null);

  // État IA Indexation
  const [indexingAi, setIndexingAi] = useState(false);
  const [aiSuccessMsg, setAiSuccessMsg] = useState<string | null>(null);

  // État Paramètres
  const [paramTitle, setParamTitle] = useState(course.title);
  const [paramDescription, setParamDescription] = useState(course.description || '');
  const [paramAccessType, setParamAccessType] = useState(course.accessType);
  const [paramPriceXof, setParamPriceXof] = useState<number | ''>(course.priceXof);
  const [paramRequiredTag, setParamRequiredTag] = useState(course.requiredTag || '');
  const [paramThumbnailUrl, setParamThumbnailUrl] = useState(course.thumbnailUrl || '');
  const [paramPublished, setParamPublished] = useState(course.isPublished);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSuccess, setSettingsSuccess] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function loadEnrollments() {
    setLoadingEnrollments(true);
    try {
      const res = await api<{ enrollments: EnrollmentData[] }>(
        `/api/syncrolum/memberships/courses/${course.id}/enrollments`,
      );
      setEnrollments(res.enrollments || []);
    } catch {
      setErrorMsg('Impossible de charger les inscriptions.');
    } finally {
      setLoadingEnrollments(false);
    }
  }

  function handleTabChange(tab: 'curriculum' | 'enrollments' | 'settings') {
    setActiveTab(tab);
    if (tab === 'enrollments') {
      loadEnrollments();
    }
  }

  // --- Gestion des Modules ---
  function openCreateModule() {
    setEditingModule(null);
    setModuleTitle('');
    setModuleModalOpen(true);
  }

  function openEditModule(mod: ModuleData) {
    setEditingModule(mod);
    setModuleTitle(mod.title);
    setModuleModalOpen(true);
  }

  async function handleSaveModule(e: React.FormEvent) {
    e.preventDefault();
    if (!moduleTitle.trim()) return;

    setModuleSubmitting(true);
    try {
      if (editingModule) {
        await api(`/api/syncrolum/memberships/courses/${course.id}/modules`, {
          method: 'PATCH',
          body: JSON.stringify({ moduleId: editingModule.id, title: moduleTitle.trim() }),
        });
      } else {
        await api(`/api/syncrolum/memberships/courses/${course.id}/modules`, {
          method: 'POST',
          body: JSON.stringify({ title: moduleTitle.trim() }),
        });
      }
      setModuleModalOpen(false);
      onUpdated();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setModuleSubmitting(false);
    }
  }

  async function handleDeleteModule(modId: string) {
    if (!confirm('Supprimer ce module et toutes ses leçons ?')) return;
    try {
      await api(`/api/syncrolum/memberships/courses/${course.id}/modules?moduleId=${modId}`, {
        method: 'DELETE',
      });
      onUpdated();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur');
    }
  }

  // --- Gestion des Leçons ---
  function openCreateLesson(moduleId: string) {
    setTargetModuleId(moduleId);
    setEditingLesson(null);
    setLessonTitle('');
    setLessonProvider('YOUTUBE');
    setLessonVideoUrl('');
    setLessonDurationMinutes(5);
    setLessonContentMd('');
    setLessonAttachmentUrl('');
    setLessonFreePreview(false);
    setLessonModalOpen(true);
  }

  function openEditLesson(moduleId: string, lesson: LessonData) {
    setTargetModuleId(moduleId);
    setEditingLesson(lesson);
    setLessonTitle(lesson.title);
    setLessonProvider(lesson.videoProvider);
    setLessonVideoUrl(lesson.videoUrl || '');
    setLessonDurationMinutes(Math.round(lesson.durationSec / 60) || 5);
    setLessonContentMd(lesson.contentMd || '');
    setLessonAttachmentUrl(lesson.attachmentUrl || '');
    setLessonFreePreview(lesson.isFreePreview);
    setLessonModalOpen(true);
  }

  async function handleSaveLesson(e: React.FormEvent) {
    e.preventDefault();
    if (!lessonTitle.trim()) return;

    setLessonSubmitting(true);
    const durationSec = (Number(lessonDurationMinutes) || 0) * 60;
    const payload = {
      title: lessonTitle.trim(),
      videoProvider: lessonProvider,
      videoUrl: lessonVideoUrl.trim() || undefined,
      durationSec,
      contentMd: lessonContentMd.trim() || undefined,
      attachmentUrl: lessonAttachmentUrl.trim() || undefined,
      isFreePreview: lessonFreePreview,
    };

    try {
      if (editingLesson) {
        await api(`/api/syncrolum/memberships/modules/${targetModuleId}/lessons`, {
          method: 'PATCH',
          body: JSON.stringify({ lessonId: editingLesson.id, ...payload }),
        });
      } else {
        await api(`/api/syncrolum/memberships/modules/${targetModuleId}/lessons`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setLessonModalOpen(false);
      onUpdated();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setLessonSubmitting(false);
    }
  }

  async function handleDeleteLesson(moduleId: string, lessonId: string) {
    if (!confirm('Supprimer cette leçon ?')) return;
    try {
      await api(`/api/syncrolum/memberships/modules/${moduleId}/lessons?lessonId=${lessonId}`, {
        method: 'DELETE',
      });
      onUpdated();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur');
    }
  }

  // --- Indexation RAG Coach Duplication ---
  async function handleIndexAi() {
    setIndexingAi(true);
    setAiSuccessMsg(null);
    try {
      const res = await api<{
        folderId: string;
        queuedDocumentsCount: number;
        linkedAgentsCount: number;
        message: string;
      }>(`/api/syncrolum/memberships/courses/${course.id}/index-rag`, {
        method: 'POST',
      });
      setAiSuccessMsg(
        res.queuedDocumentsCount > 0
          ? `${res.queuedDocumentsCount} leçon(s) envoyée(s) au cerveau du Coach Duplication (indexation en cours)`
          : 'Toutes les leçons sont déjà synchronisées et à jour dans le cerveau du Coach Duplication.',
      );
      setTimeout(() => setAiSuccessMsg(null), 6000);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Échec de la synchronisation avec le Coach IA');
    } finally {
      setIndexingAi(false);
    }
  }

  // --- Paramètres ---
  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSuccess(false);

    try {
      await api(`/api/syncrolum/memberships/courses/${course.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: paramTitle.trim(),
          description: paramDescription.trim() || undefined,
          accessType: paramAccessType,
          priceXof: paramAccessType === 'PAID' ? Number(paramPriceXof) || 0 : 0,
          requiredTag: paramAccessType === 'TAG_GATED' ? paramRequiredTag.trim() || null : null,
          thumbnailUrl: paramThumbnailUrl.trim() || null,
          isPublished: paramPublished,
        }),
      });
      setSettingsSuccess(true);
      setTimeout(() => setSettingsSuccess(false), 3000);
      onUpdated();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur lors de la mise à jour');
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleCopyLink(id: string, url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedTokenId(id);
      setTimeout(() => setCopiedTokenId(null), 2000);
    } catch {
      // Ignorer
    }
  }

  const publicPortalUrl = `/m/${course.organization.slug}/${course.slug}`;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-200 pb-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="rounded-lg border border-ink-200 p-2 text-ink-600 hover:bg-ink-100 transition-colors"
            title="Retour à la liste des formations"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-ink-900">{course.title}</h1>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                  course.isPublished ? 'bg-success/10 text-success' : 'bg-ink-100 text-ink-600'
                }`}
              >
                {course.isPublished ? 'Publié' : 'Brouillon'}
              </span>
            </div>
            <p className="text-xs text-ink-500 font-mono mt-0.5">
              Identifiant : /m/{course.organization.slug}/{course.slug}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleIndexAi}
            disabled={indexingAi}
            className="btn btn-secondary gap-2 text-brand-700 border-brand-200 hover:bg-brand-50"
            title="Indexe le texte et les vidéos du cours dans la base de connaissances du Coach Duplication"
          >
            {indexingAi ? (
              <Loader2 className="h-4 w-4 animate-spin text-brand-600" />
            ) : (
              <Sparkles className="h-4 w-4 text-brand-600" />
            )}
            <span>Synchroniser avec le Coach IA</span>
          </button>
          <a
            href={publicPortalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary gap-1.5"
          >
            <ExternalLink className="h-4 w-4" />
            <span>Aperçu Portail Élève</span>
          </a>
        </div>
      </div>

      {aiSuccessMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{aiSuccessMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-ink-200">
        <button
          type="button"
          onClick={() => handleTabChange('curriculum')}
          className={`flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-medium transition-colors ${
            activeTab === 'curriculum'
              ? 'border-brand-600 text-brand-700'
              : 'border-transparent text-ink-500 hover:text-ink-800'
          }`}
        >
          <Layers className="h-4 w-4" />
          <span>Programme & Contenu</span>
          <span className="rounded-full bg-ink-100 px-2 py-0.5 text-xs text-ink-600">
            {course.modules.reduce((acc, m) => acc + m.lessons.length, 0)}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('enrollments')}
          className={`flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-medium transition-colors ${
            activeTab === 'enrollments'
              ? 'border-brand-600 text-brand-700'
              : 'border-transparent text-ink-500 hover:text-ink-800'
          }`}
        >
          <Users className="h-4 w-4" />
          <span>Élèves & Liens WhatsApp</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('settings')}
          className={`flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-medium transition-colors ${
            activeTab === 'settings'
              ? 'border-brand-600 text-brand-700'
              : 'border-transparent text-ink-500 hover:text-ink-800'
          }`}
        >
          <SettingsIcon className="h-4 w-4" />
          <span>Paramètres & Accès</span>
        </button>
      </div>

      {/* TAB 1 : PROGRAMME & LEÇONS */}
      {activeTab === 'curriculum' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink-900">Modules de la formation</h2>
              <p className="text-xs text-ink-500">
                Structurez vos leçons vidéo étape par étape (ex: Jour 1, Jour 2 du Plan 48h).
              </p>
            </div>
            <button type="button" onClick={openCreateModule} className="btn btn-primary gap-1.5">
              <Plus className="h-4 w-4" />
              <span>Nouveau Module</span>
            </button>
          </div>

          {course.modules.length === 0 ? (
            <div className="card flex flex-col items-center justify-center p-12 text-center">
              <BookOpen className="h-10 w-10 text-ink-300" />
              <h3 className="mt-3 text-base font-semibold text-ink-800">Aucun module créé</h3>
              <p className="mt-1 text-sm text-ink-500 max-w-sm">
                Commencez par ajouter votre premier module pour y glisser vos vidéos YouTube ou
                Vimeo.
              </p>
              <button
                type="button"
                onClick={openCreateModule}
                className="btn btn-primary mt-4 gap-2"
              >
                <Plus className="h-4 w-4" />
                <span>Créer le Module 1</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {course.modules.map((mod, modIdx) => (
                <div key={mod.id} className="card overflow-hidden">
                  <div className="flex items-center justify-between border-b border-ink-100 bg-ink-50/70 p-4">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                        {modIdx + 1}
                      </span>
                      <h3 className="font-semibold text-sm text-ink-900">{mod.title}</h3>
                      <span className="text-xs text-ink-400">
                        ({mod.lessons.length} leçon{mod.lessons.length > 1 ? 's' : ''})
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openCreateLesson(mod.id)}
                        className="btn btn-secondary h-8 px-2 text-xs gap-1"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Ajouter une leçon</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModule(mod)}
                        className="rounded p-1 text-ink-400 hover:text-ink-700"
                        title="Modifier le titre"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteModule(mod.id)}
                        className="rounded p-1 text-ink-400 hover:text-danger"
                        title="Supprimer ce module"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {mod.lessons.length === 0 ? (
                    <div className="p-6 text-center text-xs text-ink-400">
                      Aucune leçon dans ce module. Cliquez sur « Ajouter une leçon ».
                    </div>
                  ) : (
                    <div className="divide-y divide-ink-100">
                      {mod.lessons.map((lesson, lessonIdx) => (
                        <div
                          key={lesson.id}
                          className="flex items-center justify-between p-3.5 hover:bg-ink-50/50 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-xs text-ink-400 font-mono w-4">
                              {lessonIdx + 1}.
                            </span>
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-100 text-ink-600">
                              <Video className="h-4 w-4" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-sm text-ink-900">
                                  {lesson.title}
                                </span>
                                {lesson.isFreePreview && (
                                  <span className="rounded bg-brand-50 px-1.5 py-0.2 text-[10px] font-semibold text-brand-700">
                                    Aperçu gratuit
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-3 text-xs text-ink-400 mt-0.5">
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {formatDuration(lesson.durationSec)}
                                </span>
                                <span>•</span>
                                <span>{lesson.videoProvider}</span>
                                {lesson.attachmentUrl && (
                                  <>
                                    <span>•</span>
                                    <span className="flex items-center gap-0.5 text-brand-600">
                                      <FileText className="h-3 w-3" /> PDF joint
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditLesson(mod.id, lesson)}
                              className="rounded p-1.5 text-ink-400 hover:text-ink-700 hover:bg-ink-100"
                              title="Modifier la leçon"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteLesson(mod.id, lesson.id)}
                              className="rounded p-1.5 text-ink-400 hover:text-danger hover:bg-danger/10"
                              title="Supprimer la leçon"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2 : ÉLÈVES & INSCRIPTIONS */}
      {activeTab === 'enrollments' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink-900">Filleuls & Élèves inscrits</h2>
              <p className="text-xs text-ink-500">
                Suivez la progression de votre équipe et partagez les accès directs sans mot de
                passe.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEnrollModalOpen(true)}
              className="btn btn-primary gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span>Inscrire un contact</span>
            </button>
          </div>

          {loadingEnrollments ? (
            <div className="card flex items-center justify-center p-12 text-sm text-ink-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Chargement des inscriptions...
            </div>
          ) : enrollments.length === 0 ? (
            <div className="card flex flex-col items-center justify-center p-12 text-center">
              <Users className="h-10 w-10 text-ink-300" />
              <h3 className="mt-3 text-base font-semibold text-ink-800">Aucun élève inscrit</h3>
              <p className="mt-1 text-sm text-ink-500 max-w-sm">
                Inscrivez vos filleuls en 1 clic pour leur envoyer leur lien magique sur WhatsApp.
              </p>
              <button
                type="button"
                onClick={() => setEnrollModalOpen(true)}
                className="btn btn-primary mt-4 gap-2"
              >
                <Plus className="h-4 w-4" />
                <span>Inscrire un premier filleul</span>
              </button>
            </div>
          ) : (
            <div className="card overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-ink-200 bg-ink-50 text-xs font-semibold uppercase tracking-wider text-ink-500">
                  <tr>
                    <th className="px-5 py-3">Filleul / Contact</th>
                    <th className="px-5 py-3">Progression</th>
                    <th className="px-5 py-3">Statut</th>
                    <th className="px-5 py-3">Date d'accès</th>
                    <th className="px-5 py-3 text-right">Lien Magique WhatsApp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {enrollments.map((enr) => {
                    const name =
                      [enr.contact.firstName, enr.contact.lastName].filter(Boolean).join(' ') ||
                      'Filleul';
                    const cleanPhone = (enr.contact.phone || '').replace(/[^0-9]/g, '');
                    const waShareMsg = `Bonjour ${name}, voici ton lien personnel pour suivre « ${course.title} » :\n\n${enr.magicLink}\n\n(Accès direct sans mot de passe)`;
                    const waUrl = cleanPhone
                      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(waShareMsg)}`
                      : `https://wa.me/?text=${encodeURIComponent(waShareMsg)}`;

                    return (
                      <tr key={enr.id} className="hover:bg-ink-50/50">
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-ink-900">{name}</p>
                          <p className="text-xs text-ink-400 font-mono">
                            {enr.contact.phone || enr.contact.email || '—'}
                          </p>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="w-32">
                            <div className="flex justify-between text-xs text-ink-600 mb-1">
                              <span>{enr.progressPercent}%</span>
                              <span>
                                {enr.completedLessons}/{enr.totalLessons}
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-ink-100 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  enr.progressPercent === 100 ? 'bg-success' : 'bg-brand-600'
                                }`}
                                style={{ width: `${enr.progressPercent}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                              enr.status === 'COMPLETED'
                                ? 'bg-success/10 text-success'
                                : enr.status === 'ACTIVE'
                                  ? 'bg-brand-50 text-brand-700'
                                  : 'bg-danger/10 text-danger'
                            }`}
                          >
                            {enr.status === 'COMPLETED'
                              ? 'Terminé'
                              : enr.status === 'ACTIVE'
                                ? 'En cours'
                                : 'Suspendu'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-ink-500">
                          {new Date(enr.createdAt).toLocaleDateString('fr-FR', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleCopyLink(enr.id, enr.magicLink)}
                              className={`btn ${
                                copiedTokenId === enr.id ? 'btn-success' : 'btn-secondary'
                              } h-8 px-2 py-1 text-xs`}
                              title="Copier le lien magique"
                            >
                              {copiedTokenId === enr.id ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-success" />
                                  <span>Copié</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  <span>Copier</span>
                                </>
                              )}
                            </button>
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-secondary h-8 w-8 p-0 text-[#25D366] hover:bg-[#25D366]/10 hover:text-[#1EBE5D]"
                              title="Envoyer sur WhatsApp"
                            >
                              <Share2 className="h-4 w-4" />
                            </a>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3 : PARAMÈTRES & ACCÈS */}
      {activeTab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="card max-w-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-ink-900 border-b border-ink-100 pb-3">
            Configuration de la formation
          </h2>

          {settingsSuccess && (
            <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Paramètres enregistrés avec succès.</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-ink-800">Titre de la formation</label>
            <input
              type="text"
              required
              value={paramTitle}
              onChange={(e) => setParamTitle(e.target.value)}
              className="input mt-1 w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-ink-800">Description</label>
            <textarea
              rows={3}
              value={paramDescription}
              onChange={(e) => setParamDescription(e.target.value)}
              className="input mt-1 w-full resize-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-ink-800">Mode d'accès</label>
              <select
                value={paramAccessType}
                onChange={(e) =>
                  setParamAccessType(e.target.value as 'FREE' | 'PAID' | 'TAG_GATED')
                }
                className="input mt-1 w-full"
              >
                <option value="FREE">Gratuit (Tous les filleuls)</option>
                <option value="PAID">Payant en XOF (Bictorys Mobile Money)</option>
                <option value="TAG_GATED">Fermé par Tag MLM (Réservé)</option>
              </select>
            </div>

            {paramAccessType === 'PAID' && (
              <div>
                <label className="block text-sm font-medium text-ink-800">Prix (XOF)</label>
                <input
                  type="number"
                  required
                  min={100}
                  step={100}
                  value={paramPriceXof}
                  onChange={(e) =>
                    setParamPriceXof(e.target.value === '' ? '' : parseInt(e.target.value, 10))
                  }
                  className="input mt-1 w-full font-semibold"
                />
              </div>
            )}

            {paramAccessType === 'TAG_GATED' && (
              <div>
                <label className="block text-sm font-medium text-ink-800">Tag CRM requis</label>
                <input
                  type="text"
                  required
                  value={paramRequiredTag}
                  onChange={(e) => setParamRequiredTag(e.target.value)}
                  className="input mt-1 w-full font-mono text-xs"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-ink-800">Miniature (URL)</label>
            <input
              type="url"
              value={paramThumbnailUrl}
              onChange={(e) => setParamThumbnailUrl(e.target.value)}
              className="input mt-1 w-full text-xs"
              placeholder="https://..."
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="paramPublished"
              checked={paramPublished}
              onChange={(e) => setParamPublished(e.target.checked)}
              className="h-4 w-4 rounded border-ink-300 text-brand-600 focus:ring-brand-500"
            />
            <label htmlFor="paramPublished" className="text-sm font-medium text-ink-800">
              Formation publiée (accessible aux élèves disposant du lien)
            </label>
          </div>

          <div className="pt-4 border-t border-ink-100 flex items-center justify-end">
            <button
              type="submit"
              disabled={savingSettings}
              className="btn btn-primary min-w-[140px] justify-center gap-2"
            >
              {savingSettings ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Sauvegarde...</span>
                </>
              ) : (
                <span>Enregistrer</span>
              )}
            </button>
          </div>
        </form>
      )}

      {/* MODALE CRÉATION / ÉDITION MODULE */}
      <Modal
        open={moduleModalOpen}
        onClose={() => setModuleModalOpen(false)}
        title={editingModule ? 'Modifier le module' : 'Ajouter un module'}
        description="Organisez vos leçons par thématiques ou journées d'action (ex: Jour 1 - Prise en main)."
      >
        <form onSubmit={handleSaveModule} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink-800">Titre du module</label>
            <input
              type="text"
              required
              placeholder="Ex: Module 1 : Les Fondations du Plan 48h"
              value={moduleTitle}
              onChange={(e) => setModuleTitle(e.target.value)}
              className="input mt-1 w-full"
              maxLength={120}
              disabled={moduleSubmitting}
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-ink-100">
            <button
              type="button"
              onClick={() => setModuleModalOpen(false)}
              className="btn btn-secondary"
            >
              Annuler
            </button>
            <button type="submit" disabled={moduleSubmitting} className="btn btn-primary">
              {moduleSubmitting ? 'Enregistrement...' : 'Enregistrer le module'}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODALE CRÉATION / ÉDITION LEÇON */}
      <Modal
        open={lessonModalOpen}
        onClose={() => setLessonModalOpen(false)}
        title={editingLesson ? 'Modifier la leçon' : 'Ajouter une leçon vidéo'}
        description="Collez le lien YouTube ou Vimeo et ajoutez vos scripts de prospection."
        maxWidth="lg"
      >
        <form onSubmit={handleSaveLesson} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink-800">Titre de la leçon</label>
            <input
              type="text"
              required
              placeholder="Ex: Script de relance téléphonique, Comment fixer un RDV..."
              value={lessonTitle}
              onChange={(e) => setLessonTitle(e.target.value)}
              className="input mt-1 w-full"
              maxLength={150}
              disabled={lessonSubmitting}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-ink-800">Hébergeur</label>
              <select
                value={lessonProvider}
                onChange={(e) =>
                  setLessonProvider(e.target.value as 'YOUTUBE' | 'VIMEO' | 'CLOUDINARY' | 'BUNNY')
                }
                className="input mt-1 w-full"
                disabled={lessonSubmitting}
              >
                <option value="YOUTUBE">YouTube (Non répertorié)</option>
                <option value="VIMEO">Vimeo</option>
                <option value="CLOUDINARY">Cloudinary (MP4/HLS)</option>
                <option value="BUNNY">Bunny Stream</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-ink-800">Lien de la vidéo</label>
              <input
                type="url"
                placeholder="https://youtu.be/... ou https://vimeo.com/..."
                value={lessonVideoUrl}
                onChange={(e) => setLessonVideoUrl(e.target.value)}
                className="input mt-1 w-full text-xs font-mono"
                disabled={lessonSubmitting}
              />
            </div>
          </div>

          {/* Prévisualisation Embed */}
          {lessonVideoUrl && (
            <div className="rounded-lg border border-ink-200 overflow-hidden bg-black aspect-video max-h-48 flex items-center justify-center">
              {lessonProvider === 'YOUTUBE' || lessonProvider === 'VIMEO' ? (
                <iframe
                  src={parseVideoEmbedUrl(lessonProvider, lessonVideoUrl) || ''}
                  className="w-full h-full"
                  allowFullScreen
                />
              ) : (
                <video src={lessonVideoUrl} controls className="w-full h-full" />
              )}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-ink-800">
                Durée estimée (minutes)
              </label>
              <input
                type="number"
                min={1}
                max={600}
                value={lessonDurationMinutes}
                onChange={(e) =>
                  setLessonDurationMinutes(
                    e.target.value === '' ? '' : parseInt(e.target.value, 10),
                  )
                }
                className="input mt-1 w-full"
                disabled={lessonSubmitting}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink-800">
                Support PDF téléchargeable{' '}
                <span className="text-xs text-ink-400">(URL Cloudinary)</span>
              </label>
              <input
                type="url"
                placeholder="https://res.cloudinary.com/.../guide.pdf"
                value={lessonAttachmentUrl}
                onChange={(e) => setLessonAttachmentUrl(e.target.value)}
                className="input mt-1 w-full text-xs font-mono"
                disabled={lessonSubmitting}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-ink-800">
              Scripts & Notes à copier pour le filleul (Markdown)
            </label>
            <textarea
              rows={4}
              placeholder="Collez ici les scripts SMS/WhatsApp à copier, les liens utiles ou le résumé..."
              value={lessonContentMd}
              onChange={(e) => setLessonContentMd(e.target.value)}
              className="input mt-1 w-full font-mono text-xs"
              disabled={lessonSubmitting}
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="lessonFreePreview"
              checked={lessonFreePreview}
              onChange={(e) => setLessonFreePreview(e.target.checked)}
              className="h-4 w-4 rounded border-ink-300 text-brand-600 focus:ring-brand-500"
              disabled={lessonSubmitting}
            />
            <label htmlFor="lessonFreePreview" className="text-sm text-ink-700">
              Autoriser l'aperçu gratuit (accessible avant paiement)
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-ink-100">
            <button
              type="button"
              onClick={() => setLessonModalOpen(false)}
              className="btn btn-secondary"
            >
              Annuler
            </button>
            <button type="submit" disabled={lessonSubmitting} className="btn btn-primary">
              {lessonSubmitting ? 'Enregistrement...' : 'Enregistrer la leçon'}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODALE INSCRIPTION FILLEUL */}
      <EnrollContactModal
        open={enrollModalOpen}
        onClose={() => setEnrollModalOpen(false)}
        courseId={course.id}
        courseTitle={course.title}
        onEnrolled={() => {
          loadEnrollments();
          onUpdated();
        }}
      />
    </div>
  );
}
