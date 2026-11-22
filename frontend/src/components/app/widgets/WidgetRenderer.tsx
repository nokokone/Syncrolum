'use client';

/**
 * WidgetRenderer dispatches a widget's data to the appropriate chart.
 * Supports standard charts (NUMBER, BAR, PIE, LIST) and specialized analytical
 * widgets from Syncrolum's default dashboard (Opportunity Status, Opportunity Value,
 * Conversion Rate, Funnel with Cumulative/Next-Step columns, and Stage Distribution).
 */
import { useMemo } from 'react';
import { ChevronDown } from 'lucide-react';

export type ScalarData = { kind: 'scalar'; value: number; label?: string; delta?: number };
export type SeriesData = {
  kind: 'series';
  items: Array<{ label: string; value: number; color?: string }>;
};
export type ListData = {
  kind: 'list';
  items: Array<{ title: string; subtitle?: string; meta?: string }>;
};

export type StatusOverviewData = {
  kind: 'status_overview';
  totalCount: number;
  deltaPercent: number;
  pipelineName?: string;
  items: Array<{ status: string; label: string; count: number; color: string }>;
};

export type ValueOverviewData = {
  kind: 'value_overview';
  totalValue: number;
  currency: string;
  deltaPercent: number;
  maxValue: number;
  pipelineName?: string;
  items: Array<{ status: string; label: string; value: number; color: string }>;
};

export type ConversionRateData = {
  kind: 'conversion_rate';
  wonRevenue: number;
  currency: string;
  ratePercent: number;
  deltaPercent: number;
  pipelineName?: string;
};

export type FunnelData = {
  kind: 'funnel';
  totalValue: number;
  currency: string;
  deltaPercent: number;
  maxCount: number;
  pipelineName?: string;
  stages: Array<{
    id: string;
    name: string;
    count: number;
    value: number;
    color: string;
    cumulativePct: number;
    nextStepPct: number;
  }>;
};

export type StageDistributionData = {
  kind: 'stage_distribution';
  totalCount: number;
  deltaPercent: number;
  pipelineName?: string;
  items: Array<{
    name: string;
    count: number;
    value: number;
    percent: number;
    color: string;
  }>;
};

export type WidgetData =
  | ScalarData
  | SeriesData
  | ListData
  | StatusOverviewData
  | ValueOverviewData
  | ConversionRateData
  | FunnelData
  | StageDistributionData;

export function WidgetRenderer({
  data,
  chartType,
}: {
  data: WidgetData | null;
  chartType: 'NUMBER' | 'BAR' | 'PIE' | 'LIST';
}) {
  if (!data) return <div className="text-sm text-slate-400">Aucune donnée</div>;

  // Analytical widgets
  if (data.kind === 'status_overview') return <StatusOverviewChart data={data} />;
  if (data.kind === 'value_overview') return <ValueOverviewChart data={data} />;
  if (data.kind === 'conversion_rate') return <ConversionRateChart data={data} />;
  if (data.kind === 'funnel') return <FunnelChart data={data} />;
  if (data.kind === 'stage_distribution') return <StageDistributionChart data={data} />;

  // Standard widgets
  if (chartType === 'NUMBER' || data.kind === 'scalar') {
    if (data.kind !== 'scalar')
      return <div className="text-sm text-rose-600">Type incompatible</div>;
    return <NumberChart data={data} />;
  }
  if (data.kind === 'list') return <ListChart data={data} />;
  if (chartType === 'PIE') return <PieChart data={data} />;
  return <BarChart data={data} />;
}

