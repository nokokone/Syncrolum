'use client';

import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronRight,
  Copy,
  Flame,
  Gauge,
  Headphones,
  Languages,
  MessageSquare,
  Mic,
  Minus,
  Pause,
  Play,
  Plus,
  Send,
  Sparkle,
  Target,
  TrendingUp,
  Volume2,
  Wand2,
  Zap,
} from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import type { AskAiResponse } from '@/app/api/syncrolum/network-marketing/ai/ask/route';
import {
  BUTTON_CLASSES,
  INPUT_CLASSES,
  LABEL_CLASSES,
  PILL_CLASSES,
  cx,
} from '@/config/syncrolumDesignSystem';

/* =======================================================================
   Public API
   ======================================================================= */

export interface RezoBrainStationProps {
  locale: string;
  userName: string;
  orgName: string;
}

export function RezoBrainStation({ locale, userName, orgName }: RezoBrainStationProps) {
  const { toast } = useToast();
  const [dialectId, setDialectId] = useState<string>('fr-ci');
  const [voiceId, setVoiceId] = useState<string>('serge');
  const [objection, setObjection] = useState<string>(DEFAULT_OBJECTION);
  const [speed, setSpeed] = useState<SpeedPreset>('medium');
  const [fontScale, setFontScale] = useState<number>(16);
  const [playing, setPlaying] = useState<boolean>(false);
  const [serverScript, setServerScript] = useState<ScriptBlock[] | null>(null);
  const [generating, setGenerating] = useState<boolean>(false);
  const [lastGeneratedAt, setLastGeneratedAt] = useState<string | null>(null);

  const dialect = useMemo(
    () => DIALECTS.find((d) => d.id === dialectId) ?? DIALECTS[0]!,
    [dialectId],
  );
  const voice = useMemo(() => VOICES.find((v) => v.id === voiceId) ?? VOICES[0]!, [voiceId]);

  const localScript = useMemo<ScriptBlock[]>(
    () => buildFeelFeltFoundScript(objection, dialect, voice),
    [objection, dialect, voice],
  );

  // When the inputs change, drop the previously generated server script so
  // the preview tracks the current objection/dialect/voice.
  const scriptBlocks = serverScript ?? localScript;

  const handleGenerate = useCallback(async () => {
    if (generating) return;
    if (objection.trim().length < 5) {
      toast("Décris l'objection (5 caractères minimum).", 'error');
      return;
    }
    setGenerating(true);
    try {
      const res = await api<AskAiResponse>('/api/syncrolum/network-marketing/ai/ask', {
        method: 'POST',
        body: {
          objection: objection.trim(),
          dialectId,
          voiceId,
        },
      });
      setServerScript(res.script);
      setLastGeneratedAt(res.generatedAt);
      toast(`Script généré · ${res.dialect.shortName} · voix ${res.voice.name}`, 'success');
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.status === 403
            ? 'Module Marketing de réseau désactivé pour cet espace.'
            : err.message || 'Génération impossible'
          : 'Génération impossible — vérifiez votre connexion.';
      toast(msg, 'error');
    } finally {
      setGenerating(false);
    }
  }, [generating, objection, dialectId, voiceId, toast]);

  const handleCopyScript = useCallback(async () => {
    const text = scriptBlocks
      .map((b) => `[${b.phase.toUpperCase()}] ${b.label}\n${b.text}`)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      toast('Script copié dans le presse-papiers', 'success');
    } catch {
      toast('Impossible de copier · essayez via Ctrl+C', 'error');
    }
  }, [scriptBlocks, toast]);

  const invalidateOnChange = useCallback(
    (fn: (v: string) => void) => (v: string) => {
      setServerScript(null);
      fn(v);
    },
    [],
  );

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512]">
      <div className="mx-auto w-full max-w-[1600px] px-6 py-8 lg:px-10 space-y-6">
        <StationHeader
          locale={locale}
          userName={userName}
          orgName={orgName}
          onHistory={() =>
            toast("L'historique des prompts arrive en V10 avec le journal RezoBrain.", 'info')
          }
          onRecordVoice={() => toast("L'enregistrement vocal multi-pistes arrive en V10.", 'info')}
        />

        {/* 4 KPIs */}
        <section
          aria-label="Indicateurs RezoBrain IA"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          <StationKpiCard
            icon={Wand2}
            label="Scripts générés · 7 j"
            value="248"
            hint="+32 depuis hier"
          />
          <StationKpiCard
            icon={Languages}
            label="Dialectes actifs"
            value="13"
            hint="pays & régions UEMOA + CEMAC"
          />
          <StationKpiCard
            icon={Headphones}
            label="Notes vocales IA produites"
            value="89"
            hint="durée moyenne 42 s"
          />
          <StationKpiCard
            icon={TrendingUp}
            label="Taux de closing Feel/Felt/Found"
            value="42%"
            hint="+9 pts vs mois dernier"
            valueTone="signature"
          />
        </section>

        {/* Row 2 — Studio (2/3) + Active prospect (1/3) */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <ObjectionStudio
              objection={objection}
              setObjection={invalidateOnChange(setObjection)}
              dialect={dialect}
              setDialectId={invalidateOnChange(setDialectId)}
              voice={voice}
              setVoiceId={invalidateOnChange(setVoiceId)}
              scriptBlocks={scriptBlocks}
              speed={speed}
              setSpeed={setSpeed}
              fontScale={fontScale}
              setFontScale={setFontScale}
              playing={playing}
              setPlaying={setPlaying}
              onGenerate={handleGenerate}
              onCopy={handleCopyScript}
              generating={generating}
              lastGeneratedAt={lastGeneratedAt}
              onSendAsVoice={() => toast('Envoi en note vocale WhatsApp arrive en V10.', 'info')}
            />
          </div>
          <ActiveProspectPanel locale={locale} />
        </section>

        {/* Row 3 — Dialect selector (13 countries) */}
        <section>
          <DialectSelector activeId={dialect.id} onSelect={invalidateOnChange(setDialectId)} />
        </section>

        {/* Row 4 — Library of common objections */}
        <section>
          <ObjectionLibrary onChoose={invalidateOnChange(setObjection)} currentText={objection} />
        </section>

        {/* Row 5 — Recent voice notes */}
        <section>
          <RecentVoiceNotesCard locale={locale} />
        </section>

        <ComplianceStrip />
      </div>
    </div>
  );
}

