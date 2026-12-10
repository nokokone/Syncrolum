'use client';

/* =======================================================================
   V22 — Prospection IA MLM.

   Pipeline :
   1. Charge /api/syncrolum/network-marketing/prospection → templates
   2. Filtres par segment + pain point + canal (chips cliquables)
   3. Sélection d'un template → formulaire de variables
   4. POST /prospection/generate → script substitué côté serveur
   5. Actions sur résultat : Copy, Partager WhatsApp, Ajouter au CRM
      (le bouton CRM pointe vers la page CRM avec le script pré-rempli)

   Pas de LLM : substitution déterministe par l'API serveur. Le "IA" du
   nom désigne la scorabilité + la segmentation pain points, pas un
   prompt distant.
   ======================================================================= */

import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Filter, MessageCircle, Search, Target, Wand2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api';

interface ProspectionTemplate {
  id: string;
  code: string;
  title: string;
  segment: string;
  painPoint: string;
  channel: string;
  language: string;
  scoreHint: number;
  placeholders: unknown;
}

interface MlmProspectionClientProps {
  locale: string;
  userName: string;
  orgName: string;
}

const PAIN_LABELS: Record<string, string> = {
  TIME: 'Manque de temps',
  MONEY: 'Besoin de revenu',
  CAREER: 'Évolution carrière',
  HEALTH: 'Santé & énergie',
  FOMO: 'Peur de rater',
};

const CHANNEL_LABELS: Record<string, string> = {
  WHATSAPP: 'WhatsApp',
  SMS: 'SMS',
  EMAIL: 'Email',
};

