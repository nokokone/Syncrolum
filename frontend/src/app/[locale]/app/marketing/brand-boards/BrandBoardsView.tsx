'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Palette,
  Sparkles,
  Type,
  Image as ImageIcon,
  Check,
  Copy,
  Trash2,
  Pencil,
  Plus,
  Loader2,
  Star,
  CheckCircle2,
  AlertCircle,
  X,
  ExternalLink,
} from 'lucide-react';

export type PresetKey =
  | 'BLANK'
  | 'EARTH'
  | 'LAGOON'
  | 'ELEMENTS'
  | 'TENDER'
  | 'DESERT'
  | 'DUSK'
  | 'COFFEE';

const PRESETS: Record<PresetKey, { label: string; colors: { name: string; hex: string }[] }> = {
  BLANK: {
    label: 'Blanc Classique',
    colors: [
      { name: 'Primaire', hex: '#0D9488' },
      { name: 'Secondaire', hex: '#0F766E' },
      { name: 'Accent', hex: '#F59E0B' },
      { name: 'Neutre Sombre', hex: '#0F172A' },
      { name: 'Neutre Clair', hex: '#F8FAFC' },
      { name: 'Succès', hex: '#10B981' },
      { name: 'Alerte', hex: '#F59E0B' },
      { name: 'Erreur', hex: '#EF4444' },
      { name: 'Fond', hex: '#FFFFFF' },
      { name: 'Surface', hex: '#F1F5F9' },
    ],
  },
  EARTH: {
    label: 'Terre & Nature',
    colors: [
      { name: 'Primaire', hex: '#2D6A4F' },
      { name: 'Secondaire', hex: '#40916C' },
      { name: 'Accent', hex: '#D4A373' },
      { name: 'Neutre Sombre', hex: '#1B4332' },
      { name: 'Neutre Clair', hex: '#FAEDCD' },
      { name: 'Succès', hex: '#52B788' },
      { name: 'Alerte', hex: '#E76F51' },
      { name: 'Erreur', hex: '#D62828' },
      { name: 'Fond', hex: '#FEFAE0' },
      { name: 'Surface', hex: '#CCD5AE' },
    ],
  },
  LAGOON: {
    label: 'Lagon Turquoise',
    colors: [
      { name: 'Primaire', hex: '#0077B6' },
      { name: 'Secondaire', hex: '#0096C7' },
      { name: 'Accent', hex: '#48CAE4' },
      { name: 'Neutre Sombre', hex: '#03045E' },
      { name: 'Neutre Clair', hex: '#CAF0F8' },
      { name: 'Succès', hex: '#06D6A0' },
      { name: 'Alerte', hex: '#FFD166' },
      { name: 'Erreur', hex: '#EF476F' },
      { name: 'Fond', hex: '#F4FAFC' },
      { name: 'Surface', hex: '#E2F3F8' },
    ],
  },
  ELEMENTS: {
    label: 'Éléments Minéraux',
    colors: [
      { name: 'Primaire', hex: '#334155' },
      { name: 'Secondaire', hex: '#475569' },
      { name: 'Accent', hex: '#38BDF8' },
      { name: 'Neutre Sombre', hex: '#0F172A' },
      { name: 'Neutre Clair', hex: '#F8FAFC' },
      { name: 'Succès', hex: '#22C55E' },
      { name: 'Alerte', hex: '#EAB308' },
      { name: 'Erreur', hex: '#F43F5E' },
      { name: 'Fond', hex: '#FFFFFF' },
      { name: 'Surface', hex: '#E2E8F0' },
    ],
  },
  TENDER: {
    label: 'Pastel & Douceur',
    colors: [
      { name: 'Primaire', hex: '#059669' },
      { name: 'Secondaire', hex: '#10B981' },
      { name: 'Accent', hex: '#F472B6' },
      { name: 'Neutre Sombre', hex: '#1F2937' },
      { name: 'Neutre Clair', hex: '#FDF2F8' },
      { name: 'Succès', hex: '#34D399' },
      { name: 'Alerte', hex: '#FBBF24' },
      { name: 'Erreur', hex: '#FB7185' },
      { name: 'Fond', hex: '#FFFFFF' },
      { name: 'Surface', hex: '#FCE7F3' },
    ],
  },
  DESERT: {
    label: 'Désert Chaud',
    colors: [
      { name: 'Primaire', hex: '#B45309' },
      { name: 'Secondaire', hex: '#D97706' },
      { name: 'Accent', hex: '#F59E0B' },
      { name: 'Neutre Sombre', hex: '#78350F' },
      { name: 'Neutre Clair', hex: '#FEF3C7' },
      { name: 'Succès', hex: '#10B981' },
      { name: 'Alerte', hex: '#F97316' },
      { name: 'Erreur', hex: '#DC2626' },
      { name: 'Fond', hex: '#FFFBEB' },
      { name: 'Surface', hex: '#FDE68A' },
    ],
  },
  DUSK: {
    label: 'Crépuscule & Nuit',
    colors: [
      { name: 'Primaire', hex: '#14B8A6' },
      { name: 'Secondaire', hex: '#0D9488' },
      { name: 'Accent', hex: '#06B6D4' },
      { name: 'Neutre Sombre', hex: '#0F172A' },
      { name: 'Neutre Clair', hex: '#1E293B' },
      { name: 'Succès', hex: '#10B981' },
      { name: 'Alerte', hex: '#F59E0B' },
      { name: 'Erreur', hex: '#EF4444' },
      { name: 'Fond', hex: '#090D16' },
      { name: 'Surface', hex: '#1E293B' },
    ],
  },
  COFFEE: {
    label: 'Café & Moka',
    colors: [
      { name: 'Primaire', hex: '#4A3B32' },
      { name: 'Secondaire', hex: '#6F4E37' },
      { name: 'Accent', hex: '#C29B38' },
      { name: 'Neutre Sombre', hex: '#2A1F1D' },
      { name: 'Neutre Clair', hex: '#F5EBE6' },
      { name: 'Succès', hex: '#2E7D32' },
      { name: 'Alerte', hex: '#ED6C02' },
      { name: 'Erreur', hex: '#D32F2F' },
      { name: 'Fond', hex: '#FAF6F0' },
      { name: 'Surface', hex: '#E8DED1' },
    ],
  },
};

