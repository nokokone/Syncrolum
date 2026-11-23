'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Settings,
  ArrowLeft,
  Zap,
  Globe,
  Sliders,
  Sparkles,
  Save,
  CheckCircle2,
  ShieldCheck,
  Cpu,
} from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';

export function AIStudioSettingsClient({ locale }: { locale: string }) {
  const router = useRouter();
  const { toast } = useToast();

  const [saving, setSaving] = useState(false);
  const [selectedModel, setSelectedModel] = useState('gemini-2.5-flash');
  const [defaultBrandColor, setDefaultBrandColor] = useState('#0d9488');
  const [defaultDomain, setDefaultDomain] = useState('mon-entreprise.syncrolum.ai');
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true);

  async function handleSave() {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      toast('Paramètres AI Studio enregistrés avec succès !', 'success');
    }, 400);
  }

  return (
    <div className="p-6 lg:p-10 max-w-5xl mx-auto space-y-8">
      {/* Header */}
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
            Paramètres de Syncrolum AI Studio
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configurez vos quotas, modèles d&apos;IA, domaines et directives visuelles par défaut.
          </p>
        </div>
      </div>

      <div className="space-y-6">
        {/* Card 1: Quotas & Crédits */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Quotas & Crédits IA</h3>
              <p className="text-xs text-slate-500">Suivez votre consommation mensuelle de génération et retouche</p>
            </div>
          </div>

          <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-teal-950 uppercase tracking-wider">
                Plan Entreprise Inclus
              </p>
              <p className="text-xl font-black text-teal-800 mt-0.5">
                998 / 1 000 Crédits Disponibles
              </p>
              <p className="text-[11px] text-teal-700 mt-1">
                Renouvellement automatique le 1er du mois prochain.
              </p>
            </div>

            <button
              type="button"
              onClick={() => toast('Redirection vers la gestion de votre forfait...', 'info')}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 transition shadow-2xs"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>Acheter des Crédits</span>
            </button>
          </div>
        </div>

        {/* Card 2: AI Engine Model */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Moteur d&apos;Intelligence Artificielle</h3>
              <p className="text-xs text-slate-500">Choisissez le grand modèle de langage pour la génération de code et de contenu</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                id: 'gemini-2.5-flash',
                name: 'Gemini 2.5 Flash',
                desc: 'Ultra-rapide (5-8s), optimal pour la majorité des projets et révisions.',
                tag: 'Recommandé',
              },
              {
                id: 'gemini-2.5-pro',
                name: 'Gemini 2.5 Pro',
                desc: 'Raisonnement complexe et architectures multi-pages avancées.',
                tag: 'Précis',
              },
              {
                id: 'claude-3.5-sonnet',
                name: 'Claude 3.5 Sonnet',
                desc: 'Excellence rédactionnelle et créative pour copywriting haut de gamme.',
                tag: 'Avancé',
              },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedModel(m.id)}
                className={`flex flex-col justify-between p-4 rounded-xl border text-left transition-all ${
                  selectedModel === m.id
                    ? 'border-teal-600 bg-teal-50/40 ring-1 ring-teal-200'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-900">{m.name}</h4>
                    <span className="rounded-md bg-teal-100 text-teal-800 px-1.5 py-0.5 text-[9px] font-bold">
                      {m.tag}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600 leading-relaxed">{m.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Card 3: Brand Defaults */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <Sliders className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Directives Visuelles par Défaut</h3>
              <p className="text-xs text-slate-500">Couleur et police appliquées aux nouvelles expériences créées</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Couleur de Marque Principale :
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={defaultBrandColor}
                  onChange={(e) => setDefaultBrandColor(e.target.value)}
                  className="h-9 w-9 rounded-lg border border-slate-200 p-0.5 cursor-pointer"
                />
                <input
                  type="text"
                  value={defaultBrandColor}
                  onChange={(e) => setDefaultBrandColor(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono uppercase focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Sous-domaine Syncrolum par Défaut :
              </label>
              <div className="flex items-center">
                <input
                  type="text"
                  value={defaultDomain}
                  onChange={(e) => setDefaultDomain(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-2">
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-teal-700 transition shadow-xs disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>Enregistrer les Paramètres</span>
          </button>
        </div>
      </div>
    </div>
  );
}
