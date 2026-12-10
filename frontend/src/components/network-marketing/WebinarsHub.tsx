'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  Check,
  Circle,
  Download,
  Eye,
  Flame,
  MessageSquare,
  Mic,
  Plus,
  Radio,
  Send,
  ShieldCheck,
  Smartphone,
  Timer,
  TrendingUp,
  Users,
  Video,
  X,
  Zap,
} from 'lucide-react';
import {
  BUTTON_CLASSES,
  INPUT_CLASSES,
  LABEL_CLASSES,
  PILL_CLASSES,
  cx,
} from '@/config/syncrolumDesignSystem';
import { SkeletonBlock } from '@/components/brand/IvorySkeletons';
import type {
  UpcomingWebinarDTO,
  WebinarsUpcomingResponse,
} from '@/app/api/syncrolum/webinars/upcoming/route';
import { api, ApiError } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

/* =======================================================================
   Public API
   ======================================================================= */

export interface WebinarsHubProps {
  locale: string;
  userName: string;
  orgName: string;
}

export function WebinarsHub({ locale, userName, orgName }: WebinarsHubProps) {
  const { toast } = useToast();
  const [secondsLeft, setSecondsLeft] = useState<number>(14 * 60 + 36);
  const [sessionSeconds, setSessionSeconds] = useState<number>(42 * 60 + 18);
  const [serverUpcoming, setServerUpcoming] = useState<UpcomingWebinar[] | null>(null);
  const [upcomingLoading, setUpcomingLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [registerTarget, setRegisterTarget] = useState<UpcomingWebinar | null>(null);

  // Tick down the flash offer countdown + live session timer
  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s <= 0 ? 0 : s - 1));
      setSessionSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Fetch real upcoming webinars from the API.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setError(null);
      try {
        const data = await api<WebinarsUpcomingResponse>('/api/syncrolum/webinars/upcoming');
        if (cancelled) return;
        setServerUpcoming(data.upcoming.map(mapDtoToUpcomingWebinar));
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 403) {
          setError('Module Marketing de réseau désactivé pour cet espace.');
        } else if (err instanceof ApiError) {
          setError(err.message || 'Impossible de charger les webinaires.');
        } else {
          setError('Impossible de charger les webinaires.');
        }
        setServerUpcoming([]);
      } finally {
        if (!cancelled) setUpcomingLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const submitRegister = useCallback(
    async (webinar: UpcomingWebinar, payload: RegisterPayload) => {
      try {
        const res = await api<RegisterResponseDTO>(
          '/api/syncrolum/network-marketing/webinars/register',
          {
            method: 'POST',
            body: {
              webinarId: webinar.id,
              webinarTitle: webinar.title,
              ...payload,
            },
          },
        );
        toast(res.message, 'success');
        setRegisterTarget(null);
        setServerUpcoming((prev) =>
          prev
            ? prev.map((w) => (w.id === webinar.id ? { ...w, confirmed: w.confirmed + 1 } : w))
            : prev,
        );
      } catch (err) {
        const msg =
          err instanceof ApiError
            ? err.message || 'Inscription impossible'
            : 'Inscription impossible — vérifiez votre connexion.';
        toast(msg, 'error');
      }
    },
    [toast],
  );

  const exportUpcomingCsv = useCallback(() => {
    const rows = [
      ['ID', 'Jour', 'Heure', 'Titre', 'Sous-titre', 'Inscrits', 'Capacité', 'Badge'],
      ...(serverUpcoming ?? []).map((w) => [
        w.id,
        w.weekday,
        w.time,
        w.title,
        w.subtitle,
        String(w.confirmed),
        String(w.capacity),
        w.badge.label,
      ]),
    ];
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `webinaires-a-venir-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast(`Webinaires exportés · ${serverUpcoming?.length ?? 0}`, 'success');
  }, [serverUpcoming, toast]);

  const upcoming = useMemo<UpcomingWebinar[]>(() => {
    if (serverUpcoming && serverUpcoming.length > 0) return serverUpcoming;
    return DEMO_UPCOMING;
  }, [serverUpcoming]);

  const timer = useMemo(() => formatCountdown(secondsLeft), [secondsLeft]);
  const sessionTimer = useMemo(() => formatCountdown(sessionSeconds), [sessionSeconds]);

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512]">
      <div className="mx-auto w-full max-w-[1600px] px-6 py-8 lg:px-10 space-y-6">
        <WebinarsHeader
          locale={locale}
          userName={userName}
          orgName={orgName}
          onSchedule={() =>
            toast(
              'La programmation arrive en V10 Checkout — ajoute un prospect en attendant.',
              'info',
            )
          }
          onLaunchLive={() =>
            toast('Studio live RezoBrain · intégration OBS prévue en V10.', 'info')
          }
        />

        {error && (
          <section
            role="alert"
            className="rounded-[20px] border border-[#FCA5A5] bg-[#FEF2F2] p-5 text-sm text-[#991B1B]"
          >
            <strong className="font-semibold">Chargement interrompu · </strong>
            {error}
          </section>
        )}

        <section
          aria-label="Indicateurs webinaires"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          <WebinarKpiCard
            icon={Video}
            label="Webinaires cette semaine"
            value="3"
            hint="Dont 1 live en direct maintenant"
          />
          <WebinarKpiCard
            icon={Users}
            label="Participants moyens / session"
            value="128"
            hint="Pic 212 participants · 23 oct."
          />
          <WebinarKpiCard
            icon={TrendingUp}
            label="Conversion post-webinaire"
            value="37.5%"
            hint="Prévision RezoBrain J+72h"
            valueTone="signature"
          />
          <WebinarKpiCard
            icon={Flame}
            label="Packs Pro vendus en live"
            value="18"
            hint="1 350 000 FCFA ce mois"
          />
        </section>

        <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <LiveStageCard
              userName={userName}
              sessionTimer={sessionTimer}
              flashTimer={timer}
              secondsLeft={secondsLeft}
            />
          </div>
          <BroadcastStatusPanel />
        </section>

        <section>
          <UpcomingWebinarsCard
            locale={locale}
            upcoming={upcoming}
            loading={upcomingLoading}
            onRegister={setRegisterTarget}
          />
        </section>

        <section>
          <FollowUpTableCard />
        </section>

        <section>
          <PastWebinarsCard
            onExport={exportUpcomingCsv}
            canExport={(serverUpcoming?.length ?? 0) > 0}
          />
        </section>

        <ComplianceStrip />
      </div>

      {registerTarget && (
        <RegisterWebinarModal
          webinar={registerTarget}
          onClose={() => setRegisterTarget(null)}
          onSubmit={(payload) => submitRegister(registerTarget, payload)}
        />
      )}
    </div>
  );
}

/* =======================================================================
   Header
   ======================================================================= */

function WebinarsHeader({
  locale,
  userName,
  orgName,
  onSchedule,
  onLaunchLive,
}: {
  locale: string;
  userName: string;
  orgName: string;
  onSchedule: () => void;
  onLaunchLive: () => void;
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
              <Radio className="h-3 w-3" />
              Webinaires live · RezoFlow stage
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#DC2626]/40 bg-[#FEF2F2] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#DC2626]">
              <PulseDot />
              Live · Direct Cluster Abidjan
            </span>
          </div>
          <h1 className="mt-3 text-[28px] leading-tight font-bold tracking-tight text-[#0E1512] lg:text-[34px]">
            Webinaires &amp; closing flash
          </h1>
          <p className="mt-1.5 max-w-[760px] text-sm text-[#4A5550]">
            Diffusion en direct par{' '}
            <strong className="font-semibold text-[#0E1512]">{userName}</strong> · {orgName}.
            Cluster Abidjan &amp; Afrique de l&apos;Ouest · 87 participants · chat modéré, broadcast
            WhatsApp Cloud API et SMS Flash de secours GSM intégrés.
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2 font-mono text-[11px] text-[#6E7A74]">
            <span className="uppercase tracking-widest">Stage leader</span>
            <span className="rounded-md border border-[#E3DDD2] bg-[#FAF8F4] px-2 py-0.5 font-semibold text-[#0E1512]">
              RZ-24817
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onSchedule}
              className={cx(BUTTON_CLASSES.secondary, 'h-10 px-4 text-xs')}
            >
              <Calendar className="h-3.5 w-3.5" />
              Programmer un webinaire
            </button>
            <button
              type="button"
              onClick={onLaunchLive}
              className={cx(BUTTON_CLASSES.primary, 'h-10 px-4 text-xs')}
            >
              <Video className="h-3.5 w-3.5" />
              Lancer un direct
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

function PulseDot() {
  return (
    <span className="relative flex h-2 w-2" aria-hidden>
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#DC2626] opacity-60" />
      <span className="relative inline-flex h-2 w-2 rounded-full bg-[#DC2626]" />
    </span>
  );
}

/* =======================================================================
   KPI cards
   ======================================================================= */

interface WebinarKpiCardProps {
  icon: typeof Video;
  label: string;
  value: string;
  hint: string;
  valueTone?: 'default' | 'signature';
}

function WebinarKpiCard({ icon: Icon, label, value, hint, valueTone }: WebinarKpiCardProps) {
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
        <span
          className={cx(
            'font-mono text-[28px] leading-none font-bold tabular-nums',
            valueTone === 'signature' ? 'text-[#0B5D35]' : 'text-[#0E1512]',
          )}
        >
          {value}
        </span>
        <p className="mt-2 text-[11px] text-[#4A5550]">{hint}</p>
      </div>
    </article>
  );
}

/* =======================================================================
   Live stage card
   ======================================================================= */

function LiveStageCard({
  userName,
  sessionTimer,
  flashTimer,
  secondsLeft,
}: {
  userName: string;
  sessionTimer: string;
  flashTimer: string;
  secondsLeft: number;
}) {
  const urgent = secondsLeft < 5 * 60;
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">
            Scène principale · session en direct
          </h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
            Découvrir l&apos;opportunité RezoFlow &amp; développer son réseau en Afrique
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DC2626]/40 bg-[#FEF2F2] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#DC2626]">
          <PulseDot />
          En direct
        </span>
      </div>

      {/* Video stage */}
      <div
        className="relative aspect-video w-full overflow-hidden"
        style={{
          background: '#0E1512',
          backgroundImage:
            'radial-gradient(rgba(31,214,122,0.12) 1px, transparent 1px),' +
            ' linear-gradient(135deg, rgba(31,214,122,0.05), rgba(14,21,18,0.0))',
          backgroundSize: '22px 22px, 100% 100%',
        }}
      >
        <div className="absolute left-5 top-5 flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DC2626]/40 bg-[#DC2626]/14 px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-[#FEE2E2]">
            <PulseDot />
            Direct
          </span>
          <span className="rounded-full border border-[#1FD67A]/40 bg-[#1FD67A]/14 px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-[#1FD67A]">
            Cluster Abidjan
          </span>
        </div>
        <div className="absolute right-5 top-5 flex items-center gap-2">
          <StageStat icon={Eye} value="87" label="viewers" />
          <StageStat icon={MessageSquare} value="24" label="chat" />
          <StageStat icon={Timer} value={sessionTimer} label="" mono />
        </div>

        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#1FD67A] text-[#0E1512] shadow-[0_12px_32px_-8px_rgba(31,214,122,0.55)]">
              <Mic className="h-8 w-8" strokeWidth={1.5} />
            </span>
            <p className="mt-3 text-sm font-semibold text-[#F4F1EA]">
              {userName} · Pack Pro Distributeur
            </p>
            <p className="mt-0.5 font-mono text-[11px] uppercase tracking-widest text-[#9AA6A0]">
              Diffusion sécurisée 1080p · passerelle WABA Meta
            </p>
          </div>
        </div>

        <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-[14px] border border-[#1F2B26] bg-[#0E1512]/80 p-1 backdrop-blur-sm">
          <ControlButton icon={Mic} label="Micro" />
          <ControlButton icon={Video} label="Caméra" />
          <ControlButton icon={MessageSquare} label="Chat" />
          <ControlButton icon={Users} label="Participants" />
          <ControlButton icon={Zap} label="Terminer" tone="danger" />
        </div>
      </div>

      {/* Flash offer */}
      <div className="grid grid-cols-1 gap-4 border-t border-[#E3DDD2] bg-[#FAF8F4] p-5 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <span className={LABEL_CLASSES.eyebrow}>Offre flash active · pack Pro</span>
          <h3 className="mt-1 text-lg font-bold text-[#0E1512]">
            Pack Pro Distributeur &amp; Licence RezoFlow
          </h3>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-[26px] font-bold text-[#0E1512] tabular-nums">
              75 000
            </span>
            <span className="font-mono text-xs text-[#6E7A74]">FCFA</span>
            <span className="rounded-full border border-[#E3DDD2] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#4A5550] line-through">
              150 000
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-[#4A5550]">
            <GuaranteePill icon={ShieldCheck} label="Société agréée" />
            <GuaranteePill icon={Timer} label="Garantie 14 j" />
            <GuaranteePill icon={Send} label="Reçu SMS instantané" />
            <GuaranteePill icon={Check} label="Réseau certifié" />
          </div>
        </div>
        <div
          className={cx(
            'flex flex-col justify-between rounded-[14px] border p-4',
            urgent ? 'border-[#DC2626]/40 bg-[#FEF2F2]' : 'border-[#1FD67A]/40 bg-[#1FD67A]/14',
          )}
        >
          <div className="flex items-center justify-between">
            <span
              className={cx(LABEL_CLASSES.eyebrow, urgent ? 'text-[#DC2626]' : 'text-[#0B5D35]')}
            >
              Fermeture dans
            </span>
            <Timer
              className={cx('h-4 w-4', urgent ? 'text-[#DC2626]' : 'text-[#0B5D35]')}
              strokeWidth={1.5}
            />
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className={cx(
                'font-mono text-[36px] leading-none font-bold tabular-nums',
                urgent ? 'text-[#DC2626]' : 'text-[#0B5D35]',
              )}
            >
              {flashTimer}
            </span>
          </div>
          <button
            type="button"
            className={cx(
              'mt-3 inline-flex h-10 items-center justify-center gap-1.5 rounded-[12px] text-xs font-semibold transition',
              urgent
                ? 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
                : 'bg-[#1FD67A] text-[#0E1512] hover:bg-[#19BE6B]',
            )}
          >
            <Zap className="h-3.5 w-3.5" />
            Déclencher l&apos;offre flash
          </button>
        </div>
      </div>
    </article>
  );
}

function StageStat({
  icon: Icon,
  value,
  label,
  mono,
}: {
  icon: typeof Eye;
  value: string;
  label: string;
  mono?: boolean;
}) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-full border border-[#1F2B26] bg-[#0E1512]/80 px-2.5 py-1 text-[10px] uppercase tracking-widest text-[#F4F1EA] backdrop-blur-sm',
        mono && 'font-mono tabular-nums',
      )}
    >
      <Icon className="h-3 w-3 text-[#1FD67A]" strokeWidth={1.5} />
      {value}
      {label && <span className="text-[#9AA6A0]">· {label}</span>}
    </span>
  );
}

function ControlButton({
  icon: Icon,
  label,
  tone,
}: {
  icon: typeof Mic;
  label: string;
  tone?: 'danger';
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cx(
        'inline-flex h-10 items-center gap-1.5 rounded-[12px] px-3 text-xs font-medium transition',
        tone === 'danger'
          ? 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
          : 'bg-[#151F1B] text-[#F4F1EA] hover:bg-[#1F2B26]',
      )}
    >
      <Icon className="h-4 w-4" strokeWidth={1.5} />
      {label}
    </button>
  );
}

function GuaranteePill({ icon: Icon, label }: { icon: typeof ShieldCheck; label: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#E3DDD2] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#4A5550]">
      <Icon className="h-3 w-3 text-[#0B5D35]" strokeWidth={1.5} />
      {label}
    </span>
  );
}

/* =======================================================================
   Broadcast status panel
   ======================================================================= */

function BroadcastStatusPanel() {
  return (
    <aside
      className="flex h-full flex-col gap-4 rounded-[20px] border border-[#1F2B26] p-5 text-[#F4F1EA]"
      style={{
        background: '#0E1512',
        backgroundImage: 'radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
        boxShadow: '0 8px 24px -8px rgba(14,21,18,0.4)',
      }}
    >
      <div>
        <span className={cx(LABEL_CLASSES.eyebrow, 'text-[#9AA6A0]')}>
          Broadcast WhatsApp · passerelle WABA
        </span>
        <h2 className="mt-1 text-lg font-semibold text-[#F4F1EA]">48 prospects chauds ciblés</h2>
      </div>

      <div className="space-y-3">
        <BroadcastRow label="Livrés" value={45} total={48} tone="signature" />
        <BroadcastRow label="Lus" value={37} total={48} tone="signature" />
        <BroadcastRow label="Réponses" value={14} total={48} tone="signature" />
        <BroadcastRow label="Échecs (SMS flash)" value={3} total={48} tone="danger" />
      </div>

      <div className="rounded-[12px] border border-[#1F2B26] bg-[#151F1B] p-3">
        <p className="font-mono text-[10px] uppercase tracking-widest text-[#9AA6A0]">
          Convertis en direct
        </p>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="font-mono text-[32px] font-bold text-[#1FD67A] tabular-nums">+5</span>
          <span className="font-mono text-xs text-[#9AA6A0]">packs Pro · 375 000 FCFA</span>
        </div>
        <p className="mt-1 text-[11px] text-[#9AA6A0]">
          Taux d&apos;intérêt mesuré :{' '}
          <strong className="font-semibold text-[#1FD67A]">91 %</strong>
        </p>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-[12px] border border-[#1F2B26] bg-[#151F1B] text-xs font-medium text-[#F4F1EA] transition hover:border-[#1FD67A]"
        >
          <Smartphone className="h-3.5 w-3.5" />
          SMS failover (3)
        </button>
        <button
          type="button"
          className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-[12px] bg-[#1FD67A] text-xs font-semibold text-[#0E1512] transition hover:bg-[#19BE6B]"
        >
          <Send className="h-3.5 w-3.5" />
          Ping flash
        </button>
      </div>

      <p className="font-mono text-[10px] uppercase tracking-widest text-[#9AA6A0]">
        Sécurité anti-ban WhatsApp Cloud API certifiée
      </p>
    </aside>
  );
}

function BroadcastRow({
  label,
  value,
  total,
  tone,
}: {
  label: string;
  value: number;
  total: number;
  tone: 'signature' | 'danger';
}) {
  const pct = Math.min(100, Math.round((value / total) * 100));
  const bar = tone === 'danger' ? 'bg-[#DC2626]' : 'bg-[#1FD67A]';
  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-[#F4F1EA]">{label}</span>
        <span className="font-mono text-[11px] tabular-nums text-[#9AA6A0]">
          {value} / {total} · {pct}%
        </span>
      </div>
      <div
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#1F2B26]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <div
          className={cx('h-full rounded-full transition-all duration-500', bar)}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/* =======================================================================
   Upcoming webinars
   ======================================================================= */

function UpcomingWebinarsCard({
  locale,
  upcoming,
  loading,
  onRegister,
}: {
  locale: string;
  upcoming: UpcomingWebinar[];
  loading: boolean;
  onRegister: (w: UpcomingWebinar) => void;
}) {
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">Prochains webinaires programmés</h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
            Cette semaine · Afrique de l&apos;Ouest · fuseau GMT
          </p>
        </div>
        <Link
          href={`/${locale}/app/network-marketing/crm`}
          prefetch={false}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#0E1512] transition hover:text-[#0B5D35]"
        >
          Inviter des prospects
          <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>
      {loading ? (
        <ul
          className="grid grid-cols-1 gap-3 p-5 md:grid-cols-3"
          aria-busy
          aria-label="Chargement des webinaires"
        >
          {Array.from({ length: 3 }).map((_, i) => (
            <li
              key={i}
              className="flex h-full flex-col gap-3 rounded-[16px] border border-[#E3DDD2] bg-[#FFFFFF] p-4"
            >
              <div className="flex items-center justify-between">
                <SkeletonBlock className="h-3 w-28" />
                <SkeletonBlock className="h-5 w-20 rounded-full" />
              </div>
              <div className="space-y-1.5">
                <SkeletonBlock className="h-4 w-4/5" />
                <SkeletonBlock className="h-3 w-3/5" />
              </div>
              <div className="mt-auto flex items-center justify-between">
                <SkeletonBlock className="h-3 w-16" />
                <SkeletonBlock className="h-6 w-16 rounded-[10px]" />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="grid grid-cols-1 gap-3 p-5 md:grid-cols-3">
          {upcoming.map((w) => (
            <li key={w.id}>
              <div className="flex h-full flex-col gap-3 rounded-[16px] border border-[#E3DDD2] bg-[#FFFFFF] p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
                    {w.weekday} · {w.time}
                  </span>
                  <span
                    className={cx(
                      'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest',
                      w.badge.tone === 'signature'
                        ? 'border-[#1FD67A]/40 bg-[#1FD67A]/14 text-[#0B5D35]'
                        : w.badge.tone === 'danger'
                          ? 'border-[#DC2626]/40 bg-[#FEF2F2] text-[#DC2626]'
                          : 'border-[#E3DDD2] bg-[#FAF8F4] text-[#4A5550]',
                    )}
                  >
                    {w.badge.label}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#0E1512]">{w.title}</p>
                  <p className="mt-0.5 text-[11px] text-[#4A5550]">{w.subtitle}</p>
                </div>
                <div className="mt-auto flex items-center justify-between text-[11px] text-[#6E7A74]">
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Users className="h-3 w-3" strokeWidth={1.5} />
                    {w.confirmed} / {w.capacity}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRegister(w)}
                    className="inline-flex items-center gap-1 rounded-[10px] bg-[#1FD67A] px-2 py-1 font-mono text-[10px] font-semibold text-[#0E1512] transition hover:bg-[#19BE6B]"
                  >
                    Inscrire
                    <ArrowUpRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </li>
          ))}
          <li>
            <button
              type="button"
              className="flex h-full min-h-[180px] w-full flex-col items-center justify-center gap-2 rounded-[16px] border border-dashed border-[#E3DDD2] bg-[#FAF8F4] p-4 text-xs text-[#4A5550] transition hover:border-[#1FD67A] hover:text-[#0B5D35]"
            >
              <Plus className="h-5 w-5" strokeWidth={1.5} />
              <span className="font-medium">Programmer un nouveau webinaire</span>
              <span className="font-mono text-[10px] uppercase tracking-widest">
                Jusqu&apos;à 500 participants
              </span>
            </button>
          </li>
        </ul>
      )}
    </article>
  );
}

/* =======================================================================
   Follow-up table
   ======================================================================= */

function FollowUpTableCard() {
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">
            Relance post-webinaire · 48 participants indécis détectés
          </h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
            Taux estimé de closing J+72 h ·{' '}
            <strong className="font-semibold text-[#0B5D35]">37,5 %</strong> prévu par RezoBrain
          </p>
        </div>
        <button type="button" className={cx(BUTTON_CLASSES.primary, 'h-9 px-3 text-xs')}>
          <Send className="h-3.5 w-3.5" />
          Déclencher le broadcast (48)
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="bg-[#FAF8F4] text-[11px] uppercase tracking-widest text-[#6E7A74]">
            <tr>
              <th className="px-5 py-3 text-left font-mono font-semibold">Participant</th>
              <th className="px-5 py-3 text-left font-mono font-semibold">Visionnage</th>
              <th className="px-5 py-3 text-left font-mono font-semibold">Dernière question</th>
              <th className="px-5 py-3 text-left font-mono font-semibold">Canal préféré</th>
              <th className="px-5 py-3 text-right font-mono font-semibold">Score RezoBrain</th>
              <th className="px-5 py-3 text-right font-mono font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3DDD2]/70">
            {FOLLOWUP_ROWS.map((row) => (
              <tr key={row.id}>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0E1512] font-mono text-xs font-bold text-[#1FD67A]"
                    >
                      {row.initials}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-[#0E1512]">
                        {row.flag} {row.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#6E7A74]">{row.city}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3 font-mono text-xs tabular-nums text-[#4A5550]">
                  {row.watched} / 48 min
                </td>
                <td className="px-5 py-3 text-xs text-[#0E1512]">« {row.question} »</td>
                <td className="px-5 py-3">
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#E3DDD2] bg-[#FAF8F4] px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#4A5550]">
                    {row.channelIcon}
                    {row.channelLabel}
                  </span>
                </td>
                <td className="px-5 py-3 text-right">
                  <span
                    className={cx(
                      'inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[11px] tabular-nums',
                      row.score >= 80
                        ? 'border-[#1FD67A]/40 bg-[#1FD67A]/14 text-[#0B5D35]'
                        : row.score >= 60
                          ? 'border-[#D97706]/40 bg-[#FFFBEB] text-[#92400E]'
                          : 'border-[#E3DDD2] bg-[#FAF8F4] text-[#4A5550]',
                    )}
                  >
                    {row.score}
                  </span>
                </td>
                <td className="px-5 py-3 text-right">
                  <button
                    type="button"
                    className="inline-flex h-7 items-center gap-1 rounded-[8px] bg-[#1FD67A] px-2 font-mono text-[10px] font-semibold text-[#0E1512] transition hover:bg-[#19BE6B]"
                  >
                    Relancer
                    <ArrowUpRight className="h-3 w-3" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E3DDD2] bg-[#FAF8F4] px-5 py-3">
        <span className="font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
          Affichage 5 / 48 · Sécurité anti-ban WhatsApp Cloud API
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-[#1FD67A]/40 bg-[#1FD67A]/14 px-2 py-0.5 font-mono text-[10px] text-[#0B5D35]">
          Paliers WhatsApp · Niveau 2 (1 000/jour)
        </span>
      </div>
    </article>
  );
}

/* =======================================================================
   Past webinars
   ======================================================================= */

function PastWebinarsCard({ onExport, canExport }: { onExport: () => void; canExport: boolean }) {
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">
            Historique des webinaires &amp; replays
          </h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
            Scellés horodatés · téléchargement MP4 1080p
          </p>
        </div>
        <button
          type="button"
          onClick={onExport}
          disabled={!canExport}
          className={cx(BUTTON_CLASSES.ghost, 'h-9 px-3 text-xs')}
        >
          <Download className="h-3.5 w-3.5" />
          Exporter CSV
        </button>
      </div>
      <ul className="divide-y divide-[#E3DDD2]/70">
        {PAST_WEBINARS.map((w) => (
          <li key={w.id} className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="flex min-w-0 items-center gap-3">
              <span
                aria-hidden
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#0E1512] text-[#1FD67A]"
              >
                <Video className="h-4 w-4" strokeWidth={1.5} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#0E1512]">{w.title}</p>
                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
                  {w.date} · {w.duration} · {w.peakViewers} pic
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-[11px] text-[#4A5550] tabular-nums">
                {w.participants} participants
              </span>
              <span className="font-mono text-[11px] text-[#0E1512] tabular-nums">
                +{w.packsSold} packs
              </span>
              <span
                className={cx(
                  'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest',
                  w.conversionPct >= 30
                    ? 'border-[#1FD67A]/40 bg-[#1FD67A]/14 text-[#0B5D35]'
                    : 'border-[#D97706]/40 bg-[#FFFBEB] text-[#92400E]',
                )}
              >
                <Activity className="h-2.5 w-2.5" strokeWidth={2} />
                {w.conversionPct}% conv.
              </span>
              <button
                type="button"
                className="inline-flex h-7 items-center gap-1 rounded-[8px] border border-[#E3DDD2] bg-[#FAF8F4] px-2 font-mono text-[10px] text-[#0E1512] transition hover:border-[#1FD67A] hover:text-[#0B5D35]"
              >
                Replay
                <ArrowUpRight className="h-3 w-3" />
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
        <ShieldCheck className="h-3.5 w-3.5 text-[#0B5D35]" />
        <span className="font-mono uppercase tracking-widest">
          WhatsApp Cloud API certifiée · Paliers WABA Meta · SMS Flash failover GSM
        </span>
      </div>
      <span className="font-mono text-[11px] text-[#6E7A74]">
        Syncrolum OS v2 · RezoFlow stage edition
      </span>
    </footer>
  );
}

/* =======================================================================
   Helpers & data
   ======================================================================= */

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/* --- Upcoming webinars --- */

interface UpcomingWebinar {
  id: string;
  weekday: string;
  time: string;
  title: string;
  subtitle: string;
  confirmed: number;
  capacity: number;
  badge: { label: string; tone: 'signature' | 'neutral' | 'danger' };
}

/* -----------------------------------------------------------------------
   Server → UI adapter — maps an UpcomingWebinarDTO (from the API) to the
   UpcomingWebinar shape the card renders. Badge tone is derived from
   capacity-fill ratio and campaign status so the UI stays coherent even
   when a team just names the webinar without setting a badge.
   ----------------------------------------------------------------------- */

function badgeForDto(dto: UpcomingWebinarDTO): {
  label: string;
  tone: 'signature' | 'neutral' | 'danger';
} {
  const fill = dto.capacity > 0 ? dto.confirmed / dto.capacity : 0;
  if (dto.status === 'DRAFT') {
    return { label: 'Brouillon', tone: 'neutral' };
  }
  if (fill >= 0.8) {
    return { label: 'Priorité haute', tone: 'danger' };
  }
  if (fill >= 0.4) {
    return { label: 'Signature Teranga', tone: 'signature' };
  }
  return { label: 'Terrain', tone: 'neutral' };
}

function mapDtoToUpcomingWebinar(dto: UpcomingWebinarDTO): UpcomingWebinar {
  return {
    id: dto.id,
    weekday: dto.weekday,
    time: dto.time,
    title: dto.title,
    subtitle: dto.subtitle || '—',
    confirmed: dto.confirmed,
    capacity: dto.capacity,
    badge: badgeForDto(dto),
  };
}

const DEMO_UPCOMING: UpcomingWebinar[] = [
  {
    id: 'u-1',
    weekday: 'Mercredi 11 déc.',
    time: '19:30 GMT',
    title: 'Opportunité RezoFlow · spécial Sénégal',
    subtitle: 'Wolof + FR · panel avec Awa Diallo (Diamant Dakar)',
    confirmed: 84,
    capacity: 150,
    badge: { label: 'Signature Teranga', tone: 'signature' },
  },
  {
    id: 'u-2',
    weekday: 'Jeudi 12 déc.',
    time: '20:00 GMT',
    title: 'Masterclass closing flash · Côte d&apos;Ivoire',
    subtitle: 'FR ivoirien + Baoulé · Serge Kouassi en direct Yopougon',
    confirmed: 128,
    capacity: 200,
    badge: { label: 'Priorité haute', tone: 'danger' },
  },
  {
    id: 'u-3',
    weekday: 'Samedi 14 déc.',
    time: '11:00 GMT',
    title: 'Onboarding sous-agents marchands',
    subtitle: 'Kit PLV + Smart POS · Cocody / Yopougon',
    confirmed: 42,
    capacity: 80,
    badge: { label: 'Terrain', tone: 'neutral' },
  },
];

/* --- Follow-up participants --- */

interface FollowUpRow {
  id: string;
  flag: string;
  name: string;
  initials: string;
  city: string;
  watched: number;
  question: string;
  channelLabel: string;
  channelIcon: React.ReactNode;
  score: number;
}

const FOLLOWUP_ROWS: FollowUpRow[] = [
  {
    id: 'f-1',
    flag: '🇨🇲',
    name: 'Jean-Marc Eboa',
    initials: 'JM',
    city: 'Douala · Bonapriso',
    watched: 42,
    question: 'Est-ce que ça marche aussi avec Orange Money Cameroun ?',
    channelLabel: 'WhatsApp · FR',
    channelIcon: <Circle className="h-2 w-2 fill-[#1FD67A] text-[#1FD67A]" />,
    score: 88,
  },
  {
    id: 'f-2',
    flag: '🇸🇳',
    name: 'Fatou Diallo',
    initials: 'FD',
    city: 'Dakar · Grand Yoff',
    watched: 39,
    question: 'Peut-on démarrer uniquement avec un téléphone ?',
    channelLabel: 'WhatsApp · Wolof',
    channelIcon: <Circle className="h-2 w-2 fill-[#1FD67A] text-[#1FD67A]" />,
    score: 82,
  },
  {
    id: 'f-3',
    flag: '🇨🇮',
    name: 'Koffi Kouamé',
    initials: 'KK',
    city: 'Abidjan · Cocody Angré',
    watched: 36,
    question: 'Quelle est la commission exacte sur un pack Pro revendu ?',
    channelLabel: 'WhatsApp · FR',
    channelIcon: <Circle className="h-2 w-2 fill-[#1FD67A] text-[#1FD67A]" />,
    score: 74,
  },
  {
    id: 'f-4',
    flag: '🇲🇱',
    name: 'Bakary Koné',
    initials: 'BK',
    city: 'Bamako · Faladié',
    watched: 28,
    question: 'Et si je n&apos;ai pas Internet tout le temps ?',
    channelLabel: 'SMS flash',
    channelIcon: <Circle className="h-2 w-2 fill-[#D97706] text-[#D97706]" />,
    score: 61,
  },
  {
    id: 'f-5',
    flag: '🇧🇫',
    name: 'Salimata Ouédraogo',
    initials: 'SO',
    city: 'Ouaga · Zone 1',
    watched: 24,
    question: 'Je dois d&apos;abord en parler à mon mari.',
    channelLabel: 'WhatsApp · Mooré',
    channelIcon: <Circle className="h-2 w-2 fill-[#1FD67A] text-[#1FD67A]" />,
    score: 54,
  },
];

/* --- Past webinars --- */

interface PastWebinar {
  id: string;
  title: string;
  date: string;
  duration: string;
  peakViewers: number;
  participants: number;
  packsSold: number;
  conversionPct: number;
}

const PAST_WEBINARS: PastWebinar[] = [
  {
    id: 'p-1',
    title: 'Closing flash Yopougon · pack Pro à 75 000 FCFA',
    date: '06 déc. 2026',
    duration: '47 min',
    peakViewers: 212,
    participants: 187,
    packsSold: 24,
    conversionPct: 42,
  },
  {
    id: 'p-2',
    title: 'Opportunité RezoFlow Sénégal · Wolof + FR',
    date: '02 déc. 2026',
    duration: '51 min',
    peakViewers: 148,
    participants: 132,
    packsSold: 15,
    conversionPct: 33,
  },
  {
    id: 'p-3',
    title: 'Masterclass duplication 30 min/jour',
    date: '28 nov. 2026',
    duration: '38 min',
    peakViewers: 96,
    participants: 84,
    packsSold: 6,
    conversionPct: 21,
  },
];

/* =======================================================================
   RegisterWebinarModal — POST /api/syncrolum/network-marketing/webinars/register
   ======================================================================= */

interface RegisterPayload {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  language?: 'FR' | 'EN' | 'WO' | 'BM';
}

interface RegisterResponseDTO {
  ok: true;
  registration: {
    contactId: string;
    webinarId: string;
    webinarTitle: string | null;
    name: string;
    phone: string;
    language: string | null;
    registeredAt: string;
  };
  message: string;
}

function RegisterWebinarModal({
  webinar,
  onClose,
  onSubmit,
}: {
  webinar: UpcomingWebinar;
  onClose: () => void;
  onSubmit: (payload: RegisterPayload) => Promise<void>;
}) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [language, setLanguage] = useState<'FR' | 'EN' | 'WO' | 'BM'>('FR');
  const [submitting, setSubmitting] = useState(false);

  const canSubmit =
    firstName.trim().length >= 1 &&
    lastName.trim().length >= 1 &&
    phone.trim().length >= 6 &&
    !submitting;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      const payload: RegisterPayload = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        language,
      };
      if (email.trim()) payload.email = email.trim();
      await onSubmit(payload);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="register-webinar-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1512]/40 p-4"
      onClick={onClose}
    >
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF] p-6 space-y-4"
        style={{ boxShadow: '0 24px 48px -12px rgba(14,21,18,0.25)' }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className={cx(PILL_CLASSES.signature, 'inline-flex items-center gap-1.5')}>
              <Video className="h-3 w-3" />
              Inscription webinaire
            </span>
            <h2
              id="register-webinar-title"
              className="mt-2 text-lg font-bold tracking-tight text-[#0E1512]"
            >
              {webinar.title}
            </h2>
            <p className="mt-1 text-xs text-[#4A5550]">
              {webinar.weekday} ·{' '}
              <strong className="font-semibold text-[#0E1512]">{webinar.time}</strong>
              {' · '}
              {webinar.confirmed} / {webinar.capacity} inscrits
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E3DDD2] bg-[#FAF8F4] text-[#4A5550] transition hover:bg-[#F4F1EA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className={cx(LABEL_CLASSES.inline, 'mb-1 block')}>Prénom</span>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              required
              minLength={1}
              maxLength={80}
              className={cx(INPUT_CLASSES.base, 'h-10')}
            />
          </label>
          <label className="block">
            <span className={cx(LABEL_CLASSES.inline, 'mb-1 block')}>Nom</span>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              required
              minLength={1}
              maxLength={80}
              className={cx(INPUT_CLASSES.base, 'h-10')}
            />
          </label>
        </div>

        <label className="block">
          <span className={cx(LABEL_CLASSES.inline, 'mb-1 block')}>Téléphone WhatsApp</span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+225 07 00 00 00"
            required
            minLength={6}
            maxLength={30}
            className={cx(INPUT_CLASSES.base, 'h-10')}
          />
        </label>

        <label className="block">
          <span className={cx(LABEL_CLASSES.inline, 'mb-1 block')}>Email (optionnel)</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={120}
            className={cx(INPUT_CLASSES.base, 'h-10')}
          />
        </label>

        <div>
          <span className={cx(LABEL_CLASSES.inline, 'mb-1 block')}>Langue du webinaire</span>
          <div className="grid grid-cols-4 gap-1 rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] p-0.5">
            {(['FR', 'EN', 'WO', 'BM'] as const).map((lng) => (
              <button
                key={lng}
                type="button"
                onClick={() => setLanguage(lng)}
                className={cx(
                  'rounded-[10px] px-3 py-2 text-xs font-medium transition',
                  language === lng
                    ? 'bg-[#FFFFFF] text-[#0E1512] shadow-sm'
                    : 'text-[#4A5550] hover:text-[#0E1512]',
                )}
              >
                {lng === 'FR'
                  ? 'Français'
                  : lng === 'EN'
                    ? 'English'
                    : lng === 'WO'
                      ? 'Wolof'
                      : 'Bambara'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] p-3 text-[11px] text-[#4A5550]">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0B5D35]" />
          <span>
            L&apos;inscrit·e reçoit un rappel WhatsApp J-1 et un lien d&apos;accès 15 min avant la
            session.
          </span>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className={cx(BUTTON_CLASSES.ghost, 'h-10 px-4 text-xs')}
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className={cx(BUTTON_CLASSES.primary, 'h-10 px-5 text-xs')}
          >
            {submitting ? 'Inscription…' : "Confirmer l'inscription"}
          </button>
        </div>
      </form>
    </div>
  );
}
