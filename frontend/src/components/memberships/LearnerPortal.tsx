'use client';

import { useState } from 'react';
import { parseVideoEmbedUrl, formatDuration } from '@/lib/syncrolum/memberships/utils';
import {
  CheckCircle2,
  Circle,
  FileText,
  Download,
  Menu,
  X,
  Sparkles,
  Send,
  Loader2,
  BookOpen,
  Award,
} from 'lucide-react';

export interface PortalLesson {
  id: string;
  moduleId: string;
  title: string;
  position: number;
  videoProvider: string;
  videoUrl: string | null;
  durationSec: number;
  contentMd: string | null;
  attachmentUrl: string | null;
  isFreePreview: boolean;
}

export interface PortalModule {
  id: string;
  title: string;
  position: number;
  lessons: PortalLesson[];
}

export interface PortalCourse {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  thumbnailUrl: string | null;
  orgName: string;
  orgSlug: string;
  modules: PortalModule[];
}

interface LearnerPortalProps {
  course: PortalCourse;
  contactName: string;
  accessToken: string;
  initialCompletedLessonIds: string[];
}

export function LearnerPortal({
  course,
  contactName,
  accessToken,
  initialCompletedLessonIds,
}: LearnerPortalProps) {
  const allLessons = course.modules.flatMap((m) => m.lessons);

  // Déterminer la première leçon active : la première non terminée, ou la première du cours
  const firstUnfinished =
    allLessons.find((l) => !initialCompletedLessonIds.includes(l.id)) || allLessons[0];

  const [activeLessonId, setActiveLessonId] = useState<string>(
    firstUnfinished ? firstUnfinished.id : '',
  );
  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>(initialCompletedLessonIds);
  const [markingProgress, setMarkingProgress] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Mini-Chat Coach IA
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<
    Array<{ role: 'user' | 'assistant'; text: string }>
  >([
    {
      role: 'assistant',
      text: `Bonjour ${contactName} ! Je suis ton Coach Duplication IA. Si tu as une question sur cette leçon ou sur les objections de tes prospects, pose-la moi ici !`,
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  const activeLesson = allLessons.find((l) => l.id === activeLessonId) || allLessons[0];
  const activeModule = course.modules.find((m) => m.id === activeLesson?.moduleId);

  const totalLessons = allLessons.length;
  const completedCount = completedLessonIds.length;
  const progressPercent = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;
  const isCompleted = activeLesson ? completedLessonIds.includes(activeLesson.id) : false;

  async function handleToggleComplete(lessonId: string, currentCompleted: boolean) {
    setMarkingProgress(true);
    const newCompleted = !currentCompleted;

    try {
      const res = await fetch('/api/public/memberships/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lessonId,
          completed: newCompleted,
          token: accessToken,
        }),
      });

      if (res.ok) {
        if (newCompleted) {
          setCompletedLessonIds((prev) => [...prev, lessonId]);

          // Passer automatiquement à la leçon suivante si disponible
          const currentIndex = allLessons.findIndex((l) => l.id === lessonId);
          const nextLesson = allLessons[currentIndex + 1];
          if (nextLesson) {
            setActiveLessonId(nextLesson.id);
          }
        } else {
          setCompletedLessonIds((prev) => prev.filter((id) => id !== lessonId));
        }
      }
    } catch {
      // Ignorer
    } finally {
      setMarkingProgress(false);
    }
  }

  async function handleSendMessage(textToSend?: string) {
    const q = textToSend || chatInput;
    if (!q.trim() || chatLoading) return;

    const userMsg = q.trim();
    setChatMessages((prev) => [...prev, { role: 'user', text: userMsg }]);
    setChatInput('');
    setChatLoading(true);

    try {
      // Simulation coach duplication avec réponse contextuelle MLM
      const reply = generateCoachReply(userMsg, activeLesson?.title || '');
      setTimeout(() => {
        setChatMessages((prev) => [...prev, { role: 'assistant', text: reply }]);
        setChatLoading(false);
      }, 700);
    } catch {
      setChatLoading(false);
    }
  }

  function generateCoachReply(question: string, currentLesson: string): string {
    const q = question.toLowerCase();
    if (q.includes('arnaque') || q.includes('pyramide')) {
      return `Excellente question ! Quand un prospect demande « Est-ce une arnaque pyramidale ? », ne te justifie pas. Réponds simplement avec assurance :\n\n« Je comprends ta préoccupation ! Dans un système pyramidal illégal, il n'y a aucun produit réel et seuls les premiers gagnent. Ici, nous distribuons des produits physiques de santé certifiés, et tes gains dépendent uniquement de tes ventes et de ton équipe. Veux-tu tester un produit ? »`;
    }
    if (q.includes('prix') || q.includes('cher')) {
      return `Face à l'objection du prix (« C'est trop cher »), ramène toujours le coût à l'avantage quotidien :\n\n« Je comprends parfaitement. Cependant, ce pack te revient à moins de 500 XOF par jour pour retrouver ton énergie et perdre du poids durablement. Combien dépenses-tu actuellement chaque jour pour ton bien-être ? »`;
    }
    if (q.includes('temps') || q.includes('occupé')) {
      return `Pour un prospect qui manque de temps :\n\n« C'est justement pour les personnes très occupées comme toi que ce modèle est idéal : 1 heure par jour suffit en suivant les scripts WhatsApp de notre Plan 48h. As-tu 15 minutes ce soir à 19h ? »`;
    }
    return `Concernant « ${currentLesson} » : applique exactement la méthode enseignée dans la vidéo. Fais ta liste de 20 contacts chauds et envoie le script vocal WhatsApp sans chercher à convaincre, juste pour susciter la curiosité !`;
  }

  return (
    <div className="flex h-screen flex-col bg-ink-900 text-white overflow-hidden">
      {/* Top Navbar */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-ink-800 bg-ink-950 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="rounded p-1.5 text-ink-300 hover:bg-ink-800 hover:text-white lg:hidden"
            aria-label="Programme du cours"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-400">
              {course.orgName}
            </span>
            <h1 className="text-sm font-bold text-white line-clamp-1">{course.title}</h1>
          </div>
        </div>

        {/* Barre de progression globale */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:block text-right">
            <span className="text-xs text-ink-300">
              {completedCount}/{totalLessons} terminées
            </span>
            <div className="h-1.5 w-28 rounded-full bg-ink-800 overflow-hidden mt-0.5">
              <div
                className="h-full rounded-full bg-success transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
          <span className="rounded-full bg-success/20 px-2.5 py-0.5 text-xs font-bold text-success">
            {progressPercent}%
          </span>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Colonne Principale : Vidéo & Contenu */}
        <main className="flex-1 overflow-y-auto bg-ink-900 pb-24">
          <div className="mx-auto max-w-4xl p-4 sm:p-6 space-y-6">
            {/* Lecteur Vidéo */}
            <div className="rounded-xl overflow-hidden border border-ink-800 bg-black shadow-2xl aspect-video relative flex items-center justify-center">
              {activeLesson?.videoUrl ? (
                activeLesson.videoProvider === 'YOUTUBE' ||
                activeLesson.videoProvider === 'VIMEO' ? (
                  <iframe
                    src={
                      parseVideoEmbedUrl(activeLesson.videoProvider, activeLesson.videoUrl) || ''
                    }
                    className="w-full h-full"
                    allowFullScreen
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  />
                ) : (
                  <video
                    src={activeLesson.videoUrl}
                    controls
                    playsInline
                    className="w-full h-full object-contain"
                  />
                )
              ) : (
                <div className="flex flex-col items-center justify-center p-8 text-center text-ink-400">
                  <BookOpen className="h-12 w-12 text-ink-600 mb-2" />
                  <p className="text-sm font-medium">Session de lecture & scripts à copier</p>
                  <p className="text-xs text-ink-500 mt-1">
                    Consultez les notes et ressources ci-dessous.
                  </p>
                </div>
              )}
            </div>

            {/* En-tête Leçon & Action Complétion */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink-800 pb-5">
              <div>
                {activeModule && (
                  <span className="text-xs font-semibold uppercase tracking-wider text-brand-400">
                    {activeModule.title}
                  </span>
                )}
                <h2 className="text-xl font-bold text-white mt-0.5">
                  {activeLesson?.title || 'Sélectionnez une leçon'}
                </h2>
                {activeLesson?.durationSec ? (
                  <p className="text-xs text-ink-400 mt-1">
                    Durée : {formatDuration(activeLesson.durationSec)}
                  </p>
                ) : null}
              </div>

              {activeLesson && (
                <button
                  type="button"
                  onClick={() => handleToggleComplete(activeLesson.id, isCompleted)}
                  disabled={markingProgress}
                  className={`btn gap-2 font-semibold transition-all ${
                    isCompleted
                      ? 'bg-success text-white hover:bg-success/90 border-transparent'
                      : 'bg-brand-600 text-white hover:bg-brand-500 border-transparent shadow-lg shadow-brand-900/40'
                  }`}
                >
                  {markingProgress ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : isCompleted ? (
                    <CheckCircle2 className="h-4 w-4 text-white" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 opacity-70" />
                  )}
                  <span>
                    {isCompleted ? 'Leçon terminée !' : 'Marquer comme terminé & Suivante'}
                  </span>
                </button>
              )}
            </div>

            {/* Félicitations de Fin */}
            {progressPercent === 100 && (
              <div className="flex items-center gap-4 rounded-xl border border-success/40 bg-success/10 p-5 text-success">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-success/20">
                  <Award className="h-6 w-6 text-success" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-white">Félicitations {contactName} !</h3>
                  <p className="text-xs text-success-200 mt-0.5">
                    Tu as validé 100 % de cette formation. Passe dès maintenant à l'action sur le
                    terrain !
                  </p>
                </div>
              </div>
            )}

            {/* Support PDF téléchargeable */}
            {activeLesson?.attachmentUrl && (
              <div className="flex items-center justify-between rounded-lg border border-brand-500/30 bg-brand-950/40 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-500/20 text-brand-400">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-white">Document ressource (PDF)</h4>
                    <p className="text-xs text-ink-400">
                      Support à télécharger pour vos prospections.
                    </p>
                  </div>
                </div>
                <a
                  href={activeLesson.attachmentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="btn btn-secondary h-9 text-xs gap-1.5 border-brand-500/30 text-brand-300 hover:bg-brand-900/30"
                >
                  <Download className="h-4 w-4" />
                  <span>Télécharger</span>
                </a>
              </div>
            )}

            {/* Notes & Scripts Markdown */}
            {activeLesson?.contentMd && (
              <div className="rounded-xl border border-ink-800 bg-ink-950/60 p-6 space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-400">
                  Scripts à copier & Synthèse
                </h3>
                <div className="prose prose-invert prose-sm max-w-none text-ink-200 leading-relaxed whitespace-pre-wrap selection:bg-brand-600">
                  {activeLesson.contentMd}
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Sidebar Programme (Drawer mobile ou panneau desktop) */}
        <aside
          className={`fixed inset-y-14 right-0 z-30 w-80 bg-ink-950 border-l border-ink-800 p-4 overflow-y-auto transition-transform lg:static lg:inset-auto lg:translate-x-0 ${
            menuOpen ? 'translate-x-0 shadow-2xl' : 'translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="flex items-center justify-between border-b border-ink-800 pb-3 mb-4">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-brand-400" />
              <span>Programme de formation</span>
            </h3>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="rounded p-1 text-ink-400 hover:text-white lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-4">
            {course.modules.map((mod, modIdx) => (
              <div key={mod.id} className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-ink-400 px-2 py-1">
                  Module {modIdx + 1} : {mod.title}
                </p>

                <div className="space-y-0.5">
                  {mod.lessons.map((lesson) => {
                    const isLessonActive = lesson.id === activeLessonId;
                    const isLessonDone = completedLessonIds.includes(lesson.id);

                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => {
                          setActiveLessonId(lesson.id);
                          setMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg p-2.5 text-left text-xs transition-colors ${
                          isLessonActive
                            ? 'bg-brand-600 text-white font-semibold'
                            : 'text-ink-300 hover:bg-ink-900 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          {isLessonDone ? (
                            <CheckCircle2
                              className={`h-4 w-4 shrink-0 ${
                                isLessonActive ? 'text-white' : 'text-success'
                              }`}
                            />
                          ) : (
                            <Circle
                              className={`h-4 w-4 shrink-0 ${
                                isLessonActive ? 'text-white/60' : 'text-ink-600'
                              }`}
                            />
                          )}
                          <span className="line-clamp-1">{lesson.title}</span>
                        </div>
                        {lesson.durationSec > 0 && (
                          <span
                            className={`font-mono text-[10px] shrink-0 ${
                              isLessonActive ? 'text-white/80' : 'text-ink-500'
                            }`}
                          >
                            {formatDuration(lesson.durationSec)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>

      {/* Bouton Flottant : Coach IA Duplication */}
      <div className="fixed bottom-5 right-5 z-40">
        <button
          type="button"
          onClick={() => setAiDrawerOpen(!aiDrawerOpen)}
          className="flex items-center gap-2 rounded-full bg-brand-600 px-4 py-2.5 font-semibold text-xs text-white shadow-xl shadow-brand-900/50 hover:bg-brand-500 transition-transform active:scale-95"
        >
          <Sparkles className="h-4 w-4 text-brand-200" />
          <span>Poser une question au Coach IA</span>
        </button>
      </div>

      {/* Mini-Chat Drawer Coach IA */}
      {aiDrawerOpen && (
        <div className="fixed bottom-20 right-5 z-50 w-96 max-w-[calc(100vw-2.5rem)] rounded-2xl border border-ink-800 bg-ink-950 shadow-2xl overflow-hidden flex flex-col h-[480px]">
          {/* Header Drawer */}
          <div className="flex items-center justify-between border-b border-ink-800 bg-ink-900 px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-white">
                <Sparkles className="h-3.5 w-3.5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white">Coach Duplication MLM</h4>
                <p className="text-[10px] text-ink-400">Réponses instantanées sur tes objections</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAiDrawerOpen(false)}
              className="rounded p-1 text-ink-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Quick Suggestions */}
          <div className="flex gap-1.5 p-2.5 overflow-x-auto border-b border-ink-800/60 bg-ink-900/50">
            {['Objection : Arnaque ?', 'Objection : Trop cher ?', 'Objection : Pas le temps ?'].map(
              (s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleSendMessage(s)}
                  className="shrink-0 rounded-full border border-ink-700 bg-ink-800 px-2.5 py-1 text-[10px] text-ink-300 hover:border-brand-500 hover:text-white"
                >
                  {s}
                </button>
              ),
            )}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs">
            {chatMessages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl p-3 leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-brand-600 text-white rounded-br-none'
                      : 'bg-ink-900 text-ink-200 border border-ink-800 rounded-bl-none whitespace-pre-wrap'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {chatLoading && (
              <div className="flex justify-start">
                <div className="rounded-xl bg-ink-900 p-3 text-ink-400 border border-ink-800 flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-400" />
                  <span className="text-[11px]">Le Coach réfléchit...</span>
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2 border-t border-ink-800 p-2.5 bg-ink-900"
          >
            <input
              type="text"
              placeholder="Pose ta question au coach..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              className="flex-1 rounded-lg border border-ink-700 bg-ink-950 px-3 py-1.5 text-xs text-white placeholder-ink-500 focus:border-brand-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!chatInput.trim() || chatLoading}
              className="rounded-lg bg-brand-600 p-2 text-white hover:bg-brand-500 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
