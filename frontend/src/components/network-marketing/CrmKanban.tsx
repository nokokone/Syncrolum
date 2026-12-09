'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  ChevronDown,
  Flame,
  LayoutGrid,
  MessageSquare,
  Phone,
  Plus,
  Rows3,
  Search,
  Target,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { CardSkeleton, SkeletonBlock } from '@/components/brand/IvorySkeletons';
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

export interface CrmKanbanProps {
  locale: string;
  userName: string;
  orgName: string;
}

export function CrmKanban({ locale, userName, orgName }: CrmKanbanProps) {
  const [view, setView] = useState<'kanban' | 'table'>('kanban');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'recent' | 'potential'>('recent');
  const [loading, setLoading] = useState<boolean>(true);
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [focus, setFocus] = useState<DailyFocus | null>(null);

  useEffect(() => {
    // Charge via l'API existante + fallback démo si l'org n'a pas de
    // contacts. Même traitement que le Hub : skeletons tant que loading,
    // zéro spinner.
    const controller = new AbortController();
    (async () => {
      try {
        const res = await fetch('/api/syncrolum/crm/network?includeProspects=true', {
          signal: controller.signal,
          credentials: 'same-origin',
        });
        if (!res.ok) throw new Error('API unavailable');
        const data: NetworkApiResponse = await res.json();
        const mapped = data.members?.map(mapApiToProspect) ?? [];
        if (mapped.length > 0) {
          setProspects(mapped);
        } else {
          setProspects(DEMO_PROSPECTS);
        }
      } catch {
        setProspects(DEMO_PROSPECTS);
      } finally {
        setFocus(DEMO_FOCUS);
        setLoading(false);
      }
    })();
    return () => controller.abort();
  }, []);

  const columns = useMemo<KanbanColumn[]>(() => {
    const normalized = query.trim().toLowerCase();
    const list = normalized
      ? prospects.filter(
          (p) =>
            p.name.toLowerCase().includes(normalized) ||
            p.city.toLowerCase().includes(normalized) ||
            p.phone.toLowerCase().includes(normalized),
        )
      : prospects;
    const sorted = [...list].sort((a, b) => {
      if (sortBy === 'potential') return b.potentialFcfa - a.potentialFcfa;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
    return KANBAN_COLUMNS.map((col) => ({
      ...col,
      items: sorted.filter((p) => col.stages.includes(p.stage)),
    }));
  }, [prospects, query, sortBy]);

  const totals = useMemo(() => {
    const total = prospects.length;
    const hot = prospects.filter((p) => p.scoreIa >= 75).length;
    const warm = prospects.filter((p) => p.scoreIa >= 50 && p.scoreIa < 75).length;
    const cold = prospects.filter((p) => p.scoreIa < 50).length;
    return { total, hot, warm, cold };
  }, [prospects]);

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512]">
      <div className="mx-auto w-full max-w-[1600px] px-6 py-8 lg:px-10 space-y-6">
        <KanbanHeader locale={locale} userName={userName} orgName={orgName} />

        {/* Focus Quotidien — 3 cards */}
        <section aria-label="Focus quotidien" className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {loading || !focus ? (
            <>
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </>
          ) : (
            <>
              <FocusUrgentCard focus={focus} />
              <FocusGoalCard focus={focus} />
              <FocusStreakCard focus={focus} totals={totals} />
            </>
          )}
        </section>

        {/* Actions bar */}
        <section
          aria-label="Filtres et actions"
          className="flex flex-col gap-3 rounded-[16px] border border-[#E3DDD2] bg-[#FFFFFF] p-4 lg:flex-row lg:items-center lg:justify-between"
          style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
        >
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7A74]"
                strokeWidth={1.5}
              />
              <input
                type="search"
                placeholder="Rechercher un prospect, une ville, un numéro…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className={cx(INPUT_CLASSES.base, 'h-10 w-[320px] pl-9 pr-16')}
              />
              <span
                className="pointer-events-none absolute right-3 top-1/2 inline-flex -translate-y-1/2 items-center gap-0.5 rounded-md border border-[#E3DDD2] bg-[#FAF8F4] px-1.5 py-0.5 font-mono text-[10px] text-[#6E7A74]"
                aria-hidden
              >
                ⌘K
              </span>
            </div>
            <div className="flex items-center gap-1 rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] p-0.5">
              <ViewToggle
                active={view === 'kanban'}
                onClick={() => setView('kanban')}
                icon={LayoutGrid}
                label="Kanban"
              />
              <ViewToggle
                active={view === 'table'}
                onClick={() => setView('table')}
                icon={Rows3}
                label="Liste"
              />
            </div>
            <SortButton sortBy={sortBy} setSortBy={setSortBy} />
          </div>
          <div className="flex items-center gap-2">
            <StatusCount tone="hot" count={totals.hot} label="Chauds ≥ 75" />
            <StatusCount tone="warm" count={totals.warm} label="Tièdes" />
            <StatusCount tone="cold" count={totals.cold} label="Froids" />
            <button type="button" className={cx(BUTTON_CLASSES.primary, 'h-10 px-4 text-xs')}>
              <Plus className="h-3.5 w-3.5" />
              Nouveau prospect
            </button>
          </div>
        </section>

        {/* Kanban grid or Table list */}
        {view === 'kanban' ? (
          <KanbanBoard loading={loading} columns={columns} />
        ) : (
          <KanbanTable loading={loading} columns={columns} />
        )}
      </div>
    </div>
  );
}