export function MlmProspectionClient({
  locale: _locale,
  userName,
  orgName: _orgName,
}: MlmProspectionClientProps) {
  const [templates, setTemplates] = useState<ProspectionTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [segmentFilter, setSegmentFilter] = useState<string | null>(null);
  const [painFilter, setPainFilter] = useState<string | null>(null);
  const [channelFilter, setChannelFilter] = useState<string | null>(null);

  const [selected, setSelected] = useState<ProspectionTemplate | null>(null);
  const [vars, setVars] = useState<Record<string, string>>({
    prenom: '',
    secteur: '',
    pays: '',
    cta: 'appel découverte',
  });

  const [generating, setGenerating] = useState(false);
  const [generatedScript, setGeneratedScript] = useState<string | null>(null);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api<{ ok: true; templates: ProspectionTemplate[] }>(
          '/api/syncrolum/network-marketing/prospection',
          { method: 'GET' },
        );
        if (cancelled) return;
        setTemplates(res.templates);
        if (res.templates.length > 0) {
          const first = res.templates[0];
          if (first) setSelected(first);
        }
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.code === 'MLM_DISABLED') {
          setLoadError('Module Marketing de réseau désactivé pour cet espace.');
        } else if (err instanceof Error) {
          setLoadError(err.message);
        } else {
          setLoadError('Impossible de charger les templates de prospection.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const segments = useMemo(() => Array.from(new Set(templates.map((t) => t.segment))), [templates]);
  const painPoints = useMemo(
    () => Array.from(new Set(templates.map((t) => t.painPoint))),
    [templates],
  );
  const channels = useMemo(() => Array.from(new Set(templates.map((t) => t.channel))), [templates]);

  const filteredTemplates = useMemo(() => {
    return templates.filter((t) => {
      if (segmentFilter && t.segment !== segmentFilter) return false;
      if (painFilter && t.painPoint !== painFilter) return false;
      if (channelFilter && t.channel !== channelFilter) return false;
      return true;
    });
  }, [templates, segmentFilter, painFilter, channelFilter]);

  const requiredPlaceholders = useMemo(() => {
    if (!selected || !Array.isArray(selected.placeholders)) return [];
    return (selected.placeholders as unknown[]).filter((v): v is string => typeof v === 'string');
  }, [selected]);

  const handleGenerate = async () => {
    if (!selected) return;
    setGenerating(true);
    setGenerateError(null);
    setGeneratedScript(null);
    try {
      const res = await api<{
        ok: true;
        script: string;
        template: { code: string; title: string; channel: string };
        missingVariables: string[];
      }>('/api/syncrolum/network-marketing/prospection/generate', {
        method: 'POST',
        body: { templateId: selected.id, variables: vars },
      });
      setGeneratedScript(res.script);
    } catch (err) {
      if (err instanceof Error) {
        setGenerateError(err.message);
      } else {
        setGenerateError('Erreur de génération.');
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = () => {
    if (!generatedScript) return;
    navigator.clipboard.writeText(generatedScript);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleShareWhatsApp = () => {
    if (!generatedScript) return;
    window.open(`https://wa.me/?text=${encodeURIComponent(generatedScript)}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512]">
      <div className="mx-auto w-full max-w-[1400px] space-y-6 px-6 py-8 lg:px-10">
        {/* Header */}
        <section
          className="rounded-[24px] border border-[#E3DDD2] bg-[#FFFFFF] p-7"
          style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
        >
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#1FD67A]/14 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
              Marketing de réseau · Prospection IA
            </span>
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#0E1512]">
            Scripts d&apos;approche personnalisés — {userName}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#4A5550]">
            Générez en 10 secondes un script WhatsApp, SMS ou email adapté au pain point détecté, au
            canal et à la langue du pays. Chaque script est substitué côté serveur à partir de
            variables que vous contrôlez (prénom, secteur, pays, CTA) — zéro prompt distant, 100 %
            traçable.
          </p>
        </section>

        {loadError && (
          <section
            role="alert"
            className="rounded-[20px] border border-[#FCA5A5] bg-[#FEF2F2] p-5 text-sm text-[#991B1B]"
          >
            <strong className="font-semibold">Chargement interrompu · </strong>
            {loadError}
          </section>
        )}

        {/* Filtres chips */}
        <section
          aria-label="Filtres de templates"
          className="space-y-3 rounded-[24px] border border-[#E3DDD2] bg-[#FFFFFF] p-5"
          style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
        >
          <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#4A5550]">
            <Filter className="h-3.5 w-3.5 text-[#0B5D35]" strokeWidth={1.5} />
            Filtres
          </div>
          <div className="flex flex-wrap gap-2">
            <FilterChip active={segmentFilter === null} onClick={() => setSegmentFilter(null)}>
              Tous segments
            </FilterChip>
            {segments.map((s) => (
              <FilterChip key={s} active={segmentFilter === s} onClick={() => setSegmentFilter(s)}>
                {s}
              </FilterChip>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <FilterChip active={painFilter === null} onClick={() => setPainFilter(null)}>
              Tous pain points
            </FilterChip>
            {painPoints.map((p) => (
              <FilterChip key={p} active={painFilter === p} onClick={() => setPainFilter(p)}>
                {PAIN_LABELS[p] ?? p}
              </FilterChip>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <FilterChip active={channelFilter === null} onClick={() => setChannelFilter(null)}>
              Tous canaux
            </FilterChip>
            {channels.map((c) => (
              <FilterChip key={c} active={channelFilter === c} onClick={() => setChannelFilter(c)}>
                {CHANNEL_LABELS[c] ?? c}
              </FilterChip>
            ))}
          </div>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Liste des templates */}
          <section aria-label="Templates disponibles" className="space-y-3 lg:col-span-1">
            {loading ? (
              <>
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-28 animate-pulse rounded-[20px] border border-[#E3DDD2] bg-[#FAF8F4]"
                  />
                ))}
              </>
            ) : filteredTemplates.length === 0 ? (
              <div
                className="rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF] p-6 text-center text-sm text-[#4A5550]"
                style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
              >
                <Search className="mx-auto mb-2 h-6 w-6 text-[#6E7A74]" strokeWidth={1.5} />
                Aucun template ne correspond à ces filtres.
              </div>
            ) : (
              filteredTemplates.map((t) => {
                const isSelected = selected?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setSelected(t);
                      setGeneratedScript(null);
                      setGenerateError(null);
                    }}
                    className={`block w-full cursor-pointer space-y-2 rounded-[20px] border p-4 text-left transition-colors ${
                      isSelected
                        ? 'border-[#1FD67A] bg-[#1FD67A]/8'
                        : 'border-[#E3DDD2] bg-[#FFFFFF] hover:border-[#1FD67A] hover:bg-[#1FD67A]/5'
                    }`}
                    style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-[#1FD67A]/14 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
                        {CHANNEL_LABELS[t.channel] ?? t.channel}
                      </span>
                      <span className="font-mono text-[10px] font-semibold tabular-nums text-[#4A5550]">
                        Score {t.scoreHint}/100
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[#0E1512]">{t.title}</p>
                    <p className="font-mono text-[10px] text-[#6E7A74]">{t.code}</p>
                  </button>
                );
              })
            )}
          </section>

          {/* Formulaire + résultat */}
          <section className="space-y-5 lg:col-span-2">
            <div
              className="space-y-4 rounded-[24px] border border-[#E3DDD2] bg-[#FFFFFF] p-6"
              style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
            >
              <div className="flex items-center gap-2">
                <span className="rounded-[12px] bg-[#1FD67A]/14 p-2 text-[#0B5D35]">
                  <Wand2 className="h-5 w-5" strokeWidth={1.5} />
                </span>
                <div>
                  <h2 className="text-base font-semibold text-[#0E1512]">
                    Personnaliser le script
                  </h2>
                  <p className="text-xs text-[#4A5550]">
                    Renseignez les variables ci-dessous puis cliquez sur Générer.
                  </p>
                </div>
              </div>

              {selected ? (
                <>
                  <div className="rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] p-3">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#4A5550]">
                      Template sélectionné
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#0E1512]">{selected.title}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className="rounded-full border border-[#E3DDD2] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#4A5550]">
                        {selected.segment}
                      </span>
                      <span className="rounded-full border border-[#E3DDD2] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#4A5550]">
                        {PAIN_LABELS[selected.painPoint] ?? selected.painPoint}
                      </span>
                      <span className="rounded-full border border-[#E3DDD2] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#4A5550]">
                        {selected.language}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {requiredPlaceholders.map((key) => (
                      <VariableInput
                        key={key}
                        name={key}
                        value={vars[key] ?? ''}
                        onChange={(v) => setVars((prev) => ({ ...prev, [key]: v }))}
                      />
                    ))}
                  </div>

                  <div className="flex items-center justify-end border-t border-[#E3DDD2] pt-4">
                    <button
                      type="button"
                      onClick={handleGenerate}
                      disabled={generating}
                      className="flex cursor-pointer items-center gap-2 rounded-[12px] bg-[#1FD67A] px-5 py-3 text-xs font-semibold text-[#0E1512] shadow-[0_8px_20px_-6px_rgba(31,214,122,0.55)] transition-colors hover:bg-[#19BE6B] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Wand2 className="h-4 w-4" strokeWidth={1.5} />
                      <span>{generating ? 'Génération…' : 'Générer le script'}</span>
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-sm text-[#6E7A74]">
                  Sélectionnez un template dans la colonne de gauche.
                </p>
              )}
            </div>

            {generateError && (
              <div
                role="alert"
                className="rounded-[12px] border border-[#FCA5A5] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
              >
                {generateError}
              </div>
            )}

            {generatedScript && (
              <div
                className="space-y-4 rounded-[24px] border border-[#1FD67A] bg-[#1FD67A]/8 p-6"
                style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
              >
                <div className="flex items-center gap-2">
                  <span className="rounded-[12px] bg-[#1FD67A] p-2 text-[#0E1512]">
                    <Target className="h-5 w-5" strokeWidth={1.5} />
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-[#0B5D35]">
                      Script prêt à l&apos;envoi
                    </h3>
                    <p className="text-xs text-[#4A5550]">
                      Relisez une dernière fois avant d&apos;envoyer sur{' '}
                      {CHANNEL_LABELS[selected?.channel ?? 'WHATSAPP'] ?? 'WhatsApp'}.
                    </p>
                  </div>
                </div>
                <pre className="whitespace-pre-wrap rounded-[16px] border border-[#E3DDD2] bg-[#FFFFFF] p-4 font-mono text-xs leading-relaxed text-[#0E1512]">
                  {generatedScript}
                </pre>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="flex cursor-pointer items-center gap-2 rounded-[12px] border border-[#E3DDD2] bg-[#FFFFFF] px-4 py-2.5 text-xs font-semibold text-[#4A5550] transition-colors hover:border-[#1FD67A] hover:bg-[#1FD67A]/10 hover:text-[#0B5D35]"
                  >
                    {copied ? (
                      <>
                        <Check className="h-4 w-4 text-[#0B5D35]" strokeWidth={1.5} />
                        <span className="text-[#0B5D35]">Copié dans le presse-papier</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" strokeWidth={1.5} />
                        <span>Copier le script</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleShareWhatsApp}
                    className="flex cursor-pointer items-center gap-2 rounded-[12px] bg-[#1FD67A] px-4 py-2.5 text-xs font-semibold text-[#0E1512] shadow-[0_8px_20px_-6px_rgba(31,214,122,0.55)] transition-colors hover:bg-[#19BE6B]"
                  >
                    <MessageCircle className="h-4 w-4" strokeWidth={1.5} />
                    <span>Partager sur WhatsApp</span>
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`cursor-pointer rounded-full border px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest transition-colors ${
        active
          ? 'border-[#1FD67A] bg-[#1FD67A]/14 text-[#0B5D35]'
          : 'border-[#E3DDD2] bg-[#FFFFFF] text-[#4A5550] hover:border-[#1FD67A] hover:text-[#0B5D35]'
      }`}
    >
      {children}
    </button>
  );
}

function VariableInput({
  name,
  value,
  onChange,
}: {
  name: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-widest text-[#4A5550]">
        {name}
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={`Valeur de ${name}`}
        className="w-full rounded-[12px] border border-[#E3DDD2] bg-[#FFFFFF] px-3 py-2 text-sm text-[#0E1512] placeholder-[#9AA6A0] focus:border-[#1FD67A] focus:outline-none focus:ring-2 focus:ring-[#1FD67A]/40"
      />
    </div>
  );
}
