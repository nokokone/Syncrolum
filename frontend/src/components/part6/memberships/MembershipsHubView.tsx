/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState } from 'react';
import {
  GraduationCap,
  Users,
  Award,
  BookOpen,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowUpRight,
  TrendingUp,
  CreditCard,
  Building2,
  ChevronRight,
  Layers,
  Settings,
  ShieldCheck,
  FolderKanban,
  FileSpreadsheet,
} from 'lucide-react';
import type { CourseItem } from '@/types/part6';
import { MOCK_COURSES, MOCK_LEARNERS, MOCK_COMMUNITY_CHANNELS } from '@/lib/part6/mock-data';
import { CreateCourseModalStepByStep } from './CreateCourseModalStepByStep';
import { PricingDunningDgiView } from './PricingDunningDgiView';
import { LearnersDirectoryTable } from './LearnersDirectoryTable';

interface MembershipsHubViewProps {
  initialCourses?: CourseItem[];
  onOpenCourseDetail?: (course: CourseItem) => void;
  onOpenEvaluation?: (course: CourseItem) => void;
}

export function MembershipsHubView({
  initialCourses = MOCK_COURSES,
  onOpenCourseDetail,
  onOpenEvaluation,
}: MembershipsHubViewProps) {
  const [courses, setCourses] = useState<CourseItem[]>(initialCourses);
  const [activeTab, setActiveTab] = useState<
    'COURSES' | 'COMMUNITIES' | 'CERTIFICATES' | 'PRICING_DUNNING' | 'LEARNERS'
  >('COURSES');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const filteredCourses = courses.filter((c) => {
    const matchesSearch =
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.instructorName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = selectedCategory === 'ALL' || c.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  const categories = [
    'ALL',
    'Santé & Clinique',
    'Facturation & DGI',
    'Médical & Téléconsultation',
    'Management',
  ];

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      {/* 1. HEADER & KPIS FORMATION */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-primary px-2.5 py-0.5 bg-primary-surface rounded-full">
              LMS Certifiant Syncrolum™
            </span>
            <span className="text-xs font-mono text-text-tertiary">v2.4 Qualiopi</span>
          </div>
          <h1 className="text-2xl font-bold text-text-primary mt-1">Académie & Espaces Membres</h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Gestion des parcours certifiants, des cohortes, des tarifs et de la conformité eIDAS.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-sm flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Créer un parcours certifiant
          </button>
        </div>
      </div>

      {/* CARTES KPI HAUTE DENSITÉ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-border-subtle rounded-xl p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Apprenants Actifs</span>
            <span className="p-1.5 rounded-lg bg-primary-surface text-primary">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-text-primary">214</span>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
              +18% ce mois
            </span>
          </div>
          <p className="text-[11px] text-text-tertiary">Répartis sur 4 cohortes professionnelles</p>
        </div>

        <div className="bg-white border border-border-subtle rounded-xl p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Taux de Complétion</span>
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-emerald-700">89.2%</span>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
              Qualiopi C3.2
            </span>
          </div>
          <p className="text-[11px] text-text-tertiary">Évaluations et quiz validés à &gt;= 80%</p>
        </div>

        <div className="bg-white border border-border-subtle rounded-xl p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Revenus des Formations</span>
            <span className="p-1.5 rounded-lg bg-amber-50 text-amber-700">
              <CreditCard className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-text-primary">18 450 000</span>
            <span className="text-xs font-bold text-text-secondary">XOF</span>
          </div>
          <p className="text-[11px] text-text-tertiary">Via Wave Money CI & Stripe Connect</p>
        </div>

        <div className="bg-white border border-border-subtle rounded-xl p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Certificats eIDAS Émis</span>
            <span className="p-1.5 rounded-lg bg-blue-50 text-blue-700">
              <Award className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-text-primary">142</span>
            <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
              Scellés SHA-256
            </span>
          </div>
          <p className="text-[11px] text-text-tertiary">Horodatés et opposables juridiquement</p>
        </div>
      </div>

      {/* 2. BARRE D'ONGLETS PRINCIPAUX */}
      <div className="border-b border-border-subtle flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('COURSES')}
            className={`px-4 py-2.5 border-b-2 text-xs font-semibold transition-colors flex items-center gap-2 ${
              activeTab === 'COURSES'
                ? 'border-primary text-primary'
                : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Parcours & Formations ({courses.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('LEARNERS')}
            className={`px-4 py-2.5 border-b-2 text-xs font-semibold transition-colors flex items-center gap-2 ${
              activeTab === 'LEARNERS'
                ? 'border-primary text-primary'
                : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <Users className="w-4 h-4" />
            Annuaire Apprenants (214)
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('PRICING_DUNNING')}
            className={`px-4 py-2.5 border-b-2 text-xs font-semibold transition-colors flex items-center gap-2 ${
              activeTab === 'PRICING_DUNNING'
                ? 'border-primary text-primary'
                : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            Tarifs, Dunning & DGI
          </button>
        </div>
      </div>

      {/* 3. VUE ACTIVE */}
      {activeTab === 'COURSES' && (
        <div className="space-y-6">
          {/* Barre de Recherche & Filtres */}
          <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-3.5 rounded-xl border border-border-subtle">
            <div className="relative flex-1 min-w-[260px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary" />
              <input
                type="text"
                placeholder="Rechercher une formation, un formateur..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs pl-9 pr-3 py-2 rounded-lg border border-border-subtle focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 ${
                    selectedCategory === cat
                      ? 'bg-primary text-white'
                      : 'bg-surface-muted text-text-secondary hover:bg-slate-200/70'
                  }`}
                >
                  {cat === 'ALL' ? 'Tous les parcours' : cat}
                </button>
              ))}
            </div>
          </div>

          {/* GRILLE DES 4 PARCOURS CERTIFIANTS */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
            {filteredCourses.map((course) => (
              <div
                key={course.id}
                className="bg-white border border-border-subtle rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  {/* Image & Badge Certification */}
                  <div className="h-44 bg-slate-900 relative overflow-hidden flex items-center justify-center">
                    <img
                      src={course.coverImageUrl}
                      alt={course.title}
                      className="w-full h-full object-cover opacity-80 hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 left-3 flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-primary text-white shadow-sm flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Certifiant eIDAS
                      </span>
                    </div>
                    <div className="absolute bottom-3 right-3">
                      <span className="px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold bg-black/60 text-white backdrop-blur-sm">
                        {course.durationLabel}
                      </span>
                    </div>
                  </div>

                  {/* Contenu Carte */}
                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between text-xs text-text-tertiary">
                      <span className="font-semibold text-primary">{course.category}</span>
                      <span>{course.level}</span>
                    </div>

                    <h3 className="text-base font-bold text-text-primary leading-snug">
                      {course.title}
                    </h3>

                    <div className="flex items-center gap-2 text-xs text-text-secondary">
                      <span>Formateur :</span>
                      <strong className="text-text-primary">{course.instructorName}</strong>
                      <span className="text-text-tertiary">·</span>
                      <span className="text-[11px] text-text-tertiary">
                        {course.instructorTitle}
                      </span>
                    </div>

                    {/* Jauge Complétion & Apprenants */}
                    <div className="pt-2 border-t border-border-subtle space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-text-secondary">
                          <strong>{course.enrolledCount}</strong> apprenants inscrits
                        </span>
                        <span className="font-semibold text-emerald-700">
                          {course.completionRatePct}% complétion
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-emerald-500 h-1.5 rounded-full"
                          style={{ width: `${course.completionRatePct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Pied de Carte Actions */}
                <div className="p-4 bg-slate-50 border-t border-border-subtle flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenCourseDetail && onOpenCourseDetail(course)}
                    className="px-3 py-1.5 rounded-lg border border-border-subtle bg-white text-xs font-semibold text-text-secondary hover:bg-slate-50 flex items-center gap-1.5"
                  >
                    Gérer modules ({course.modulesCount})
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenEvaluation && onOpenEvaluation(course)}
                    className="px-3.5 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
                  >
                    Lancer l&apos;évaluation eIDAS
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'LEARNERS' && <LearnersDirectoryTable />}

      {activeTab === 'PRICING_DUNNING' && <PricingDunningDgiView />}

      {/* MODALE CRÉATION DE FORMATION EN 4 ÉTAPES */}
      <CreateCourseModalStepByStep
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreateCourse={(newCourse) => {
          setCourses((prev) => [newCourse, ...prev]);
          setIsCreateModalOpen(false);
        }}
      />
    </div>
  );
}
