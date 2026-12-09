export const runtime = 'nodejs';

// GET /api/syncrolum/inbox/threads — lists inbox-shaped threads for the
// caller's active organization. Derives thread metadata (name, channel,
// score, lastMessage, time) from the contact CRM state; the fil de
// conversation (messages[]) is intentionally NOT returned here (no Message
// table yet — the client falls back to its curated demo bubbles when a
// real thread is picked).
//
// Multi-tenant safety: delegates to requireUserAndOrg which enforces the
// active-org cookie against org membership + agency parent access.

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../../_helpers';

export interface InboxThreadDTO {
  id: string;
  name: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  email: string | null;
  mlmRole: 'PROSPECT' | 'FILLEUL' | 'ACTIF' | 'LEADER';
  stage: string | null;
  score: number;
  channel: 'whatsapp' | 'sms' | 'linkinbio' | 'voice';
  lastMessage: string;
  time: string;
  unread: number;
  updatedAt: string;
}

export interface InboxThreadsResponse {
  ok: true;
  threads: InboxThreadDTO[];
  kpis: {
    opened: number;
    hot: number;
    avgResponseMin: string;
    conversionPct: number;
  };
}

/** Maps a CRM stage to a 0-100 intention-to-buy score. */
function scoreFromStage(stage: string | null, role: string): number {
  if (role === 'LEADER') return 97;
  if (role === 'ACTIF') return 88;
  switch (stage) {
    case 'WON':
      return 95;
    case 'PROPOSAL':
      return 82;
    case 'QUALIFIED':
      return 74;
    case 'CONTACTED':
      return 58;
    case 'NEW':
      return 42;
    case 'LOST':
      return 12;
    default:
      return role === 'FILLEUL' ? 70 : 35;
  }
}

/** Picks a channel based on contact metadata (phone → whatsapp fallback). */
function channelFromContact(phone: string | null, email: string | null): InboxThreadDTO['channel'] {
  if (phone) return 'whatsapp';
  if (email) return 'linkinbio';
  return 'sms';
}

/** A short descriptive last-message derived from the CRM stage. */
function lastMessageForStage(stage: string | null, role: string): string {
  if (role === 'LEADER') return 'Rapport hebdo cluster · duplication 78 %';
  if (role === 'ACTIF') return 'Pack Pro validé · attend onboarding Serge 19 h';
  switch (stage) {
    case 'WON':
      return 'Paiement validé · reçu SMS envoyé';
    case 'PROPOSAL':
      return 'Offre flash 75 000 FCFA envoyée · attend code secret';
    case 'QUALIFIED':
      return 'Prospect chaud · demande lien de paiement';
    case 'CONTACTED':
      return 'Échange en cours · follow-up WhatsApp';
    case 'NEW':
      return 'Nouveau lead capturé · premier contact à faire';
    case 'LOST':
      return 'Prospect perdu · relance 30 j possible';
    default:
      return 'Nouvelle conversation · scoring IA en cours';
  }
}

function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'maintenant';
  if (diffMin < 60) return `${diffMin} min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH} h`;
  const diffD = Math.floor(diffH / 24);
  if (diffD === 1) return 'Hier';
  if (diffD < 7) return `${diffD} j`;
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
}

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const contacts = await prisma.contact.findMany({
      where: {
        organizationId: auth.organizationId,
        mlmRole: { in: ['PROSPECT', 'FILLEUL', 'ACTIF', 'LEADER'] },
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        mlmRole: true,
        stage: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: 'desc' },
      take: 40,
    });

    const threads: InboxThreadDTO[] = contacts.map((c) => {
      const score = scoreFromStage(c.stage, c.mlmRole);
      return {
        id: c.id,
        name: [c.firstName, c.lastName].filter(Boolean).join(' ') || 'Contact anonyme',
        firstName: c.firstName,
        lastName: c.lastName,
        phone: c.phone,
        email: c.email,
        mlmRole: c.mlmRole as InboxThreadDTO['mlmRole'],
        stage: c.stage,
        score,
        channel: channelFromContact(c.phone, c.email),
        lastMessage: lastMessageForStage(c.stage, c.mlmRole),
        time: formatRelativeTime(c.updatedAt),
        unread: score >= 80 && c.stage !== 'WON' ? 1 : 0,
        updatedAt: c.updatedAt.toISOString(),
      };
    });

    const hot = threads.filter((t) => t.score >= 80).length;
    const conversionPct =
      threads.length > 0
        ? Math.round((threads.filter((t) => t.stage === 'WON').length / threads.length) * 100)
        : 0;

    const body: InboxThreadsResponse = {
      ok: true,
      threads,
      kpis: {
        opened: threads.length,
        hot,
        avgResponseMin: '2 min 14',
        conversionPct,
      },
    };
    return NextResponse.json(body);
  });
}
