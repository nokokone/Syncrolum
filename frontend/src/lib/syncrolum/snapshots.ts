// Snapshot export + import engine.
//
// Design:
//   - A Snapshot is a self-contained JSON blueprint of an org's config.
//     NOT a backup - no user data (contacts, deals, submissions,
//     testimonials, uploads, members) is ever included.
//   - Each exported entity carries a locally-stable `_ref` id. Downstream
//     entities that reference it (e.g. a site block referencing a form)
//     use the `_ref` instead of the live DB id. On import, we rebuild a
//     fresh id map and remap references before inserting.
//   - Versioned at the top (`version: '1'`). The importer rejects unknown
//     versions explicitly so an old client doesn't silently misread a
//     newer schema.

import 'server-only';
import type { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';

export const SNAPSHOT_VERSION = '1';

// -----------------------------------------------------------------------
// Export
// -----------------------------------------------------------------------

type ExportedPipeline = {
  _ref: string;
  name: string;
  stages: Array<{
    _ref: string;
    name: string;
    position: number;
    color: string;
    isWon: boolean;
    isLost: boolean;
  }>;
};

type ExportedForm = {
  _ref: string;
  slug: string;
  name: string;
  isPublished: boolean;
  fields: unknown;
  thankYouText: string | null;
};

type ExportedCustomField = {
  _ref: string;
  slug: string;
  label: string;
  type: string;
  options: unknown;
  requiredField: boolean;
  position: number;
};

type ExportedSnippet = {
  _ref: string;
  slug: string;
  name: string;
  body: string;
  description: string | null;
};

type ExportedTriggerLink = {
  _ref: string;
  slug: string;
  name: string;
  destinationUrl: string;
  description: string | null;
  isActive: boolean;
  // totalClicks/uniqueClicks intentionally excluded (data, not config).
};

type ExportedAutomation = {
  _ref: string;
  name: string;
  trigger: string;
  triggerConfig: unknown;
  action: string;
  actionConfig: unknown;
  enabled: boolean;
};

type ExportedSitePage = {
  _ref: string;
  slug: string;
  title: string;
  seoTitle: string | null;
  seoDescription: string | null;
  isPublished: boolean;
  // blocksJson may contain references to forms via block.formId; we rewrite
  // those references to `{__formRef: '<form-_ref>'}` so the importer can
  // remap on insert.
  blocksJson: unknown;
};

type ExportedSite = {
  _ref: string;
  slug: string;
  name: string;
  description: string | null;
  isPublished: boolean;
  pages: ExportedSitePage[];
};

type ExportedBookingSettings = {
  enabled: boolean;
  pageTitle: string | null;
  pageDescription: string | null;
  slotMinutes: number;
  bufferMinutes: number;
  maxDaysAhead: number;
  minHoursNotice: number;
  timezone: string;
  weekly: unknown;
} | null;

export type SnapshotContent = {
  version: string;
  exportedAt: string;
  orgName: string;
  pipelines: ExportedPipeline[];
  customFields: ExportedCustomField[];
  forms: ExportedForm[];
  snippets: ExportedSnippet[];
  triggerLinks: ExportedTriggerLink[];
  automations: ExportedAutomation[];
  sites: ExportedSite[];
  bookingSettings: ExportedBookingSettings;
};

type BlockWithFormRef =
  | { kind: 'form'; formId: string | null; __formRef?: string; [k: string]: unknown }
  | { kind: string; [k: string]: unknown };

// Walk a page's blocksJson and swap live formIds for `__formRef` tags so
// the importer can remap them to the newly-created form ids.
function tagFormRefs(blocks: unknown, formIdToRef: Map<string, string>): unknown {
  if (!Array.isArray(blocks)) return blocks;
  return blocks.map((b) => {
    const block = b as BlockWithFormRef;
    if (block && block.kind === 'form' && typeof block.formId === 'string') {
      const ref = formIdToRef.get(block.formId);
      if (ref) {
        const { formId, ...rest } = block as { formId: string; [k: string]: unknown };
        void formId;
        return { ...rest, __formRef: ref };
      }
    }
    return block;
  });
}

export async function exportOrganizationSnapshot(organizationId: string): Promise<{
  content: SnapshotContent;
  itemCount: number;
  sizeBytes: number;
}> {
  const [org, pipelines, customFields, forms, snippets, triggerLinks, automations, sites, booking] =
    await Promise.all([
      prisma.organization.findUnique({
        where: { id: organizationId },
        select: { name: true },
      }),
      prisma.pipeline.findMany({
        where: { organizationId },
        include: {
          stages: { orderBy: { position: 'asc' } },
        },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.customField
        .findMany({
          where: { organizationId },
          orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
        })
        .catch(() => []),
      prisma.form.findMany({
        where: { organizationId },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.snippet
        .findMany({
          where: { organizationId },
          orderBy: { createdAt: 'asc' },
        })
        .catch(() => []),
      prisma.triggerLink
        .findMany({
          where: { organizationId },
          orderBy: { createdAt: 'asc' },
        })
        .catch(() => []),
      prisma.automation.findMany({
        where: { organizationId },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.site
        .findMany({
          where: { organizationId },
          include: {
            pages: { orderBy: { createdAt: 'asc' } },
          },
          orderBy: { createdAt: 'asc' },
        })
        .catch(() => []),
      prisma.bookingSettings.findUnique({ where: { organizationId } }).catch(() => null),
    ]);

  if (!org) throw new Error('ORG_NOT_FOUND');

  // Build id -> _ref maps so children can reference parents symbolically.
  const formIdToRef = new Map<string, string>();
  forms.forEach((f, i) => formIdToRef.set(f.id, `form_${i + 1}`));

  const content: SnapshotContent = {
    version: SNAPSHOT_VERSION,
    exportedAt: new Date().toISOString(),
    orgName: org.name,
    pipelines: pipelines.map((p, i) => ({
      _ref: `pipeline_${i + 1}`,
      name: p.name,
      stages: p.stages.map((s, j) => ({
        _ref: `stage_${i + 1}_${j + 1}`,
        name: s.name,
        position: s.position,
        color: s.color,
        isWon: s.isWon,
        isLost: s.isLost,
      })),
    })),
    customFields: customFields.map((c, i) => ({
      _ref: `cf_${i + 1}`,
      slug: c.slug,
      label: c.label,
      type: c.type,
      options: c.options,
      requiredField: c.requiredField,
      position: c.position,
    })),
    forms: forms.map((f, i) => ({
      _ref: `form_${i + 1}`,
      slug: f.slug,
      name: f.name,
      isPublished: f.isPublished,
      fields: f.fields,
      thankYouText: f.thankYouText,
    })),
    snippets: snippets.map((s, i) => ({
      _ref: `snippet_${i + 1}`,
      slug: s.slug,
      name: s.name,
      body: s.body,
      description: s.description,
    })),
    triggerLinks: triggerLinks.map((l, i) => ({
      _ref: `tl_${i + 1}`,
      slug: l.slug,
      name: l.name,
      destinationUrl: l.destinationUrl,
      description: l.description,
      isActive: l.isActive,
    })),
    automations: automations.map((a, i) => ({
      _ref: `auto_${i + 1}`,
      name: a.name,
      trigger: a.trigger,
      triggerConfig: a.triggerConfig,
      action: a.action,
      actionConfig: a.actionConfig,
      enabled: a.enabled,
    })),
    sites: sites.map((s, i) => ({
      _ref: `site_${i + 1}`,
      slug: s.slug,
      name: s.name,
      description: s.description,
      isPublished: s.isPublished,
      pages: s.pages.map((p, j) => ({
        _ref: `page_${i + 1}_${j + 1}`,
        slug: p.slug,
        title: p.title,
        seoTitle: p.seoTitle,
        seoDescription: p.seoDescription,
        isPublished: p.isPublished,
        blocksJson: tagFormRefs(p.blocksJson, formIdToRef),
      })),
    })),
    bookingSettings: booking
      ? {
          enabled: booking.enabled,
          pageTitle: booking.pageTitle,
          pageDescription: booking.pageDescription,
          slotMinutes: booking.slotMinutes,
          bufferMinutes: booking.bufferMinutes,
          maxDaysAhead: booking.maxDaysAhead,
          minHoursNotice: booking.minHoursNotice,
          timezone: booking.timezone,
          weekly: booking.weekly,
        }
      : null,
  };

  const serialized = JSON.stringify(content);
  const itemCount =
    content.pipelines.length +
    content.customFields.length +
    content.forms.length +
    content.snippets.length +
    content.triggerLinks.length +
    content.automations.length +
    content.sites.reduce((n, s) => n + 1 + s.pages.length, 0) +
    (content.bookingSettings ? 1 : 0);

  return { content, itemCount, sizeBytes: Buffer.byteLength(serialized, 'utf8') };
}

// -----------------------------------------------------------------------
// Import
// -----------------------------------------------------------------------

type ImportCounts = {
  pipelines: number;
  customFields: number;
  forms: number;
  snippets: number;
  triggerLinks: number;
  automations: number;
  sites: number;
  sitePages: number;
  bookingSettings: number;
  skipped: number;
};

async function uniqueSlugWithinOrg<T>(
  check: (slug: string) => Promise<T | null>,
  baseSlug: string,
  separator = '-',
): Promise<string> {
  let slug = baseSlug;
  for (let i = 0; i < 50; i++) {
    const existing = await check(slug);
    if (!existing) return slug;
    slug = `${baseSlug}${separator}${i + 2}`;
  }
  return `${baseSlug}${separator}${Date.now()}`;
}

async function uniqueGlobalSlug<T>(
  check: (slug: string) => Promise<T | null>,
  baseSlug: string,
): Promise<string> {
  return uniqueSlugWithinOrg(check, baseSlug, '-');
}

export async function importSnapshotIntoOrganization(
  organizationId: string,
  content: SnapshotContent,
): Promise<ImportCounts> {
  if (content.version !== SNAPSHOT_VERSION) {
    throw new Error(`UNSUPPORTED_SNAPSHOT_VERSION:${content.version}`);
  }

  const counts: ImportCounts = {
    pipelines: 0,
    customFields: 0,
    forms: 0,
    snippets: 0,
    triggerLinks: 0,
    automations: 0,
    sites: 0,
    sitePages: 0,
    bookingSettings: 0,
    skipped: 0,
  };

  // We open a single tx for the whole import so a crash halfway through
  // doesn't leave the org half-configured. Also sidesteps the race where
  // two imports collide on a slug.
  await prisma.$transaction(
    async (tx: Prisma.TransactionClient) => {
      // -- Custom fields (idempotent per slug within org)
      for (const cf of content.customFields) {
        const existing = await tx.customField.findFirst({
          where: { organizationId, slug: cf.slug },
          select: { id: true },
        });
        if (existing) {
          counts.skipped++;
          continue;
        }
        await tx.customField.create({
          data: {
            organizationId,
            slug: cf.slug,
            label: cf.label,
            type: cf.type,
            options: (cf.options ?? null) as Prisma.InputJsonValue,
            requiredField: cf.requiredField,
            position: cf.position,
          },
        });
        counts.customFields++;
      }

      // -- Pipelines + stages (always create fresh; name conflicts tolerated)
      for (const p of content.pipelines) {
        const pipeline = await tx.pipeline.create({
          data: { organizationId, name: p.name },
        });
        for (const s of p.stages) {
          await tx.pipelineStage.create({
            data: {
              pipelineId: pipeline.id,
              name: s.name,
              position: s.position,
              color: s.color,
              isWon: s.isWon,
              isLost: s.isLost,
            },
          });
        }
        counts.pipelines++;
      }

      // -- Forms. Slug is globally unique, so we may need to disambiguate.
      // We keep a _ref -> newId map so site blocks can rewire.
      const formRefToNewId = new Map<string, string>();
      for (const f of content.forms) {
        const slug = await uniqueGlobalSlug(
          (s) => tx.form.findUnique({ where: { slug: s }, select: { id: true } }),
          f.slug,
        );
        const created = await tx.form.create({
          data: {
            organizationId,
            slug,
            name: f.name,
            isPublished: f.isPublished,
            fields: (f.fields ?? []) as Prisma.InputJsonValue,
            thankYouText: f.thankYouText,
          },
        });
        formRefToNewId.set(f._ref, created.id);
        counts.forms++;
      }

      // -- Snippets (slug unique per org)
      for (const sn of content.snippets) {
        const existing = await tx.snippet.findFirst({
          where: { organizationId, slug: sn.slug },
          select: { id: true },
        });
        if (existing) {
          counts.skipped++;
          continue;
        }
        await tx.snippet.create({
          data: {
            organizationId,
            slug: sn.slug,
            name: sn.name,
            body: sn.body,
            description: sn.description,
          },
        });
        counts.snippets++;
      }

      // -- Trigger links. Slug is globally unique.
      for (const tl of content.triggerLinks) {
        const slug = await uniqueGlobalSlug(
          (s) =>
            tx.triggerLink.findUnique({
              where: { slug: s },
              select: { id: true },
            }),
          tl.slug,
        );
        await tx.triggerLink.create({
          data: {
            organizationId,
            slug,
            name: tl.name,
            destinationUrl: tl.destinationUrl,
            description: tl.description,
            isActive: tl.isActive,
          },
        });
        counts.triggerLinks++;
      }

      // -- Automations. Config JSON is kept opaque; references to deals/
      // stages wouldn't carry across installs anyway (and the engine
      // tolerates missing refs by just not firing).
      for (const a of content.automations) {
        await tx.automation.create({
          data: {
            organizationId,
            name: a.name,
            trigger: a.trigger,
            triggerConfig: (a.triggerConfig ?? {}) as Prisma.InputJsonValue,
            action: a.action,
            actionConfig: (a.actionConfig ?? {}) as Prisma.InputJsonValue,
            enabled: a.enabled,
          },
        });
        counts.automations++;
      }

      // -- Sites + pages. Rewire form refs in blocksJson.
      for (const s of content.sites) {
        const siteSlug = await uniqueGlobalSlug(
          (slug) => tx.site.findUnique({ where: { slug }, select: { id: true } }),
          s.slug,
        );
        const site = await tx.site.create({
          data: {
            organizationId,
            slug: siteSlug,
            name: s.name,
            description: s.description,
            isPublished: s.isPublished,
          },
        });
        for (const page of s.pages) {
          const blocks = Array.isArray(page.blocksJson)
            ? (page.blocksJson as Array<Record<string, unknown>>).map((b) => {
                if (
                  b &&
                  typeof b === 'object' &&
                  b.kind === 'form' &&
                  typeof b.__formRef === 'string'
                ) {
                  const newId = formRefToNewId.get(b.__formRef as string);
                  const { __formRef, ...rest } = b;
                  void __formRef;
                  return { ...rest, formId: newId ?? '' };
                }
                return b;
              })
            : page.blocksJson;
          await tx.sitePage.create({
            data: {
              siteId: site.id,
              slug: page.slug,
              title: page.title,
              seoTitle: page.seoTitle,
              seoDescription: page.seoDescription,
              isPublished: page.isPublished,
              blocksJson: (blocks ?? []) as Prisma.InputJsonValue,
            },
          });
          counts.sitePages++;
        }
        counts.sites++;
      }

      // -- Booking settings (upsert on orgId)
      if (content.bookingSettings) {
        const b = content.bookingSettings;
        await tx.bookingSettings.upsert({
          where: { organizationId },
          create: {
            organizationId,
            enabled: b.enabled,
            pageTitle: b.pageTitle,
            pageDescription: b.pageDescription,
            slotMinutes: b.slotMinutes,
            bufferMinutes: b.bufferMinutes,
            maxDaysAhead: b.maxDaysAhead,
            minHoursNotice: b.minHoursNotice,
            timezone: b.timezone,
            weekly: (b.weekly ?? {}) as Prisma.InputJsonValue,
          },
          update: {
            enabled: b.enabled,
            pageTitle: b.pageTitle,
            pageDescription: b.pageDescription,
            slotMinutes: b.slotMinutes,
            bufferMinutes: b.bufferMinutes,
            maxDaysAhead: b.maxDaysAhead,
            minHoursNotice: b.minHoursNotice,
            timezone: b.timezone,
            weekly: (b.weekly ?? {}) as Prisma.InputJsonValue,
          },
        });
        counts.bookingSettings = 1;
      }
    },
    { maxWait: 20_000, timeout: 60_000 },
  );

  return counts;
}

export type { PrismaClient };
