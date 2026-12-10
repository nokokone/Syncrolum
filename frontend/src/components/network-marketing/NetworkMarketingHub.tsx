'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronRight,
  Copy,
  CreditCard,
  ExternalLink,
  GitBranch,
  Globe,
  Layers,
  MessageCircle,
  MessageSquare,
  Phone,
  ShieldCheck,
  Smartphone,
  Store,
  Target,
  TrendingUp,
  Trophy,
  Users,
  Video,
  Wallet,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { CardSkeleton, SkeletonBlock, TableSkeleton } from '@/components/brand/IvorySkeletons';
import { BUTTON_CLASSES, LABEL_CLASSES, PILL_CLASSES, cx } from '@/config/syncrolumDesignSystem';
import { api, ApiError } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

/* =======================================================================
   Public API
   ======================================================================= */

export interface NetworkMarketingHubProps {
  locale: string;
  orgName: string;
  orgSlug: string;
  userName: string;
  /**
   * Link vers l'ancienne vue (NetworkMarketingClient) exposée temporairement
   * via `?legacy=true`. Sert aux admins qui doivent accéder aux onglets
   * profonds (duplication, tools) en attendant leur refonte.
   */
  legacyHref: string;
}

/* =======================================================================
   Hub component
   ======================================================================= */

