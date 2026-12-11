// GET   /api/syncrolum/memberships/portal — get portal config & KPI
// PATCH /api/syncrolum/memberships/portal — update portal settings
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import type { Prisma } from '@prisma/client';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const UpdatePortalSchema = z.object({
  portalSlug: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  customDomain: z.string().trim().nullable().optional(),
  portalName: z.string().trim().min(1).max(20).optional(),
  description: z.string().trim().max(50).nullable().optional(),
  primaryColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  secondaryColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  logoUrl: z.string().nullable().optional(),
  faviconUrl: z.string().nullable().optional(),
  appPermissionsJson: z.record(z.string(), z.boolean()).optional(),
  defaultLanguage: z.string().min(2).max(10).optional(),
  chatWidgetEnabled: z.boolean().optional(),
  emailSettingsJson: z.record(z.string(), z.boolean()).optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    let config = await prisma.clientPortalConfig.findUnique({
      where: { organizationId: auth.organizationId },
    });

    if (!config) {
      // Auto-provision initial default configuration with syncrolum branding
      const org = await prisma.organization.findUnique({
        where: { id: auth.organizationId },
        select: { slug: true, name: true },
      });
      const slugBase = (org?.slug || `org-${auth.organizationId.slice(0, 8)}`).toLowerCase();
      config = await prisma.clientPortalConfig.create({
        data: {
          organizationId: auth.organizationId,
          portalSlug: slugBase,
          portalName: org?.name ? org.name.slice(0, 20) : 'Académie Membres',
          description: 'Espace de formation et communauté exclusive',
          primaryColor: '#0d9488', // Syncrolum teal
          secondaryColor: '#0f766e',
          defaultLanguage: 'fr',
          chatWidgetEnabled: true,
        },
      });
    }

    const [
      totalMembers,
      activeMembers,
      coursesCount,
      communitiesCount,
      certificatesCount,
      recentMembers,
    ] = await Promise.all([
      prisma.portalMember.count({ where: { organizationId: auth.organizationId } }),
      prisma.portalMember.count({
        where: { organizationId: auth.organizationId, status: 'ACTIVE' },
      }),
      prisma.courseProduct.count({ where: { organizationId: auth.organizationId } }),
      prisma.communityGroup.count({ where: { organizationId: auth.organizationId } }),
      prisma.issuedCredential.count({ where: { organizationId: auth.organizationId } }),
      prisma.portalMember.findMany({
        where: { organizationId: auth.organizationId },
        orderBy: { createdAt: 'desc' },
        take: 8,
      }),
    ]);

    return NextResponse.json({
      config,
      stats: {
        totalMembers,
        activeMembers,
        coursesCount,
        communitiesCount,
        certificatesCount,
      },
      recentMembers,
    });
  });
}

export async function PATCH(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = UpdatePortalSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.message, 400);
    }

    const currentConfig = await prisma.clientPortalConfig.findUnique({
      where: { organizationId: auth.organizationId },
    });

    if (!currentConfig) {
      const org = await prisma.organization.findUnique({
        where: { id: auth.organizationId },
        select: { slug: true, name: true },
      });
      const slugBase = (
        parsed.data.portalSlug ||
        org?.slug ||
        `org-${auth.organizationId.slice(0, 8)}`
      ).toLowerCase();
      const created = await prisma.clientPortalConfig.create({
        data: {
          organizationId: auth.organizationId,
          portalSlug: slugBase,
          portalName:
            parsed.data.portalName || (org?.name ? org.name.slice(0, 20) : 'Académie Membres'),
          description: parsed.data.description ?? null,
          primaryColor: parsed.data.primaryColor || '#0d9488',
          secondaryColor: parsed.data.secondaryColor || '#0f766e',
          logoUrl: parsed.data.logoUrl ?? null,
          faviconUrl: parsed.data.faviconUrl ?? null,
          customDomain: parsed.data.customDomain ?? null,
          appPermissionsJson:
            (parsed.data.appPermissionsJson as Prisma.InputJsonValue) ?? undefined,
          defaultLanguage: parsed.data.defaultLanguage || 'fr',
          chatWidgetEnabled: parsed.data.chatWidgetEnabled ?? true,
          emailSettingsJson: (parsed.data.emailSettingsJson as Prisma.InputJsonValue) ?? undefined,
        },
      });
      return NextResponse.json({ config: created });
    }

    const updated = await prisma.clientPortalConfig.update({
      where: { organizationId: auth.organizationId },
      data: {
        ...(parsed.data.portalSlug ? { portalSlug: parsed.data.portalSlug } : {}),
        ...(parsed.data.customDomain !== undefined
          ? { customDomain: parsed.data.customDomain }
          : {}),
        ...(parsed.data.portalName ? { portalName: parsed.data.portalName } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        ...(parsed.data.primaryColor ? { primaryColor: parsed.data.primaryColor } : {}),
        ...(parsed.data.secondaryColor ? { secondaryColor: parsed.data.secondaryColor } : {}),
        ...(parsed.data.logoUrl !== undefined ? { logoUrl: parsed.data.logoUrl } : {}),
        ...(parsed.data.faviconUrl !== undefined ? { faviconUrl: parsed.data.faviconUrl } : {}),
        ...(parsed.data.appPermissionsJson
          ? { appPermissionsJson: parsed.data.appPermissionsJson as Prisma.InputJsonValue }
          : {}),
        ...(parsed.data.defaultLanguage ? { defaultLanguage: parsed.data.defaultLanguage } : {}),
        ...(parsed.data.chatWidgetEnabled !== undefined
          ? { chatWidgetEnabled: parsed.data.chatWidgetEnabled }
          : {}),
        ...(parsed.data.emailSettingsJson
          ? { emailSettingsJson: parsed.data.emailSettingsJson as Prisma.InputJsonValue }
          : {}),
      },
    });

    return NextResponse.json({ config: updated });
  });
}
