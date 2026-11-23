export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAgencyAccess } from '@/lib/server/agency/auth';
import { prisma } from '@/lib/server/prisma';
import { createSubAccountTask } from '@/lib/server/agency/service';

const CreateTaskSchema = z.object({
  title: z.string().trim().min(1),
  dueDate: z.string().optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;
  const { id } = await params;

  const tasks = await prisma.subAccountTask.findMany({
    where: { agencyId: auth.agencyId, organizationId: id },
    orderBy: { createdAt: 'desc' },
    include: { author: { select: { name: true, email: true } } },
  });

  return NextResponse.json({ tasks });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;
  const { id } = await params;

  try {
    const body = await req.json();
    const parsed = CreateTaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'INVALID_DATA' }, { status: 400 });
    }

    const task = await createSubAccountTask(auth.agencyId, id, auth.userId, {
      title: parsed.data.title,
      dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate) : undefined,
    });

    return NextResponse.json({ success: true, task }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'CREATE_TASK_ERROR' }, { status: 400 });
  }
}
