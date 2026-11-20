export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const CreateTopicSchema = z.object({
  title: z.string().trim().min(1).max(100),
  networks: z.array(z.string()).optional(),
  alertConfig: z
    .object({
      name: z.string().optional(),
      whatToWatch: z.string().optional(),
      sensitivity: z.enum(['MAJOR_SPIKES', 'BALANCED', 'CATCH_EVERYTHING']).default('BALANCED'),
      frequency: z.enum(['DAILY', 'WEEKLY']).default('DAILY'),
      sendTo: z.string().email().optional(),
    })
    .optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const topics = await prisma.socialTopic.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return NextResponse.json({
      topics: topics.map((t) => ({
        id: t.id,
        title: t.title,
        networks: t.networks,
        createdByName: t.createdByName,
        alertConfig: t.alertConfig,
        createdAt: t.createdAt.toISOString(),
      })),
    });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = CreateTopicSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    const count = await prisma.socialTopic.count({
      where: { organizationId: auth.organizationId },
    });

    if (count >= 25) {
      return NextResponse.json(
        {
          error: 'LIMIT_REACHED',
          message: 'Limite maximale de 25 sujets de veille atteinte.',
        },
        { status: 400 },
      );
    }

    const { title, networks, alertConfig } = parsed.data;

    const user = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: { name: true, email: true },
    });

    const createdByName = user?.name || user?.email?.split('@')[0] || 'Leader';
    const sendToEmail = user?.email || 'leader@syncrolum.com';

    const topic = await prisma.socialTopic.create({
      data: {
        organizationId: auth.organizationId,
        title,
        networks: networks || ['facebook', 'instagram', 'linkedin', 'twitter', 'tiktok', 'youtube'],
        createdByName,
        alertConfig: alertConfig || {
          name: `Alerte ${title}`,
          whatToWatch: '2 métriques suivies',
          sensitivity: 'BALANCED',
          frequency: 'DAILY',
          sendTo: sendToEmail,
        },
      },
    });

    return NextResponse.json({ ok: true, topic });
  });
}
