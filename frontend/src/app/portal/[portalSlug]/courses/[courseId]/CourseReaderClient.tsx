'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Play,
  FileText,
  HelpCircle,
  Music,
  MessageSquare,
  ArrowLeft,
  Send,
  Sparkles,
} from 'lucide-react';

interface LessonDef {
  id: string;
  title: string;
  slug: string;
  order: number;
  contentType: string;
  videoUrl?: string | null;
  audioUrl?: string | null;
  bodyHtml?: string | null;
  assessmentJson?: any;
}

interface CategoryDef {
  id: string;
  title: string;
  description?: string | null;
  order: number;
  lessons: LessonDef[];
}

interface CourseDef {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  thumbnailUrl?: string | null;
  instructorName?: string | null;
  instructorBio?: string | null;
  categories: CategoryDef[];
}

interface CommentDef {
  id: string;
  lessonId: string;
  body: string;
  createdAt: string;
  authorName: string;
  lessonTitle?: string;
}

export function CourseReaderClient({
  portalSlug,
  portalName,
  course,
  initialComments,
}: {
  portalSlug: string;
  portalName: string;
  course: CourseDef;
  initialComments: CommentDef[];
}) {
  const allLessons = course.categories.flatMap((c) => c.lessons);
  const [selectedLessonId, setSelectedLessonId] = useState<string>(allLessons[0]?.id || '');
  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>([]);
  const [comments, setComments] = useState<CommentDef[]>(initialComments);
  const [commentText, setCommentText] = useState('');
  const [commentAuthor, setCommentAuthor] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const activeLesson = allLessons.find((l) => l.id === selectedLessonId) || allLessons[0];
  const activeIndex = allLessons.findIndex((l) => l.id === activeLesson?.id);
  const prevLesson = activeIndex > 0 ? allLessons[activeIndex - 1] : null;
  const nextLesson = activeIndex < allLessons.length - 1 ? allLessons[activeIndex + 1] : null;

  const progressPercent =
    allLessons.length > 0 ? Math.round((completedLessonIds.length / allLessons.length) * 100) : 0;

  async function handleToggleComplete(lessonId: string) {
    const isCompleted = completedLessonIds.includes(lessonId);
    const nextCompleted = isCompleted
      ? completedLessonIds.filter((id) => id !== lessonId)
      : [...completedLessonIds, lessonId];
    setCompletedLessonIds(nextCompleted);

    // Call public progress API
    try {
      await fetch(`/api/public/portal/${portalSlug}/courses/${course.id}/progress`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lessonId, completed: !isCompleted }),
      });
    } catch {
      // Offline fallback
    }

    if (!isCompleted && nextLesson) {
      setSelectedLessonId(nextLesson.id);
    }
  }

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!commentText.trim()) return;
    setSubmittingComment(true);
    try {
      const res = await fetch(`/api/public/portal/${portalSlug}/courses/${course.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lessonId: activeLesson?.id,
          body: commentText.trim(),
          authorName: commentAuthor.trim() || 'Apprenant',
        }),
      });
      const data = await res.json().catch(() => null);
      if (data?.comment) {
        setComments([data.comment, ...comments]);
      } else {
        setComments([
          {
            id: `temp-${Date.now()}`,
            lessonId: activeLesson?.id || '',
            body: commentText.trim(),
            createdAt: new Date().toISOString(),
            authorName: commentAuthor.trim() || 'Vous',
            lessonTitle: activeLesson?.title || 'Général',
          },
          ...comments,
        ]);
      }
      setCommentText('');
    } finally {
      setSubmittingComment(false);
    }
  }

  const lessonComments = comments.filter((c) => !c.lessonId || c.lessonId === activeLesson?.id);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Barre supérieure du lecteur */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 px-4 lg:px-6 h-14 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href={`/portal/${portalSlug}`}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition"
            title="Retour au portail"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="hidden sm:block">
            <span className="text-[10px] uppercase font-bold text-teal-600 tracking-wider">
              {portalName}
            </span>
            <h1 className="text-sm font-bold text-slate-900 truncate max-w-sm lg:max-w-md">
              {course.title}
            </h1>
          </div>
        </div>

        {/* Barre de progression globale */}
        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <div className="text-xs font-bold text-slate-900">{progressPercent}% terminé</div>
            <div className="text-[10px] text-slate-500">
              {completedLessonIds.length} / {allLessons.length} leçons
            </div>
          </div>
          <div className="w-24 sm:w-32 bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
            <div
              className="bg-teal-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </header>

      {/* Conteneur principal 2 colonnes */}
      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Colonne gauche : Sommaire / Curriculum dépliable */}
        <aside
          className={`${
            sidebarOpen ? 'w-full lg:w-80' : 'w-full lg:w-0 lg:overflow-hidden'
          } bg-white border-r border-slate-200 transition-all duration-200 flex flex-col shrink-0`}
        >
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-teal-600" />
              Plan de la formation
            </h2>
            <span className="text-[11px] font-semibold text-slate-500">
              {allLessons.length} leçons
            </span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 max-h-[calc(100vh-3.5rem)]">
            {course.categories.map((cat, catIdx) => (
              <div key={cat.id} className="py-2">
                <div className="px-4 py-1.5 text-xs font-bold text-slate-800 bg-slate-50/50">
                  {catIdx + 1}. {cat.title}
                </div>
                <div className="mt-1 space-y-0.5">
                  {cat.lessons.map((lesson) => {
                    const isSelected = lesson.id === activeLesson?.id;
                    const isDone = completedLessonIds.includes(lesson.id);

                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => setSelectedLessonId(lesson.id)}
                        className={`w-full text-left px-4 py-2 text-xs flex items-center gap-2.5 transition ${
                          isSelected
                            ? 'bg-teal-50 text-teal-900 font-bold border-r-2 border-teal-600'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        <span
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleToggleComplete(lesson.id);
                          }}
                          className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border transition ${
                            isDone
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-slate-300 hover:border-teal-500'
                          }`}
                        >
                          {isDone ? <CheckCircle2 className="w-3.5 h-3.5" /> : null}
                        </span>

                        <span className="truncate flex-1">{lesson.title}</span>

                        <span className="text-slate-400 shrink-0">
                          {lesson.contentType === 'VIDEO' ? (
                            <Play className="w-3 h-3" />
                          ) : lesson.contentType === 'ASSESSMENT' ? (
                            <HelpCircle className="w-3 h-3" />
                          ) : lesson.contentType === 'AUDIO' ? (
                            <Music className="w-3 h-3" />
                          ) : (
                            <FileText className="w-3 h-3" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* Colonne droite : Lecteur de leçon & Espace d'apprentissage */}
        <main className="flex-1 p-4 lg:p-8 max-w-4xl mx-auto w-full space-y-6">
          {activeLesson ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 lg:p-8 shadow-xs space-y-6">
              {/* En-tête de la leçon */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md">
                    {activeLesson.contentType}
                  </span>
                  <h2 className="text-xl font-bold text-slate-900 mt-1">{activeLesson.title}</h2>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleComplete(activeLesson.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition shadow-xs ${
                    completedLessonIds.includes(activeLesson.id)
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-teal-600 text-white hover:bg-teal-700'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {completedLessonIds.includes(activeLesson.id)
                    ? 'Complété ✓'
                    : 'Marquer comme terminé'}
                </button>
              </div>

              {/* Média principal */}
              {activeLesson.contentType === 'VIDEO' && (
                <div className="aspect-video w-full bg-slate-900 rounded-xl overflow-hidden flex items-center justify-center text-white relative shadow-inner">
                  {activeLesson.videoUrl ? (
                    <video
                      src={activeLesson.videoUrl}
                      controls
                      className="w-full h-full object-cover"
                      poster={course.thumbnailUrl || undefined}
                    />
                  ) : (
                    <div className="text-center p-6 space-y-2">
                      <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center mx-auto text-teal-400">
                        <Play className="w-6 h-6 ml-0.5" />
                      </div>
                      <p className="text-xs text-slate-300">
                        Vidéo de la leçon prête pour diffusion
                      </p>
                    </div>
                  )}
                </div>
              )}

              {activeLesson.contentType === 'AUDIO' && (
                <div className="p-6 bg-teal-50/60 border border-teal-100 rounded-xl flex flex-col items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-teal-600 text-white flex items-center justify-center">
                    <Music className="w-6 h-6" />
                  </div>
                  <div className="text-xs font-semibold text-teal-900">{activeLesson.title}</div>
                  <audio controls className="w-full max-w-md">
                    <source src={activeLesson.audioUrl || ''} />
                  </audio>
                </div>
              )}

              {/* Évaluation / Quiz interactif */}
              {activeLesson.contentType === 'ASSESSMENT' &&
                activeLesson.assessmentJson?.questions && (
                  <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl space-y-5">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-teal-600" />
                      <h3 className="text-sm font-bold text-slate-900">
                        {activeLesson.assessmentJson.title || 'Évaluation des Connaissances'}
                      </h3>
                    </div>

                    <div className="space-y-4">
                      {activeLesson.assessmentJson.questions.map((q: any, qIdx: number) => {
                        const selectedOpt = quizAnswers[q.id];
                        return (
                          <div
                            key={q.id || qIdx}
                            className="p-4 bg-white border border-slate-200 rounded-xl space-y-2"
                          >
                            <p className="text-xs font-bold text-slate-900">
                              Question {qIdx + 1} : {q.question}
                            </p>
                            <div className="space-y-1.5 pt-1">
                              {q.options.map((opt: string, optIdx: number) => {
                                const isChosen = selectedOpt === optIdx;
                                const isCorrect = q.correctIndex === optIdx;

                                return (
                                  <button
                                    key={optIdx}
                                    type="button"
                                    onClick={() =>
                                      setQuizAnswers({ ...quizAnswers, [q.id]: optIdx })
                                    }
                                    className={`w-full text-left p-2.5 rounded-lg text-xs border transition ${
                                      quizSubmitted
                                        ? isCorrect
                                          ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold'
                                          : isChosen
                                            ? 'bg-red-50 border-red-300 text-red-900'
                                            : 'border-slate-200 text-slate-600'
                                        : isChosen
                                          ? 'bg-teal-50 border-teal-500 text-teal-900 font-semibold'
                                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                                    }`}
                                  >
                                    {opt}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setQuizSubmitted(true);
                          void handleToggleComplete(activeLesson.id);
                        }}
                        className="px-4 py-2 bg-teal-600 text-white text-xs font-bold rounded-xl hover:bg-teal-700 transition shadow-xs"
                      >
                        Valider mes réponses
                      </button>
                      {quizSubmitted && (
                        <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          Évaluation validée avec succès !
                        </span>
                      )}
                    </div>
                  </div>
                )}

              {/* Corps textuel riche de la leçon */}
              {activeLesson.bodyHtml && (
                <div
                  className="prose prose-slate prose-sm max-w-none text-xs leading-relaxed border-t border-slate-100 pt-6"
                  dangerouslySetInnerHTML={{ __html: activeLesson.bodyHtml }}
                />
              )}

              {/* Navigation Précédent / Suivant */}
              <div className="flex items-center justify-between pt-6 border-t border-slate-100">
                {prevLesson ? (
                  <button
                    type="button"
                    onClick={() => setSelectedLessonId(prevLesson.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Leçon précédente
                  </button>
                ) : (
                  <div />
                )}

                {nextLesson && (
                  <button
                    type="button"
                    onClick={() => setSelectedLessonId(nextLesson.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 transition shadow-xs"
                  >
                    Leçon suivante
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-slate-400 italic">Aucune leçon sélectionnée.</div>
          )}

          {/* Section Commentaires & Questions de la leçon */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 lg:p-8 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-teal-600" />
              Questions & Échanges ({lessonComments.length})
            </h3>

            {/* Formulaire nouveau commentaire */}
            <form
              onSubmit={handleAddComment}
              className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200"
            >
              <input
                type="text"
                placeholder="Votre nom ou prénom"
                value={commentAuthor}
                onChange={(e) => setCommentAuthor(e.target.value)}
                className="w-full text-xs px-3 py-1.5 border border-slate-200 rounded-lg outline-none focus:border-teal-500 bg-white"
              />
              <textarea
                placeholder="Posez votre question sur cette leçon..."
                rows={3}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                className="w-full text-xs p-3 border border-slate-200 rounded-lg outline-none focus:border-teal-500 bg-white"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submittingComment || !commentText.trim()}
                  className="px-4 py-2 bg-teal-600 text-white text-xs font-bold rounded-xl hover:bg-teal-700 transition flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submittingComment ? 'Publication...' : 'Publier mon commentaire'}
                </button>
              </div>
            </form>

            {/* Fil des commentaires */}
            <div className="space-y-3 divide-y divide-slate-100">
              {lessonComments.length === 0 ? (
                <p className="text-xs text-slate-400 italic pt-2">
                  Soyez le premier à poser une question ou à partager vos retours sur cette leçon.
                </p>
              ) : (
                lessonComments.map((cm) => (
                  <div key={cm.id} className="pt-3 first:pt-0 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900">{cm.authorName}</span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(cm.createdAt).toLocaleDateString('fr-FR')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{cm.body}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