const GOOGLE_FONTS = [
  'Inter',
  'Plus Jakarta Sans',
  'Poppins',
  'Montserrat',
  'Playfair Display',
  'Outfit',
  'Space Grotesk',
  'Roboto',
  'Open Sans',
  'Lato',
  'DM Sans',
];

interface BrandKitItem {
  id: string;
  name: string;
  presetStyle: PresetKey;
  logosJson: { logoLightUrl?: string; logoDarkUrl?: string; faviconUrl?: string };
  colorsJson: { name: string; hex: string }[];
  typographyJson: { headingFont: string; bodyFont: string };
  isDefault: boolean;
}

interface BrandVoiceItem {
  id: string;
  title: string;
  toneOfVoice: string;
  targetAudience: string | null;
  brandPromise: string | null;
  painPoints: string | null;
  whatBrandDoes: string | null;
  differentiator: string | null;
  isDefault: boolean;
}

export function BrandBoardsView() {
  const [activeTab, setActiveTab] = useState<'DESIGN_KIT' | 'BRAND_VOICE'>('DESIGN_KIT');
  const [loading, setLoading] = useState(true);

  // Kits
  const [kits, setKits] = useState<BrandKitItem[]>([]);
  const [currentKitId, setCurrentKitId] = useState<string | null>(null);
  const [kitName, setKitName] = useState('Kit de Marque Principal');
  const [presetStyle, setPresetStyle] = useState<PresetKey>('BLANK');
  const [colors, setColors] = useState<{ name: string; hex: string }[]>(PRESETS.BLANK.colors);
  const [headingFont, setHeadingFont] = useState('Inter');
  const [bodyFont, setBodyFont] = useState('Inter');
  const [logoLightUrl, setLogoLightUrl] = useState('');
  const [logoDarkUrl, setLogoDarkUrl] = useState('');
  const [faviconUrl, setFaviconUrl] = useState('');
  const [savingKit, setSavingKit] = useState(false);
  const [kitSavedToast, setKitSavedToast] = useState(false);

  // Voices
  const [voices, setVoices] = useState<BrandVoiceItem[]>([]);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [editingVoice, setEditingVoice] = useState<BrandVoiceItem | null>(null);
  const [voiceTitle, setVoiceTitle] = useState('');
  const [voiceTone, setVoiceTone] = useState('Professionnel et inspirant');
  const [voiceAudience, setVoiceAudience] = useState('');
  const [voicePromise, setVoicePromise] = useState('');
  const [voicePainPoints, setVoicePainPoints] = useState('');
  const [voiceWhatDoes, setVoiceWhatDoes] = useState('');
  const [voiceDiff, setVoiceDiff] = useState('');
  const [voiceIsDefault, setVoiceIsDefault] = useState(false);
  const [savingVoice, setSavingVoice] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [kitsRes, voicesRes] = await Promise.all([
        fetch('/api/syncrolum/marketing/brand-boards/kits'),
        fetch('/api/syncrolum/marketing/brand-boards/voices'),
      ]);

      if (kitsRes.ok) {
        const kData = await kitsRes.json();
        const items: BrandKitItem[] = kData.items || [];
        setKits(items);
        if (items.length > 0 && items[0]) {
          const k = items[0];
          setCurrentKitId(k.id);
          setKitName(k.name);
          setPresetStyle(k.presetStyle);
          setColors(k.colorsJson && k.colorsJson.length > 0 ? k.colorsJson : PRESETS.BLANK.colors);
          setHeadingFont(k.typographyJson?.headingFont || 'Inter');
          setBodyFont(k.typographyJson?.bodyFont || 'Inter');
          setLogoLightUrl(k.logosJson?.logoLightUrl || '');
          setLogoDarkUrl(k.logosJson?.logoDarkUrl || '');
          setFaviconUrl(k.logosJson?.faviconUrl || '');
        }
      }

      if (voicesRes.ok) {
        const vData = await voicesRes.json();
        setVoices(vData.items || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const applyPreset = (key: PresetKey) => {
    setPresetStyle(key);
    setColors(PRESETS[key].colors);
  };

  const handleColorChange = (index: number, newHex: string) => {
    setColors((prev) => {
      const copy = [...prev];
      const cur = copy[index];
      if (cur) {
        copy[index] = { name: cur.name, hex: newHex };
      }
      return copy;
    });
  };

  const handleSaveKit = async () => {
    setSavingKit(true);
    try {
      const payload = {
        name: kitName,
        presetStyle,
        colorsJson: colors,
        typographyJson: { headingFont, bodyFont },
        logosJson: { logoLightUrl, logoDarkUrl, faviconUrl },
        isDefault: true,
      };

      if (currentKitId) {
        await fetch(`/api/syncrolum/marketing/brand-boards/kits/${currentKitId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        const res = await fetch('/api/syncrolum/marketing/brand-boards/kits', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const data = await res.json();
          setCurrentKitId(data.item.id);
        }
      }
      setKitSavedToast(true);
      setTimeout(() => setKitSavedToast(false), 3000);
      void loadData();
    } finally {
      setSavingKit(false);
    }
  };

  // VOICES ACTIONS
  const handleOpenVoiceModal = (v?: BrandVoiceItem) => {
    if (v) {
      setEditingVoice(v);
      setVoiceTitle(v.title);
      setVoiceTone(v.toneOfVoice);
      setVoiceAudience(v.targetAudience || '');
      setVoicePromise(v.brandPromise || '');
      setVoicePainPoints(v.painPoints || '');
      setVoiceWhatDoes(v.whatBrandDoes || '');
      setVoiceDiff(v.differentiator || '');
      setVoiceIsDefault(v.isDefault);
    } else {
      setEditingVoice(null);
      setVoiceTitle('');
      setVoiceTone('Professionnel et inspirant');
      setVoiceAudience('');
      setVoicePromise('');
      setVoicePainPoints('');
      setVoiceWhatDoes('');
      setVoiceDiff('');
      setVoiceIsDefault(voices.length === 0);
    }
    setIsVoiceModalOpen(true);
  };

  const handleSaveVoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voiceTitle.trim()) return;
    setSavingVoice(true);
    try {
      const payload = {
        title: voiceTitle,
        toneOfVoice: voiceTone,
        targetAudience: voiceAudience || null,
        brandPromise: voicePromise || null,
        painPoints: voicePainPoints || null,
        whatBrandDoes: voiceWhatDoes || null,
        differentiator: voiceDiff || null,
        isDefault: voiceIsDefault,
      };

      if (editingVoice) {
        await fetch(`/api/syncrolum/marketing/brand-boards/voices/${editingVoice.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        await fetch('/api/syncrolum/marketing/brand-boards/voices', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }
      setIsVoiceModalOpen(false);
      void loadData();
    } finally {
      setSavingVoice(false);
    }
  };

  const handleCloneVoice = async (id: string) => {
    try {
      await fetch(`/api/syncrolum/marketing/brand-boards/voices/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'CLONE' }),
      });
      void loadData();
    } catch {
      alert('Erreur lors du clonage');
    }
  };

  const handleDeleteVoice = async (id: string) => {
    if (!confirm('Supprimer cette voix de marque ?')) return;
    try {
      await fetch(`/api/syncrolum/marketing/brand-boards/voices/${id}`, { method: 'DELETE' });
      void loadData();
    } catch {
      alert('Erreur lors de la suppression');
    }
  };

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-teal-50 border border-teal-200 text-teal-700">
              <Palette className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Brand Boards & Voix de Marque IA</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Harmonisez votre identité graphique (logos, 10 couleurs, Google Fonts) et configurez
            votre voix de marque injectée automatiquement dans les modèles d&apos;emails, le Social
            Planner et les tunnels.
          </p>
        </div>

        {/* Boutons d'onglets */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('DESIGN_KIT')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'DESIGN_KIT'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>Design Kit (Identité Visuelle)</span>
          </button>
          <button
            onClick={() => setActiveTab('BRAND_VOICE')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'BRAND_VOICE'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Brand Voice ({voices.length})</span>
          </button>
        </div>
      </div>

      {/* CONTENU ONGLET 1: DESIGN KIT */}
      {activeTab === 'DESIGN_KIT' && (
        <div className="space-y-6 animate-in fade-in">
          {/* Sélecteur de Palettes Prédéfinies */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  1. Palettes Stylisées Prédéfinies
                </h3>
                <p className="text-xs text-slate-500">
                  Choisissez une palette d&apos;inspiration ou personnalisez directement chaque
                  couleur ci-dessous.
                </p>
              </div>
              <span className="text-xs font-bold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-xl border border-teal-200">
                Preset actif : {PRESETS[presetStyle]?.label}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 pt-2">
              {(Object.keys(PRESETS) as PresetKey[]).map((key) => {
                const p = PRESETS[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => applyPreset(key)}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between h-24 ${
                      presetStyle === key
                        ? 'border-teal-600 ring-2 ring-teal-500/20 bg-teal-50/30'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <span className="text-[11px] font-bold text-slate-800 line-clamp-1">
                      {p.label}
                    </span>
                    <div className="flex items-center gap-1 mt-2">
                      {p.colors.slice(0, 4).map((c, i) => (
                        <div
                          key={i}
                          className="w-4 h-4 rounded-full border border-black/10 shrink-0"
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 10 Couleurs Hexadécimales */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              2. Nuancier des 10 Couleurs Officielles
            </h3>
            <p className="text-xs text-slate-500">
              Ces tokens de couleur sont utilisés dans vos emails, boutons, tunnels de vente et
              formulaires.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
              {colors.map((c, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl border border-slate-100 bg-slate-50 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span>{c.name}</span>
                    <div
                      className="w-4 h-4 rounded-full border border-slate-300 shadow-xs"
                      style={{ backgroundColor: c.hex }}
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={c.hex}
                      onChange={(e) => handleColorChange(idx, e.target.value)}
                      className="w-8 h-8 rounded-lg cursor-pointer border-0 bg-transparent p-0"
                    />
                    <input
                      type="text"
                      value={c.hex}
                      onChange={(e) => handleColorChange(idx, e.target.value)}
                      className="w-full px-2 py-1 text-xs font-mono uppercase bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Typographie Google Fonts & Logos */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Typographie */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Type className="w-4 h-4 text-teal-600" />
                <span>3. Typographies Google Fonts</span>
              </h3>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Police des Titres (Headings)
                  </label>
                  <select
                    value={headingFont}
                    onChange={(e) => setHeadingFont(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                  >
                    {GOOGLE_FONTS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Police du Corps (Body)
                  </label>
                  <select
                    value={bodyFont}
                    onChange={(e) => setBodyFont(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                  >
                    {GOOGLE_FONTS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Aperçu en direct */}
              <div
                className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-1.5"
                style={{ fontFamily: bodyFont }}
              >
                <div
                  className="text-lg font-bold text-slate-900"
                  style={{ fontFamily: headingFont, color: colors[0]?.hex || '#0F172A' }}
                >
                  Titre Élégant en {headingFont}
                </div>
                <div className="text-xs text-slate-600 leading-relaxed">
                  Voici comment apparaîtront vos textes de vente, emails et formulaires avec la
                  typographie <strong className="text-slate-800">{bodyFont}</strong>.
                </div>
              </div>
            </div>

            {/* Logos */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-teal-600" />
                <span>4. Logos & Favicon</span>
              </h3>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Logo Thème Clair (URL)
                  </label>
                  <input
                    type="url"
                    placeholder="https://domaine.com/logo-light.png"
                    value={logoLightUrl}
                    onChange={(e) => setLogoLightUrl(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Logo Thème Sombre (URL)
                  </label>
                  <input
                    type="url"
                    placeholder="https://domaine.com/logo-dark.png"
                    value={logoDarkUrl}
                    onChange={(e) => setLogoDarkUrl(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Favicon (URL)</label>
                  <input
                    type="url"
                    placeholder="https://domaine.com/favicon.ico"
                    value={faviconUrl}
                    onChange={(e) => setFaviconUrl(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Bouton Enregistrement */}
          <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            {kitSavedToast ? (
              <span className="text-xs font-bold text-emerald-700 flex items-center gap-1.5 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4" />
                <span>Kits & Couleurs enregistrés avec succès !</span>
              </span>
            ) : (
              <span className="text-xs text-slate-500">
                Les modifications prendront effet immédiatement dans tout le CRM.
              </span>
            )}

            <button
              onClick={handleSaveKit}
              disabled={savingKit}
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm cursor-pointer disabled:opacity-50"
            >
              {savingKit && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Enregistrer le Kit Graphique</span>
            </button>
          </div>
        </div>
      )}

      {/* CONTENU ONGLET 2: BRAND VOICE */}
      {activeTab === 'BRAND_VOICE' && (
        <div className="space-y-4 animate-in fade-in">
          {/* Note IA */}
          <div className="bg-teal-50/70 border border-teal-200 rounded-2xl p-4 flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
            <div className="text-xs text-teal-900 leading-relaxed">
              <span className="font-bold block text-sm mb-0.5">
                Injection IA Automatique Syncrolum
              </span>
              La voix de marque active est automatiquement transmise à l&apos;assistant IA dans le{' '}
              <strong>Social Planner</strong>, la rédaction des <strong>Emails</strong>, les{' '}
              <strong>Pages de vente</strong> et les réponses de <strong>l&apos;Inbox</strong>.
            </div>
          </div>

          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Voix de Marque Configurées</h3>
            <button
              onClick={() => handleOpenVoiceModal()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Nouvelle voix de marque</span>
            </button>
          </div>

          {voices.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center">
              <Sparkles className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-800">
                Aucune voix de marque IA configurée
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Créez votre première voix de marque pour que l&apos;IA écrive avec votre ton, vos
                valeurs et votre style unique.
              </p>
              <button
                onClick={() => handleOpenVoiceModal()}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Créer une voix</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {voices.map((v) => (
                <div
                  key={v.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-teal-300 hover:shadow-md transition flex flex-col justify-between group"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-slate-900">{v.title}</h4>
                          {v.isDefault && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                              Par défaut
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-bold text-teal-700 mt-1">{v.toneOfVoice}</div>
                      </div>

                      <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition">
                        <button
                          onClick={() => handleCloneVoice(v.id)}
                          className="p-1 text-slate-400 hover:text-teal-600 rounded-lg hover:bg-slate-50 transition"
                          title="Dupliquer / Cloner"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleOpenVoiceModal(v)}
                          className="p-1 text-slate-400 hover:text-teal-600 rounded-lg hover:bg-slate-50 transition"
                          title="Modifier"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteVoice(v.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-50 transition"
                          title="Supprimer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
                      {v.targetAudience && (
                        <div>
                          <span className="font-bold text-slate-700">Audience : </span>
                          <span>{v.targetAudience}</span>
                        </div>
                      )}
                      {v.brandPromise && (
                        <div>
                          <span className="font-bold text-slate-700">Promesse : </span>
                          <span>{v.brandPromise}</span>
                        </div>
                      )}
                      {v.differentiator && (
                        <div>
                          <span className="font-bold text-slate-700">Différenciation : </span>
                          <span>{v.differentiator}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modale Création / Édition Voix de Marque */}
      {isVoiceModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {editingVoice ? 'Modifier la voix de marque IA' : 'Nouvelle voix de marque IA'}
              </h3>
              <button
                onClick={() => setIsVoiceModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveVoice}
              className="space-y-4 text-xs overflow-y-auto pr-1 flex-1"
            >
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Nom du profil de voix *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Expert Pédagogue B2B, Coach Bienveillant"
                  value={voiceTitle}
                  onChange={(e) => setVoiceTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Tonalité d&apos;écriture *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Direct, empathique, percutant et axé résultats"
                  value={voiceTone}
                  onChange={(e) => setVoiceTone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Audience cible</label>
                <input
                  type="text"
                  placeholder="Ex: Dirigeants de PME, créateurs de contenu, commerçants"
                  value={voiceAudience}
                  onChange={(e) => setVoiceAudience(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Promesse de marque (Mission)
                </label>
                <textarea
                  rows={2}
                  placeholder="Ex: Nous aidons les entrepreneurs africains à scaler leur business grâce au digital."
                  value={voicePromise}
                  onChange={(e) => setVoicePromise(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Problèmes majeurs résolus (Pain points)
                </label>
                <textarea
                  rows={2}
                  placeholder="Ex: Perte de temps sur les relances manuelles, encaissement Mobile Money complexe."
                  value={voicePainPoints}
                  onChange={(e) => setVoicePainPoints(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Facteur de différenciation unique
                </label>
                <input
                  type="text"
                  placeholder="Ex: L'unique plateforme tout-en-un connectée aux opérateurs télécoms locaux."
                  value={voiceDiff}
                  onChange={(e) => setVoiceDiff(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="voiceDefault"
                  checked={voiceIsDefault}
                  onChange={(e) => setVoiceIsDefault(e.target.checked)}
                  className="w-4 h-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500 cursor-pointer"
                />
                <label
                  htmlFor="voiceDefault"
                  className="text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Définir comme voix de marque par défaut de l&apos;organisation
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsVoiceModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={savingVoice}
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {savingVoice && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingVoice ? 'Mettre à jour' : 'Créer la voix'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