/* =======================================================================
   Header
   ======================================================================= */

function StationHeader({
  locale,
  userName,
  orgName,
  onHistory,
  onRecordVoice,
}: {
  locale: string;
  userName: string;
  orgName: string;
  onHistory: () => void;
  onRecordVoice: () => void;
}) {
  return (
    <header
      className="rounded-[24px] border border-[#E3DDD2] bg-[#FFFFFF] p-6 lg:p-7"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <Link
            href={`/${locale}/app/network-marketing`}
            prefetch={false}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6E7A74] transition hover:text-[#0E1512]"
          >
            <ArrowLeft className="h-3 w-3" />
            Portefeuille RezoFlow
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className={cx(PILL_CLASSES.signature, 'inline-flex items-center gap-1.5')}>
              <Wand2 className="h-3 w-3" />
              Station RezoBrain · IA de closing
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#E3DDD2] bg-[#FAF8F4] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
              <Flame className="h-3 w-3 text-[#D97706]" />
              Méthode Feel · Felt · Found
            </span>
          </div>
          <h1 className="mt-3 text-[28px] leading-tight font-bold tracking-tight text-[#0E1512] lg:text-[34px]">
            Studio vocal &amp; téléprompteur IA
          </h1>
          <p className="mt-1.5 max-w-[760px] text-sm text-[#4A5550]">
            Générez des scripts de closing adaptés à chaque prospect, lisez-les en karaoké avec la
            voix de{' '}
            <strong className="font-semibold text-[#0E1512]">{userName.split(' ')[0]}</strong>
            {' · '}
            {orgName} · ou transformez-les en notes vocales dans 13 dialectes africains.
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2 font-mono text-[11px] text-[#6E7A74]">
            <span className="uppercase tracking-widest">Modèle IA</span>
            <span className="rounded-md border border-[#E3DDD2] bg-[#FAF8F4] px-2 py-0.5 font-semibold text-[#0E1512]">
              RezoBrain v3 · UEMOA tuned
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onHistory}
              className={cx(BUTTON_CLASSES.secondary, 'h-10 px-4 text-xs')}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Historique prompts
            </button>
            <button
              type="button"
              onClick={onRecordVoice}
              className={cx(BUTTON_CLASSES.primary, 'h-10 px-4 text-xs')}
            >
              <Mic className="h-3.5 w-3.5" />
              Enregistrer ma voix
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

/* =======================================================================
   KPI cards
   ======================================================================= */

interface StationKpiCardProps {
  icon: typeof Wand2;
  label: string;
  value: string;
  hint: string;
  valueTone?: 'default' | 'signature';
}

function StationKpiCard({ icon: Icon, label, value, hint, valueTone }: StationKpiCardProps) {
  return (
    <article
      className="flex h-full flex-col justify-between rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF] p-5"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-start justify-between">
        <span className={LABEL_CLASSES.eyebrow}>{label}</span>
        <Icon className="h-4 w-4 text-[#6E7A74]" strokeWidth={1.5} />
      </div>
      <div className="mt-3">
        <div className="flex items-baseline gap-1.5">
          <span
            className={cx(
              'font-mono text-[28px] leading-none font-bold tabular-nums',
              valueTone === 'signature' ? 'text-[#0B5D35]' : 'text-[#0E1512]',
            )}
          >
            {value}
          </span>
        </div>
        <p className="mt-2 text-[11px] text-[#4A5550]">{hint}</p>
      </div>
    </article>
  );
}

/* =======================================================================
   Objection studio
   ======================================================================= */

interface ObjectionStudioProps {
  objection: string;
  setObjection: (v: string) => void;
  dialect: Dialect;
  setDialectId: (id: string) => void;
  voice: Voice;
  setVoiceId: (id: string) => void;
  scriptBlocks: ScriptBlock[];
  speed: SpeedPreset;
  setSpeed: (s: SpeedPreset) => void;
  fontScale: number;
  setFontScale: (n: number) => void;
  playing: boolean;
  setPlaying: (b: boolean) => void;
  onGenerate: () => void | Promise<void>;
  onCopy: () => void | Promise<void>;
  onSendAsVoice: () => void;
  generating: boolean;
  lastGeneratedAt: string | null;
}

function ObjectionStudio(props: ObjectionStudioProps) {
  const {
    objection,
    setObjection,
    dialect,
    setDialectId,
    voice,
    setVoiceId,
    scriptBlocks,
    speed,
    setSpeed,
    fontScale,
    setFontScale,
    playing,
    setPlaying,
    onGenerate,
    onCopy,
    onSendAsVoice,
    generating,
    lastGeneratedAt,
  } = props;
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">
            Studio d&apos;objection · générateur IA
          </h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
            Collez l&apos;objection du prospect, choisissez le dialecte et la voix
          </p>
        </div>
        <span className={cx(PILL_CLASSES.signature, 'inline-flex items-center gap-1.5')}>
          <span className="h-1.5 w-1.5 rounded-full bg-[#1FD67A]" />
          RezoBrain prêt
        </span>
      </div>
      <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-[1.2fr_1fr]">
        {/* Input column */}
        <div className="space-y-4">
          <div>
            <label htmlFor="rz-objection" className={cx(LABEL_CLASSES.eyebrow, 'mb-2 block')}>
              Objection ou message reçu
            </label>
            <textarea
              id="rz-objection"
              value={objection}
              onChange={(e) => setObjection(e.target.value)}
              rows={4}
              className={cx(INPUT_CLASSES.textarea, 'w-full text-sm leading-relaxed')}
              placeholder="Ex. : Je n'ai pas le temps de lancer un projet en plus…"
            />
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#6E7A74]">
              <span>
                {objection.length} caractères · ≈ {Math.max(20, Math.ceil(objection.length / 15))} s
                de script
              </span>
              <span className="font-mono">Shift + Enter pour nouvelle ligne</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Dialecte cible"
              value={dialect.id}
              onChange={setDialectId}
              options={DIALECTS.map((d) => ({
                value: d.id,
                label: `${d.flag} ${d.shortName}`,
              }))}
            />
            <SelectField
              label="Voix de synthèse"
              value={voice.id}
              onChange={setVoiceId}
              options={VOICES.map((v) => ({
                value: v.id,
                label: `${v.flag} ${v.name} · ${v.tone}`,
              }))}
            />
          </div>

          <button
            type="button"
            onClick={onGenerate}
            disabled={generating}
            className={cx(
              BUTTON_CLASSES.primary,
              'h-11 w-full text-xs',
              generating && 'cursor-not-allowed opacity-70',
            )}
          >
            <Sparkle className="h-3.5 w-3.5" />
            {generating ? 'Génération…' : 'Générer le script de closing'}
            <span className="ml-1 rounded-md bg-[#0E1512]/10 px-1.5 py-0.5 font-mono text-[10px]">
              Feel · Felt · Found
            </span>
          </button>
          {lastGeneratedAt && !generating && (
            <p className="mt-1 text-center font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
              Généré · {new Date(lastGeneratedAt).toLocaleTimeString('fr-FR')}
            </p>
          )}

          <div className="rounded-[14px] border border-[#E3DDD2] bg-[#FAF8F4] p-3">
            <span className={cx(LABEL_CLASSES.eyebrow, 'mb-2 block')}>Prompt actif · prospect</span>
            <p className="text-xs text-[#4A5550]">
              Awa Diallo · 🇸🇳 Dakar · Score IA{' '}
              <strong className="font-mono text-[#0B5D35]">82 / 100</strong> · WhatsApp +221 77 112
              84 29 · dernière interaction il y a 27 min
            </p>
          </div>
        </div>

        {/* Preview column */}
        <div
          className="rounded-[14px] border border-[#1F2B26] text-[#F4F1EA]"
          style={{
            background: '#0E1512',
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        >
          <div className="flex items-center justify-between border-b border-[#1F2B26] px-4 py-3">
            <div>
              <span className={cx(LABEL_CLASSES.eyebrow, 'text-[#9AA6A0]')}>Téléprompteur</span>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#9AA6A0]">
                <Volume2 className="h-3 w-3 text-[#1FD67A]" />
                {voice.name} · {dialect.shortName} · {speedLabel(speed)}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <TeleprompterButton
                active={playing}
                onClick={() => setPlaying(!playing)}
                aria-label={playing ? 'Pause' : 'Lecture'}
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </TeleprompterButton>
              <TeleprompterButton
                onClick={() => setFontScale(Math.max(14, fontScale - 1))}
                aria-label="Police plus petite"
              >
                <Minus className="h-3.5 w-3.5" />
              </TeleprompterButton>
              <TeleprompterButton
                onClick={() => setFontScale(Math.min(22, fontScale + 1))}
                aria-label="Police plus grande"
              >
                <Plus className="h-3.5 w-3.5" />
              </TeleprompterButton>
            </div>
          </div>
          <ul
            className="space-y-3 px-4 py-4"
            style={{ fontSize: `${fontScale}px`, lineHeight: 1.5 }}
          >
            {scriptBlocks.map((b, i) => (
              <li key={b.phase}>
                <div className="flex items-center gap-2">
                  <span
                    className={cx(
                      'inline-flex h-5 w-5 items-center justify-center rounded-full font-mono text-[9px] font-bold',
                      b.phase === 'feel'
                        ? 'bg-[#1FD67A] text-[#0E1512]'
                        : b.phase === 'felt'
                          ? 'bg-[#D97706] text-[#0E1512]'
                          : 'bg-[#F4F1EA] text-[#0E1512]',
                    )}
                  >
                    {i + 1}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-[#9AA6A0]">
                    {b.label}
                  </span>
                </div>
                <p className="mt-1.5 text-[#F4F1EA]">{b.text}</p>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between border-t border-[#1F2B26] px-4 py-3">
            <div className="flex items-center gap-1 text-[10px] text-[#9AA6A0]">
              <Gauge className="h-3 w-3" />
              <span className="font-mono uppercase tracking-widest">Vitesse</span>
              {(['slow', 'medium', 'fast'] as SpeedPreset[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  aria-pressed={speed === s}
                  className={cx(
                    'rounded-full px-1.5 py-0.5 font-mono text-[10px] transition',
                    speed === s
                      ? 'bg-[#1FD67A] text-[#0E1512]'
                      : 'text-[#F4F1EA] hover:text-[#1FD67A]',
                  )}
                >
                  {speedLabel(s)}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onCopy}
                className="inline-flex h-7 items-center gap-1 rounded-[8px] border border-[#1F2B26] bg-[#151F1B] px-2 font-mono text-[10px] text-[#F4F1EA] transition hover:border-[#1FD67A]"
              >
                <Copy className="h-3 w-3" />
                Copier
              </button>
              <button
                type="button"
                onClick={onSendAsVoice}
                className="inline-flex h-7 items-center gap-1 rounded-[8px] bg-[#1FD67A] px-2 font-mono text-[10px] font-semibold text-[#0E1512] transition hover:bg-[#19BE6B]"
              >
                <Send className="h-3 w-3" />
                Envoyer en vocal
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

function TeleprompterButton({
  active,
  onClick,
  children,
  ...rest
}: {
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'inline-flex h-8 w-8 items-center justify-center rounded-[10px] border transition',
        active
          ? 'border-[#1FD67A] bg-[#1FD67A] text-[#0E1512]'
          : 'border-[#1F2B26] bg-[#151F1B] text-[#F4F1EA] hover:border-[#1FD67A]',
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="block">
      <span className={cx(LABEL_CLASSES.eyebrow, 'mb-2 block')}>{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cx(INPUT_CLASSES.select, 'h-10 w-full')}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/* =======================================================================
   Active prospect panel
   ======================================================================= */

function ActiveProspectPanel({ locale }: { locale: string }) {
  return (
    <aside
      className="flex h-full flex-col gap-4 rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF] p-5"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div>
        <span className={LABEL_CLASSES.eyebrow}>Prospect chaud ciblé</span>
        <h2 className="mt-2 flex items-center gap-2 text-lg font-bold text-[#0E1512]">
          🇸🇳 Awa Diallo
          <span className="rounded-full bg-[#1FD67A]/14 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#0B5D35]">
            Score 82
          </span>
        </h2>
        <p className="mt-0.5 text-[11px] text-[#6E7A74]">
          Dakar · Pikine · WhatsApp +221 77 112 84 29
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <ProspectStat label="Interactions 7 j" value="14" />
        <ProspectStat label="Pack potentiel" value="150 k FCFA" />
        <ProspectStat label="Dialecte préféré" value="Wolof + FR" />
        <ProspectStat label="Fenêtre optimale" value="19 h – 21 h" />
      </div>
      <div
        className="rounded-[12px] border border-[#1F2B26] p-3 text-[#F4F1EA]"
        style={{
          background: '#0E1512',
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      >
        <p className="font-mono text-[10px] uppercase tracking-widest text-[#9AA6A0]">
          Alerte comportementale
        </p>
        <p className="mt-1 text-xs leading-relaxed">
          Awa a écouté <strong className="text-[#1FD67A]">3 notes vocales</strong> de Habib Touré
          cette semaine. Fenêtre de closing estimée par l&apos;IA :{' '}
          <strong className="text-[#1FD67A]">72 h</strong>.
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Link
          href={`/${locale}/app/network-marketing/inbox`}
          prefetch={false}
          className={cx(BUTTON_CLASSES.secondary, 'h-9 flex-1 text-xs')}
        >
          <MessageSquare className="h-3.5 w-3.5" />
          Chat CRM
        </Link>
        <Link
          href={`/${locale}/app/network-marketing/inbox`}
          prefetch={false}
          className={cx(BUTTON_CLASSES.primary, 'h-9 flex-1 text-xs')}
        >
          <Target className="h-3.5 w-3.5" />
          Lancer closing
        </Link>
      </div>
    </aside>
  );
}

function ProspectStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] p-2.5">
      <p className="font-mono text-[9px] uppercase tracking-widest text-[#6E7A74]">{label}</p>
      <p className="mt-0.5 font-mono text-xs font-semibold text-[#0E1512] tabular-nums">{value}</p>
    </div>
  );
}

/* =======================================================================
   Dialect selector — 13 countries
   ======================================================================= */

function DialectSelector({
  activeId,
  onSelect,
}: {
  activeId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">
            Sélecteur multi-dialectes · 13 pays &amp; régions
          </h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
            Chaque dialecte embarque sa phonétique, son intonation et ses expressions locales
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-[#E3DDD2] bg-[#FAF8F4] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
          UEMOA · CEMAC · Diaspora
        </span>
      </div>
      <ul className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 xl:grid-cols-3">
        {DIALECTS.map((d) => (
          <li key={d.id}>
            <button
              type="button"
              onClick={() => onSelect(d.id)}
              aria-pressed={activeId === d.id}
              className={cx(
                'group flex w-full items-start gap-3 rounded-[14px] border p-3 text-left transition',
                activeId === d.id
                  ? 'border-[#1FD67A] bg-[#1FD67A]/14'
                  : 'border-[#E3DDD2] bg-[#FAF8F4] hover:border-[#0E1512]/30',
              )}
            >
              <span className="text-xl leading-none" aria-hidden>
                {d.flag}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-sm font-semibold text-[#0E1512]">{d.shortName}</p>
                  {d.tag && (
                    <span className="rounded-full bg-[#0E1512] px-1.5 font-mono text-[9px] uppercase tracking-widest text-[#1FD67A]">
                      {d.tag}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] text-[#6E7A74]">{d.region}</p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-[#4A5550]">
                  {d.phoneticHint}
                </p>
              </div>
              {activeId === d.id && <Check className="h-4 w-4 shrink-0 text-[#0B5D35]" />}
            </button>
          </li>
        ))}
      </ul>
    </article>
  );
}

/* =======================================================================
   Objection library
   ======================================================================= */

function ObjectionLibrary({
  onChoose,
  currentText,
}: {
  onChoose: (text: string) => void;
  currentText: string;
}) {
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">Bibliothèque d&apos;objections</h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
            Scripts clés en main validés sur plus de 15 000 closings africains
          </p>
        </div>
      </div>
      <ul className="grid grid-cols-1 gap-3 p-5 md:grid-cols-2 xl:grid-cols-3">
        {OBJECTION_LIBRARY.map((o) => (
          <li key={o.id}>
            <button
              type="button"
              onClick={() => onChoose(o.quote)}
              className={cx(
                'group flex h-full w-full flex-col gap-2 rounded-[14px] border p-3 text-left transition',
                currentText === o.quote
                  ? 'border-[#1FD67A] bg-[#1FD67A]/14'
                  : 'border-[#E3DDD2] bg-[#FFFFFF] hover:border-[#0E1512]/30 hover:bg-[#FAF8F4]',
              )}
            >
              <div className="flex items-center gap-2">
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#0E1512] text-[#1FD67A]"
                  aria-hidden
                >
                  <o.icon className="h-4 w-4" strokeWidth={1.5} />
                </span>
                <div>
                  <p className="text-xs font-semibold text-[#0E1512]">{o.title}</p>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
                    {o.phase}
                  </p>
                </div>
              </div>
              <p className="line-clamp-3 text-[11px] leading-relaxed text-[#4A5550]">
                « {o.quote} »
              </p>
              <span className="mt-auto inline-flex items-center gap-1 text-[11px] font-medium text-[#0E1512] transition group-hover:text-[#0B5D35]">
                Charger dans le studio
                <ChevronRight className="h-3 w-3" />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </article>
  );
}

/* =======================================================================
   Recent voice notes
   ======================================================================= */

function RecentVoiceNotesCard({ locale }: { locale: string }) {
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">Notes vocales RezoBrain récentes</h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
            Scellé horodaté · exportables en MP3 via WhatsApp Business
          </p>
        </div>
        <Link
          href={`/${locale}/app/network-marketing/inbox`}
          prefetch={false}
          className={cx(BUTTON_CLASSES.ghost, 'h-9 px-3 text-xs')}
        >
          Voir tout
          <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>
      <ul className="divide-y divide-[#E3DDD2]/70">
        {RECENT_NOTES.map((n) => (
          <li key={n.id} className="flex items-center justify-between gap-3 px-5 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <span
                aria-hidden
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0E1512] text-[#1FD67A]"
              >
                <Volume2 className="h-4 w-4" strokeWidth={1.5} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[#0E1512]">
                  {n.flag} {n.dialect} · {n.prospect}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#6E7A74]">
                  <span>{n.phase}</span>
                  <span>·</span>
                  <span className="font-mono">{n.when}</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-[11px] text-[#4A5550] tabular-nums">
                {n.duration}
              </span>
              <span
                className={cx(
                  'inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest',
                  n.status === 'sent'
                    ? 'border-[#1FD67A]/40 bg-[#1FD67A]/14 text-[#0B5D35]'
                    : 'border-[#D97706]/40 bg-[#FFFBEB] text-[#92400E]',
                )}
              >
                {n.status === 'sent' ? 'Envoyée' : 'Brouillon'}
              </span>
              <button
                type="button"
                className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#E3DDD2] bg-[#FAF8F4] text-[#4A5550] transition hover:border-[#1FD67A] hover:text-[#0B5D35]"
                aria-label="Relancer la note vocale"
              >
                <Play className="h-3.5 w-3.5" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </article>
  );
}

/* =======================================================================
   Compliance strip
   ======================================================================= */

function ComplianceStrip() {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#E3DDD2] bg-[#FAF8F4] px-5 py-3">
      <div className="flex items-center gap-2 text-[11px] text-[#6E7A74]">
        <Zap className="h-3.5 w-3.5 text-[#1FD67A]" />
        <span className="font-mono uppercase tracking-widest">
          Scripts IA validés · Charte éthique RezoFlow · RGPD &amp; AI Act Afrique
        </span>
      </div>
      <span className="font-mono text-[11px] text-[#6E7A74]">
        Syncrolum OS v2 · RezoBrain edition
      </span>
    </footer>
  );
}

/* =======================================================================
   Helpers & data
   ======================================================================= */

type SpeedPreset = 'slow' | 'medium' | 'fast';
function speedLabel(s: SpeedPreset): string {
  return s === 'slow' ? 'Lent' : s === 'medium' ? 'Moyen' : 'Rapide';
}

interface Dialect {
  id: string;
  flag: string;
  shortName: string;
  region: string;
  phoneticHint: string;
  tag?: string;
}

interface Voice {
  id: string;
  flag: string;
  name: string;
  tone: string;
}

interface ScriptBlock {
  phase: 'feel' | 'felt' | 'found';
  label: string;
  text: string;
}

interface ObjectionItem {
  id: string;
  title: string;
  phase: string;
  quote: string;
  icon: typeof MessageSquare;
}

interface RecentNote {
  id: string;
  flag: string;
  dialect: string;
  prospect: string;
  phase: string;
  when: string;
  duration: string;
  status: 'sent' | 'draft';
}

const DEFAULT_OBJECTION =
  "Je n'ai vraiment pas le temps en ce moment — avec le boulot et les enfants, je ne vois pas comment caser un projet en plus.";

const DIALECTS: Dialect[] = [
  {
    id: 'fr-ci',
    flag: '🇨🇮',
    shortName: 'Français ivoirien',
    region: 'Abidjan, Bouaké, Cocody',
    phoneticHint: 'Chaleureux · énergique · pause 1 s',
    tag: 'Défaut',
  },
  {
    id: 'bao',
    flag: '🇨🇮',
    shortName: 'Baoulé',
    region: 'Centre CI · Yamoussoukro',
    phoneticHint: 'Tonal · respectueux',
  },
  {
    id: 'dio',
    flag: '🇲🇱',
    shortName: 'Dioula / Jula',
    region: 'Mali, Burkina, Nord CI',
    phoneticHint: 'Expressif · famille · fraternité',
  },
  {
    id: 'bam',
    flag: '🇲🇱',
    shortName: 'Bambara',
    region: 'Bamako, Kati, Koulikoro',
    phoneticHint: 'Posé · didactique',
  },
  {
    id: 'wol',
    flag: '🇸🇳',
    shortName: 'Wolof',
    region: 'Dakar, Pikine, Thiès',
    phoneticHint: 'Chaleureux · teranga',
  },
  {
    id: 'moo',
    flag: '🇧🇫',
    shortName: 'Mooré',
    region: 'Ouagadougou, Bobo-Dioulasso',
    phoneticHint: 'Direct · fraternel',
  },
  {
    id: 'fon',
    flag: '🇧🇯',
    shortName: 'Fon',
    region: 'Cotonou, Porto-Novo',
    phoneticHint: 'Posé · spirituel',
  },
  {
    id: 'ewe',
    flag: '🇹🇬',
    shortName: 'Éwé',
    region: 'Lomé, Kpalimé',
    phoneticHint: 'Doux · méticuleux',
  },
  {
    id: 'lin',
    flag: '🇨🇩',
    shortName: 'Lingala',
    region: 'Kinshasa, Brazzaville',
    phoneticHint: 'Musical · motema (cœur)',
  },
  {
    id: 'pid',
    flag: '🇨🇲',
    shortName: 'Pidgin camerounais',
    region: 'Douala, Yaoundé',
    phoneticHint: 'Énergique · bilingue EN/FR',
  },
  {
    id: 'dze',
    flag: '🇳🇪',
    shortName: 'Djerma / Zarma',
    region: 'Niamey, Dosso',
    phoneticHint: 'Respectueux · posé',
  },
  {
    id: 'pul',
    flag: '🇬🇳',
    shortName: 'Peul / Pular',
    region: 'Conakry, Labé',
    phoneticHint: 'Narratif · spirituel',
  },
  {
    id: 'fr-ga',
    flag: '🇬🇦',
    shortName: 'Français gabonais',
    region: 'Libreville, Port-Gentil',
    phoneticHint: 'Chaleureux · éducatif',
  },
];

const VOICES: Voice[] = [
  { id: 'serge', flag: '🇨🇮', name: 'Serge Kouassi', tone: 'Confiance Abidjan' },
  { id: 'aicha', flag: '🇸🇳', name: 'Aïcha Diallo', tone: 'Teranga Dakar' },
  { id: 'habib', flag: '🇲🇱', name: 'Habib Touré', tone: 'Fraternel Bamako' },
  { id: 'clarisse', flag: '🇧🇯', name: 'Clarisse Ahouansou', tone: 'Posé Cotonou' },
];

function buildFeelFeltFoundScript(
  objection: string,
  dialect: Dialect,
  voice: Voice,
): ScriptBlock[] {
  const clean = objection.trim().replace(/\s+/g, ' ');
  const shortObj = clean.length > 80 ? `${clean.slice(0, 77)}…` : clean;
  return [
    {
      phase: 'feel',
      label: 'Feel · Empathie · ton empathique',
      text: `${voice.name} : Je comprends parfaitement ce que tu ressens — « ${shortObj} ». C&apos;est exactement ce que Habib Touré, un sous-agent de Yopougon, me disait il y a trois mois. Pause 1 s.`,
    },
    {
      phase: 'felt',
      label: 'Felt · Exemple similaire · ton confident',
      text: `Beaucoup ont ressenti la même chose, en ${dialect.shortName}. Fatou à ${dialect.region.split(',')[0]} m&apos;a envoyé exactement ce message en octobre. Elle pensait aussi ne pas avoir le temps. Pause 0.5 s.`,
    },
    {
      phase: 'found',
      label: 'Found · Solution découverte · ton signature',
      text: `Et pourtant, elle a découvert que RezoFlow prend seulement 30 min par jour, automatise les relances WhatsApp et lui a rapporté 75 000 FCFA en 14 jours. On regarde ça ensemble ce soir en vocal à 19 h ?`,
    },
  ];
}

const OBJECTION_LIBRARY: ObjectionItem[] = [
  {
    id: 'o-time',
    title: 'Manque de temps',
    phase: 'Objection n°1 · 38 %',
    quote:
      'Je n&apos;ai vraiment pas le temps en ce moment — avec le boulot et les enfants, je ne vois pas comment caser un projet en plus.',
    icon: Gauge,
  },
  {
    id: 'o-money',
    title: 'Budget serré',
    phase: 'Objection n°2 · 24 %',
    quote:
      'Franchement c&apos;est pas le bon mois côté sous. Il faut que je finisse de payer deux trois choses avant d&apos;investir quoi que ce soit.',
    icon: MessageSquare,
  },
  {
    id: 'o-skeptic',
    title: 'Scepticisme / arnaque',
    phase: 'Objection n°3 · 18 %',
    quote:
      'Ces trucs de marketing de réseau là, j&apos;ai déjà vu des gens se brûler les doigts. Comment je sais que c&apos;est pas une arnaque ?',
    icon: Flame,
  },
  {
    id: 'o-ready',
    title: '« J&apos;en parle à mon mari / ma femme »',
    phase: 'Objection n°4 · 11 %',
    quote:
      'Laisse-moi d&apos;abord en parler avec mon conjoint, après je reviens vers toi avec une réponse claire.',
    icon: MessageSquare,
  },
  {
    id: 'o-ghost',
    title: 'Ghosting · plus de nouvelles',
    phase: 'Relance · 72 h',
    quote:
      'Hello Awa 👋 je te sens un peu silencieuse depuis notre dernier échange — tout va bien ?',
    icon: MessageSquare,
  },
  {
    id: 'o-switch',
    title: 'Comparaison concurrent',
    phase: 'Objection n°5 · 9 %',
    quote:
      'Moi j&apos;ai déjà regardé un programme similaire sur Telegram, c&apos;est quoi la différence avec RezoFlow ?',
    icon: Target,
  },
];

const RECENT_NOTES: RecentNote[] = [
  {
    id: 'n-1',
    flag: '🇸🇳',
    dialect: 'Wolof',
    prospect: 'Aïcha Traoré',
    phase: 'Feel / Felt / Found',
    when: 'il y a 12 min',
    duration: '0:42',
    status: 'sent',
  },
  {
    id: 'n-2',
    flag: '🇨🇮',
    dialect: 'Français ivoirien',
    prospect: 'Mariam Coulibaly',
    phase: 'Closing · pack Pro',
    when: 'il y a 48 min',
    duration: '0:38',
    status: 'sent',
  },
  {
    id: 'n-3',
    flag: '🇲🇱',
    dialect: 'Bambara',
    prospect: 'Rokia Diarra',
    phase: 'Relance 72 h',
    when: 'il y a 2 h',
    duration: '0:31',
    status: 'draft',
  },
  {
    id: 'n-4',
    flag: '🇧🇯',
    dialect: 'Fon',
    prospect: 'Clarisse Ahouansou',
    phase: 'Confirmation webinaire',
    when: 'il y a 4 h',
    duration: '0:28',
    status: 'sent',
  },
  {
    id: 'n-5',
    flag: '🇨🇩',
    dialect: 'Lingala',
    prospect: 'Grâce Moukoko',
    phase: 'Feel / Felt / Found',
    when: 'hier',
    duration: '0:51',
    status: 'sent',
  },
];
