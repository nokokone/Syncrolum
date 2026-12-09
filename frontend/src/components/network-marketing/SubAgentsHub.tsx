'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CardSkeleton, SkeletonBlock, TableSkeleton } from '@/components/brand/IvorySkeletons';
import type {
  SubAgentDTO,
  SubAgentsJournalResponse,
} from '@/app/api/syncrolum/subagents/journal/route';
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  Award,
  Badge,
  Check,
  ClipboardCheck,
  FileText,
  Flag,
  Image as ImageIcon,
  MapPin,
  Navigation,
  Package,
  QrCode,
  Radar,
  Send,
  ShieldCheck,
  Store,
  Truck,
  Users,
} from 'lucide-react';
import { BUTTON_CLASSES, LABEL_CLASSES, PILL_CLASSES, cx } from '@/config/syncrolumDesignSystem';

/* =======================================================================
   Public API
   ======================================================================= */

export interface SubAgentsHubProps {
  locale: string;
  userName: string;
  orgName: string;
}

type AgentStatus = 'active' | 'onboarding' | 'kit-delivered' | 'late';

export function SubAgentsHub({ locale, userName, orgName }: SubAgentsHubProps) {
  const [statusFilter, setStatusFilter] = useState<AgentStatus | 'all'>('all');
  const [serverAgents, setServerAgents] = useState<AgentRow[] | null>(null);
  const [serverKpis, setServerKpis] = useState<SubAgentsJournalResponse['kpis'] | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/syncrolum/subagents/journal', {
          credentials: 'same-origin',
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as SubAgentsJournalResponse;
        if (cancelled) return;
        setServerAgents(data.agents.map(mapDtoToAgentRow));
        setServerKpis(data.kpis);
      } catch {
        if (!cancelled) {
          setServerAgents([]);
          setServerKpis(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Pick a non-empty source: real agents if any, otherwise curated demo.
  const agents = useMemo<AgentRow[]>(() => {
    if (serverAgents && serverAgents.length > 0) return serverAgents;
    return DEMO_AGENTS;
  }, [serverAgents]);

  const counts = useMemo(() => {
    const base: Record<AgentStatus, number> = {
      active: 0,
      onboarding: 0,
      'kit-delivered': 0,
      late: 0,
    };
    for (const a of agents) base[a.status]++;
    return base;
  }, [agents]);

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return agents;
    return agents.filter((a) => a.status === statusFilter);
  }, [statusFilter, agents]);

  // KPI values: prefer server totals when real data is present, otherwise
  // curated demo numbers that match DEMO_AGENTS.
  const hasRealData = Boolean(serverAgents && serverAgents.length > 0);
  const kpiActive =
    hasRealData && serverKpis ? `${serverKpis.activeCount} / ${serverKpis.totalAgents}` : '9 / 12';
  const kpiKits =
    hasRealData && serverKpis ? `${serverKpis.kitsDelivered} / ${serverKpis.kitsTotal}` : '11 / 12';
  const kpiShops = hasRealData && serverKpis ? String(serverKpis.certifiedShops) : '7';
  const kpiVolume =
    hasRealData && serverKpis ? serverKpis.posVolumeFcfa.toLocaleString('fr-FR') : '8 400 000';

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512]">
      <div className="mx-auto w-full max-w-[1600px] px-6 py-8 lg:px-10 space-y-6">
        <SubAgentsHeader locale={locale} userName={userName} orgName={orgName} />

        <section
          aria-label="Indicateurs déploiement sous-agents"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {loading ? (
            <>
              <CardSkeleton lines={2} />
              <CardSkeleton lines={2} />
              <CardSkeleton lines={2} />
              <CardSkeleton lines={2} />
            </>
          ) : (
            <>
              <AgentsKpi
                icon={Users}
                label="Sous-agents actifs · cluster Yopougon"
                value={kpiActive}
                hint={
                  hasRealData
                    ? 'Dérivé des contacts ACTIF / LEADER'
                    : 'Synchronisation ARTCI en direct'
                }
                valueTone="signature"
              />
              <AgentsKpi
                icon={Package}
                label="Kits PLV livrés"
                value={kpiKits}
                hint={
                  hasRealData
                    ? 'Dérivé du statut déploiement'
                    : 'RezoLogistics · Hub Plateau → Angré'
                }
              />
              <AgentsKpi
                icon={Store}
                label="Boutiques certifiées"
                value={kpiShops}
                hint="Badge Or + sceau holographique"
              />
              <AgentsKpi
                icon={Activity}
                label="Volume Smart POS · 30 j"
                value={hasRealData && kpiVolume === '0' ? '—' : kpiVolume}
                hint="FCFA · 650 transactions MoMo/Wave"
              />
            </>
          )}
        </section>

        <section className="grid grid-cols-1 gap-5 xl:grid-cols-[1.4fr_1fr]">
          {loading ? (
            <>
              <div
                className="rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF] p-5"
                style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
                aria-busy
              >
                <SkeletonBlock className="mb-3 h-5 w-48" />
                <TableSkeleton rows={6} />
              </div>
              <CardSkeleton lines={6} />
            </>
          ) : (
            <>
              <AgentsTableCard
                filtered={filtered}
                statusFilter={statusFilter}
                setStatusFilter={setStatusFilter}
                counts={counts}
              />
              <HubCoordinationPanel locale={locale} />
            </>
          )}
        </section>

        <section>
          <KitPlvCard />
        </section>

        <section>
          <CertifiedStoresCard />
        </section>

        <section>
          <LateAgentsCard />
        </section>

        <ComplianceStrip />
      </div>
    </div>
  );
}

