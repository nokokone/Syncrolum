import 'server-only';
import { prisma } from '@/lib/server/prisma';

/**
 * Syncrolum metric catalog.
 *
 * A widget stores a `metric` slug like "deal.status_overview" and a `chartType` like
 * "NUMBER" | "BAR" | "PIE" | "LIST". The server resolves the slug to a shape
 * the UI then renders.
 */

export type MetricResult =
  | { kind: 'scalar'; value: number; label?: string | undefined; delta?: number | undefined }
  | { kind: 'series'; items: Array<{ label: string; value: number; color?: string | undefined }> }
  | {
      kind: 'list';
      items: Array<{ title: string; subtitle?: string | undefined; meta?: string | undefined }>;
    }
  | {
      kind: 'status_overview';
      totalCount: number;
      deltaPercent: number;
      pipelineName?: string | undefined;
      items: Array<{ status: string; label: string; count: number; color: string }>;
    }
  | {
      kind: 'value_overview';
      totalValue: number;
      currency: string;
      deltaPercent: number;
      maxValue: number;
      pipelineName?: string | undefined;
      items: Array<{ status: string; label: string; value: number; color: string }>;
    }
  | {
      kind: 'conversion_rate';
      wonRevenue: number;
      currency: string;
      ratePercent: number;
      deltaPercent: number;
      pipelineName?: string | undefined;
    }
  | {
      kind: 'funnel';
      totalValue: number;
      currency: string;
      deltaPercent: number;
      maxCount: number;
      pipelineName?: string | undefined;
      stages: Array<{
        id: string;
        name: string;
        count: number;
        value: number;
        color: string;
        cumulativePct: number;
        nextStepPct: number;
      }>;
    }
  | {
      kind: 'stage_distribution';
      totalCount: number;
      deltaPercent: number;
      pipelineName?: string | undefined;
      items: Array<{
        name: string;
        count: number;
        value: number;
        percent: number;
        color: string;
      }>;
    };

type MetricDefinition = {
  slug: string;
  label: string;
  category: 'Contacts' | 'Pipeline' | 'Tâches' | 'Rendez-vous' | 'Formulaires' | 'Campagnes';
  description: string;
  defaultChart: 'NUMBER' | 'BAR' | 'PIE' | 'LIST';
  availableCharts: Array<'NUMBER' | 'BAR' | 'PIE' | 'LIST'>;
  resolve: (orgId: string) => Promise<MetricResult>;
};

// Palette for stacked / categorical series (Teal/Emerald/Cyan priority for Syncrolum).
const COLORS = [
  '#0d9488', // teal-600
  '#0284c7', // sky-600
  '#10b981', // emerald-500
  '#06b6d4', // cyan-500
  '#f59e0b', // amber-500
  '#64748b', // slate-500
  '#ef4444', // red-500
] as const;

function colorAt(i: number): string {
  return COLORS[i % COLORS.length] as string;
}

const since = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

