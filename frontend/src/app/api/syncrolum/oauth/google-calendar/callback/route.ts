export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import {
  exchangeGoogleCalendarCode,
  encryptCalendarToken,
} from '@/lib/syncrolum/calendar/google-calendar';
import { createLogger } from '@/lib/server/logger';
const log = createLogger();

export async function GET(req: NextRequest): Promise<Response> {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const error = searchParams.get('error');

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://syncrolum.com';

  if (error || !code || !state) {
    return NextResponse.redirect(
      `${baseUrl}/app/calendar?tab=connections&error=${encodeURIComponent(error || 'oauth_aborted')}`,
    );
  }

  try {
    const decodedState = JSON.parse(Buffer.from(state, 'base64url').toString('utf8'));
    const orgId = String(decodedState.orgId || '');
    const userId = String(decodedState.userId || '');

    if (!orgId || !userId) {
      return NextResponse.redirect(`${baseUrl}/app/calendar?tab=connections&error=invalid_state`);
    }

    const redirectUri = `${baseUrl}/api/syncrolum/oauth/google-calendar/callback`;
    const tokens = await exchangeGoogleCalendarCode(code, redirectUri);

    const encryptedToken = tokens.refreshToken
      ? encryptCalendarToken(tokens.refreshToken)
      : undefined;

    const expiresAt = new Date(Date.now() + tokens.expiresIn * 1000);

    // Enregistrer ou mettre à jour la connexion Calendar
    await prisma.calendarConnection.upsert({
      where: {
        organizationId_userId_provider: {
          organizationId: orgId,
          userId,
          provider: 'GOOGLE_CALENDAR',
        },
      },
      update: {
        accountEmail: tokens.email ?? null,
        accessToken: tokens.accessToken,
        ...(encryptedToken ? { encryptedToken } : {}),
        expiresAt,
        isActive: true,
        lastSyncedAt: new Date(),
      },
      create: {
        organization: { connect: { id: orgId } },
        user: { connect: { id: userId } },
        provider: 'GOOGLE_CALENDAR',
        accountEmail: tokens.email ?? null,
        accessToken: tokens.accessToken,
        encryptedToken: encryptedToken ?? null,
        expiresAt,
        isActive: true,
        lastSyncedAt: new Date(),
      },
    });

    return NextResponse.redirect(`${baseUrl}/app/calendar?tab=connections&status=google_connected`);
  } catch (err) {
    log.error('[Google Calendar OAuth Callback] Erreur:', { err: err });
    return NextResponse.redirect(
      `${baseUrl}/app/calendar?tab=connections&error=oauth_exchange_failed`,
    );
  }
}
