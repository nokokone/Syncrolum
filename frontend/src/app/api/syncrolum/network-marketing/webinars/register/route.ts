export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireMlmUserAndOrg, jsonError } from '../../_helpers';

const RegisterSchema = z.object({
  webinarId: z.string().trim().min(1).max(60),
  webinarTitle: z.string().trim().min(1).max(200).optional(),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  phone: z.string().trim().min(6).max(30),
  email: z.string().trim().email().optional(),
  language: z.enum(['FR', 'EN', 'WO', 'BM']).optional(),
});

export interface RegisterWebinarResponse {
  ok: true;
  registration: {
    contactId: string;
    webinarId: string;
    webinarTitle: string | null;
    name: string;
    phone: string;
    language: string | null;
    registeredAt: string;
  };
  message: string;
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireMlmUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const data = parsed.data;

    const customFields: Prisma.InputJsonValue = {
      registeredWebinarId: data.webinarId,
      ...(data.webinarTitle ? { registeredWebinarTitle: data.webinarTitle } : {}),
      ...(data.language ? { preferredLanguage: data.language } : {}),
      registeredAt: new Date().toISOString(),
      registeredByUserId: auth.userId,
    };

    const contact = await prisma.contact.create({
      data: {
        organizationId: auth.organizationId,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        email: data.email ?? null,
        mlmRole: 'PROSPECT',
        source: 'mlm-webinar-register',
        customFields,
      },
      select: { id: true, createdAt: true },
    });

    const name = `${data.firstName} ${data.lastName}`.trim();
    const response: RegisterWebinarResponse = {
      ok: true,
      registration: {
        contactId: contact.id,
        webinarId: data.webinarId,
        webinarTitle: data.webinarTitle ?? null,
        name,
        phone: data.phone,
        language: data.language ?? null,
        registeredAt: contact.createdAt.toISOString(),
      },
      message: `${name} inscrit·e au webinaire · rappel WhatsApp J-1`,
    };
    return NextResponse.json(response);
  });
}
