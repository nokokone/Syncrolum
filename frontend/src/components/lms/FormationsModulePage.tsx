'use client';

import React, { useState } from 'react';
import { COURSES_DATA, LEARNERS_DATA } from '@/data/lmsMockData';
import { EidasQuizAssessment } from '@/components/lms/EidasQuizAssessment';
import { CoursePricingAndDunning } from '@/components/lms/CoursePricingAndDunning';
import { CommunityAndReminderHub } from '@/components/lms/CommunityAndReminderHub';

type ActiveTab = 'courses' | 'assessment' | 'pricing' | 'communities' | 'learners';

export default function FormationsModulePage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('courses');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredCourses = COURSES_DATA.filter(
    (course) =>
      course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      course.category.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#131b2e]">
      {/* Bandeau Contexte Sous-compte */}
      <div className="bg-[#0F172A] text-slate-300 px-6 py-1.5 text-xs flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 font-medium text-white">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            Sous-compte actif : Clinique Médicale Abidjan Nord (SUB-8821)
          </span>
          <span>|</span>
          <span>
            Passerelle SMTP : <code className="font-mono text-teal-300">relay.syncrolum.com</code>
          </span>
        </div>
        <span className="font-mono text-[11px] text-emerald-300">eIDAS & Qualiopi Actif</span>
      </div>

      <div className="max-w-[1600px] mx-auto p-6 space-y-6">
        {/* En-tête Global */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500">Croissance & IA / Formations & Espaces Membres</p>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Formations, Évaluation eIDAS, Tarification & Communautés
            </h1>
          </div>

          {/* Navigation des sous-modules */}
          <nav className="flex flex-wrap items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200 shadow-xs">
            {[
              { id: 'courses', label: 'Cours & Parcours (3)' },
              { id: 'assessment', label: 'Évaluation eIDAS (Quiz 2.6)' },
              { id: 'pricing', label: 'Tarification & Dunning' },
              { id: 'communities', label: 'Communautés & Rappel J+2' },
              { id: 'learners', label: 'Membres Inscrits (214)' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as ActiveTab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-[#00685f] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </header>

        {/* Onglet 1 : Catalogue des Formations */}
        {activeTab === 'courses' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                  Formations Actives
                </span>
                <div className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
                  3 parcours
                </div>
                <span className="text-xs text-slate-500">1 brouillon en cours d&apos;édition</span>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                  Membres Actifs
                </span>
                <div className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
                  214 apprenants
                </div>
                <span className="text-xs text-emerald-700 font-medium">+28 ce mois-ci</span>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                  Taux de Complétion
                </span>
                <div className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">71.4 %</div>
                <span className="text-xs text-[#00685f]">SLA conforme</span>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                  Certificats Émis
                </span>
                <div className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
                  148 délivrés
                </div>
                <span className="text-xs text-slate-500">Signature eIDAS SHA-256 vérifiée</span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher une formation ou une catégorie..."
                className="w-full max-w-sm h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {filteredCourses.map((course) => (
                <div
                  key={course.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between shadow-xs"
                >
                  <div className="p-4 bg-gradient-to-br from-slate-900 to-teal-950 text-white space-y-2">
                    <div className="flex items-center justify-between">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          course.status === 'published'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-slate-700 text-slate-300'
                        }`}
                      >
                        {course.status === 'published' ? 'Publié' : 'Brouillon'}
                      </span>
                      <span className="text-[11px] font-mono text-teal-300">{course.id}</span>
                    </div>
                    <p className="text-[11px] uppercase tracking-wider text-teal-300 font-semibold pt-2">
                      {course.category}
                    </p>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{course.title}</h3>
                      <p className="text-xs text-slate-500 mt-1">
                        {course.modulesCount} modules • {course.lessonsCount} leçons •{' '}
                        <strong className="text-slate-700">{course.enrolledCount} inscrits</strong>
                      </p>
                      <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                        {course.description}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-slate-500">Progression moyenne</span>
                        <span className="font-semibold text-slate-900 tabular-nums">
                          {course.avgCompletion} %
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#00685f] rounded-full"
                          style={{ width: `${course.avgCompletion}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{course.instructorName}</span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('assessment')}
                      className="text-[#00685f] hover:underline font-semibold"
                    >
                      Ouvrir l&apos;évaluation →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Onglet 2 : Évaluation Certifiante eIDAS */}
        {activeTab === 'assessment' && (
          <EidasQuizAssessment onBackToCourse={() => setActiveTab('courses')} />
        )}

        {/* Onglet 3 : Tarification, Passerelles, Dunning & Facturation DGI */}
        {activeTab === 'pricing' && <CoursePricingAndDunning />}

        {/* Onglet 4 : Communautés, Salons & Rappel WhatsApp J+2 */}
        {activeTab === 'communities' && <CommunityAndReminderHub />}

        {/* Onglet 5 : Annuaire des Membres Inscrits */}
        {activeTab === 'learners' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Annuaire & Traçabilité des Membres Inscrits (214)
                </h2>
                <p className="text-xs text-slate-500">
                  Registre d&apos;audit certifié non modifiable (eIDAS SHA-256)
                </p>
              </div>
              <span className="font-mono text-xs text-slate-500">
                REGISTRE_ID: 9a4f-88b1-sync-v2
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 uppercase text-[11px] border-b border-slate-200">
                    <th className="py-2.5 px-4">Apprenant</th>
                    <th className="py-2.5 px-3">Formation & Cohorte</th>
                    <th className="py-2.5 px-3">Progression</th>
                    <th className="py-2.5 px-3">XP & Niveau</th>
                    <th className="py-2.5 px-3">Salons</th>
                    <th className="py-2.5 px-4 text-right">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {LEARNERS_DATA.map((learner) => (
                    <tr key={learner.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">
                          {learner.fullName}{' '}
                          <span className="font-mono text-[10px] text-slate-400">{learner.id}</span>
                        </div>
                        <div className="text-slate-500">{learner.email}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-800">{learner.courseTitle}</div>
                        <div className="text-slate-500">{learner.cohort}</div>
                      </td>
                      <td className="py-3 px-3 tabular-nums">
                        <div className="font-semibold text-slate-900">
                          {learner.progressPercent} % ({learner.completedLessons}/
                          {learner.totalLessons})
                        </div>
                      </td>
                      <td className="py-3 px-3 tabular-nums">
                        <div className="font-semibold text-slate-900">{learner.xp} XP</div>
                        <div className="text-slate-500">{learner.levelLabel}</div>
                      </td>
                      <td className="py-3 px-3">
                        {learner.channels.join(', ')} ({learner.postsCount})
                      </td>
                      <td className="py-3 px-4 text-right">
                        {learner.isCertifiedEidas ? (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            ✓ Certifié eIDAS
                          </span>
                        ) : (
                          <span className="text-emerald-700 font-medium">
                            Actif ({learner.lastAccess})
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
