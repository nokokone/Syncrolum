'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  LayoutTemplate,
  ArrowLeft,
  Sparkles,
  Globe,
  Layers,
  Store,
  GraduationCap,
  Code2,
  Calendar,
  CheckCircle2,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

type TemplateItem = {
  id: string;
  name: string;
  niche: string;
  projectType: string;
  description: string;
  pagesCount: number;
  pages: Array<{ title: string; slug: string; isHomePage: boolean }>;
  features: string[];
};

export function TemplatesCatalogClient({ locale }: { locale: string }) {
  const router = useRouter();
  const { toast } = useToast();

  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<string>('ALL');
  const [applyingId, setApplyingId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchTemplates() {
      setLoading(true);
      try {
        const res = await api<{ templates?: TemplateItem[] }>('/api/syncrolum/ai-studio/templates');
        setTemplates(res?.templates || []);
      } catch {
        toast('Impossible de charger le catalogue des modèles.', 'error');
      } finally {
        setLoading(false);
      }
    }
    void fetchTemplates();
  }, [toast]);

  async function handleApplyTemplate(template: TemplateItem) {
    setApplyingId(template.id);
    try {
      const res = await api<{ success: boolean; projectId: string; slug: string }>(
        '/api/syncrolum/ai-studio/templates',
        {
          method: 'POST',
          body: {
            templateId: template.id,
            projectName: `${template.name} (${new Date().toLocaleDateString('fr-FR')})`,
          },
        }
      );

      if (res?.projectId) {
        toast('Modèle instancié avec succès ! Ouverture du studio...', 'success');
        router.push(`/${locale}/app/ai-studio/project/${res.projectId}`);
      }
    } catch {
      toast('Erreur lors de la création à partir du modèle.', 'error');
    } finally {
      setApplyingId(null);
    }
  }

  const filtered = templates.filter((t) => {
    if (filterType === 'ALL') return true;
    return t.projectType === filterType;
  });

  const typeIcons: Record<string, any> = {
    WEBSITE: Globe,
    FUNNEL: Layers,
    STORE: Store,
    MEMBERSHIP: GraduationCap,
    WEB_APP: Code2,
  };

  const typeLabels: Record<string, string> = {
    WEBSITE: 'Site Web',
    FUNNEL: 'Tunnel de Vente',
    STORE: 'Boutique E-Com',
    MEMBERSHIP: 'Espace Membres',
    WEB_APP: 'Application Métier',
  };

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push(`/${locale}/app/ai-studio`)}
            className="p-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Catalogue des Modèles Clés en Main
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              6 modèles professionnels haute-performance optimisés pour l&apos;Afrique et l&apos;international.
            </p>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {[
          { id: 'ALL', label: 'Tous les modèles' },
          { id: 'WEBSITE', label: 'Sites Web' },
          { id: 'FUNNEL', label: 'Tunnels de Vente' },
          { id: 'STORE', label: 'Boutiques' },
          { id: 'MEMBERSHIP', label: 'Espaces Membres' },
          { id: 'WEB_APP', label: 'Applications Métier' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterType(tab.id)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition whitespace-nowrap ${
              filterType === tab.id
                ? 'bg-teal-600 text-white shadow-2xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Templates Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-72 rounded-2xl border border-slate-200 bg-white p-5 animate-pulse space-y-4">
              <div className="h-4 bg-slate-200 rounded w-1/4" />
              <div className="h-6 bg-slate-200 rounded w-3/4" />
              <div className="h-20 bg-slate-100 rounded" />
              <div className="h-10 bg-slate-200 rounded" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((tpl) => {
            const Icon = typeIcons[tpl.projectType] || Globe;
            const isApplying = applyingId === tpl.id;

            return (
              <div
                key={tpl.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs hover:border-teal-400 hover:shadow-md transition-all space-y-4"
              >
                <div className="space-y-3.5">
                  {/* Badge & Type */}
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-800 border border-teal-200">
                      <Icon className="h-3.5 w-3.5 text-teal-600" />
                      <span>{typeLabels[tpl.projectType] || tpl.projectType}</span>
                    </span>

                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      {tpl.niche}
                    </span>
                  </div>

                  {/* Title & Desc */}
                  <div>
                    <h3 className="text-base font-bold text-slate-900 line-clamp-1">{tpl.name}</h3>
                    <p className="mt-1 text-xs text-slate-600 line-clamp-3 leading-relaxed">
                      {tpl.description}
                    </p>
                  </div>

                  {/* Features Pills */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {tpl.features.map((feat, idx) => (
                      <span
                        key={idx}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700"
                      >
                        ✓ {feat}
                      </span>
                    ))}
                  </div>

                  {/* Pages info */}
                  <div className="text-[11px] text-slate-500 border-t border-slate-100 pt-3">
                    <strong>{tpl.pagesCount} page{tpl.pagesCount > 1 ? 's' : ''} incluse{tpl.pagesCount > 1 ? 's' : ''} :</strong>{' '}
                    {tpl.pages.map((p) => p.title).join(', ')}
                  </div>
                </div>

                {/* Primary CTA Button */}
                <button
                  type="button"
                  disabled={isApplying}
                  onClick={() => handleApplyTemplate(tpl)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-700 transition shadow-xs disabled:opacity-50"
                >
                  {isApplying ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Instanciation du projet...</span>
                    </>
                  ) : (
                    <>
                      <span>Utiliser ce Modèle</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
