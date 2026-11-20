import 'server-only';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import type { NextRequest, NextResponse } from 'next/server';
import { JWT_SECRET_BYTES } from '@/lib/server/auth';

export const LEARNER_COOKIE_NAME = 'syncrolum_learner_session';
export const LEARNER_COOKIE_MAX_AGE = 30 * 24 * 60 * 60; // 30 jours en secondes

export interface LearnerSessionPayload {
  enrollmentId: string;
  contactId: string;
  courseId: string;
  organizationId: string;
}

function isProd(): boolean {
  return process.env.NODE_ENV === 'production';
}

/**
 * Crée un jeton JWT scellé pour la session apprenant (valide 30 jours).
 */
export async function createLearnerToken(payload: LearnerSessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(JWT_SECRET_BYTES);
}

/**
 * Vérifie l'intégrité et l'authenticité d'un jeton de session apprenant.
 */
export async function verifyLearnerToken(token: string): Promise<LearnerSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET_BYTES, {
      algorithms: ['HS256'],
    });

    if (
      typeof payload.enrollmentId !== 'string' ||
      typeof payload.contactId !== 'string' ||
      typeof payload.courseId !== 'string' ||
      typeof payload.organizationId !== 'string'
    ) {
      return null;
    }

    return {
      enrollmentId: payload.enrollmentId,
      contactId: payload.contactId,
      courseId: payload.courseId,
      organizationId: payload.organizationId,
    };
  } catch {
    return null;
  }
}

/**
 * Attache le cookie de session élève à une NextResponse.
 */
export function setLearnerCookieOnResponse(response: NextResponse, token: string): void {
  response.cookies.set(LEARNER_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProd(),
    sameSite: 'lax',
    path: '/',
    maxAge: LEARNER_COOKIE_MAX_AGE,
  });
}

/**
 * Lit la session apprenant depuis un NextRequest.
 */
export async function getLearnerSessionFromRequest(
  req: NextRequest,
): Promise<LearnerSessionPayload | null> {
  const cookie = req.cookies.get(LEARNER_COOKIE_NAME);
  if (!cookie?.value) return null;
  return verifyLearnerToken(cookie.value);
}

/**
 * Lit la session apprenant depuis le store de cookies SSR (Server Components / Actions).
 */
export async function getLearnerSession(): Promise<LearnerSessionPayload | null> {
  try {
    const store = await cookies();
    const cookie = store.get(LEARNER_COOKIE_NAME);
    if (!cookie?.value) return null;
    return verifyLearnerToken(cookie.value);
  } catch {
    return null;
  }
}
