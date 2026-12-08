// GET, POST /api/syncrolum/memberships/credentials/templates
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';
import { CERTIFICATES_TEMPLATES_CATALOG } from '@/lib/syncrolum/memberships/templates-catalog';

const CreateTemplateSchema = z.object({
  seedDefaults: z.boolean().optional(),
  type: z.enum(['CERTIFICATE', 'BADGE']).default('CERTIFICATE'),
  title: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().optional(),
  courseId: z.string().trim().nullable().optional(),
  canvasJson: z.any().optional(),
  bgImageUrl: z.string().trim().nullable().optional(),
  badgeIconUrl: z.string().trim().nullable().optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type');

    const templates = await prisma.credentialTemplate.findMany({
      where: {
        organizationId: auth.organizationId,
        ...(type ? { type } : {}),
      },
      include: {
        course: { select: { id: true, title: true, slug: true } },
        _count: { select: { issued: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ templates });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = CreateTemplateSchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.message, 400);

    if (parsed.data.seedDefaults) {
      for (const tpl of CERTIFICATES_TEMPLATES_CATALOG) {
        const exists = await prisma.credentialTemplate.findFirst({
          where: { organizationId: auth.organizationId, title: tpl.title },
        });
        if (!exists) {
          await prisma.credentialTemplate.create({
            data: {
              organizationId: auth.organizationId,
              title: tpl.title,
              type: tpl.type,
              description: tpl.description,
              canvasJson: tpl.canvasJson,
            },
          });
        }
      }
      const all = await prisma.credentialTemplate.findMany({
        where: { organizationId: auth.organizationId },
        include: {
          course: { select: { id: true, title: true } },
          _count: { select: { issued: true } },
        },
        orderBy: { createdAt: 'desc' },
      });
      return NextResponse.json({ success: true, templates: all });
    }

    if (!parsed.data.title) {
      return jsonError('Titre du modèle obligatoire.', 400);
    }

    const defaultCanvas = parsed.data.canvasJson || {
      width: 1000,
      height: 700,
      backgroundColor: '#ffffff',
      elements: [
        {
          id: 'el-title',
          type: 'text',
          text: 'CERTIFICAT DE RÉUSSITE',
          x: 200,
          y: 120,
          fontSize: 32,
          fontWeight: 'bold',
          color: '#0d9488',
        },
        {
          id: 'el-sub',
          type: 'text',
          text: 'Décerné avec les honneurs à',
          x: 340,
          y: 220,
          fontSize: 16,
          color: '#64748b',
        },
        {
          id: 'el-recipient',
          type: 'text',
          text: '{{contact.name}}',
          x: 280,
          y: 280,
          fontSize: 36,
          fontWeight: 'bold',
          color: '#0f172a',
        },
        {
          id: 'el-desc',
          type: 'text',
          text: 'Pour avoir complété avec succès le programme',
          x: 240,
          y: 380,
          fontSize: 16,
          color: '#64748b',
        },
        {
          id: 'el-course',
          type: 'text',
          text: '{{membership.productTitle}}',
          x: 260,
          y: 430,
          fontSize: 24,
          fontWeight: 'bold',
          color: '#0d9488',
        },
        {
          id: 'el-sign',
          type: 'text',
          text: '{{membership.instructorName}}',
          x: 200,
          y: 550,
          fontSize: 18,
          color: '#334155',
        },
        {
          id: 'el-date',
          type: 'text',
          text: 'Délivré le {{date.issued}}',
          x: 650,
          y: 550,
          fontSize: 14,
          color: '#94a3b8',
        },
      ],
    };

    const template = await prisma.credentialTemplate.create({
      data: {
        organizationId: auth.organizationId,
        type: parsed.data.type,
        title: parsed.data.title,
        description: parsed.data.description || null,
        courseId: parsed.data.courseId || null,
        canvasJson: defaultCanvas,
        bgImageUrl: parsed.data.bgImageUrl || null,
        badgeIconUrl: parsed.data.badgeIconUrl || null,
      },
      include: {
        course: { select: { id: true, title: true } },
      },
    });

    return NextResponse.json({ success: true, template });
  });
}