/* =======================================================================
   Header
   ======================================================================= */

function SubAgentsHeader({
  locale,
  userName,
  orgName,
}: {
  locale: string;
  userName: string;
  orgName: string;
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
              <Store className="h-3 w-3" />
              Sous-agents marchands · terrain
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#1FD67A]/40 bg-[#1FD67A]/14 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#0B5D35]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#1FD67A]" />
              Hub Yopougon actif · 12 balises GPS
            </span>
          </div>
          <h1 className="mt-3 text-[28px] leading-tight font-bold tracking-tight text-[#0E1512] lg:text-[34px]">
            Onboarding réseau marchand Yopougon
          </h1>
          <p className="mt-1.5 max-w-[760px] text-sm text-[#4A5550]">
            Coordination terrain pilotée par{' '}
            <strong className="font-semibold text-[#0E1512]">{userName}</strong>
            {' · '}
            {orgName} · 12 sous-agents marchands en déploiement groupé · kits PLV &amp; Smart POS
            livrés par RezoLogistics · scellé ARTCI UEMOA v4.2.
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2 font-mono text-[11px] text-[#6E7A74]">
            <span className="uppercase tracking-widest">Cluster ID</span>
            <span className="rounded-md border border-[#E3DDD2] bg-[#FAF8F4] px-2 py-0.5 font-semibold text-[#0E1512]">
              RZ-CI-YOP-24817
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className={cx(BUTTON_CLASSES.secondary, 'h-10 px-4 text-xs')}>
              <Navigation className="h-3.5 w-3.5" />
              Vue Google Maps Network
            </button>
            <button type="button" className={cx(BUTTON_CLASSES.primary, 'h-10 px-4 text-xs')}>
              <Send className="h-3.5 w-3.5" />
              Convocation itinéraire GPS
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

/* =======================================================================
   KPI
   ======================================================================= */

interface AgentsKpiProps {
  icon: typeof Users;
  label: string;
  value: string;
  hint: string;
  valueTone?: 'default' | 'signature';
}

function AgentsKpi({ icon: Icon, label, value, hint, valueTone }: AgentsKpiProps) {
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
   Agents table
   ======================================================================= */

function AgentsTableCard({
  filtered,
  statusFilter,
  setStatusFilter,
  counts,
}: {
  filtered: AgentRow[];
  statusFilter: AgentStatus | 'all';
  setStatusFilter: (s: AgentStatus | 'all') => void;
  counts: Record<AgentStatus, number>;
}) {
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex flex-col gap-3 border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">
            Journal télémétrique · 12 sous-agents
          </h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
            Yopougon Nord &amp; Sud · pilotes Smart POS + Wave CI (QR Marchand)
          </p>
        </div>
        <ul className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'Tous', count: filtered.length === 12 ? 12 : 12 },
              { id: 'active', label: 'Actifs', count: counts.active },
              { id: 'kit-delivered', label: 'Kit remis', count: counts['kit-delivered'] },
              { id: 'onboarding', label: 'Onboarding', count: counts.onboarding },
              { id: 'late', label: 'Retard', count: counts.late },
            ] as const
          ).map((f) => (
            <li key={f.id}>
              <button
                type="button"
                onClick={() => setStatusFilter(f.id)}
                aria-pressed={statusFilter === f.id}
                className={cx(
                  'inline-flex h-7 items-center gap-1 rounded-full border px-2.5 font-mono text-[10px] uppercase tracking-widest transition',
                  statusFilter === f.id
                    ? 'border-[#0E1512] bg-[#0E1512] text-[#F4F1EA]'
                    : 'border-[#E3DDD2] bg-[#FFFFFF] text-[#4A5550] hover:border-[#0E1512]/30',
                )}
              >
                {f.label}
                <span
                  className={cx(
                    'rounded-full px-1.5 font-mono text-[9px] tabular-nums',
                    statusFilter === f.id
                      ? 'bg-[#1FD67A] text-[#0E1512]'
                      : 'bg-[#E3DDD2] text-[#4A5550]',
                  )}
                >
                  {f.count}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="bg-[#FAF8F4] text-[11px] uppercase tracking-widest text-[#6E7A74]">
            <tr>
              <th className="px-5 py-3 text-left font-mono font-semibold">Sous-agent</th>
              <th className="px-5 py-3 text-left font-mono font-semibold">Boutique</th>
              <th className="px-5 py-3 text-left font-mono font-semibold">Kit &amp; PLV</th>
              <th className="px-5 py-3 text-left font-mono font-semibold">Smart POS</th>
              <th className="px-5 py-3 text-left font-mono font-semibold">Statut</th>
              <th className="px-5 py-3 text-right font-mono font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3DDD2]/70">
            {filtered.map((a) => (
              <tr key={a.id}>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden
                      className={cx(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold',
                        a.avatarClass,
                      )}
                    >
                      {a.initials}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#0E1512]">
                        {a.flag} {a.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#6E7A74]">{a.zone}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3 font-mono text-[11px] text-[#4A5550]">{a.shopId}</td>
                <td className="px-5 py-3">
                  <KitBadge delivered={a.kitDelivered} />
                </td>
                <td className="px-5 py-3 font-mono text-[11px] text-[#4A5550]">
                  <span className="rounded-full bg-[#FAF8F4] px-2 py-0.5 tabular-nums">
                    {a.posTx} tx · {a.posVolume}
                  </span>
                </td>
                <td className="px-5 py-3">
                  <StatusPill status={a.status} />
                </td>
                <td className="px-5 py-3 text-right">
                  <button
                    type="button"
                    className={cx(
                      'inline-flex h-7 items-center gap-1 rounded-[8px] px-2 font-mono text-[10px] font-semibold uppercase tracking-widest transition',
                      a.status === 'late'
                        ? 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
                        : 'bg-[#1FD67A] text-[#0E1512] hover:bg-[#19BE6B]',
                    )}
                  >
                    {a.status === 'late' ? 'Relancer' : 'Détails'}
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
          Bordereau ARTCI (PDF) scellé · Norme visuelle UEMOA v4.2
        </span>
        <button
          type="button"
          className="inline-flex items-center gap-1 rounded-full border border-[#E3DDD2] bg-[#FFFFFF] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#0E1512] transition hover:border-[#1FD67A] hover:text-[#0B5D35]"
        >
          <FileText className="h-3 w-3" />
          Exporter bordereau
        </button>
      </div>
    </article>
  );
}

function KitBadge({ delivered }: { delivered: boolean }) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest',
        delivered
          ? 'border-[#1FD67A]/40 bg-[#1FD67A]/14 text-[#0B5D35]'
          : 'border-[#D97706]/40 bg-[#FFFBEB] text-[#92400E]',
      )}
    >
      {delivered ? (
        <>
          <Check className="h-3 w-3" strokeWidth={3} />
          Remis
        </>
      ) : (
        <>
          <Truck className="h-3 w-3" strokeWidth={1.5} />
          En transit
        </>
      )}
    </span>
  );
}

function StatusPill({ status }: { status: AgentStatus }) {
  const map: Record<AgentStatus, { label: string; dot: string; wrap: string }> = {
    active: {
      label: 'Pilote actif',
      dot: 'bg-[#1FD67A]',
      wrap: 'border-[#1FD67A]/40 bg-[#1FD67A]/14 text-[#0B5D35]',
    },
    'kit-delivered': {
      label: 'Kit remis',
      dot: 'bg-[#0E1512]',
      wrap: 'border-[#E3DDD2] bg-[#FAF8F4] text-[#0E1512]',
    },
    onboarding: {
      label: 'Onboarding app',
      dot: 'bg-[#0072CE]',
      wrap: 'border-[#0072CE]/40 bg-[#0072CE]/10 text-[#0072CE]',
    },
    late: {
      label: 'Retard',
      dot: 'bg-[#DC2626]',
      wrap: 'border-[#DC2626]/40 bg-[#FEF2F2] text-[#DC2626]',
    },
  };
  const m = map[status];
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest',
        m.wrap,
      )}
    >
      <span className={cx('h-1.5 w-1.5 rounded-full', m.dot)} />
      {m.label}
    </span>
  );
}