/* =======================================================================
   Header
   ======================================================================= */

function KanbanHeader({
  locale,
  userName,
  orgName,
}: {
  locale: string;
  userName: string;
  orgName: string;
}) {
  const today = useMemo(() => {
    return new Intl.DateTimeFormat('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(new Date());
  }, []);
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
              <Users className="h-3 w-3" />
              CRM & Kanban · RezoFlow
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#E3DDD2] bg-[#FAF8F4] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
              <Calendar className="h-3 w-3" />
              {today}
            </span>
          </div>
          <h1 className="mt-3 text-[28px] leading-tight font-bold tracking-tight text-[#0E1512] lg:text-[34px]">
            Bonjour {userName.split(' ')[0]} 👋
          </h1>
          <p className="mt-1.5 max-w-[720px] text-sm text-[#4A5550]">
            Votre pipeline commercial montre une forte dynamique aujourd&apos;hui en Afrique de
            l&apos;Ouest · {orgName}. Priorisez les leads{' '}
            <span className="font-medium text-[#0B5D35]">Score IA ≥ 85/100</span> pour clôturer vos
            ambassadeurs du mois.
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2 font-mono text-[11px] text-[#6E7A74]">
            <span className="uppercase tracking-widest">Code de parrainage</span>
            <span className="rounded-md border border-[#E3DDD2] bg-[#FAF8F4] px-2 py-0.5 font-semibold text-[#0E1512]">
              RZ-24817
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className={cx(BUTTON_CLASSES.secondary, 'h-10 px-4 text-xs')}>
              <MessageSquare className="h-3.5 w-3.5" />
              Relances WhatsApp (5)
            </button>
            <button type="button" className={cx(BUTTON_CLASSES.primary, 'h-10 px-4 text-xs')}>
              <Zap className="h-3.5 w-3.5" />
              Script IA personnalisé
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

/* =======================================================================
   Focus Quotidien cards
   ======================================================================= */

function FocusUrgentCard({ focus }: { focus: DailyFocus }) {
  return (
    <article
      className="flex h-full flex-col justify-between rounded-[20px] border border-[#DC2626]/30 bg-[#FEF2F2] p-5"
      style={{ boxShadow: '0 8px 24px -8px rgba(220,38,38,0.08)' }}
    >
      <div className="flex items-start justify-between">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DC2626]/40 bg-white px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#DC2626]">
          Priorité haute
        </span>
        <span className="font-mono text-[11px] text-[#DC2626]">{focus.urgentCount} dues</span>
      </div>
      <div className="mt-3">
        <h2 className="text-sm font-semibold text-[#0E1512]">Relances urgentes</h2>
        <p className="mt-1 text-xs text-[#4A5550]">
          Dont <strong className="font-semibold text-[#0E1512]">{focus.hotLeads}</strong> contacts
          avec Score IA &gt; 85/100 en attente de clôture.
        </p>
      </div>
      <button
        type="button"
        className="mt-4 inline-flex items-center gap-1 self-start rounded-[10px] bg-[#DC2626] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#B91C1C]"
      >
        Filtrer ces {focus.urgentCount} leads
        <ArrowUpRight className="h-3 w-3" />
      </button>
    </article>
  );
}

function FocusGoalCard({ focus }: { focus: DailyFocus }) {
  const pct = Math.round((focus.closedThisMonth / focus.goalThisMonth) * 100);
  return (
    <article
      className="flex h-full flex-col justify-between rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF] p-5"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-start justify-between">
        <span className={LABEL_CLASSES.eyebrow}>Objectif du mois</span>
        <Target className="h-4 w-4 text-[#6E7A74]" strokeWidth={1.5} />
      </div>
      <div className="mt-3">
        <h2 className="text-sm font-semibold text-[#0E1512]">Palier {focus.goalTier}</h2>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-mono text-[28px] leading-none font-bold text-[#0E1512] tabular-nums">
            {pct}%
          </span>
          <span className="font-mono text-xs text-[#6E7A74]">
            {focus.closedThisMonth} / {focus.goalThisMonth} closés
          </span>
        </div>
        <p className="mt-2 text-xs text-[#4A5550]">
          {focus.goalThisMonth - focus.closedThisMonth} ambassadeurs restants pour valider la prime
          mensuelle.
        </p>
      </div>
      <div
        className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#EAE5DC]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <div
          className="h-full rounded-full bg-[#1FD67A] transition-all duration-500 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </article>
  );
}

function FocusStreakCard({
  focus,
  totals,
}: {
  focus: DailyFocus;
  totals: { total: number; hot: number; warm: number; cold: number };
}) {
  return (
    <article
      className="flex h-full flex-col justify-between rounded-[20px] border border-[#1F2B26] p-5 text-[#F4F1EA]"
      style={{
        background: '#0E1512',
        backgroundImage: 'radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
        boxShadow: '0 8px 24px -8px rgba(14,21,18,0.4)',
      }}
    >
      <div className="flex items-start justify-between">
        <span className={cx(LABEL_CLASSES.eyebrow, 'text-[#9AA6A0]')}>Série active</span>
        <Flame className="h-4 w-4 text-[#1FD67A]" strokeWidth={1.5} />
      </div>
      <div className="mt-3">
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-[32px] leading-none font-bold tabular-nums text-[#1FD67A]">
            {focus.streakDays}
          </span>
          <span className="text-xs text-[#9AA6A0]">jours d&apos;affilée</span>
        </div>
        <p className="mt-2 text-xs text-[#9AA6A0]">
          Pipeline total : <strong className="font-semibold text-[#F4F1EA]">{totals.total}</strong>{' '}
          contacts · <span className="text-[#1FD67A]">{totals.hot} chauds</span>
        </p>
      </div>
      <div className="mt-4 flex items-center gap-2">
        <Trophy className="h-3 w-3 text-[#1FD67A]" />
        <span className="font-mono text-[10px] uppercase tracking-widest text-[#9AA6A0]">
          Top 3 % des leaders · Afrique Ouest
        </span>
      </div>
    </article>
  );
}

/* =======================================================================
   Action bar sub-components
   ======================================================================= */

function ViewToggle({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof LayoutGrid;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        'inline-flex h-8 items-center gap-1.5 rounded-[10px] px-2.5 text-xs font-medium transition',
        active ? 'bg-[#0E1512] text-[#F4F1EA]' : 'text-[#4A5550] hover:text-[#0E1512]',
      )}
    >
      <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />
      {label}
    </button>
  );
}

function SortButton({
  sortBy,
  setSortBy,
}: {
  sortBy: 'recent' | 'potential';
  setSortBy: (v: 'recent' | 'potential') => void;
}) {
  return (
    <button
      type="button"
      onClick={() => setSortBy(sortBy === 'recent' ? 'potential' : 'recent')}
      className="inline-flex h-10 items-center gap-1.5 rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] px-3 text-xs font-medium text-[#0E1512] transition hover:bg-[#F4F1EA]"
    >
      Tri :{' '}
      <strong className="font-semibold">
        {sortBy === 'recent' ? 'Plus récents' : 'Potentiel pack'}
      </strong>
      <ChevronDown className="h-3 w-3 text-[#6E7A74]" />
    </button>
  );
}

function StatusCount({
  tone,
  count,
  label,
}: {
  tone: 'hot' | 'warm' | 'cold';
  count: number;
  label: string;
}) {
  const palette = {
    hot: {
      border: 'border-[#1FD67A]/40',
      bg: 'bg-[#1FD67A]/14',
      text: 'text-[#0B5D35]',
      dot: 'bg-[#1FD67A]',
    },
    warm: {
      border: 'border-[#D97706]/40',
      bg: 'bg-[#FFFBEB]',
      text: 'text-[#92400E]',
      dot: 'bg-[#D97706]',
    },
    cold: {
      border: 'border-[#E3DDD2]',
      bg: 'bg-[#FAF8F4]',
      text: 'text-[#4A5550]',
      dot: 'bg-[#9AA6A0]',
    },
  }[tone];
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] tabular-nums',
        palette.border,
        palette.bg,
        palette.text,
      )}
    >
      <span className={cx('h-1.5 w-1.5 rounded-full', palette.dot)} />
      {count} {label}
    </span>
  );
}

