import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { verifyCsrf, verifyToken } from '@/lib/server/auth';

export const DEFAULT_LOCATION_ID = 'loc_abj_med_01';

/**
 * Guard d'authentification pour les routes /api/clinical/*.
 *
 * Valide un cookie de session via :
 *   1. (fix E-03a, voir .planning/AUDIT_SECURITE.md) CSRF double-submit
 *      sur toute requête non-safe (POST/PATCH/PUT/DELETE). verifyCsrf
 *      renvoie `null` sans effet sur GET/HEAD/OPTIONS, donc appel
 *      systématique.
 *   2. présence d'un cookie `<prefix>-token`
 *   3. signature JWT valide (verifyToken)
 *   4. relecture utilisateur en base + concordance tokenVersion
 * Protège les endpoints médicaux contre l'IDOR, le spoofing par cookie
 * arbitraire (constat C-01) et les attaques CSRF (constat E-03).
 *
 * Retourne `null` si l'authentification est valide, ou une `NextResponse`
 * d'erreur à renvoyer immédiatement. Lit `req.cookies` (et non `cookies()`
 * de `next/headers`) pour rester compatible avec les tests unitaires qui
 * instancient `NextRequest` hors contexte Next.js.
 *
 * Async : les callers doivent `await`.
 */
export async function requireClinicalAuth(req: NextRequest): Promise<NextResponse | null> {
  const csrf = verifyCsrf(req);
  if (csrf) return csrf;

  const cookiePrefix = process.env.COOKIE_PREFIX || 'syncrolum';
  const access =
    req.cookies.get(`${cookiePrefix}-token`)?.value ||
    req.cookies.get('syncrolum-token')?.value ||
    req.cookies.get('app-token')?.value;
  const unauthenticated = () =>
    NextResponse.json(
      { success: false, error: { code: 'UNAUTHENTICATED', message: 'Authentification requise.' } },
      { status: 401 },
    );
  if (!access) return unauthenticated();

  const payload = await verifyToken(access);
  if (!payload) return unauthenticated();

  // Re-vérification DB : bloque les JWT valides mais révoqués (compte
  // supprimé, tokenVersion incrémenté sur logout global).
  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, tokenVersion: true },
    });
    if (!user) return unauthenticated();
    const payloadVersion = payload.tokenVersion ?? 0;
    if (user.tokenVersion !== payloadVersion) return unauthenticated();
  } catch {
    // Prisma indisponible (test unitaire sans DB) : on refuse par défaut.
    return unauthenticated();
  }
  return null;
}

export async function resolveLocation(req: NextRequest) {
  const headerLoc =
    req.headers.get('x-location-id')?.trim() ||
    req.nextUrl.searchParams.get('locationId')?.trim() ||
    DEFAULT_LOCATION_ID;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  if ((prisma as any).locationAccount?.findUnique) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const location = await (prisma as any).locationAccount.findUnique({
        where: { externalLocationId: headerLoc },
      });
      if (location) {
        return location;
      }
    } catch {
      // Fallback si la table n'est pas encore présente en base
    }
  }

  // Fallback garanti pour la Clinique Médicale Abidjan Nord
  if (headerLoc === DEFAULT_LOCATION_ID || headerLoc === 'loc_abj_med_01') {
    return {
      id: 'loc_abj_med_01',
      externalLocationId: 'loc_abj_med_01',
      name: 'Clinique Médicale Abidjan Nord',
      sectorLabel: 'SANTÉ • PRO',
      defaultLocale: 'FR',
      redisPrefix: 'clinique_abj:',
      minSafetyReserveXof: BigInt(500000),
      minTriggerAmountXof: BigInt(200000),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  return null;
}

export function serializeBigInt<T>(data: T): T {
  return JSON.parse(
    JSON.stringify(data, (_key, value) => (typeof value === 'bigint' ? Number(value) : value)),
  );
}

export function jsonSuccess<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data: serializeBigInt(data) }, { status });
}

export function jsonError(code: string, message: string, status = 400) {
  return NextResponse.json({ success: false, error: { code, message } }, { status });
}

export async function parseBody<T extends z.ZodTypeAny>(
  req: NextRequest,
  schema: T,
): Promise<{ data?: z.infer<T>; errorResponse?: NextResponse }> {
  try {
    const raw = await req.json();
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      return {
        errorResponse: jsonError(
          'VALIDATION_ERROR',
          parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
          400,
        ),
      };
    }
    return { data: parsed.data };
  } catch {
    return {
      errorResponse: jsonError('INVALID_JSON', 'Corps de requête JSON invalide.', 400),
    };
  }
}
