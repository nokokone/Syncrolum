export const runtime = 'nodejs';

import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { setCsrfCookie, CSRF_COOKIE_NAME } from '@/lib/server/auth';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';

export async function GET(req: NextRequest): Promise<NextResponse> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const cookieStore = await cookies();
    let csrfToken =
      cookieStore.get(CSRF_COOKIE_NAME)?.value ||
      cookieStore.get('syncrolum-csrf')?.value ||
      cookieStore.get('app-csrf')?.value;

    if (!csrfToken) {
      csrfToken = await setCsrfCookie();
    }

    const response = NextResponse.json(
      { ok: true, csrfToken },
      {
        status: 200,
        headers: {
          'x-request-id': ctx.requestId,
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      },
    );

    return response;
  });
}
