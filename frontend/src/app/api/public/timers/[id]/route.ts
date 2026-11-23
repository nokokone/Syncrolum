export const runtime = 'nodejs';
import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const timer = await prisma.marketingCountdownTimer.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      type: true,
      endAt: true,
      durationMin: true,
      timezone: true,
      expiredAction: true,
      expiredValue: true,
      styleJson: true,
    },
  });

  if (!timer) {
    return NextResponse.json({ error: 'TIMER_NOT_FOUND' }, { status: 404 });
  }

  const now = new Date();
  let remainingSeconds = 0;
  let isExpired = false;

  if (timer.type === 'FIXED') {
    if (timer.endAt) {
      remainingSeconds = Math.max(0, Math.floor((timer.endAt.getTime() - now.getTime()) / 1000));
      isExpired = remainingSeconds <= 0;
    }
  } else if (timer.type === 'DYNAMIC' || timer.type === 'RECURRING') {
    // Si dynamique avec durationMin
    const totalSec = (timer.durationMin ?? 60) * 60;
    remainingSeconds = totalSec;
    isExpired = false;
  }

  return NextResponse.json(
    {
      timer: {
        id: timer.id,
        name: timer.name,
        type: timer.type,
        remainingSeconds,
        isExpired,
        expiredAction: timer.expiredAction,
        expiredValue: timer.expiredValue,
        style: timer.styleJson,
      },
    },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Access-Control-Allow-Origin': '*',
      },
    },
  );
}
