import { NextResponse, type NextRequest } from 'next/server';
import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

/**
 * Composite middleware for Syncrolum.
 *
 * 1. next-intl middleware handles locale detection and URL rewriting
 *    (e.g. "/" → "/fr", "/login" → "/fr/login", "/en/pricing" stays as-is).
 * 2. Silent-refresh gate for protected app paths. When the (15-min)
 *    access cookie is missing but the (7-day) refresh cookie is still
 *    valid, we transparently redirect through
 *    /api/auth/refresh-and-return which mints fresh cookies then 302s
 *    back to the original URL. Users with no refresh cookie are
 *    redirected to /{locale}/login with ?next= preserved.
 *
 * Protected paths are configured via AUTH_PROTECTED_PREFIXES
 * (comma-separated, locale-less — e.g. "/app"). This middleware
 * applies them to every locale.
 */

const COOKIE_PREFIX = process.env.COOKIE_PREFIX || 'syncrolum';
const ACCESS_COOKIE = `${COOKIE_PREFIX}-token`;
const REFRESH_COOKIE = `${COOKIE_PREFIX}-refresh`;

// Default-protected app prefixes. Overridable via env for flexibility.
const AUTHED_PREFIXES = (process.env.AUTH_PROTECTED_PREFIXES || '/app,/agency')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const intlMiddleware = createMiddleware(routing);

function stripLocale(pathname: string): { locale: string; rest: string } {
  const match = pathname.match(/^\/(fr|en)(\/.*)?$/);
  if (!match) return { locale: routing.defaultLocale, rest: pathname };
  return { locale: match[1]!, rest: match[2] || '/' };
}

function isAuthedPath(rest: string): boolean {
  return AUTHED_PREFIXES.some((p) => rest === p || rest.startsWith(`${p}/`));
}

export default function middleware(req: NextRequest): NextResponse {
  const { pathname, search } = req.nextUrl;

  // Skip API, static, Next internals, public embeds, and public AI Studio sites.
  if (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/ai/') ||
    pathname.startsWith('/p/') ||
    pathname.startsWith('/pay/') ||
    pathname.startsWith('/embed/') ||
    pathname.startsWith('/_next/') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  const { locale, rest } = stripLocale(pathname);

  // Auth gate for protected paths.
  if (isAuthedPath(rest)) {
    const target = pathname + search;
    const hasAccessToken = Boolean(
      req.cookies.get(ACCESS_COOKIE)?.value ||
      req.cookies.get('syncrolum-token')?.value ||
      req.cookies.get('app-token')?.value,
    );
    const hasRefreshToken = Boolean(
      req.cookies.get(REFRESH_COOKIE)?.value ||
      req.cookies.get('syncrolum-refresh')?.value ||
      req.cookies.get('app-refresh')?.value,
    );

    if (!hasAccessToken) {
      if (!hasRefreshToken) {
        const url = req.nextUrl.clone();
        url.pathname = `/${locale}/login`;
        url.search = `?next=${encodeURIComponent(target)}`;
        return NextResponse.redirect(url, 303);
      }
      const url = req.nextUrl.clone();
      url.pathname = '/api/auth/refresh-and-return';
      url.search = `?next=${encodeURIComponent(target)}`;
      return NextResponse.redirect(url, 303);
    }
  }

  // Delegate to next-intl for locale handling.
  return intlMiddleware(req);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/|.*\\..*).*)'],
};