// ───────── 1. Status Overview Widget (Donut + Legend) ─────────
function StatusOverviewChart({ data }: { data: StatusOverviewData }) {
  const total = data.totalCount;
  return (
    <div className="flex flex-col justify-between h-full">
      <div>
        <p className="text-3xl font-extrabold text-slate-900 tracking-tight">{total}</p>
        <div className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-500">
          <span className="font-bold">↑ {data.deltaPercent}%</span>
          <span className="font-medium text-emerald-600">vs Last 31 Days</span>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-start gap-8">
        {/* Donut Chart with central counter */}
        <div className="relative flex items-center justify-center shrink-0 w-28 h-28">
          <svg className="w-28 h-28 transform -rotate-90" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="40" stroke="#f1f5f9" strokeWidth="12" fill="transparent" />
            <circle
              cx="50"
              cy="50"
              r="40"
              stroke="#38bdf8"
              strokeWidth="12"
              fill="transparent"
              strokeDasharray={2 * Math.PI * 40}
              strokeDashoffset={total > 0 ? 0 : 2 * Math.PI * 40}
              strokeLinecap="round"
            />
          </svg>
          <span className="absolute text-2xl font-bold text-slate-800">{total}</span>
        </div>

        {/* Legend */}
        <div className="flex flex-col gap-2 text-xs font-medium text-slate-700">
          {data.items.map((it) => (
            <div key={it.status} className="flex items-center gap-2">
              <span
                className="h-3 w-3 rounded-xs shrink-0"
                style={{ backgroundColor: it.color || '#38bdf8' }}
              />
              <span className="text-slate-700 font-medium">{it.status}</span>
              <span className="text-slate-400">-</span>
              <span className="text-slate-900 font-bold">{it.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ───────── 2. Value Overview Widget (Horizontal Bar with Axis) ─────────
function ValueOverviewChart({ data }: { data: ValueOverviewData }) {
  const formattedTotal = `$${data.totalValue.toLocaleString('fr-FR')}`;
  const wonItem = data.items.find((i) => i.status === 'Won') || data.items[0];
  const wonVal = wonItem?.value ?? data.totalValue;
  const max = Math.max(data.maxValue, 700);

  // Generate tick steps
  const steps = [0, 100, 200, 300, 400, 500, 600, 700];

  return (
    <div className="flex flex-col justify-between h-full">
      <div>
        <p className="text-3xl font-extrabold text-slate-900 tracking-tight">{formattedTotal}</p>
        <div className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-500">
          <span className="font-bold">↑ {data.deltaPercent}%</span>
          <span className="font-medium text-emerald-600">vs Last 31 Days</span>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {/* Horizontal bar with angled Won label */}
        <div className="flex items-center gap-3">
          <div className="w-8 shrink-0 flex items-center justify-end">
            <span className="inline-block transform -rotate-35 text-[11px] font-semibold text-slate-500 uppercase">
              Won
            </span>
          </div>
          <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden relative">
            <div
              className="h-full bg-sky-400 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, Math.round((wonVal / max) * 100))}%` }}
            />
          </div>
        </div>

        {/* Axis graduation */}
        <div className="flex justify-between text-[10px] font-semibold text-slate-400 pl-11 pr-0.5">
          {steps.map((s) => (
            <span key={s}>${s}</span>
          ))}
        </div>
      </div>

      <div className="mt-4 pt-3 text-center">
        <p className="text-xs font-medium text-slate-500">Total revenue</p>
        <p className="text-base font-bold text-slate-900 mt-0.5">{formattedTotal}</p>
      </div>
    </div>
  );
}

// ───────── 3. Conversion Rate Widget (Donut + Won Revenue) ─────────
function ConversionRateChart({ data }: { data: ConversionRateData }) {
  const formattedRevenue = `$${data.wonRevenue.toLocaleString('fr-FR')}`;
  const pct = Math.min(100, Math.max(0, data.ratePercent));

  return (
    <div className="flex flex-col justify-between h-full">
      <div>
        <p className="text-3xl font-extrabold text-slate-900 tracking-tight">{formattedRevenue}</p>
        <div className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-500">
          <span className="font-bold">↑ {data.deltaPercent}%</span>
          <span className="font-medium text-emerald-600">vs Last 31 Days</span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-center">
        {/* Donut Chart with central percentage */}
        <div className="relative flex items-center justify-center w-28 h-28">
          <svg className="w-28 h-28 transform -rotate-90" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="40" stroke="#f1f5f9" strokeWidth="12" fill="transparent" />
            <circle
              cx="50"
              cy="50"
              r="40"
              stroke="#38bdf8"
              strokeWidth="12"
              fill="transparent"
              strokeDasharray={2 * Math.PI * 40}
              strokeDashoffset={2 * Math.PI * 40 * (1 - pct / 100)}
              strokeLinecap="round"
            />
          </svg>
          <span className="absolute text-2xl font-extrabold text-slate-900">{pct}%</span>
        </div>
      </div>

      <div className="mt-4 pt-3 text-center">
        <p className="text-xs font-medium text-slate-500">Won revenue</p>
        <p className="text-base font-bold text-slate-900 mt-0.5">{formattedRevenue}</p>
      </div>
    </div>
  );
}

// ───────── 4. Funnel Widget (Horizontal Bars + Cumulative & Next Step) ─────────
function FunnelChart({ data }: { data: FunnelData }) {
  const formattedTotal = `$${data.totalValue.toLocaleString('fr-FR')}`;
  const max = Math.max(data.maxCount, 5);

  return (
    <div className="flex flex-col justify-between h-full">
      <div>
        <p className="text-3xl font-extrabold text-slate-900 tracking-tight">{formattedTotal}</p>
        <div className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-500">
          <span className="font-bold">↑ {data.deltaPercent}%</span>
          <span className="font-medium text-emerald-600">vs Last 31 Days</span>
        </div>
      </div>

      <div className="mt-6">
        {/* Top numeric scale + Column headers */}
        <div className="grid grid-cols-12 gap-3 mb-2 items-end">
          <div className="col-span-8 flex justify-between text-[11px] font-semibold text-slate-400 px-2">
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <span key={n}>{n}</span>
            ))}
          </div>
          <div className="col-span-2 text-center">
            <div className="inline-flex flex-col items-center">
              <span className="text-[10px] font-bold text-slate-500 uppercase leading-none">
                Cumulative
              </span>
              <ChevronDown className="h-3 w-3 text-slate-400 mt-0.5" />
            </div>
          </div>
          <div className="col-span-2 text-center">
            <div className="inline-flex flex-col items-center">
              <span className="text-[10px] font-bold text-slate-500 uppercase leading-none">
                Next Step
              </span>
              <span className="text-[9px] font-semibold text-slate-400 leading-none">
                Conversion
              </span>
              <ChevronDown className="h-3 w-3 text-slate-400 mt-0.5" />
            </div>
          </div>
        </div>

        {/* Funnel rows */}
        <div className="space-y-2.5">
          {data.stages.map((stg) => {
            const widthPct = Math.min(100, Math.max(30, Math.round((stg.count / max) * 100)));
            return (
              <div key={stg.id} className="grid grid-cols-12 gap-3 items-center">
                {/* Stage Bar */}
                <div className="col-span-8">
                  <div
                    className="h-11 rounded-lg flex items-center justify-between px-3.5 text-white font-medium shadow-2xs transition-all duration-300"
                    style={{
                      width: `${widthPct}%`,
                      backgroundColor: stg.color || '#38bdf8',
                    }}
                  >
                    <span className="text-xs truncate font-semibold">{stg.name}</span>
                    <span className="text-xs font-bold shrink-0 ml-2">${stg.value}</span>
                  </div>
                </div>

                {/* Cumulative Badge */}
                <div className="col-span-2 flex justify-center">
                  <div className="w-full bg-slate-50 border border-slate-200 rounded-md py-1.5 text-center text-xs font-bold text-slate-800 shadow-2xs">
                    {stg.cumulativePct.toFixed(2)}%
                  </div>
                </div>

                {/* Next Step Conversion Badge */}
                <div className="col-span-2 flex justify-center">
                  <div className="w-full bg-slate-50 border border-slate-200 rounded-md py-1.5 text-center text-xs font-bold text-slate-800 shadow-2xs">
                    {stg.nextStepPct.toFixed(2)}%
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ───────── 5. Stage Distribution Widget (Donut + Detailed Legend) ─────────
function StageDistributionChart({ data }: { data: StageDistributionData }) {
  const total = data.totalCount;

  return (
    <div className="flex flex-col justify-between h-full">
      <div>
        <p className="text-3xl font-extrabold text-slate-900 tracking-tight">{total}</p>
        <div className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-500">
          <span className="font-bold">↑ {data.deltaPercent}%</span>
          <span className="font-medium text-emerald-600">vs Last 31 Days</span>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between gap-6">
        {/* Donut Chart */}
        <div className="relative flex items-center justify-center shrink-0 w-28 h-28">
          <svg className="w-28 h-28 transform -rotate-90" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="40" stroke="#f1f5f9" strokeWidth="12" fill="transparent" />
            {data.items.map((it, idx) => {
              const pct = it.percent;
              if (pct <= 0) return null;
              return (
                <circle
                  key={idx}
                  cx="50"
                  cy="50"
                  r="40"
                  stroke={it.color}
                  strokeWidth="12"
                  fill="transparent"
                  strokeDasharray={`${(pct / 100) * 2 * Math.PI * 40} ${2 * Math.PI * 40}`}
                  strokeLinecap="round"
                />
              );
            })}
          </svg>
          <span className="absolute text-xl font-bold text-slate-800">{total}</span>
        </div>

        {/* Detailed Legend */}
        <ul className="space-y-2 text-xs font-medium text-slate-600 flex-1 min-w-0">
          {data.items.map((it, i) => (
            <li key={i} className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 truncate">
                <span
                  className="h-2.5 w-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: it.color }}
                />
                <span className="text-slate-700 font-medium truncate">{it.name}</span>
              </div>
              <span className="shrink-0 text-slate-900 font-semibold">
                ${it.value} ({it.percent.toFixed(2)}%) - {it.count}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ───────── Standard Number Chart ─────────
function NumberChart({ data }: { data: ScalarData }) {
  const formatted = data.value.toLocaleString('fr-FR');
  return (
    <div>
      <p className="text-4xl font-extrabold text-slate-900">{formatted}</p>
      {data.label && <p className="mt-1 text-xs text-slate-500">{data.label}</p>}
    </div>
  );
}

// ───────── Standard Bar Chart ─────────
function BarChart({ data }: { data: SeriesData }) {
  const max = Math.max(1, ...data.items.map((i) => i.value));
  if (data.items.length === 0) {
    return <p className="py-6 text-center text-xs text-slate-400">Aucune donnée</p>;
  }
  return (
    <ul className="space-y-2">
      {data.items.map((item) => {
        const pct = Math.round((item.value / max) * 100);
        return (
          <li key={item.label}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="truncate font-medium text-slate-700">{item.label}</span>
              <span className="shrink-0 font-semibold text-slate-900">
                {item.value.toLocaleString('fr-FR')}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${pct}%`,
                  background: item.color || '#0d9488',
                }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

// ───────── Standard Pie Chart ─────────
function PieChart({ data }: { data: SeriesData }) {
  const total = data.items.reduce((s, i) => s + i.value, 0);
  const paths = useMemo(() => {
    if (total === 0) return [] as Array<{ d: string; color: string; label: string; value: number }>;
    let acc = 0;
    const r = 70;
    const cx = 90;
    const cy = 90;
    return data.items.map((item, i) => {
      const frac = item.value / total;
      const startAngle = acc * 2 * Math.PI - Math.PI / 2;
      acc += frac;
      const endAngle = acc * 2 * Math.PI - Math.PI / 2;
      const x1 = cx + r * Math.cos(startAngle);
      const y1 = cy + r * Math.sin(startAngle);
      const x2 = cx + r * Math.cos(endAngle);
      const y2 = cy + r * Math.sin(endAngle);
      const largeArc = frac > 0.5 ? 1 : 0;
      const color = item.color || `hsl(${(i * 60) % 360}, 70%, 55%)`;
      const d =
        frac >= 0.999
          ? `M ${cx - r},${cy} a ${r},${r} 0 1,0 ${2 * r},0 a ${r},${r} 0 1,0 ${-2 * r},0`
          : `M ${cx},${cy} L ${x1},${y1} A ${r},${r} 0 ${largeArc},1 ${x2},${y2} Z`;
      return { d, color, label: item.label, value: item.value };
    });
  }, [data, total]);

  if (total === 0) {
    return <p className="py-6 text-center text-xs text-slate-400">Aucune donnée</p>;
  }

  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 180 180" className="h-32 w-32 shrink-0">
        {paths.map((p) => (
          <path key={p.label} d={p.d} fill={p.color} />
        ))}
      </svg>
      <ul className="min-w-0 flex-1 space-y-1 text-xs">
        {paths.map((p) => (
          <li key={p.label} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: p.color }} />
            <span className="min-w-0 flex-1 truncate text-slate-700">{p.label}</span>
            <span className="shrink-0 font-semibold text-slate-900">{p.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ───────── Standard List Chart ─────────
function ListChart({ data }: { data: ListData }) {
  if (data.items.length === 0) {
    return <p className="py-6 text-center text-xs text-slate-400">Aucune donnée</p>;
  }
  return (
    <ul className="divide-y divide-slate-100">
      {data.items.map((item, i) => (
        <li key={i} className="py-2 first:pt-0 last:pb-0">
          <p className="truncate text-sm font-medium text-slate-900">{item.title}</p>
          <div className="mt-0.5 flex items-center justify-between gap-2 text-xs text-slate-500">
            {item.subtitle && <span className="truncate">{item.subtitle}</span>}
            {item.meta && (
              <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                {item.meta}
              </span>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
