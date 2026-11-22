'use client';

import { useState } from 'react';
import {
  ShoppingBag,
  Download,
  CheckCircle2,
  BookOpen,
  Video,
  Loader2,
} from 'lucide-react';
import { api } from '@/lib/api';

interface MarketplaceViewProps {
  onCourseImported?: () => void;
}

export function MarketplaceView({ onCourseImported }: MarketplaceViewProps) {
  const [importingId, setImportingId] = useState<string | null>(null);
  const [importedSuccess, setImportedSuccess] = useState<string | null>(null);

  const templates = [
    {
      id: 'mlm-duplication',
      title: 'Blueprint Duplication MLM 48h',
      category: 'Marketing Relationnel',
      description: 'Programme complet de démarrage : liste de contacts, scripts de prospection et premier parrainage.',
      lessonsCount: 6,
      modulesCount: 2,
      blueprint: 'sprint',
      badge: 'Recommandé',
    },
    {
      id: 'sales-mastery',
      title: 'Bootcamp Ventes & Closing Haute Conversion',
      category: 'Vente & Prospection',
      description: 'Méthode pas-à-pas pour qualifier, présenter et conclure vos offres commerciales avec aisance.',
      lessonsCount: 12,
      modulesCount: 4,
      blueprint: 'marathon',
      badge: 'Populaire',
    },
    {
      id: 'vip-coaching',
      title: 'Académie Membership & Coaching VIP',
      category: 'Abonnement & Communauté',
      description: 'Espace d’orientation, masterclasses mensuelles et accès à la communauté privée.',
      lessonsCount: 4,
      modulesCount: 2,
      blueprint: 'membership',
      badge: 'Prêt à l’emploi',
    },
    {
      id: 'digital-creator',
      title: 'Personal Branding & Création de Contenu',
      category: 'Marketing Digital',
      description: 'Attirez des prospects qualifiés organiquement via les réseaux sociaux et la vidéo courte.',
      lessonsCount: 8,
      modulesCount: 3,
      blueprint: 'marathon',
      badge: 'Nouveau',
    },
  ];

  async function handleImportTemplate(template: typeof templates[0]) {
    setImportingId(template.id);
    try {
      await api('/api/syncrolum/memberships/products', {
        method: 'POST',
        body: JSON.stringify({
          title: template.title,
          description: template.description,
          blueprint: template.blueprint,
        }),
      });
      setImportedSuccess(template.id);
      setTimeout(() => setImportedSuccess(null), 3000);
      onCourseImported?.();
    } catch (err) {
      console.error(err);
    } finally {
      setImportingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <ShoppingBag className="w-4 h-4 text-teal-600" />
          Marketplace & Bibliothèque de Modèles Clés en Main
        </h3>
        <p className="text-xs text-slate-500">
          Déployez des formations et structures complètes en 1 clic pour votre organisation ou vos filleuls.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {templates.map((tpl) => (
          <div
            key={tpl.id}
            className="bg-white border border-slate-200 rounded-xl p-5 hover:border-teal-500 hover:shadow-md transition flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-teal-50 text-teal-700 uppercase">
                  {tpl.category}
                </span>
                <span className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-semibold">
                  {tpl.badge}
                </span>
              </div>

              <h4 className="text-sm font-bold text-slate-900">{tpl.title}</h4>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{tpl.description}</p>

              <div className="flex items-center gap-4 text-xs text-slate-400 mt-4">
                <span className="flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5 text-teal-600" />
                  {tpl.modulesCount} modules
                </span>
                <span className="flex items-center gap-1">
                  <Video className="w-3.5 h-3.5 text-teal-600" />
                  {tpl.lessonsCount} leçons
                </span>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-700">Inclus dans Syncrolum</span>

              {importedSuccess === tpl.id ? (
                <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Importé avec succès !
                </span>
              ) : (
                <button
                  onClick={() => handleImportTemplate(tpl)}
                  disabled={importingId === tpl.id}
                  className="px-3.5 py-1.5 bg-teal-600 text-white text-xs font-semibold rounded-lg hover:bg-teal-700 transition flex items-center gap-1.5 shadow-sm"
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
        ))}
      </div>
    </div>
  );
}