/* =======================================================================
   Kanban board
   ======================================================================= */

function KanbanBoard({ loading, columns }: { loading: boolean; columns: KanbanColumn[] }) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF] p-4 space-y-3"
          >
            <SkeletonBlock className="h-4 w-32" />
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ))}
      </div>
    );
  }
  return (
    <section
      aria-label="Pipeline Kanban des prospects"
      className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4"
    >
      {columns.map((col) => (
        <KanbanColumnCard key={col.id} column={col} />
      ))}
    </section>
  );
}

function KanbanColumnCard({ column }: { column: KanbanColumn }) {
  const total = column.items.length;
  const totalPotential = column.items.reduce((s, p) => s + p.potentialFcfa, 0);
  return (
    <article
      className="flex min-h-[320px] flex-col rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <header className="flex items-start justify-between gap-2 border-b border-[#E3DDD2] bg-[#FAF8F4] px-4 py-3">
        <div>
          <div className="flex items-center gap-2">
            <span className={cx('h-2 w-2 rounded-full', column.accentClassName)} aria-hidden />
            <h2 className="text-sm font-semibold text-[#0E1512]">{column.title}</h2>
            <span className="font-mono text-[10px] text-[#6E7A74] tabular-nums">· {total}</span>
          </div>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>{column.hint}</p>
        </div>
        <button
          type="button"
          className="rounded-full p-1 text-[#6E7A74] transition hover:bg-[#F4F1EA] hover:text-[#0E1512]"
          aria-label={`Ajouter dans ${column.title}`}
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </header>
      <ul className="flex-1 space-y-3 overflow-y-auto px-3 py-3">
        {column.items.length === 0 && (
          <li className="rounded-[12px] border border-dashed border-[#E3DDD2] bg-[#FAF8F4] px-3 py-6 text-center text-xs text-[#6E7A74]">
            Aucun prospect dans cette étape.
          </li>
        )}
        {column.items.map((p) => (
          <ProspectCard key={p.id} prospect={p} />
        ))}
      </ul>
      {total > 0 && (
        <footer className="flex items-center justify-between border-t border-[#E3DDD2] bg-[#FAF8F4] px-4 py-2 font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
          <span>Potentiel cumulé</span>
          <span className="font-semibold text-[#0E1512] tabular-nums">
            {formatFcfa(totalPotential)} FCFA
          </span>
        </footer>
      )}
    </article>
  );
}

function ProspectCard({ prospect }: { prospect: Prospect }) {
  const scoreTone =
    prospect.scoreIa >= 85
      ? { border: 'border-[#1FD67A]/60', bg: 'bg-[#1FD67A]/14', text: 'text-[#0B5D35]' }
      : prospect.scoreIa >= 65
        ? { border: 'border-[#D97706]/40', bg: 'bg-[#FFFBEB]', text: 'text-[#92400E]' }
        : { border: 'border-[#E3DDD2]', bg: 'bg-[#FAF8F4]', text: 'text-[#4A5550]' };
  return (
    <li className="group rounded-[14px] border border-[#E3DDD2] bg-[#FFFFFF] p-3 transition hover:border-[#1FD67A] hover:shadow-[0_6px_18px_-8px_rgba(14,21,18,0.1)]">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0E1512] font-mono text-xs font-bold text-[#1FD67A]"
          >
            {initialsOf(prospect.name)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#0E1512]">{prospect.name}</p>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#6E7A74]">
              <span className="truncate">{prospect.city}</span>
            </p>
          </div>
        </div>
        <span
          className={cx(
            'inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] tabular-nums',
            scoreTone.border,
            scoreTone.bg,
            scoreTone.text,
          )}
          title="Score IA de closing"
        >
          {prospect.scoreIa}
        </span>
      </div>
      <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-[#4A5550]">
        {prospect.lastInteraction}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {prospect.tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center rounded-md border border-[#E3DDD2] bg-[#FAF8F4] px-1.5 py-0.5 font-mono text-[10px] text-[#4A5550]"
          >
            {tag}
          </span>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-[#E3DDD2] pt-2">
        <span className="font-mono text-[11px] font-semibold text-[#0E1512] tabular-nums">
          {formatFcfa(prospect.potentialFcfa)} FCFA
        </span>
        <div className="flex items-center gap-1">
          <ChannelIconButton channel={prospect.preferredChannel} label="Contacter" />
          <button
            type="button"
            className="inline-flex h-7 items-center gap-1 rounded-[8px] bg-[#1FD67A] px-2 font-mono text-[10px] font-semibold text-[#0E1512] transition hover:bg-[#19BE6B] opacity-0 group-hover:opacity-100"
            aria-label={`Ouvrir ${prospect.name}`}
          >
            Ouvrir
            <ArrowUpRight className="h-3 w-3" />
          </button>
        </div>
      </div>
    </li>
  );
}

function ChannelIconButton({
  channel,
  label,
}: {
  channel: Prospect['preferredChannel'];
  label: string;
}) {
  const Icon = channel === 'phone' ? Phone : MessageSquare;
  return (
    <button
      type="button"
      aria-label={label}
      className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#E3DDD2] bg-[#FAF8F4] text-[#4A5550] transition hover:border-[#1FD67A] hover:text-[#0B5D35]"
    >
      <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />
    </button>
  );
}

/* =======================================================================
   Kanban as list view (fallback "table_rows")
   ======================================================================= */

function KanbanTable({ loading, columns }: { loading: boolean; columns: KanbanColumn[] }) {
  if (loading) {
    return (
      <div className="rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF] p-5 space-y-3">
        <SkeletonBlock className="h-5 w-48" />
        <SkeletonBlock className="h-10 w-full" />
        <SkeletonBlock className="h-10 w-full" />
        <SkeletonBlock className="h-10 w-full" />
      </div>
    );
  }
  const flat = columns.flatMap((c) => c.items.map((p) => ({ col: c, p })));
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[800px] text-sm">
          <thead className="bg-[#FAF8F4] text-[11px] uppercase tracking-widest text-[#6E7A74]">
            <tr>
              <th className="px-4 py-3 text-left font-mono font-semibold">Prospect</th>
              <th className="px-4 py-3 text-left font-mono font-semibold">Étape</th>
              <th className="px-4 py-3 text-left font-mono font-semibold">Score IA</th>
              <th className="px-4 py-3 text-right font-mono font-semibold">Potentiel</th>
              <th className="px-4 py-3 text-right font-mono font-semibold">Dernière action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3DDD2]/70">
            {flat.map(({ col, p }) => (
              <tr key={p.id}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0E1512] font-mono text-xs font-bold text-[#1FD67A]"
                    >
                      {initialsOf(p.name)}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-[#0E1512]">{p.name}</p>
                      <p className="mt-0.5 text-[11px] text-[#6E7A74]">{p.city}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E3DDD2] bg-[#FAF8F4] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#4A5550]">
                    <span className={cx('h-1.5 w-1.5 rounded-full', col.accentClassName)} />
                    {col.title}
                  </span>
                </td>
                <td className="px-4 py-3 font-mono text-xs text-[#0E1512] tabular-nums">
                  {p.scoreIa}
                </td>
                <td className="px-4 py-3 text-right font-mono text-sm font-semibold text-[#0E1512] tabular-nums">
                  {formatFcfa(p.potentialFcfa)} FCFA
                </td>
                <td className="px-4 py-3 text-right text-[11px] text-[#4A5550]">
                  {p.lastInteraction}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}

/* =======================================================================
   Helpers & types
   ======================================================================= */

function formatFcfa(n: number): string {
  return new Intl.NumberFormat('fr-FR', { useGrouping: true, maximumFractionDigits: 0 }).format(n);
}

function initialsOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '??';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
}

type Stage = 'NEW_CONTACT' | 'IN_DISCUSSION' | 'WEBINAR_BOOKED' | 'AMBASSADOR_CLOSED';

interface Prospect {
  id: string;
  name: string;
  city: string;
  phone: string;
  scoreIa: number; // 0-100
  potentialFcfa: number;
  lastInteraction: string;
  tags: string[];
  preferredChannel: 'whatsapp' | 'phone';
  stage: Stage;
  updatedAt: string;
}

interface KanbanColumn {
  id: string;
  title: string;
  hint: string;
  accentClassName: string;
  stages: Stage[];
  items: Prospect[];
}

interface DailyFocus {
  urgentCount: number;
  hotLeads: number;
  closedThisMonth: number;
  goalThisMonth: number;
  goalTier: string;
  streakDays: number;
}

interface NetworkApiMember {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  mlmRole: 'PROSPECT' | 'FILLEUL' | 'ACTIF' | 'LEADER' | null;
  stage: string | null;
  updatedAt: string;
}

interface NetworkApiResponse {
  members?: NetworkApiMember[];
}

function mapApiToProspect(m: NetworkApiMember): Prospect {
  const name = [m.firstName, m.lastName].filter(Boolean).join(' ') || 'Contact anonyme';
  const stage: Stage =
    m.mlmRole === 'LEADER'
      ? 'AMBASSADOR_CLOSED'
      : m.mlmRole === 'ACTIF'
        ? 'WEBINAR_BOOKED'
        : m.mlmRole === 'FILLEUL'
          ? 'IN_DISCUSSION'
          : 'NEW_CONTACT';
  return {
    id: m.id,
    name,
    city: '—',
    phone: m.phone ?? '',
    scoreIa: 50,
    potentialFcfa: 0,
    lastInteraction: 'Synchronisé depuis l’API CRM Syncrolum.',
    tags: [m.mlmRole ?? 'PROSPECT'],
    preferredChannel: 'whatsapp',
    stage,
    updatedAt: m.updatedAt,
  };
}

const KANBAN_COLUMNS: Omit<KanbanColumn, 'items'>[] = [
  {
    id: 'new',
    title: 'Nouveaux contacts',
    hint: 'Leads froids à qualifier',
    accentClassName: 'bg-[#9AA6A0]',
    stages: ['NEW_CONTACT'],
  },
  {
    id: 'discussion',
    title: 'En discussion',
    hint: 'Échange en cours, pas encore RDV',
    accentClassName: 'bg-[#D97706]',
    stages: ['IN_DISCUSSION'],
  },
  {
    id: 'webinar',
    title: 'Rendez-vous (webinaire)',
    hint: 'Sessions de closing programmées',
    accentClassName: 'bg-[#0E1512]',
    stages: ['WEBINAR_BOOKED'],
  },
  {
    id: 'closed',
    title: 'Ambassadeurs closés',
    hint: 'Packs activés ce mois',
    accentClassName: 'bg-[#1FD67A]',
    stages: ['AMBASSADOR_CLOSED'],
  },
];

/* =======================================================================
   Demo data — exactement les noms Stitch RezoFlow (écran 9c6a230efb27)
   ======================================================================= */

const nowIso = (minsAgo: number) => new Date(Date.now() - minsAgo * 60_000).toISOString();

const DEMO_PROSPECTS: Prospect[] = [
  // Nouveaux contacts
  {
    id: 'np-1',
    name: 'Amadou Diallo',
    city: 'Dakar · Médina',
    phone: '+221 77 823 11 22',
    scoreIa: 62,
    potentialFcfa: 75_000,
    lastInteraction: 'Premier contact via Instagram (pub pack Pro) il y a 2h',
    tags: ['Instagram', 'FR'],
    preferredChannel: 'whatsapp',
    stage: 'NEW_CONTACT',
    updatedAt: nowIso(90),
  },
  {
    id: 'np-2',
    name: 'Fatou Ndiaye',
    city: 'Thiès · Nord',
    phone: '+221 70 553 82 45',
    scoreIa: 54,
    potentialFcfa: 50_000,
    lastInteraction: 'Formulaire pack Agent rempli ce matin, pas encore rappelée',
    tags: ['Formulaire', 'FR/Wolof'],
    preferredChannel: 'phone',
    stage: 'NEW_CONTACT',
    updatedAt: nowIso(180),
  },
  {
    id: 'np-3',
    name: 'Kouadio Yao',
    city: 'Abidjan · Yopougon',
    phone: '+225 07 48 21 07',
    scoreIa: 71,
    potentialFcfa: 150_000,
    lastInteraction: 'A liké 3 notes vocales en Baoulé cette semaine',
    tags: ['Baoulé', 'WhatsApp'],
    preferredChannel: 'whatsapp',
    stage: 'NEW_CONTACT',
    updatedAt: nowIso(220),
  },
  {
    id: 'np-4',
    name: 'Rokia Diarra',
    city: 'Bamako · Hamdallaye',
    phone: '+223 76 12 34 88',
    scoreIa: 48,
    potentialFcfa: 25_000,
    lastInteraction: 'Référée par Awa Diallo, à qualifier',
    tags: ['Parrainage', 'Bambara'],
    preferredChannel: 'phone',
    stage: 'NEW_CONTACT',
    updatedAt: nowIso(360),
  },
  // En discussion
  {
    id: 'ed-1',
    name: 'Mariam Coulibaly',
    city: 'Bamako · Faladié',
    phone: '+223 65 90 12 33',
    scoreIa: 78,
    potentialFcfa: 75_000,
    lastInteraction: 'Négocie un paiement en 2 fois · 40k acompte Wave CI prévu demain',
    tags: ['Acompte', 'Wave'],
    preferredChannel: 'whatsapp',
    stage: 'IN_DISCUSSION',
    updatedAt: nowIso(45),
  },
  {
    id: 'ed-2',
    name: 'Aïcha Traoré',
    city: 'Dakar · Pikine',
    phone: '+221 77 112 84 29',
    scoreIa: 83,
    potentialFcfa: 150_000,
    lastInteraction: 'Note vocale de Serge envoyée en Wolof hier soir',
    tags: ['Wolof', 'Note vocale IA'],
    preferredChannel: 'whatsapp',
    stage: 'IN_DISCUSSION',
    updatedAt: nowIso(120),
  },
  {
    id: 'ed-3',
    name: 'Jean-Paul Mbarga',
    city: 'Douala · Bonapriso',
    phone: '+237 6 77 32 11 09',
    scoreIa: 68,
    potentialFcfa: 75_000,
    lastInteraction: 'Pose questions sur commissions niveau 3, réponse à envoyer',
    tags: ['FR', 'Objection'],
    preferredChannel: 'whatsapp',
    stage: 'IN_DISCUSSION',
    updatedAt: nowIso(200),
  },
  {
    id: 'ed-4',
    name: 'Nadège Kaboré',
    city: 'Ouagadougou · Pissy',
    phone: '+226 70 55 42 18',
    scoreIa: 55,
    potentialFcfa: 50_000,
    lastInteraction: 'Demande la vidéo testimonial Habib Touré',
    tags: ['Mooré', 'Vidéo'],
    preferredChannel: 'whatsapp',
    stage: 'IN_DISCUSSION',
    updatedAt: nowIso(280),
  },
  // Rendez-vous webinaire
  {
    id: 'rw-1',
    name: 'Ibrahim Sow',
    city: 'Dakar · Grand Yoff',
    phone: '+221 78 219 66 03',
    scoreIa: 88,
    potentialFcfa: 150_000,
    lastInteraction: 'Confirmé pour webinaire de 18h30 ce soir',
    tags: ['Webinaire 18h30', 'Wolof'],
    preferredChannel: 'whatsapp',
    stage: 'WEBINAR_BOOKED',
    updatedAt: nowIso(30),
  },
  {
    id: 'rw-2',
    name: 'Grâce Moukoko',
    city: 'Yaoundé · Bastos',
    phone: '+237 6 99 41 20 55',
    scoreIa: 91,
    potentialFcfa: 150_000,
    lastInteraction: 'A participé au teaser live, attend lien direct',
    tags: ['Webinaire 18h30', 'FR'],
    preferredChannel: 'whatsapp',
    stage: 'WEBINAR_BOOKED',
    updatedAt: nowIso(60),
  },
  {
    id: 'rw-3',
    name: 'Clarisse Ahouansou',
    city: 'Cotonou · Fidjrossè',
    phone: '+229 97 55 21 44',
    scoreIa: 85,
    potentialFcfa: 75_000,
    lastInteraction: 'Reporté du webinaire précédent, reconfirmation envoyée',
    tags: ['Fon', 'Webinaire'],
    preferredChannel: 'whatsapp',
    stage: 'WEBINAR_BOOKED',
    updatedAt: nowIso(140),
  },
  {
    id: 'rw-4',
    name: 'Hamidou Issa',
    city: 'Niamey · Yantala',
    phone: '+227 90 55 11 33',
    scoreIa: 80,
    potentialFcfa: 150_000,
    lastInteraction: 'Script closing par SMS flash envoyé, confirmera ce soir',
    tags: ['SMS flash', 'Djerma'],
    preferredChannel: 'phone',
    stage: 'WEBINAR_BOOKED',
    updatedAt: nowIso(240),
  },
  // Ambassadeurs closés
  {
    id: 'cl-1',
    name: 'Awa Sarr',
    city: 'Dakar · Ouakam',
    phone: '+221 77 455 20 89',
    scoreIa: 96,
    potentialFcfa: 150_000,
    lastInteraction: 'Pack Master activé, commission 75k créditée sur Orange Money',
    tags: ['Master', 'Orange'],
    preferredChannel: 'whatsapp',
    stage: 'AMBASSADOR_CLOSED',
    updatedAt: nowIso(25),
  },
  {
    id: 'cl-2',
    name: 'Koffi Kouamé',
    city: 'Abidjan · Cocody Angré',
    phone: '+225 07 88 12 03',
    scoreIa: 94,
    potentialFcfa: 75_000,
    lastInteraction: 'Pack Pro activé, kit PLV déployé en boutique ce matin',
    tags: ['Pro', 'Wave'],
    preferredChannel: 'whatsapp',
    stage: 'AMBASSADOR_CLOSED',
    updatedAt: nowIso(55),
  },
  {
    id: 'cl-3',
    name: 'Salimata Ouédraogo',
    city: 'Ouagadougou · Zone 1',
    phone: '+226 76 31 88 42',
    scoreIa: 92,
    potentialFcfa: 75_000,
    lastInteraction: 'Onboarding terminé, 3 filleuls en discussion sous elle',
    tags: ['Pro', 'Mooré'],
    preferredChannel: 'whatsapp',
    stage: 'AMBASSADOR_CLOSED',
    updatedAt: nowIso(160),
  },
  {
    id: 'cl-4',
    name: 'Amadou Diallo',
    city: 'Dakar · Médina',
    phone: '+221 77 823 11 22',
    scoreIa: 97,
    potentialFcfa: 150_000,
    lastInteraction: 'Upgrade Pack Master validé, leader en formation',
    tags: ['Master', 'Leader'],
    preferredChannel: 'whatsapp',
    stage: 'AMBASSADOR_CLOSED',
    updatedAt: nowIso(220),
  },
];

const DEMO_FOCUS: DailyFocus = {
  urgentCount: 5,
  hotLeads: 2,
  closedThisMonth: 4,
  goalThisMonth: 6,
  goalTier: 'Pro',
  streakDays: 12,
};
