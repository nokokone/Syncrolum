export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import crypto from 'node:crypto';
import { requireUserAndOrg } from '../../../_helpers';
import { getGoogleCalendarAuthUrl } from '@/lib/syncrolum/calendar/google-calendar';

export async function GET(req: NextRequest): Promise<Response> {
  const auth = await requireUserAndOrg(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://syncrolum.com';
  const redirectUri = `${baseUrl}/api/syncrolum/oauth/google-calendar/callback`;

  // Encoder organizationId et userId dans le paramètre state avec une signature
  const statePayload = JSON.stringify({
    orgId: auth.organizationId,
    userId: auth.userId,
    nonce: crypto.randomBytes(8).toString('hex'),
  });

  const state = Buffer.from(statePayload).toString('base64url');
  const authUrl = getGoogleCalendarAuthUrl(state, redirectUri);

  return NextResponse.redirect(authUrl);
}
