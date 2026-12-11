'use client';

import { useState } from 'react';
import {
  ShoppingBag,
  Download,
  CheckCircle2,
  BookOpen,
  Video,
  Loader2,
  Sparkles,
  ExternalLink,
  Award,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import {
  MEMBERSHIPS_TEMPLATES_CATALOG,
  type CourseTemplateItem,
} from '@/lib/syncrolum/memberships/templates-catalog';

interface MarketplaceViewProps {
  onOpenCourse?: (courseId: string) => void;
  onRefreshCourses?: () => void;
}

export function MarketplaceView({ onOpenCourse, onRefreshCourses }: MarketplaceViewProps) {
  const { toast } = useToast();
  const [importingId, setImportingId] = useState<string | null>(null);
  const [importedCourses, setImportedCourses] = useState<
    Record<string, { id: string; title: string }>
  >({});

  async function handleImportTemplate(template: CourseTemplateItem) {
    setImportingId(template.id);
    try {
      const res = await api<{
        success: boolean;
        product: { id: string; title: string; slug: string };
        offer: { id: string; slug: string; title: string };
        credentialTemplate: { id: string; title: string };
      }>('/api/syncrolum/memberships/marketplace/import', {
        method: 'POST',
        body: JSON.stringify({
          templateId: template.id,
        }),
      });

      if (res?.product) {
        setImportedCourses((prev) => ({
          ...prev,
          [template.id]: { id: res.product.id, title: res.product.title },
        }));
        toast(
          `Formation « ${template.title} » importée avec succès avec son offre et son certificat !`,
          'success',
        );
        onRefreshCourses?.();
      }
    } catch (err: any) {
      console.error(err);
      toast(err?.message || 'Erreur lors de l’importation de la formation.', 'error');
    } finally {
      setImportingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-teal-50 via-emerald-50 to-teal-50 border border-teal-200/70 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-teal-100 text-teal-800 border border-teal-200">
              <Sparkles className="w-3 h-3 text-teal-600" />
              Catalogue Clés en Main Syncrolum
            </span>
            <h3 className="text-lg font-bold text-slate-900 mt-2 flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-teal-600" />
              Marketplace & Bibliothèque de Modèles de Formation
            </h3>
            <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
              Importez en 1 clic des formations complètes avec modules, leçons riches en français,
              évaluations, fiches de suivi, offres commerciales et modèles de certificats officiels.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {MEMBERSHIPS_TEMPLATES_CATALOG.map((tpl) => {
          const totalLessons = tpl.categories.reduce((sum, c) => sum + c.lessons.length, 0);
          const alreadyImported = importedCourses[tpl.id];

          return (
            <div
              key={tpl.id}
              className="bg-white border border-slate-200 rounded-2xl p-6 hover:border-teal-500 hover:shadow-md transition flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 uppercase border border-teal-100">
                    {tpl.category}
                  </span>
                  <span className="text-[11px] bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full font-semibold">
                    {tpl.badge}
                  </span>
                </div>

                <h4 className="text-base font-bold text-slate-900 leading-snug">{tpl.title}</h4>
                <p className="text-xs text-slate-600 leading-relaxed">{tpl.description}</p>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-2 border-t border-slate-100">
                  <span className="flex items-center gap-1.5 font-medium">
                    <BookOpen className="w-3.5 h-3.5 text-teal-600" />
                    {tpl.categories.length} modules
                  </span>
                  <span className="flex items-center gap-1.5 font-medium">
                    <Video className="w-3.5 h-3.5 text-teal-600" />
                    {totalLessons} leçons riches
                  </span>
                  <span className="flex items-center gap-1.5 font-medium">
                    <Award className="w-3.5 h-3.5 text-teal-600" />
                    Certificat inclus
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-100">
                  Gratuit • Inclus dans votre compte
                </span>

                {alreadyImported ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Importé
                    </span>
                    {onOpenCourse && (
                      <button
                        type="button"
                        onClick={() => onOpenCourse(alreadyImported.id)}
                        className="px-3 py-1.5 bg-teal-600 text-white text-xs font-semibold rounded-lg hover:bg-teal-700 transition flex items-center gap-1 shadow-sm"
                      >
                        Ouvrir la formation
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleImportTemplate(tpl)}
                    disabled={importingId === tpl.id}
                    className="px-4 py-2 bg-teal-600 text-white text-xs font-semibold rounded-xl hover:bg-teal-700 transition flex items-center gap-2 shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    {importingId === tpl.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    Importer dans mes cours
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
