'use client';

import { useState } from 'react';
import { CreateCourseModal } from './CreateCourseModal';
import { CourseBuilder, type CourseDetail } from './CourseBuilder';
import { api } from '@/lib/api';
import {
  BookOpen,
  Plus,
  Users,
  Video,
  Layers,
  GraduationCap,
  ExternalLink,
  Trash2,
  Search,
  Lock,
  Loader2,
} from 'lucide-react';

export interface CourseListItem {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  thumbnailUrl: string | null;
  accessType: 'FREE' | 'PAID' | 'TAG_GATED';
  priceXof: number;
  requiredTag: string | null;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
  moduleCount: number;
  lessonCount: number;
  enrollmentCount: number;
}

interface MembershipsClientProps {
  initialCourses: CourseListItem[];
  orgSlug: string;
}

export function MembershipsClient({ initialCourses, orgSlug }: MembershipsClientProps) {
  const [courses, setCourses] = useState<CourseListItem[]>(
    Array.isArray(initialCourses) ? initialCourses : []
  );
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [selectedCourseDetail, setSelectedCourseDetail] = useState<CourseDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [search, setSearch] = useState('');

  async function reloadCourses() {
    try {
      const res = await api<{ courses: CourseListItem[] }>('/api/syncrolum/memberships/courses');
      setCourses(res.courses || []);
    } catch {
      // Ignorer
    }
  }

  async function handleOpenCourse(courseId: string) {
    setSelectedCourseId(courseId);
    setLoadingDetail(true);
    try {
      const res = await api<{ course: CourseDetail }>(
        `/api/syncrolum/memberships/courses/${courseId}`,
      );
      setSelectedCourseDetail(res.course);
    } catch {
      alert('Impossible de charger les détails de la formation.');
      setSelectedCourseId(null);
    } finally {
      setLoadingDetail(false);
    }
  }

  async function handleDeleteCourse(courseId: string, title: string) {
    if (!confirm(`Supprimer définitivement la formation « ${title} » et tous ses modules ?`))
      return;
    try {
      await api(`/api/syncrolum/memberships/courses/${courseId}`, {
        method: 'DELETE',
      });
      await reloadCourses();
      if (selectedCourseId === courseId) {
        setSelectedCourseId(null);
        setSelectedCourseDetail(null);
      }
    } catch {
      alert('Erreur lors de la suppression.');
    }
  }

  if (loadingDetail) {
    return (
      <div className="flex h-96 items-center justify-center p-12 text-sm text-ink-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-brand-600" />
        <span>Chargement du programme de la formation...</span>
      </div>
    );
  }

  // Si une formation est sélectionnée et chargée
  if (selectedCourseId && selectedCourseDetail) {
    return (
      <div className="p-8">
        <CourseBuilder
          course={selectedCourseDetail}
          onBack={() => {
            setSelectedCourseId(null);
            setSelectedCourseDetail(null);
            reloadCourses();
          }}
          onUpdated={async () => {
            await handleOpenCourse(selectedCourseId);
            await reloadCourses();
          }}
        />
      </div>
    );
  }

  const courseList = Array.isArray(courses) ? courses : [];
  const filteredCourses = courseList.filter(
    (c) =>
      c &&
      ((c.title || '').toLowerCase().includes(search.toLowerCase()) ||
        (c.description || '').toLowerCase().includes(search.toLowerCase())),
  );

  const totalEnrollments = courseList.reduce((acc, c) => acc + (c.enrollmentCount || 0), 0);
  const totalLessons = courseList.reduce((acc, c) => acc + (c.lessonCount || 0), 0);

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Formations & Memberships</h1>
          <p className="mt-1 text-sm text-ink-600">
            Créez vos espaces de formation vidéo (Plan 48h, accompagnement filleuls et coaching
            payant en XOF).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateModalOpen(true)}
          className="btn btn-primary gap-2"
        >
          <Plus className="h-4 w-4" />
          <span>Nouvelle formation</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="mt-7 grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
            Formations Actives
          </p>
          <div className="mt-2 flex items-center justify-between">
            <p className="text-3xl font-bold text-ink-900">{courses.length}</p>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
              <BookOpen className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
            Filleuls & Élèves Inscrits
          </p>
          <div className="mt-2 flex items-center justify-between">
            <p className="text-3xl font-bold text-ink-900">{totalEnrollments}</p>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10 text-success">
              <Users className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
            Total Leçons Vidéo
          </p>
          <div className="mt-2 flex items-center justify-between">
            <p className="text-3xl font-bold text-ink-900">{totalLessons}</p>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <Video className="h-5 w-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="mt-8 flex items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <input
            type="text"
            placeholder="Rechercher une formation..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-9 w-full"
          />
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        </div>
      </div>

      {/* Grid of Courses */}
      {courses.length === 0 ? (
        <div className="card mt-6 flex flex-col items-center justify-center p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <GraduationCap className="h-7 w-7" />
          </div>
          <h2 className="mt-5 text-lg font-semibold text-ink-900">Aucune formation créée</h2>
          <p className="mt-2 max-w-sm text-sm text-ink-600">
            Partagez vos vidéos YouTube ou Vimeo avec votre réseau MLM et suivez leur duplication
            étape par étape.
          </p>
          <button
            type="button"
            onClick={() => setCreateModalOpen(true)}
            className="btn btn-primary mt-6 gap-2"
          >
            <Plus className="h-4 w-4" />
            <span>Créer votre première formation</span>
          </button>
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="card mt-6 p-8 text-center text-sm text-ink-500">
          Aucune formation ne correspond à votre recherche.
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCourses.map((course) => {
            const portalUrl = `/m/${orgSlug}/${course.slug}`;

            return (
              <div
                key={course.id}
                className="card flex flex-col justify-between overflow-hidden transition-shadow hover:shadow-md"
              >
                <div>
                  {/* Thumbnail */}
                  <div className="relative aspect-video w-full overflow-hidden bg-gradient-to-tr from-brand-800 to-brand-600 flex items-center justify-center text-white">
                    {course.thumbnailUrl ? (
                      <img
                        src={course.thumbnailUrl}
                        alt={course.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center p-4 text-center">
                        <GraduationCap className="h-8 w-8 text-white/80" />
                        <span className="mt-1 font-bold text-sm tracking-wide text-white/90">
                          {course.title}
                        </span>
                      </div>
                    )}
                    <span
                      className={`absolute top-2 right-2 rounded-full px-2 py-0.5 text-[11px] font-semibold backdrop-blur-md ${
                        course.isPublished
                          ? 'bg-success/90 text-white'
                          : 'bg-ink-800/80 text-ink-100'
                      }`}
                    >
                      {course.isPublished ? 'Publié' : 'Brouillon'}
                    </span>
                  </div>

                  {/* Body */}
                  <div className="p-5">
                    <div className="flex items-center gap-2 mb-2">
                      {course.accessType === 'FREE' && (
                        <span className="rounded bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">
                          Gratuit (Filleuls)
                        </span>
                      )}
                      {course.accessType === 'PAID' && (
                        <span className="rounded bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                          {course.priceXof.toLocaleString('fr-FR')} XOF
                        </span>
                      )}
                      {course.accessType === 'TAG_GATED' && (
                        <span className="flex items-center gap-1 rounded bg-purple-50 px-2 py-0.5 text-xs font-semibold text-purple-700">
                          <Lock className="h-3 w-3" />
                          Tag : {course.requiredTag}
                        </span>
                      )}
                    </div>

                    <h3 className="font-bold text-base text-ink-900 line-clamp-1">
                      {course.title}
                    </h3>
                    <p className="mt-1 text-xs text-ink-500 line-clamp-2">
                      {course.description || 'Aucune description rédigée.'}
                    </p>

                    <div className="mt-4 flex items-center gap-4 text-xs text-ink-500 border-t border-ink-100 pt-3">
                      <span className="flex items-center gap-1">
                        <Layers className="h-3.5 w-3.5 text-ink-400" />
                        {course.moduleCount} module{course.moduleCount > 1 ? 's' : ''}
                      </span>
                      <span className="flex items-center gap-1">
                        <Video className="h-3.5 w-3.5 text-ink-400" />
                        {course.lessonCount} leçon{course.lessonCount > 1 ? 's' : ''}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-ink-400" />
                        {course.enrollmentCount} inscrit{course.enrollmentCount > 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="flex items-center justify-between border-t border-ink-100 bg-ink-50/50 p-3">
                  <button
                    type="button"
                    onClick={() => handleOpenCourse(course.id)}
                    className="btn btn-primary h-8 px-3 text-xs gap-1.5"
                  >
                    <span>Gérer le programme</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <a
                      href={portalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded p-1.5 text-ink-400 hover:text-ink-700 hover:bg-ink-100"
                      title="Ouvrir le portail élève"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDeleteCourse(course.id, course.title)}
                      className="rounded p-1.5 text-ink-400 hover:text-danger hover:bg-danger/10"
                      title="Supprimer la formation"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Création Course */}
      <CreateCourseModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onCreated={() => reloadCourses()}
      />
    </div>
  );
}
