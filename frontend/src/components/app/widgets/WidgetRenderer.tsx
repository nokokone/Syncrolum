'use client';

/**
 * WidgetRenderer dispatches a widget's data to the appropriate chart.
 *
 * The server returns a MetricResult shaped as:
 *   { kind: 'scalar', value: number, label?: string }
 *   { kind: 'series', items: { label, value, color? }[] }
 *   { kind: 'list',   items: { title, subtitle?, meta? }[] }
 *
 * The widget's `chartType` can override the natural rendering; e.g. a
 * series result rendered as a BAR vs PIE.
 */
import { useMemo } from 'react';

type ScalarData = { kind: 'scalar'; value: number; label?: string; delta?: number };
type SeriesData = {
  kind: 'series';
  items: Array<{ label: string; value: number; color?: string }>;
};
type ListData = { kind: 'list'; items: Array<{ title: string; subtitle?: string; meta?: string }> };
export type WidgetData = ScalarData | SeriesData | ListData;

export function WidgetRenderer({
  data,
  chartType,
}: {
  data: WidgetData | null;
  chartType: 'NUMBER' | 'BAR' | 'PIE' | 'LIST';
}) {
  if (!data) return <div className="text-sm text-ink-400">Aucune donnée</div>;

  if (chartType === 'NUMBER' || data.kind === 'scalar') {
    if (data.kind !== 'scalar') return <div className="text-sm text-danger">Type incompatible</div>;
    return <NumberChart data={data} />;
  }
  if (data.kind === 'list') return <ListChart data={data} />;
  if (chartType === 'PIE') return <PieChart data={data} />;
  return <BarChart data={data} />;
}

function NumberChart({ data }: { data: ScalarData }) {
  const formatted = data.value.toLocaleString('fr-FR');
  return (
    <div>
      <p className="text-4xl font-bold text-ink-900">{formatted}</p>
      {data.label && <p className="mt-1 text-xs text-ink-500">{data.label}</p>}
    </div>
  );
}

function BarChart({ data }: { data: SeriesData }) {
  const max = Math.max(1, ...data.items.map((i) => i.value));
  if (data.items.length === 0) {
    return <p className="py-6 text-center text-xs text-ink-400">Aucune donnée</p>;
  }
  return (
    <ul className="space-y-2">
      {data.items.map((item) => {
        const pct = Math.round((item.value / max) * 100);
        return (
          <li key={item.label}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="truncate font-medium text-ink-700">{item.label}</span>
              <span className="shrink-0 font-semibold text-ink-900">
                {item.value.toLocaleString('fr-FR')}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-ink-100">
              <div
                className="h-full"
                style={{
                  width: `${pct}%`,
                  background: item.color || '#06b6d4',
                }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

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
      // Single slice (100%) edge-case: draw a full circle.
      const d =
        frac >= 0.999
          ? `M ${cx - r},${cy} a ${r},${r} 0 1,0 ${2 * r},0 a ${r},${r} 0 1,0 ${-2 * r},0`
          : `M ${cx},${cy} L ${x1},${y1} A ${r},${r} 0 ${largeArc},1 ${x2},${y2} Z`;
      return { d, color, label: item.label, value: item.value };
    });
  }, [data, total]);

  if (total === 0) {
    return <p className="py-6 text-center text-xs text-ink-400">Aucune donnée</p>;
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
            <span className="min-w-0 flex-1 truncate text-ink-700">{p.label}</span>
            <span className="shrink-0 font-semibold text-ink-900">{p.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ListChart({ data }: { data: ListData }) {
  if (data.items.length === 0) {
    return <p className="py-6 text-center text-xs text-ink-400">Aucune donnée</p>;
  }
  return (
    <ul className="divide-y divide-ink-100">
      {data.items.map((item, i) => (
        <li key={i} className="py-2 first:pt-0 last:pb-0">
          <p className="truncate text-sm font-medium text-ink-900">{item.title}</p>
          <div className="mt-0.5 flex items-center justify-between gap-2 text-xs text-ink-500">
            {item.subtitle && <span className="truncate">{item.subtitle}</span>}
            {item.meta && (
              <span className="shrink-0 rounded-full bg-ink-100 px-2 py-0.5 font-medium text-ink-700">
                {item.meta}
              </span>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
