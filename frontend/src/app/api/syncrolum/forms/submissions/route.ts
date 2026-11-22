// GET /api/syncrolum/forms/submissions — List all submissions across forms
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../../_helpers';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const formId = url.searchParams.get('formId');

    const where: any = {
      form: {
        organizationId: auth.organizationId,
      },
    };

    if (formId) {
      where.formId = formId;
    }

    const submissions = await prisma.formSubmission.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        form: {
          select: { id: true, name: true, slug: true },
        },
        contact: {
          select: { id: true, firstName: true, lastName: true, email: true, phone: true },
        },
      },
    });

    return NextResponse.json({ items: submissions });
  });
}