/* =======================================================================
   Hub coordination panel
   ======================================================================= */

function HubCoordinationPanel({ locale }: { locale: string }) {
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
        <span className={cx(LABEL_CLASSES.eyebrow, 'text-[#9AA6A0]')}>Coordination terrain</span>
        <h2 className="mt-1 text-lg font-semibold text-[#F4F1EA]">Hub Plateau × Yopougon</h2>
      </div>

      <div className="rounded-[12px] border border-[#1F2B26] bg-[#151F1B] p-3">
        <p className="font-mono text-[10px] uppercase tracking-widest text-[#9AA6A0]">
          Synchronisation ARTCI
        </p>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="font-mono text-[32px] font-bold text-[#1FD67A] tabular-nums">
            12 / 12
          </span>
          <span className="font-mono text-xs text-[#9AA6A0]">balises GPS en direct</span>
        </div>
        <p className="mt-1 text-[11px] text-[#9AA6A0]">
          Dernière télémétrie ·{' '}
          <strong className="font-semibold text-[#1FD67A]">il y a 42 s</strong>
        </p>
      </div>

      <div>
        <span className={cx(LABEL_CLASSES.eyebrow, 'text-[#9AA6A0]')}>Timeline déploiement</span>
        <ul className="mt-2 space-y-3">
          {HUB_TIMELINE.map((t, i) => (
            <li key={t.id} className="relative flex gap-3">
              {i < HUB_TIMELINE.length - 1 && (
                <span
                  aria-hidden
                  className="absolute left-[11px] top-5 bottom-0 w-px bg-[#1F2B26]"
                />
              )}
              <span
                aria-hidden
                className={cx(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2',
                  t.done
                    ? 'border-[#1FD67A] bg-[#1FD67A] text-[#0E1512]'
                    : 'border-[#9AA6A0] bg-[#151F1B] text-[#9AA6A0]',
                )}
              >
                {t.done ? (
                  <Check className="h-3 w-3" strokeWidth={3} />
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-[#9AA6A0]" />
                )}
              </span>
              <div className="flex-1 pb-1">
                <p
                  className={cx(
                    'text-xs font-semibold',
                    t.done ? 'text-[#F4F1EA]' : 'text-[#9AA6A0]',
                  )}
                >
                  {t.title}
                </p>
                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-widest text-[#9AA6A0]">
                  {t.when}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <Link
        href={`/${locale}/app/network-marketing/inbox`}
        prefetch={false}
        className="inline-flex h-9 items-center justify-center gap-1 rounded-[12px] bg-[#1FD67A] text-xs font-semibold text-[#0E1512] transition hover:bg-[#19BE6B]"
      >
        <Radar className="h-3.5 w-3.5" />
        Ouvrir boîte de réception
      </Link>
      <p className="font-mono text-[10px] uppercase tracking-widest text-[#9AA6A0]">
        RezoLogistics Abidjan Nord · Bordereau émargé
      </p>
    </aside>
  );
}

/* =======================================================================
   Kit PLV card
   ======================================================================= */

function KitPlvCard() {
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">
            Kit PLV &amp; signalétique marchande
          </h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
            Supports personnalisés par boutique · Norme visuelle UEMOA v4.2
          </p>
        </div>
        <button type="button" className={cx(BUTTON_CLASSES.ghost, 'h-9 px-3 text-xs')}>
          <ImageIcon className="h-3.5 w-3.5" />
          Preuves de dépôt photo
        </button>
      </div>
      <ul className="grid grid-cols-1 gap-3 p-5 md:grid-cols-2 xl:grid-cols-4">
        {KIT_SUPPORTS.map((k) => (
          <li key={k.id}>
            <div className="flex h-full flex-col gap-3 rounded-[16px] border border-[#E3DDD2] bg-[#FFFFFF] p-4">
              <div className="flex items-start justify-between">
                <span
                  aria-hidden
                  className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#0E1512] text-[#1FD67A]"
                >
                  <k.icon className="h-4 w-4" strokeWidth={1.5} />
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#1FD67A]/40 bg-[#1FD67A]/14 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#0B5D35]">
                  <Check className="h-3 w-3" strokeWidth={3} />
                  Conforme
                </span>
              </div>
              <div>
                <p className="text-sm font-semibold text-[#0E1512]">{k.title}</p>
                <p className="mt-0.5 text-[11px] text-[#4A5550]">{k.desc}</p>
              </div>
              <div className="mt-auto flex items-center justify-between text-[11px] text-[#6E7A74]">
                <span className="font-mono uppercase tracking-widest">{k.format}</span>
                <span className="font-mono tabular-nums">{k.stockAvailable} en stock</span>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </article>
  );
}

/* =======================================================================
   Certified stores card
   ======================================================================= */

function CertifiedStoresCard() {
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">
            Boutiques officielles certifiées Syncrolum Rezo
          </h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
            Preuves visuelles photographiées · sceau holographique partenaire
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-[#1FD67A]/40 bg-[#1FD67A]/14 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#0B5D35]">
          <Award className="h-3 w-3" />7 boutiques labellisées
        </span>
      </div>
      <ul className="grid grid-cols-1 gap-3 p-5 md:grid-cols-2 xl:grid-cols-3">
        {CERTIFIED_STORES.map((s) => (
          <li key={s.id}>
            <div className="overflow-hidden rounded-[16px] border border-[#E3DDD2] bg-[#FFFFFF]">
              <div
                aria-hidden
                className="relative aspect-[16/9] w-full border-b border-[#E3DDD2]"
                style={{
                  background: 'linear-gradient(135deg, rgba(31,214,122,0.14), rgba(14,21,18,0.04))',
                  backgroundImage: 'radial-gradient(rgba(14,21,18,0.06) 1px, transparent 1px)',
                  backgroundSize: '18px 18px',
                }}
              >
                <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-[#1FD67A]/40 bg-[#FFFFFF] px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#0B5D35]">
                  <Badge className="h-3 w-3" />
                  Badge Or
                </span>
                <span className="absolute right-3 top-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#0E1512] text-[#1FD67A]">
                  <Store className="h-4 w-4" strokeWidth={1.5} />
                </span>
                <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-widest text-[#4A5550]">
                      Score RezoBrain Vision
                    </p>
                    <p className="mt-0.5 font-mono text-xl font-bold text-[#0E1512] tabular-nums">
                      {s.score} <span className="text-[10px] text-[#6E7A74]">/ 100</span>
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFFFF] px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#0E1512] shadow">
                    <ImageIcon className="h-3 w-3" strokeWidth={1.5} />
                    {s.photos} preuves
                  </span>
                </div>
              </div>
              <div className="p-4">
                <p className="text-sm font-semibold text-[#0E1512]">{s.owner}</p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#6E7A74]">
                  <MapPin className="h-3 w-3" strokeWidth={1.5} />
                  {s.address}
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {s.tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center rounded-full border border-[#E3DDD2] bg-[#FAF8F4] px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#4A5550]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between text-[11px] text-[#4A5550]">
                  <span>
                    Prime déblocage ·{' '}
                    <strong className="font-mono text-[#0B5D35] tabular-nums">
                      {s.unlockPrime} FCFA
                    </strong>
                  </span>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 rounded-[8px] border border-[#E3DDD2] bg-[#FFFFFF] px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-[#0E1512] transition hover:border-[#1FD67A] hover:text-[#0B5D35]"
                  >
                    Fiche
                    <ArrowUpRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </article>
  );
}

/* =======================================================================
   Late agents card
   ======================================================================= */

function LateAgentsCard() {
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#DC2626]/30 bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(220,38,38,0.1)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FEF2F2] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">
            Relance ciblée · 3 sous-agents retardataires
          </h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
            Objectif{' '}
            <strong className="font-semibold text-[#DC2626]">100 % activés à 12 h 00</strong> · 9
            prêts, 3 à récupérer
          </p>
        </div>
        <button
          type="button"
          className="inline-flex h-9 items-center gap-1 rounded-[12px] bg-[#DC2626] px-3 text-xs font-semibold text-white transition hover:bg-[#B91C1C]"
        >
          <Send className="h-3.5 w-3.5" />
          Broadcast WhatsApp (3)
        </button>
      </div>
      <ul className="divide-y divide-[#E3DDD2]/70">
        {LATE_AGENTS.map((a) => (
          <li key={a.id} className="flex items-center justify-between gap-4 px-5 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <span
                aria-hidden
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FEF2F2] font-mono text-xs font-bold text-[#DC2626]"
              >
                {a.initials}
              </span>
              <div>
                <p className="text-sm font-semibold text-[#0E1512]">
                  {a.flag} {a.name}
                </p>
                <p className="mt-0.5 text-[11px] text-[#6E7A74]">
                  {a.zone} · {a.lastSeen}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#DC2626]/40 bg-[#FEF2F2] px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#DC2626]">
                <Flag className="h-3 w-3" strokeWidth={1.5} />
                {a.blocker}
              </span>
              <button
                type="button"
                className="inline-flex h-7 items-center gap-1 rounded-[8px] bg-[#1FD67A] px-2 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0E1512] transition hover:bg-[#19BE6B]"
              >
                WhatsApp 1-clic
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
          ARTCI UEMOA v4.2 · Bordereau RezoLogistics scellé · sceau holographique partenaire · prime
          déblocage Pose
        </span>
      </div>
      <span className="font-mono text-[11px] text-[#6E7A74]">
        Syncrolum OS v2 · Terrain edition
      </span>
    </footer>
  );
}

/* =======================================================================
   Data
   ======================================================================= */

interface AgentRow {
  id: string;
  name: string;
  flag: string;
  initials: string;
  zone: string;
  shopId: string;
  kitDelivered: boolean;
  posTx: number;
  posVolume: string;
  status: AgentStatus;
  avatarClass: string;
}

/* -----------------------------------------------------------------------
   Server → UI adapter — maps a SubAgentDTO (from the API) to the richer
   AgentRow shape the table renders. Fields the server doesn't carry yet
   (zone, posVolume formatted string, avatarClass palette) get derived
   defaults from the DTO. The mapper stays pure for testability.
   ----------------------------------------------------------------------- */

function flagFromPhone(phone: string | null): string {
  if (!phone) return '🌍';
  const n = phone.replace(/\s/g, '');
  if (n.startsWith('+225')) return '🇨🇮';
  if (n.startsWith('+221')) return '🇸🇳';
  if (n.startsWith('+223')) return '🇲🇱';
  if (n.startsWith('+226')) return '🇧🇫';
  if (n.startsWith('+237')) return '🇨🇲';
  if (n.startsWith('+243')) return '🇨🇩';
  if (n.startsWith('+229')) return '🇧🇯';
  if (n.startsWith('+228')) return '🇹🇬';
  if (n.startsWith('+227')) return '🇳🇪';
  if (n.startsWith('+224')) return '🇬🇳';
  return '🌍';
}

function initialsFromName(name: string): string {
  const parts = name
    .split(/\s+/)
    .filter((p) => p.length > 0)
    .slice(0, 2);
  if (parts.length === 0) return 'XX';
  return parts.map((p) => p[0]!.toUpperCase()).join('');
}

function avatarClassForStatus(status: AgentStatus): string {
  switch (status) {
    case 'active':
      return 'bg-[#1FD67A]/14 text-[#0B5D35]';
    case 'kit-delivered':
      return 'bg-[#E3DDD2] text-[#0E1512]';
    case 'onboarding':
      return 'bg-[#0072CE]/14 text-[#0072CE]';
    case 'late':
      return 'bg-[#DC2626]/14 text-[#DC2626]';
  }
}

function formatVolumeFcfa(v: number): string {
  if (v <= 0) return '—';
  return `${v.toLocaleString('fr-FR')} FCFA`;
}

function mapDtoToAgentRow(dto: SubAgentDTO): AgentRow {
  return {
    id: dto.id,
    name: dto.name,
    flag: flagFromPhone(dto.phone),
    initials: initialsFromName(dto.name),
    zone: dto.zoneHint ?? 'Yopougon · cluster RezoBrain',
    shopId: dto.shopId,
    kitDelivered: dto.kitDelivered,
    posTx: dto.posTx,
    posVolume: formatVolumeFcfa(dto.posVolumeFcfa),
    status: dto.status,
    avatarClass: avatarClassForStatus(dto.status),
  };
}

const DEMO_AGENTS: AgentRow[] = [
  {
    id: 'a-moussa',
    name: 'Moussa Camara',
    flag: '🇨🇮',
    initials: 'MC',
    zone: 'Yopougon Siporex',
    shopId: '#RZ-CI-MC-01',
    kitDelivered: true,
    posTx: 48,
    posVolume: '1 240 000 FCFA',
    status: 'active',
    avatarClass: 'bg-[#1FD67A]/14 text-[#0B5D35]',
  },
  {
    id: 'a-bakary',
    name: 'Bakary Koné',
    flag: '🇲🇱',
    initials: 'BK',
    zone: 'Yopougon Attié',
    shopId: '#RZ-CI-BK-02',
    kitDelivered: true,
    posTx: 32,
    posVolume: '820 000 FCFA',
    status: 'active',
    avatarClass: 'bg-[#1FD67A]/14 text-[#0B5D35]',
  },
  {
    id: 'a-ibrahim',
    name: 'Ibrahim Coulibaly',
    flag: '🇨🇮',
    initials: 'IC',
    zone: 'Yopougon Niangon Sud',
    shopId: '#RZ-CI-IC-03',
    kitDelivered: true,
    posTx: 27,
    posVolume: '690 000 FCFA',
    status: 'active',
    avatarClass: 'bg-[#1FD67A]/14 text-[#0B5D35]',
  },
  {
    id: 'a-salimata',
    name: 'Salimata Bamba',
    flag: '🇨🇮',
    initials: 'SB',
    zone: 'Yopougon Toits Rouges',
    shopId: '#RZ-CI-SB-04',
    kitDelivered: true,
    posTx: 21,
    posVolume: '540 000 FCFA',
    status: 'active',
    avatarClass: 'bg-[#1FD67A]/14 text-[#0B5D35]',
  },
  {
    id: 'a-adama',
    name: 'Adama Traoré',
    flag: '🇧🇫',
    initials: 'AT',
    zone: 'Yopougon Andokoi',
    shopId: '#RZ-CI-AT-05',
    kitDelivered: true,
    posTx: 15,
    posVolume: '382 000 FCFA',
    status: 'active',
    avatarClass: 'bg-[#1FD67A]/14 text-[#0B5D35]',
  },
  {
    id: 'a-fanta',
    name: 'Fanta Diomandé',
    flag: '🇨🇮',
    initials: 'FD',
    zone: 'Yopougon Selmer',
    shopId: '#RZ-CI-FD-06',
    kitDelivered: true,
    posTx: 12,
    posVolume: '304 000 FCFA',
    status: 'active',
    avatarClass: 'bg-[#1FD67A]/14 text-[#0B5D35]',
  },
  {
    id: 'a-seydou',
    name: 'Seydou Ouattara',
    flag: '🇨🇮',
    initials: 'SO',
    zone: 'Yopougon Sicogi',
    shopId: '#RZ-CI-SO-07',
    kitDelivered: true,
    posTx: 8,
    posVolume: '204 000 FCFA',
    status: 'active',
    avatarClass: 'bg-[#1FD67A]/14 text-[#0B5D35]',
  },
  {
    id: 'a-christine',
    name: 'Christine Yao',
    flag: '🇨🇮',
    initials: 'CY',
    zone: 'Yopougon Lemania',
    shopId: '#RZ-CI-CY-08',
    kitDelivered: true,
    posTx: 4,
    posVolume: '102 000 FCFA',
    status: 'active',
    avatarClass: 'bg-[#1FD67A]/14 text-[#0B5D35]',
  },
  {
    id: 'a-oumar',
    name: 'Oumar Cissé',
    flag: '🇨🇮',
    initials: 'OC',
    zone: 'Yopougon Palmeraie',
    shopId: '#RZ-CI-OC-09',
    kitDelivered: true,
    posTx: 2,
    posVolume: '52 000 FCFA',
    status: 'active',
    avatarClass: 'bg-[#1FD67A]/14 text-[#0B5D35]',
  },
  {
    id: 'a-habib',
    name: 'Habib Touré',
    flag: '🇲🇱',
    initials: 'HT',
    zone: 'Yopougon Académie',
    shopId: '#RZ-CI-HT-10',
    kitDelivered: true,
    posTx: 0,
    posVolume: '0 FCFA',
    status: 'onboarding',
    avatarClass: 'bg-[#0072CE]/14 text-[#0072CE]',
  },
  {
    id: 'a-assetou',
    name: 'Assetou Sanogo',
    flag: '🇨🇮',
    initials: 'AS',
    zone: 'Yopougon Keneya',
    shopId: '#RZ-CI-AS-11',
    kitDelivered: true,
    posTx: 0,
    posVolume: '0 FCFA',
    status: 'kit-delivered',
    avatarClass: 'bg-[#E3DDD2] text-[#0E1512]',
  },
  {
    id: 'a-lacina',
    name: 'Lacina Fofana',
    flag: '🇨🇮',
    initials: 'LF',
    zone: 'Yopougon Gesco',
    shopId: '#RZ-CI-LF-12',
    kitDelivered: false,
    posTx: 0,
    posVolume: '0 FCFA',
    status: 'late',
    avatarClass: 'bg-[#DC2626]/14 text-[#DC2626]',
  },
];

interface Kit {
  id: string;
  title: string;
  desc: string;
  format: string;
  stockAvailable: number;
  icon: typeof Package;
}

const KIT_SUPPORTS: Kit[] = [
  {
    id: 'facade',
    title: 'Affiche façade grand format',
    desc: 'Vinyle banderole 2×1 m · personnalisée nom + ID boutique',
    format: 'Vinyle 2×1 m',
    stockAvailable: 18,
    icon: Flag,
  },
  {
    id: 'chevalet',
    title: 'Chevalet QR marchand dédié',
    desc: 'Plexi 30×40 cm · QR code Wave CI et Orange Money',
    format: 'Plexi 30×40',
    stockAvailable: 24,
    icon: QrCode,
  },
  {
    id: 'sceau',
    title: 'Sceau holographique partenaire',
    desc: 'Vitrine 15×15 cm · anti-contrefaçon ARTCI',
    format: 'Holo 15×15',
    stockAvailable: 32,
    icon: Badge,
  },
  {
    id: 'memo',
    title: 'Fiche mémo opérateur caisse',
    desc: 'Dépliant A5 plastifié · workflow Smart POS en 6 étapes',
    format: 'A5 plastifié',
    stockAvailable: 46,
    icon: ClipboardCheck,
  },
];

interface CertifiedStore {
  id: string;
  owner: string;
  address: string;
  score: number;
  photos: number;
  tags: string[];
  unlockPrime: string;
}

const CERTIFIED_STORES: CertifiedStore[] = [
  {
    id: 's-koffi',
    owner: '🇨🇮 Koffi Kouamé',
    address: 'Carrefour Duncan · Cocody Angré',
    score: 98,
    photos: 12,
    tags: ['Smart POS', 'Wave CI', 'Badge Or'],
    unlockPrime: '45 000',
  },
  {
    id: 's-moussa',
    owner: '🇨🇮 Moussa Camara',
    address: 'Siporex · Yopougon',
    score: 94,
    photos: 9,
    tags: ['Smart POS', 'Orange Money', 'Badge Or'],
    unlockPrime: '45 000',
  },
  {
    id: 's-bakary',
    owner: '🇲🇱 Bakary Koné',
    address: 'Attié Marché · Yopougon',
    score: 91,
    photos: 8,
    tags: ['Smart POS', 'Wave CI', 'MTN MoMo'],
    unlockPrime: '38 000',
  },
  {
    id: 's-ibrahim',
    owner: '🇨🇮 Ibrahim Coulibaly',
    address: 'Niangon Sud · Yopougon',
    score: 88,
    photos: 7,
    tags: ['Smart POS', 'Orange Money'],
    unlockPrime: '38 000',
  },
  {
    id: 's-salimata',
    owner: '🇨🇮 Salimata Bamba',
    address: 'Toits Rouges · Yopougon',
    score: 85,
    photos: 6,
    tags: ['Smart POS', 'Wave CI'],
    unlockPrime: '32 000',
  },
  {
    id: 's-adama',
    owner: '🇧🇫 Adama Traoré',
    address: 'Andokoi · Yopougon',
    score: 82,
    photos: 5,
    tags: ['Smart POS', 'Moov Money'],
    unlockPrime: '32 000',
  },
];

interface TimelineEvent {
  id: string;
  title: string;
  when: string;
  done: boolean;
}

const HUB_TIMELINE: TimelineEvent[] = [
  {
    id: 't-1',
    title: 'Cluster créé · 12 sous-agents inscrits',
    when: 'Il y a 3 jours',
    done: true,
  },
  { id: 't-2', title: 'Kits PLV expédiés depuis Hub Plateau', when: 'Il y a 2 jours', done: true },
  { id: 't-3', title: '11 kits livrés · bordereau ARTCI scellé', when: 'Hier · 17:40', done: true },
  {
    id: 't-4',
    title: 'Smart POS activés · 9 pilotes actifs',
    when: 'Aujourd’hui · 10:12',
    done: true,
  },
  {
    id: 't-5',
    title: '3 sous-agents à relancer · objectif 12 h 00',
    when: 'En cours',
    done: false,
  },
  {
    id: 't-6',
    title: 'Badge Or + sceau holographique · cluster 100 %',
    when: 'Prévu demain',
    done: false,
  },
];

interface LateAgent {
  id: string;
  name: string;
  flag: string;
  initials: string;
  zone: string;
  lastSeen: string;
  blocker: string;
}

const LATE_AGENTS: LateAgent[] = [
  {
    id: 'l-habib',
    name: 'Habib Touré',
    flag: '🇲🇱',
    initials: 'HT',
    zone: 'Académie · Yopougon',
    lastSeen: 'Dernier check-in il y a 2 h 14',
    blocker: 'Onboarding app bloqué · étape 4/7',
  },
  {
    id: 'l-lacina',
    name: 'Lacina Fofana',
    flag: '🇨🇮',
    initials: 'LF',
    zone: 'Gesco · Yopougon',
    lastSeen: 'Dernier check-in hier 19:20',
    blocker: 'Kit PLV non réceptionné',
  },
  {
    id: 'l-ange',
    name: 'Ange Koffi',
    flag: '🇨🇮',
    initials: 'AK',
    zone: 'Académie Hub · Yopougon',
    lastSeen: 'Dernier check-in il y a 3 h 02',
    blocker: 'QR Wave CI non activé',
  },
];