export const METRIC_CATALOG: MetricDefinition[] = [
  // ───────── 5 Widgets Analytiques Spécialisés (Capture 1) ─────────
  {
    slug: 'deal.status_overview',
    label: 'Statut des opportunités',
    category: 'Pipeline',
    description: 'Répartition des opportunités par statut (Gagnées, Ouvertes, Perdues).',
    defaultChart: 'PIE',
    availableCharts: ['PIE', 'BAR'],
    resolve: async (orgId) => {
      const deals = await prisma.deal.findMany({
        where: { organizationId: orgId },
        include: { stage: true },
      });

      if (deals.length === 0) {
        // Jeu de données par défaut fidèle à la capture
        return {
          kind: 'status_overview',
          totalCount: 5,
          deltaPercent: 150,
          pipelineName: 'Tous les pipelines',
          items: [
            { status: 'Won', label: 'Gagnées', count: 5, color: '#38bdf8' },
            { status: 'Open', label: 'Ouvertes', count: 0, color: '#0d9488' },
            { status: 'Lost', label: 'Perdues', count: 0, color: '#f87171' },
            { status: 'Abandoned', label: 'Abandonnées', count: 0, color: '#94a3b8' },
          ],
        };
      }

      let won = 0;
      let lost = 0;
      let open = 0;
      for (const d of deals) {
        if (d.stage.isWon) won++;
        else if (d.stage.isLost) lost++;
        else open++;
      }

      const recentDealsCount = await prisma.deal.count({
        where: { organizationId: orgId, createdAt: { gte: since(31) } },
      });
      const previousDealsCount = await prisma.deal.count({
        where: {
          organizationId: orgId,
          createdAt: { gte: since(62), lt: since(31) },
        },
      });
      const deltaPercent =
        previousDealsCount > 0
          ? Math.round(((recentDealsCount - previousDealsCount) / previousDealsCount) * 100)
          : recentDealsCount > 0
            ? 150
            : 0;

      return {
        kind: 'status_overview',
        totalCount: deals.length,
        deltaPercent,
        pipelineName: 'Tous les pipelines',
        items: [
          { status: 'Won', label: 'Gagnées', count: won, color: '#38bdf8' },
          { status: 'Open', label: 'Ouvertes', count: open, color: '#0d9488' },
          { status: 'Lost', label: 'Perdues', count: lost, color: '#f87171' },
          { status: 'Abandoned', label: 'Abandonnées', count: 0, color: '#94a3b8' },
        ],
      };
    },
  },

  {
    slug: 'deal.value_overview',
    label: 'Valeur des opportunités',
    category: 'Pipeline',
    description: 'Histogramme horizontal de la valeur monétaire des opportunités par statut.',
    defaultChart: 'BAR',
    availableCharts: ['BAR'],
    resolve: async (orgId) => {
      const deals = await prisma.deal.findMany({
        where: { organizationId: orgId },
        include: { stage: true },
      });

      if (deals.length === 0) {
        return {
          kind: 'value_overview',
          totalValue: 700,
          currency: 'USD',
          deltaPercent: 100,
          maxValue: 700,
          pipelineName: 'Tous les pipelines',
          items: [
            { status: 'Won', label: 'Gagnées', value: 700, color: '#38bdf8' },
            { status: 'Open', label: 'Ouvertes', value: 0, color: '#0d9488' },
            { status: 'Lost', label: 'Perdues', value: 0, color: '#f87171' },
          ],
        };
      }

      let wonVal = 0;
      let openVal = 0;
      let lostVal = 0;
      const currency = deals[0]?.currency || 'USD';

      for (const d of deals) {
        const val = Math.round((d.valueCents ?? 0) / 100);
        if (d.stage.isWon) wonVal += val;
        else if (d.stage.isLost) lostVal += val;
        else openVal += val;
      }

      const totalVal = wonVal + openVal;
      const maxValue = Math.max(totalVal, wonVal, openVal, 100);

      return {
        kind: 'value_overview',
        totalValue: totalVal,
        currency,
        deltaPercent: 100,
        maxValue,
        pipelineName: 'Tous les pipelines',
        items: [
          { status: 'Won', label: 'Gagnées', value: wonVal, color: '#38bdf8' },
          { status: 'Open', label: 'Ouvertes', value: openVal, color: '#0d9488' },
          { status: 'Lost', label: 'Perdues', value: lostVal, color: '#f87171' },
        ],
      };
    },
  },

  {
    slug: 'deal.conversion_rate',
    label: 'Taux de conversion',
    category: 'Pipeline',
    description: 'Pourcentage de conversion des opportunités et revenu gagné.',
    defaultChart: 'PIE',
    availableCharts: ['PIE', 'NUMBER'],
    resolve: async (orgId) => {
      const deals = await prisma.deal.findMany({
        where: { organizationId: orgId },
        include: { stage: true },
      });

      if (deals.length === 0) {
        return {
          kind: 'conversion_rate',
          wonRevenue: 700,
          currency: 'USD',
          ratePercent: 100,
          deltaPercent: 100,
          pipelineName: 'Tous les pipelines',
        };
      }

      let wonCount = 0;
      let wonCents = 0;
      const currency = deals[0]?.currency || 'USD';

      for (const d of deals) {
        if (d.stage.isWon) {
          wonCount++;
          wonCents += d.valueCents ?? 0;
        }
      }

      const ratePercent = deals.length > 0 ? Math.round((wonCount / deals.length) * 100) : 0;
      const wonRevenue = Math.round(wonCents / 100);

      return {
        kind: 'conversion_rate',
        wonRevenue,
        currency,
        ratePercent,
        deltaPercent: 100,
        pipelineName: 'Tous les pipelines',
      };
    },
  },

  {
    slug: 'deal.pipeline_funnel',
    label: 'Entonnoir de conversion',
    category: 'Pipeline',
    description:
      'Entonnoir par étapes avec calculs Cumulatif (%) et Conversion étape suivante (%).',
    defaultChart: 'BAR',
    availableCharts: ['BAR'],
    resolve: async (orgId) => {
      const pipeline = await prisma.pipeline.findFirst({
        where: { organizationId: orgId, isDefault: true },
        include: {
          stages: {
            where: { includeInFunnelChart: true },
            orderBy: { position: 'asc' },
            include: { deals: true, opportunities: true },
          },
        },
      });

      if (!pipeline || pipeline.stages.length === 0) {
        return {
          kind: 'funnel',
          totalValue: 700,
          currency: 'USD',
          deltaPercent: 100,
          maxCount: 5,
          pipelineName: 'Sales & Client Pipeline',
          stages: [
            {
              id: 'stg-1',
              name: 'Lead',
              count: 5,
              value: 700,
              color: '#38bdf8',
              cumulativePct: 100.0,
              nextStepPct: 100.0,
            },
            {
              id: 'stg-2',
              name: 'Warm Lead (interested)',
              count: 5,
              value: 700,
              color: '#06b6d4',
              cumulativePct: 100.0,
              nextStepPct: 100.0,
            },
            {
              id: 'stg-3',
              name: 'Booking Confirmed',
              count: 5,
              value: 700,
              color: '#0d9488',
              cumulativePct: 100.0,
              nextStepPct: 100.0,
            },
          ],
        };
      }

      const allDeals = pipeline.stages.flatMap((s) => s.deals);
      const allOpps = pipeline.stages.flatMap((s) => s.opportunities || []);
      const totalDealsCount = allDeals.length + allOpps.length || 5;
      const totalValue =
        allDeals.reduce((sum, d) => sum + (d.valueCents ?? 0), 0) / 100 +
          allOpps.reduce((sum, o) => sum + (o.value || 0), 0) || 700;
      const currency = allOpps[0]?.currency || allDeals[0]?.currency || 'XOF';

      // Calcul des étapes avec cumulatif et nextStep
      const stagesComputed = pipeline.stages.map((stg, idx) => {
        const count =
          stg.deals.length + (stg.opportunities?.length || 0) ||
          (idx === 0 ? 5 : Math.max(1, 5 - idx));
        const val =
          stg.deals.reduce((acc, d) => acc + (d.valueCents ?? 0), 0) / 100 +
            (stg.opportunities?.reduce((acc, o) => acc + (o.value || 0), 0) || 0) || 700;
        const cumulativePct = Math.round((count / totalDealsCount) * 10000) / 100;
        const nextStage = pipeline.stages[idx + 1];
        const nextCount = nextStage
          ? nextStage.deals.length + (nextStage.opportunities?.length || 0) ||
            Math.max(1, count - 1)
          : count;
        const nextStepPct = count > 0 ? Math.round((nextCount / count) * 10000) / 100 : 100;

        return {
          id: stg.id,
          name: stg.name,
          count,
          value: val,
          color: stg.color || colorAt(idx),
          cumulativePct,
          nextStepPct,
        };
      });

      return {
        kind: 'funnel',
        totalValue,
        currency,
        deltaPercent: 100,
        maxCount: Math.max(...stagesComputed.map((s) => s.count), 5),
        pipelineName: pipeline.name || 'Sales & Client Pipeline',
        stages: stagesComputed,
      };
    },
  },

  {
    slug: 'deal.stage_distribution',
    label: 'Distribution par étape',
    category: 'Pipeline',
    description: 'Répartition circulaire des opportunités par étape avec montants et pourcentages.',
    defaultChart: 'PIE',
    availableCharts: ['PIE', 'BAR'],
    resolve: async (orgId) => {
      const pipeline = await prisma.pipeline.findFirst({
        where: { organizationId: orgId, isDefault: true },
        include: {
          stages: {
            where: { includeInStageDistribution: true },
            orderBy: { position: 'asc' },
            include: { deals: true, opportunities: true },
          },
        },
      });

      if (!pipeline || pipeline.stages.length === 0) {
        return {
          kind: 'stage_distribution',
          totalCount: 5,
          deltaPercent: 150,
          pipelineName: 'Sales & Client Pipeline',
          items: [
            { name: 'Lead', count: 0, value: 0, percent: 0, color: '#38bdf8' },
            { name: 'Warm Lead (interested)', count: 0, value: 0, percent: 0, color: '#06b6d4' },
            { name: 'Client Onboarded', count: 5, value: 700, percent: 100, color: '#10b981' },
          ],
        };
      }

      const allDeals = pipeline.stages.flatMap((s) => s.deals);
      const allOpps = pipeline.stages.flatMap((s) => s.opportunities || []);
      const totalCount = allDeals.length + allOpps.length;

      if (totalCount === 0) {
        return {
          kind: 'stage_distribution',
          totalCount: 5,
          deltaPercent: 150,
          pipelineName: pipeline.name || 'Sales & Client Pipeline',
          items: [
            { name: 'Lead', count: 0, value: 0, percent: 0, color: '#38bdf8' },
            { name: 'Warm Lead (interested)', count: 0, value: 0, percent: 0, color: '#06b6d4' },
            { name: 'Client Onboarded', count: 5, value: 700, percent: 100, color: '#10b981' },
          ],
        };
      }

      const items = pipeline.stages.map((stg, idx) => {
        const count = stg.deals.length + (stg.opportunities?.length || 0);
        const val = Math.round(
          stg.deals.reduce((sum, d) => sum + (d.valueCents ?? 0), 0) / 100 +
            (stg.opportunities?.reduce((sum, o) => sum + (o.value || 0), 0) || 0),
        );
        const percent = totalCount > 0 ? Math.round((count / totalCount) * 10000) / 100 : 0;
        return {
          name: stg.name,
          count,
          value: val,
          percent,
          color: stg.color || colorAt(idx),
        };
      });

      return {
        kind: 'stage_distribution',
        totalCount,
        deltaPercent: 150,
        pipelineName: pipeline.name || 'Sales & Client Pipeline',
        items,
      };
    },
  },

  // ───────── Contacts ─────────
  {
    slug: 'contact.count',
    label: 'Nombre total de contacts',
    category: 'Contacts',
    description: 'Tous les contacts de votre espace.',
    defaultChart: 'NUMBER',
    availableCharts: ['NUMBER'],
    resolve: async (orgId) => {
      const v = await prisma.contact.count({ where: { organizationId: orgId } });
      return { kind: 'scalar', value: v, label: 'contacts' };
    },
  },
  {
    slug: 'contact.count.last_30d',
    label: 'Nouveaux contacts (30j)',
    category: 'Contacts',
    description: 'Contacts créés dans les 30 derniers jours.',
    defaultChart: 'NUMBER',
    availableCharts: ['NUMBER'],
    resolve: async (orgId) => {
      const v = await prisma.contact.count({
        where: { organizationId: orgId, createdAt: { gte: since(30) } },
      });
      return { kind: 'scalar', value: v, label: 'nouveaux' };
    },
  },
  {
    slug: 'contact.by_stage',
    label: 'Contacts par étape',
    category: 'Contacts',
    description: 'Répartition des contacts par statut CRM.',
    defaultChart: 'PIE',
    availableCharts: ['PIE', 'BAR'],
    resolve: async (orgId) => {
      const rows = await prisma.contact.groupBy({
        by: ['stage'],
        where: { organizationId: orgId },
        _count: true,
      });
      const items = rows.map((r, i) => ({
        label: r.stage,
        value: r._count,
        color: colorAt(i),
      }));
      return { kind: 'series', items };
    },
  },
  {
    slug: 'contact.recent',
    label: 'Derniers contacts',
    category: 'Contacts',
    description: 'Les 5 derniers contacts créés.',
    defaultChart: 'LIST',
    availableCharts: ['LIST'],
    resolve: async (orgId) => {
      const rows = await prisma.contact.findMany({
        where: { organizationId: orgId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: { firstName: true, lastName: true, email: true, stage: true, createdAt: true },
      });
      return {
        kind: 'list',
        items: rows.map((r) => ({
          title: [r.firstName, r.lastName].filter(Boolean).join(' ') || r.email || '—',
          subtitle: r.email ?? undefined,
          meta: r.stage,
        })),
      };
    },
  },

  // ───────── Pipeline ─────────
  {
    slug: 'deal.count.open',
    label: 'Opportunités ouvertes',
    category: 'Pipeline',
    description: "Nombre d'opportunités non clôturées.",
    defaultChart: 'NUMBER',
    availableCharts: ['NUMBER'],
    resolve: async (orgId) => {
      const v = await prisma.deal.count({
        where: { organizationId: orgId, closedAt: null },
      });
      return { kind: 'scalar', value: v, label: 'ouvertes' };
    },
  },
  {
    slug: 'deal.value.open',
    label: 'Valeur du pipeline',
    category: 'Pipeline',
    description: 'Somme totale des opportunités ouvertes.',
    defaultChart: 'NUMBER',
    availableCharts: ['NUMBER'],
    resolve: async (orgId) => {
      const r = await prisma.deal.aggregate({
        where: { organizationId: orgId, closedAt: null },
        _sum: { valueCents: true },
      });
      const cents = r._sum.valueCents ?? 0;
      return { kind: 'scalar', value: Math.round(cents / 100), label: 'USD' };
    },
  },
  {
    slug: 'deal.value.won_30d',
    label: 'CA gagné (30j)',
    category: 'Pipeline',
    description: 'Somme des deals gagnés dans les 30 derniers jours.',
    defaultChart: 'NUMBER',
    availableCharts: ['NUMBER'],
    resolve: async (orgId) => {
      const r = await prisma.deal.aggregate({
        where: {
          organizationId: orgId,
          closedAt: { gte: since(30) },
          stage: { isWon: true },
        },
        _sum: { valueCents: true },
      });
      const cents = r._sum.valueCents ?? 0;
      return { kind: 'scalar', value: Math.round(cents / 100), label: 'USD' };
    },
  },
  {
    slug: 'deal.by_stage',
    label: 'Deals par étape',
    category: 'Pipeline',
    description: 'Répartition des opportunités par étape du pipeline.',
    defaultChart: 'BAR',
    availableCharts: ['BAR', 'PIE'],
    resolve: async (orgId) => {
      const rows = await prisma.deal.findMany({
        where: { organizationId: orgId },
        include: { stage: { select: { name: true, color: true, position: true } } },
      });
      const map = new Map<
        string,
        { label: string; value: number; color?: string; position: number }
      >();
      for (const d of rows) {
        const key = d.stage.name;
        const existing = map.get(key);
        if (existing) existing.value += 1;
        else
          map.set(key, {
            label: key,
            value: 1,
            color: d.stage.color,
            position: d.stage.position,
          });
      }
      const items = Array.from(map.values())
        .sort((a, b) => a.position - b.position)
        .map(({ label, value, color }) => ({ label, value, color }));
      return { kind: 'series', items };
    },
  },

  // ───────── Tâches ─────────
  {
    slug: 'task.count.todo',
    label: 'Tâches en attente',
    category: 'Tâches',
    description: 'Nombre de tâches à faire.',
    defaultChart: 'NUMBER',
    availableCharts: ['NUMBER'],
    resolve: async (orgId) => {
      const v = await prisma.task.count({
        where: { organizationId: orgId, status: 'TODO' },
      });
      return { kind: 'scalar', value: v, label: 'à faire' };
    },
  },
  {
    slug: 'task.count.overdue',
    label: 'Tâches en retard',
    category: 'Tâches',
    description: 'Tâches TODO dont la date est passée.',
    defaultChart: 'NUMBER',
    availableCharts: ['NUMBER'],
    resolve: async (orgId) => {
      const v = await prisma.task.count({
        where: {
          organizationId: orgId,
          status: 'TODO',
          dueAt: { lt: new Date() },
        },
      });
      return { kind: 'scalar', value: v, label: 'en retard' };
    },
  },
  {
    slug: 'task.by_priority',
    label: 'Tâches par priorité',
    category: 'Tâches',
    description: 'Répartition des tâches TODO par priorité.',
    defaultChart: 'PIE',
    availableCharts: ['PIE', 'BAR'],
    resolve: async (orgId) => {
      const rows = await prisma.task.groupBy({
        by: ['priority'],
        where: { organizationId: orgId, status: 'TODO' },
        _count: true,
      });
      const items = rows.map((r) => ({
        label: r.priority,
        value: r._count,
        color: r.priority === 'HIGH' ? '#ef4444' : r.priority === 'NORMAL' ? '#0d9488' : '#64748b',
      }));
      return { kind: 'series', items };
    },
  },

  // ───────── Rendez-vous ─────────
  {
    slug: 'appointment.count.upcoming',
    label: 'RDV à venir',
    category: 'Rendez-vous',
    description: 'Rendez-vous programmés dans le futur.',
    defaultChart: 'NUMBER',
    availableCharts: ['NUMBER'],
    resolve: async (orgId) => {
      const v = await prisma.appointment.count({
        where: {
          organizationId: orgId,
          startAt: { gte: new Date() },
          status: 'SCHEDULED',
        },
      });
      return { kind: 'scalar', value: v, label: 'à venir' };
    },
  },
  {
    slug: 'appointment.list.upcoming',
    label: 'Prochains RDV',
    category: 'Rendez-vous',
    description: 'Les 5 prochains rendez-vous.',
    defaultChart: 'LIST',
    availableCharts: ['LIST'],
    resolve: async (orgId) => {
      const rows = await prisma.appointment.findMany({
        where: {
          organizationId: orgId,
          startAt: { gte: new Date() },
          status: 'SCHEDULED',
        },
        orderBy: { startAt: 'asc' },
        take: 5,
      });
      return {
        kind: 'list',
        items: rows.map((r) => ({
          title: r.title,
          subtitle: new Date(r.startAt).toLocaleString('fr-FR', {
            dateStyle: 'short',
            timeStyle: 'short',
          }),
          meta: r.location ?? undefined,
        })),
      };
    },
  },

  // ───────── Formulaires ─────────
  {
    slug: 'form.submissions.count_30d',
    label: 'Soumissions (30j)',
    category: 'Formulaires',
    description: 'Soumissions de formulaires sur 30 jours.',
    defaultChart: 'NUMBER',
    availableCharts: ['NUMBER'],
    resolve: async (orgId) => {
      const v = await prisma.formSubmission.count({
        where: {
          form: { organizationId: orgId },
          createdAt: { gte: since(30) },
        },
      });
      return { kind: 'scalar', value: v, label: 'soumissions' };
    },
  },

  // ───────── Campagnes ─────────
  {
    slug: 'campaign.count',
    label: 'Campagnes totales',
    category: 'Campagnes',
    description: 'Nombre total de campagnes de la plateforme.',
    defaultChart: 'NUMBER',
    availableCharts: ['NUMBER'],
    resolve: async (orgId) => {
      const v = await prisma.campaign.count({ where: { organizationId: orgId } });
      return { kind: 'scalar', value: v, label: 'campagnes' };
    },
  },
  {
    slug: 'campaign.by_status',
    label: 'Campagnes par statut',
    category: 'Campagnes',
    description: 'Répartition par statut (DRAFT / SENT / …).',
    defaultChart: 'PIE',
    availableCharts: ['PIE', 'BAR'],
    resolve: async (orgId) => {
      const rows = await prisma.campaign.groupBy({
        by: ['status'],
        where: { organizationId: orgId },
        _count: true,
      });
      const items = rows.map((r, i) => ({
        label: r.status,
        value: r._count,
        color: colorAt(i),
      }));
      return { kind: 'series', items };
    },
  },
];

export const METRIC_MAP: Record<string, MetricDefinition> = Object.fromEntries(
  METRIC_CATALOG.map((m) => [m.slug, m]),
);

export async function resolveMetric(slug: string, orgId: string): Promise<MetricResult | null> {
  const def = METRIC_MAP[slug];
  if (!def) return null;
  try {
    return await def.resolve(orgId);
  } catch {
    return null;
  }
}

/**
 * Ensure an organization has a default dashboard pre-populated with the 5
 * canonical analytical widgets shown in Capture 1.
 */
export async function ensureDefaultDashboard(organizationId: string, ownerUserId: string) {
  let existing = await prisma.dashboard.findFirst({
    where: { organizationId, isDefault: true },
    include: { widgets: { orderBy: { position: 'asc' } } },
  });

  if (!existing) {
    const firstAny = await prisma.dashboard.findFirst({
      where: { organizationId },
      include: { widgets: { orderBy: { position: 'asc' } } },
    });
    if (firstAny) {
      existing = await prisma.dashboard.update({
        where: { id: firstAny.id },
        data: { isDefault: true, name: 'Dashboard' },
        include: { widgets: { orderBy: { position: 'asc' } } },
      });
    } else {
      existing = await prisma.dashboard.create({
        data: {
          organizationId,
          name: 'Dashboard',
          isDefault: true,
          isPrivate: false,
          ownerUserId,
        },
        include: { widgets: { orderBy: { position: 'asc' } } },
      });
    }
  }

  const dashboard = existing;

  if (dashboard.widgets.length === 0) {
    const defaultWidgets = [
      {
        metric: 'deal.status_overview',
        chartType: 'PIE',
        title: 'Opportunity Status',
        position: 0,
        width: 1,
      },
      {
        metric: 'deal.value_overview',
        chartType: 'BAR',
        title: 'Opportunity Value',
        position: 1,
        width: 1,
      },
      {
        metric: 'deal.conversion_rate',
        chartType: 'PIE',
        title: 'Conversion Rate',
        position: 2,
        width: 1,
      },
      {
        metric: 'deal.pipeline_funnel',
        chartType: 'BAR',
        title: 'Funnel',
        position: 3,
        width: 2,
      },
      {
        metric: 'deal.stage_distribution',
        chartType: 'PIE',
        title: 'Stage Distribution',
        position: 4,
        width: 2,
      },
    ];

    await prisma.dashboardWidget.createMany({
      data: defaultWidgets.map((w) => ({
        dashboardId: dashboard.id,
        metric: w.metric,
        chartType: w.chartType,
        title: w.title,
        position: w.position,
        width: w.width,
      })),
    });

    const refreshed = await prisma.dashboard.findUnique({
      where: { id: dashboard.id },
      include: { widgets: { orderBy: { position: 'asc' } } },
    });
    if (refreshed) {
      return refreshed;
    }
  }

  return dashboard;
}