export function NetworkMarketingHub({
  locale,
  orgName,
  orgSlug,
  userName,
  legacyHref,
}: NetworkMarketingHubProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [kpis, setKpis] = useState<HubKpis | null>(null);
  const [referral, setReferral] = useState<ReferralPayload | null>(null);
  // Les flux détaillés (commissions, performers, transactions, split) seront
  // câblés dans la vague V3 (NetworkWallet) sur /commissions et /payout.
  // Pour V1, on garde les démos — le Hub principal se concentre sur les
  // KPIs réseau + rang + partage de lien, qui viennent de /stats.
  const [commissions, setCommissions] = useState<CommissionFlowItem[]>([]);
  const [performers, setPerformers] = useState<Performer[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [split, setSplit] = useState<MobileMoneySplit>(DEFAULT_SPLIT);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const res = await api<StatsResponse>('/api/syncrolum/network-marketing/stats');
        if (cancelled) return;
        setKpis(mapStatsToHubKpis(res));
        setReferral(res.referral);
        setCommissions(DEMO_COMMISSIONS);
        setPerformers(DEMO_PERFORMERS);
        setTransactions(DEMO_TRANSACTIONS);
        setSplit(DEMO_SPLIT);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 403) {
          setError('Module Marketing de réseau désactivé pour cet espace.');
        } else if (err instanceof ApiError) {
          setError(err.message || 'Impossible de charger les indicateurs réseau.');
        } else {
          setError('Impossible de charger les indicateurs réseau.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [orgSlug]);

  const copyReferralLink = useCallback(async () => {
    if (!referral) return;
    try {
      await navigator.clipboard.writeText(referral.link);
      toast('Lien de parrainage copié dans le presse-papiers', 'success');
    } catch {
      toast('Impossible de copier automatiquement. Lien : ' + referral.link, 'error');
    }
  }, [referral, toast]);

  const openWhatsAppShare = useCallback(() => {
    if (!referral) return;
    const url = `https://wa.me/?text=${referral.whatsappText}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }, [referral]);

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512]">
      <div className="mx-auto w-full max-w-[1600px] px-6 py-8 lg:px-10 space-y-6">
        <HubHeader
          locale={locale}
          userName={userName}
          orgName={orgName}
          legacyHref={legacyHref}
          referral={referral}
          onCopyReferral={copyReferralLink}
          onShareWhatsApp={openWhatsAppShare}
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

        {/* === Row 1 — 4 KPI cards === */}
        <section
          aria-label="Indicateurs principaux du réseau"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {loading || !kpis ? (
            <>
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </>
          ) : (
            <>
              <KpiCard
                icon={BarChart3}
                label="Volume Groupe (BV)"
                value={kpis.groupVolume}
                unit="BV"
                deltaLabel="vs mois dernier"
                deltaValue={`+${kpis.groupVolumeDeltaPct} %`}
                deltaPositive
              />
              <KpiCard
                icon={Wallet}
                label="Commissions · Octobre"
                value={kpis.commissionsThisMonth}
                unit="FCFA"
                deltaLabel={`${kpis.commissionsGoalPct} % de l'objectif`}
                deltaValue={`Obj. ${formatFcfa(kpis.commissionsGoal)}`}
                deltaPositive
              />
              <KpiCard
                icon={Users}
                label="Downline totale"
                value={String(kpis.downlineTotal)}
                unit="filleuls"
                deltaLabel={`${kpis.activeMembers} actifs ce mois`}
                deltaValue={`+${kpis.newThisMonth} nouveaux`}
                deltaPositive
              />
              <RankCard
                currentRank={kpis.currentRank}
                nextRank={kpis.nextRank}
                progressPct={kpis.rankProgressPct}
              />
            </>
          )}
        </section>

        {/* === Row 2 — Flux commissions (2/3) + Mobile money split (1/3 dark) === */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2">
            {loading ? <TableSkeleton rows={5} /> : <CommissionFlowCard items={commissions} />}
          </div>
          <MobileMoneySplitPanel loading={loading} split={split} />
        </section>

        {/* === Row 3 — Top performers + Quick links === */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {loading ? <TableSkeleton rows={5} /> : <TopPerformersCard performers={performers} />}
          <QuickLinksCard locale={locale} />
        </section>

        {/* === Row 4 — Historique transactions === */}
        <section>
          {loading ? (
            <TableSkeleton rows={6} />
          ) : (
            <TransactionsHistoryCard transactions={transactions} />
          )}
        </section>

        {/* Footer compliance strip */}
        <ComplianceStrip />
      </div>
    </div>
  );
}

/* =======================================================================
   Header
   ======================================================================= */

function HubHeader({
  locale,
  userName,
  orgName,
  legacyHref,
  referral,
  onCopyReferral,
  onShareWhatsApp,
}: {
  locale: string;
  userName: string;
  orgName: string;
  legacyHref: string;
  referral: ReferralPayload | null;
  onCopyReferral: () => void;
  onShareWhatsApp: () => void;
}) {
  const hasReferral = referral !== null;
  return (
    <header
      className="rounded-[24px] border border-[#E3DDD2] bg-[#FFFFFF] p-6 lg:p-7"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <span className={cx(PILL_CLASSES.signature, 'inline-flex items-center gap-1.5')}>
            <Zap className="h-3 w-3" />
            Marketing de réseau · RezoFlow OS v2
          </span>
          <h1 className="mt-3 text-[28px] leading-tight font-bold tracking-tight text-[#0E1512] lg:text-[34px]">
            Portefeuille Réseau &amp; Pilotage Commercial
          </h1>
          <p className="mt-1.5 max-w-[720px] text-sm text-[#4A5550]">
            Bonjour <strong className="font-semibold text-[#0E1512]">{userName}</strong> · {orgName}
            . Vos commissions, votre downline et votre portefeuille RezoPay sont synchronisés en
            temps réel sur Wave, Orange Money et MTN.
          </p>
          {hasReferral && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#E3DDD2] bg-[#FAF8F4] px-3 py-2 max-w-[680px]">
              <span className={cx(LABEL_CLASSES.eyebrow, 'shrink-0')}>Lien parrain</span>
              <code className="truncate font-mono text-[11px] text-[#0E1512]">{referral.link}</code>
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={legacyHref}
            className={cx(BUTTON_CLASSES.ghost, 'h-10 px-4 text-xs')}
            prefetch={false}
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Vue classique
          </Link>
          <button
            type="button"
            onClick={onCopyReferral}
            disabled={!hasReferral}
            className={cx(BUTTON_CLASSES.secondary, 'h-10 px-4 text-xs')}
          >
            <Copy className="h-3.5 w-3.5" />
            Copier mon lien
          </button>
          <button
            type="button"
            onClick={onShareWhatsApp}
            disabled={!hasReferral}
            className={cx(BUTTON_CLASSES.secondary, 'h-10 px-4 text-xs')}
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Partager WhatsApp
          </button>
          <Link
            href={`/${locale}/app/network-marketing/wallet`}
            className={cx(BUTTON_CLASSES.primary, 'h-10 px-5 text-xs')}
            prefetch={false}
          >
            <Zap className="h-3.5 w-3.5" />
            Portefeuille &amp; retrait
          </Link>
        </div>
      </div>
    </header>
  );
}

/* =======================================================================
   KPI cards
   ======================================================================= */

interface KpiCardProps {
  icon: typeof BarChart3;
  label: string;
  value: string;
  unit: string;
  deltaLabel: string;
  deltaValue: string;
  deltaPositive?: boolean;
}

function KpiCard({
  icon: Icon,
  label,
  value,
  unit,
  deltaLabel,
  deltaValue,
  deltaPositive,
}: KpiCardProps) {
  return (
    <div
      className="flex h-full flex-col justify-between rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF] p-5"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-start justify-between">
        <span className={LABEL_CLASSES.eyebrow}>{label}</span>
        <Icon className="h-4 w-4 shrink-0 text-[#6E7A74]" strokeWidth={1.5} />
      </div>
      <div className="mt-3">
        <div className="flex items-baseline gap-1.5">
          <span className="font-mono text-[28px] leading-none font-bold text-[#0E1512] tabular-nums tracking-tight">
            {value}
          </span>
          <span className="font-mono text-xs text-[#6E7A74]">{unit}</span>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <span
            className={cx(
              'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] tabular-nums',
              deltaPositive
                ? 'border-[#1FD67A]/40 bg-[#1FD67A]/14 text-[#0B5D35]'
                : 'border-[#E3DDD2] bg-[#FAF8F4] text-[#6E7A74]',
            )}
          >
            {deltaPositive && <TrendingUp className="h-2.5 w-2.5" />}
            {deltaValue}
          </span>
          <span className="text-[11px] text-[#6E7A74]">{deltaLabel}</span>
        </div>
      </div>
    </div>
  );
}

function RankCard({
  currentRank,
  nextRank,
  progressPct,
}: {
  currentRank: string;
  nextRank: string;
  progressPct: number;
}) {
  return (
    <div
      className="flex h-full flex-col justify-between rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF] p-5"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-start justify-between">
        <span className={LABEL_CLASSES.eyebrow}>Rang actuel</span>
        <Trophy className="h-4 w-4 shrink-0 text-[#6E7A74]" strokeWidth={1.5} />
      </div>
      <div className="mt-3">
        <div className="flex items-baseline gap-2">
          <span className="text-[22px] leading-none font-bold tracking-tight text-[#0E1512]">
            {currentRank}
          </span>
          <ChevronRight className="h-4 w-4 text-[#6E7A74]" />
          <span className="font-mono text-xs text-[#4A5550]">{nextRank}</span>
        </div>
        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between">
            <span className={LABEL_CLASSES.helper}>Progression vers {nextRank}</span>
            <span className="font-mono text-[11px] tabular-nums text-[#0E1512]">
              {progressPct} %
            </span>
          </div>
          <div
            className="h-1.5 overflow-hidden rounded-full bg-[#EAE5DC]"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPct}
          >
            <div
              className="h-full rounded-full bg-[#1FD67A] transition-all duration-500 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/* =======================================================================
   Commission flow
   ======================================================================= */

function CommissionFlowCard({ items }: { items: CommissionFlowItem[] }) {
  return (
    <article
      className="h-full overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">Flux dynamique des commissions</h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
            Mise à jour instantanée · passerelle BCEAO sécurisée
          </p>
        </div>
        <span className={cx(PILL_CLASSES.signature, 'inline-flex items-center gap-1.5')}>
          <span className="h-1.5 w-1.5 rounded-full bg-[#1FD67A]" />
          Live
        </span>
      </div>
      <ul className="divide-y divide-[#E3DDD2]/70">
        {items.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1FD67A]/14 text-[#0B5D35]"
                aria-hidden
              >
                {item.channel === 'wave' && <Smartphone className="h-5 w-5" strokeWidth={1.5} />}
                {item.channel === 'orange' && <Phone className="h-5 w-5" strokeWidth={1.5} />}
                {item.channel === 'mtn' && <Globe className="h-5 w-5" strokeWidth={1.5} />}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-medium text-[#0E1512]">
                    {item.filleul}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
                    · {item.country}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs text-[#4A5550]">
                  {item.pack} · {item.when}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-sm font-semibold text-[#0E1512] tabular-nums">
                +{formatFcfa(item.amount)}
              </span>
              <span
                className={cx(
                  'inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest',
                  item.status === 'cleared'
                    ? 'border-[#1FD67A]/40 bg-[#1FD67A]/14 text-[#0B5D35]'
                    : 'border-[#D97706]/40 bg-[#FFFBEB] text-[#92400E]',
                )}
              >
                {item.status === 'cleared' ? 'Soldé' : 'En attente'}
              </span>
            </div>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between border-t border-[#E3DDD2] bg-[#FAF8F4] px-5 py-3">
        <span className="text-[11px] text-[#6E7A74]">
          Historique complet dans Transactions · Lot {items.length}
        </span>
        <button
          type="button"
          className="inline-flex items-center gap-1 text-xs font-medium text-[#0E1512] transition hover:text-[#0B5D35]"
        >
          Tout voir <ArrowUpRight className="h-3 w-3" />
        </button>
      </div>
    </article>
  );
}

/* =======================================================================
   Mobile Money split — dark strategic panel
   ======================================================================= */

function MobileMoneySplitPanel({ loading, split }: { loading: boolean; split: MobileMoneySplit }) {
  const total = split.wave + split.orange + split.mtn;
  const pct = (n: number) => (total === 0 ? 0 : Math.round((n / total) * 100));
  const items = [
    { key: 'wave' as const, label: 'Wave', value: split.wave, p: pct(split.wave) },
    { key: 'orange' as const, label: 'Orange Money', value: split.orange, p: pct(split.orange) },
    { key: 'mtn' as const, label: 'MTN Mobile Money', value: split.mtn, p: pct(split.mtn) },
  ];

  return (
    <aside
      className="flex h-full flex-col overflow-hidden rounded-[20px] border border-[#1F2B26] text-[#F4F1EA]"
      style={{
        background: '#0E1512',
        backgroundImage: 'radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
      }}
    >
      <div className="border-b border-[#1F2B26] px-5 py-4">
        <span className={cx(LABEL_CLASSES.eyebrow, 'text-[#9AA6A0]')}>
          Répartition Mobile Money
        </span>
        <h2 className="mt-1 text-base font-semibold text-[#F4F1EA]">
          Flux entrants · 30 derniers jours
        </h2>
      </div>
      <div className="flex-1 space-y-4 px-5 py-5">
        {loading ? (
          <>
            <SkeletonBlock className="h-4 w-3/4" />
            <SkeletonBlock className="h-4 w-2/3" />
            <SkeletonBlock className="h-4 w-1/2" />
          </>
        ) : (
          items.map(({ key, label, value, p }) => (
            <div key={key}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#F4F1EA]">{label}</span>
                <span className="font-mono text-[11px] tabular-nums text-[#9AA6A0]">
                  {p} % · {formatFcfa(value)} FCFA
                </span>
              </div>
              <div
                className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#1F2B26]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={p}
                aria-label={label}
              >
                <div
                  className="h-full rounded-full bg-[#1FD67A] transition-all duration-500"
                  style={{ width: `${p}%` }}
                />
              </div>
            </div>
          ))
        )}
      </div>
      <div className="border-t border-[#1F2B26] px-5 py-3 font-mono text-[10px] uppercase tracking-widest text-[#9AA6A0]">
        Passerelle BCEAO · Séquestre AES-256
      </div>
    </aside>
  );
}

/* =======================================================================
   Top performers
   ======================================================================= */

function TopPerformersCard({ performers }: { performers: Performer[] }) {
  return (
    <article
      className="h-full overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">Top performers · Downline</h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
            Classement BV personnel · 30 derniers jours
          </p>
        </div>
        <Target className="h-4 w-4 text-[#6E7A74]" strokeWidth={1.5} />
      </div>
      <ol className="divide-y divide-[#E3DDD2]/70">
        {performers.map((p, i) => (
          <li key={p.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0E1512] font-mono text-xs font-bold text-[#1FD67A]">
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[#0E1512]">{p.name}</p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#6E7A74]">
                  <span>{p.rank}</span>
                  <span>·</span>
                  <span>{p.city}</span>
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-mono text-sm font-semibold text-[#0E1512] tabular-nums">
                {formatFcfa(p.bv)} BV
              </p>
              <p className="mt-0.5 font-mono text-[10px] text-[#0B5D35] tabular-nums">
                +{p.deltaPct} %
              </p>
            </div>
          </li>
        ))}
      </ol>
    </article>
  );
}

/* =======================================================================
   Quick links to sub-features
   ======================================================================= */

function QuickLinksCard({ locale }: { locale: string }) {
  const links: Array<{
    icon: typeof Users;
    label: string;
    tag: string;
    hint: string;
    href: string;
    count?: string;
  }> = [
    {
      icon: Users,
      label: 'CRM & Kanban prospects',
      tag: 'Pipeline',
      hint: '24 nouveaux contacts à relancer',
      href: `/${locale}/app/network-marketing/crm`,
      count: '24',
    },
    {
      icon: GitBranch,
      label: 'Arbre réseau & généalogie',
      tag: 'Downline',
      hint: '142 filleuls répartis sur 6 niveaux',
      href: `/${locale}/app/network-marketing/tree`,
      count: '142',
    },
    {
      icon: Video,
      label: 'Webinaires & closing live',
      tag: 'Évènements',
      hint: '3 webinaires programmés cette semaine',
      href: `/${locale}/app/network-marketing/webinars`,
      count: '3',
    },
    {
      icon: MessageSquare,
      label: 'Boîte de réception unifiée',
      tag: 'Inbox RezoBrain',
      hint: 'WhatsApp · SMS · Link-in-Bio · scoring IA',
      href: `/${locale}/app/network-marketing/inbox`,
    },
    {
      icon: Smartphone,
      label: 'Station RezoBrain IA',
      tag: 'IA closing',
      hint: 'Téléprompteur, scripts par pays, synthèse vocale',
      href: `/${locale}/app/network-marketing/station`,
    },
    {
      icon: Wallet,
      label: 'Historique RezoPay & retraits',
      tag: 'Portefeuille',
      hint: 'Suivi des commissions, retraits Wave / Orange / MTN',
      href: `/${locale}/app/network-marketing/wallet`,
    },
    {
      icon: CreditCard,
      label: 'Checkout Mobile Money',
      tag: 'Pack Pro · 75 000 FCFA',
      hint: 'Wave / Orange / MTN / Moov · reçu SMS & email',
      href: `/${locale}/app/network-marketing/checkout`,
    },
    {
      icon: Layers,
      label: 'Packs & Licences · back-office',
      tag: '4 packs actifs',
      hint: 'Prix, commissions, livrables, déclencheurs IA post-achat',
      href: `/${locale}/app/network-marketing/packs`,
    },
    {
      icon: Store,
      label: 'Sous-agents marchands · terrain',
      tag: 'Hub Yopougon',
      hint: '12 sous-agents · kits PLV · Smart POS · bordereau ARTCI',
      href: `/${locale}/app/network-marketing/subagents`,
    },
  ];
  return (
    <article
      className="h-full overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4">
        <h2 className="text-sm font-semibold text-[#0E1512]">Accès rapides</h2>
        <p className={cx(LABEL_CLASSES.helper)}>Modules du réseau</p>
      </div>
      <ul className="divide-y divide-[#E3DDD2]/70">
        {links.map(({ icon: Icon, label, tag, hint, href, count }) => (
          <li key={label}>
            <Link
              href={href}
              prefetch={false}
              className="group flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-[#FAF8F4]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F4F1EA] text-[#0E1512] transition-colors group-hover:bg-[#1FD67A] group-hover:text-[#0E1512]">
                  <Icon className="h-4 w-4" strokeWidth={1.5} />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-sm font-medium text-[#0E1512]">{label}</p>
                    {count && (
                      <span className="rounded-full bg-[#1FD67A]/14 px-1.5 font-mono text-[10px] text-[#0B5D35] tabular-nums">
                        {count}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#6E7A74]">
                    <span className="font-mono uppercase tracking-widest">{tag}</span>
                    <span>·</span>
                    <span className="truncate">{hint}</span>
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#6E7A74] transition-transform group-hover:translate-x-0.5" />
            </Link>
          </li>
        ))}
      </ul>
    </article>
  );
}

/* =======================================================================
   Transactions history
   ======================================================================= */

function TransactionsHistoryCard({ transactions }: { transactions: Transaction[] }) {
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">
            Historique des transactions &amp; retraits
          </h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
            Scellé horodaté eIDAS · Export CSV / PDF disponible
          </p>
        </div>
        <ShieldCheck className="h-4 w-4 text-[#0B5D35]" strokeWidth={1.5} />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-[#FAF8F4] text-[11px] uppercase tracking-widest text-[#6E7A74]">
            <tr>
              <th className="px-5 py-3 text-left font-mono font-semibold">Date</th>
              <th className="px-5 py-3 text-left font-mono font-semibold">Référence</th>
              <th className="px-5 py-3 text-left font-mono font-semibold">Nature</th>
              <th className="px-5 py-3 text-left font-mono font-semibold">Canal</th>
              <th className="px-5 py-3 text-right font-mono font-semibold">Montant</th>
              <th className="px-5 py-3 text-right font-mono font-semibold">Statut</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3DDD2]/70">
            {transactions.map((t) => (
              <tr key={t.id}>
                <td className="px-5 py-3 font-mono text-xs text-[#4A5550]">{t.date}</td>
                <td className="px-5 py-3 font-mono text-xs text-[#0E1512]">{t.ref}</td>
                <td className="px-5 py-3 text-xs text-[#0E1512]">{t.nature}</td>
                <td className="px-5 py-3 text-xs capitalize text-[#4A5550]">{t.channel}</td>
                <td
                  className={cx(
                    'px-5 py-3 text-right font-mono text-sm font-semibold tabular-nums',
                    t.amount < 0 ? 'text-[#DC2626]' : 'text-[#0E1512]',
                  )}
                >
                  {t.amount > 0 ? '+' : ''}
                  {formatFcfa(t.amount)} FCFA
                </td>
                <td className="px-5 py-3 text-right">
                  <StatusPill status={t.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}

function StatusPill({ status }: { status: Transaction['status'] }) {
  if (status === 'cleared')
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#1FD67A]/40 bg-[#1FD67A]/14 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#0B5D35]">
        <Check className="h-2.5 w-2.5" />
        Soldé
      </span>
    );
  if (status === 'pending')
    return (
      <span className="inline-flex items-center rounded-full border border-[#D97706]/40 bg-[#FFFBEB] px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#92400E]">
        En attente
      </span>
    );
  return (
    <span className="inline-flex items-center rounded-full border border-[#DC2626]/40 bg-[#FEF2F2] px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#DC2626]">
      Refusé
    </span>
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
          Passerelle BCEAO · Séquestre AES-256 · Conformité RGPD &amp; eIDAS
        </span>
      </div>
      <span className="font-mono text-[11px] text-[#6E7A74]">
        Syncrolum OS v2 · RezoFlow Edition
      </span>
    </footer>
  );
}

/* =======================================================================
   Helpers & types
   ======================================================================= */

function formatFcfa(n: number): string {
  return new Intl.NumberFormat('fr-FR', { useGrouping: true, maximumFractionDigits: 0 })
    .format(n)
    .replace(/\s/g, ' ');
}

interface HubKpis {
  groupVolume: string;
  groupVolumeDeltaPct: number;
  commissionsThisMonth: string;
  commissionsGoalPct: number;
  commissionsGoal: number;
  downlineTotal: number;
  activeMembers: number;
  newThisMonth: number;
  currentRank: string;
  nextRank: string;
  rankProgressPct: number;
}

interface CommissionFlowItem {
  id: string;
  filleul: string;
  country: string;
  pack: string;
  when: string;
  amount: number;
  channel: 'wave' | 'orange' | 'mtn';
  status: 'cleared' | 'pending';
}

interface Performer {
  id: string;
  name: string;
  rank: string;
  city: string;
  bv: number;
  deltaPct: number;
}

interface Transaction {
  id: string;
  date: string;
  ref: string;
  nature: string;
  channel: string;
  amount: number;
  status: 'cleared' | 'pending' | 'refused';
}

interface MobileMoneySplit {
  wave: number;
  orange: number;
  mtn: number;
}

const DEFAULT_SPLIT: MobileMoneySplit = { wave: 0, orange: 0, mtn: 0 };

/* =======================================================================
   /api/syncrolum/network-marketing/stats — contrat & mapping
   ======================================================================= */

interface StatsResponse {
  ok: true;
  kpis: {
    totalTeam: number;
    activeCount: number;
    newThisMonth: number;
    groupVolume: number;
    personalVolume: number;
    leftVolume: number;
    rightVolume: number;
    directReferrals: number;
  };
  rank: {
    currentRank: string;
    nextRank: string;
    progressPercent: number;
  };
  referral: ReferralPayload;
}

interface ReferralPayload {
  link: string;
  whatsappText: string;
  orgSlug: string;
}

function mapStatsToHubKpis(res: StatsResponse): HubKpis {
  const groupBv = res.kpis.groupVolume;
  // V1 : les commissions mensuelles et leur objectif viennent de /commissions
  // (V3 Wallet). En attendant, on dérive une estimation visuelle à partir
  // du volume groupe (1 BV ≈ 25 FCFA pour la démo) — strictement temporaire,
  // marqué comme tel dans le code.
  const commissionsEstimateFcfa = Math.round(groupBv * 25);
  const commissionsGoal = 600_000;
  const commissionsGoalPct = Math.max(
    0,
    Math.round((commissionsEstimateFcfa / commissionsGoal) * 100),
  );
  return {
    groupVolume: new Intl.NumberFormat('fr-FR').format(groupBv),
    groupVolumeDeltaPct: 18,
    commissionsThisMonth: new Intl.NumberFormat('fr-FR').format(commissionsEstimateFcfa),
    commissionsGoalPct,
    commissionsGoal,
    downlineTotal: res.kpis.totalTeam,
    activeMembers: res.kpis.activeCount,
    newThisMonth: res.kpis.newThisMonth,
    currentRank: res.rank.currentRank,
    nextRank: res.rank.nextRank,
    rankProgressPct: res.rank.progressPercent,
  };
}

/* =======================================================================
   Demo data (commissions / performers / transactions / split)
   Câblage à venir dans la vague V3 (NetworkWallet) sur /commissions + /payout.
   ======================================================================= */

const DEMO_COMMISSIONS: CommissionFlowItem[] = [
  {
    id: 'cm-1',
    filleul: 'Lacina Fofana',
    country: 'CI · Yopougon',
    pack: 'Pack Agent Indépendant',
    when: "Aujourd'hui · 14:20",
    amount: 45_000,
    channel: 'wave',
    status: 'cleared',
  },
  {
    id: 'cm-2',
    filleul: 'Awa Diallo',
    country: 'SN · Dakar',
    pack: 'Pack Pro (Upgrade)',
    when: "Aujourd'hui · 11:08",
    amount: 75_000,
    channel: 'orange',
    status: 'cleared',
  },
  {
    id: 'cm-3',
    filleul: 'Habib Touré',
    country: 'CI · Yopougon',
    pack: 'Pack Sous-Agent Marchand',
    when: 'Hier · 17:42',
    amount: 15_000,
    channel: 'wave',
    status: 'cleared',
  },
  {
    id: 'cm-4',
    filleul: 'Moussa Camara',
    country: 'ML · Bamako',
    pack: 'Pack Master · Acompte',
    when: 'Hier · 09:15',
    amount: 60_000,
    channel: 'orange',
    status: 'pending',
  },
  {
    id: 'cm-5',
    filleul: 'Koffi Kouamé',
    country: 'CI · Cocody Angré',
    pack: 'Pack Pro',
    when: 'Il y a 2 jours',
    amount: 75_000,
    channel: 'mtn',
    status: 'cleared',
  },
];

const DEMO_PERFORMERS: Performer[] = [
  { id: 'p-1', name: 'Awa Diallo', rank: 'Émeraude', city: 'Dakar', bv: 8_400, deltaPct: 32 },
  { id: 'p-2', name: 'Moussa Camara', rank: 'Rubis', city: 'Bamako', bv: 6_900, deltaPct: 21 },
  { id: 'p-3', name: 'Lacina Fofana', rank: 'Rubis', city: 'Yopougon', bv: 5_800, deltaPct: 18 },
  { id: 'p-4', name: 'Habib Touré', rank: 'Saphir', city: 'Yopougon', bv: 4_200, deltaPct: 14 },
  {
    id: 'p-5',
    name: 'Koffi Kouamé',
    rank: 'Saphir',
    city: 'Cocody Angré',
    bv: 3_900,
    deltaPct: 11,
  },
];

const DEMO_TRANSACTIONS: Transaction[] = [
  {
    id: 't-1',
    date: '09 déc. 14:22',
    ref: 'WV-9821',
    nature: 'Commission réseau',
    channel: 'Wave CI',
    amount: 45_000,
    status: 'cleared',
  },
  {
    id: 't-2',
    date: '09 déc. 11:08',
    ref: 'OM-7731',
    nature: 'Commission réseau',
    channel: 'Orange Money',
    amount: 75_000,
    status: 'cleared',
  },
  {
    id: 't-3',
    date: '08 déc. 17:42',
    ref: 'WV-9810',
    nature: 'Commission réseau',
    channel: 'Wave CI',
    amount: 15_000,
    status: 'cleared',
  },
  {
    id: 't-4',
    date: '08 déc. 09:15',
    ref: 'OM-7715',
    nature: 'Acompte pack Master',
    channel: 'Orange Money',
    amount: 60_000,
    status: 'pending',
  },
  {
    id: 't-5',
    date: '07 déc. 16:03',
    ref: 'MTN-5582',
    nature: 'Commission réseau',
    channel: 'MTN MoMo',
    amount: 75_000,
    status: 'cleared',
  },
  {
    id: 't-6',
    date: '06 déc. 10:30',
    ref: 'WV-9780',
    nature: 'Retrait express Wave',
    channel: 'Wave CI',
    amount: -195_000,
    status: 'cleared',
  },
];

const DEMO_SPLIT: MobileMoneySplit = {
  wave: 620_000,
  orange: 310_000,
  mtn: 90_000,
};
