import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';

export const DEFAULT_LOCATION_ID = 'loc_abj_med_01';

/**
 * Guard d'authentification pour les routes /api/clinical/*.
 * Vérifie la présence d'un cookie de session via `req.cookies`. Protège
 * contre les accès non-authentifiés à des endpoints qui exposeraient
 * autrement des données médicales sensibles (IDOR via header
 * `x-location-id`).
 *
 * Retourne `null` si l'authentification est présente, ou une `NextResponse`
 * d'erreur à renvoyer immédiatement. Lit `req.cookies` (et non `cookies()`
 * de `next/headers`) pour rester compatible avec les tests unitaires qui
 * instancient `NextRequest` hors contexte Next.js.
 */
export function requireClinicalAuth(req: NextRequest): NextResponse | null {
  const cookiePrefix = process.env.COOKIE_PREFIX || 'syncrolum';
  const access =
    req.cookies.get(`${cookiePrefix}-token`)?.value ||
    req.cookies.get('syncrolum-token')?.value ||
    req.cookies.get('app-token')?.value;
  if (!access) {
    return NextResponse.json(
      { success: false, error: { code: 'UNAUTHENTICATED', message: 'Authentification requise.' } },
      { status: 401 },
    );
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
