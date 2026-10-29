import 'server-only';
import { prisma } from '@/lib/server/prisma';

/**
 * Syncrolum metric catalog.
 *
 * A widget stores a `metric` slug like "contact.count" and a `chartType` like
 * "NUMBER" | "BAR" | "PIE" | "LIST". The server resolves the slug to a shape
 * the UI then renders.
 *
 * Output shapes:
 *   SCALAR → { kind: "scalar", value: number, label?: string }
 *   SERIES → { kind: "series", items: Array<{ label: string, value: number, color?: string }> }
 *   LIST   → { kind: "list",   items: Array<{ title: string, subtitle?: string, meta?: string }> }
 */

export type MetricResult =
  | { kind: 'scalar'; value: number; label?: string | undefined; delta?: number | undefined }
  | { kind: 'series'; items: Array<{ label: string; value: number; color?: string | undefined }> }
  | {
      kind: 'list';
      items: Array<{ title: string; subtitle?: string | undefined; meta?: string | undefined }>;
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

// Palette for stacked / categorical series.
const COLORS = [
  '#06b6d4',
  '#3b82f6',
  '#a855f7',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#64748b',
] as const;
function colorAt(i: number): string {
  return COLORS[i % COLORS.length] as string;
}

const since = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

export const METRIC_CATALOG: MetricDefinition[] = [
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
        color: r.priority === 'HIGH' ? '#ef4444' : r.priority === 'NORMAL' ? '#06b6d4' : '#64748b',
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
