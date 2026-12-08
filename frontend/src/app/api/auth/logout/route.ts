// POST & GET /api/auth/logout — AUTH-05.
//
// Source: RESEARCH.md Pattern 13.
//
// POST is CSRF-gated per D-02 (T-1-03 mitigation: prevents
// attacker-forced logout via CSRF).
// GET provides a safe fallback for direct browser navigation or standard links,
// clearing authentication cookies and redirecting to the login page.
export const runtime = 'nodejs';

import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { clearAuthCookies, clearCsrfCookie, verifyCsrf } from '@/lib/server/auth';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';

export async function POST(req: NextRequest): Promise<NextResponse> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const csrfFail = verifyCsrf(req);
    if (csrfFail) {
      csrfFail.headers.set('x-request-id', ctx.requestId);
      return csrfFail;
    }

    await clearAuthCookies();
    await clearCsrfCookie();

    return NextResponse.json(
      { ok: true },
      { status: 200, headers: { 'x-request-id': ctx.requestId } },
    );
  });
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    await clearAuthCookies();
    await clearCsrfCookie();

    // If client specifically requests JSON (e.g. API client)
    const accept = req.headers.get('accept') || '';
    if (accept.includes('application/json') && !accept.includes('text/html')) {
      return NextResponse.json(
        { ok: true },
        { status: 200, headers: { 'x-request-id': ctx.requestId } },
      );
    }

    const locale = req.cookies.get('NEXT_LOCALE')?.value || 'fr';
    const nextParam = req.nextUrl.searchParams.get('next');
    const redirectPath = nextParam
      ? `/${locale}/login?next=${encodeURIComponent(nextParam)}`
      : `/${locale}/login`;
    const redirectUrl = new URL(redirectPath, req.url);

    const response = NextResponse.redirect(redirectUrl, 303);
    response.headers.set('x-request-id', ctx.requestId);
    return response;
  });
}
