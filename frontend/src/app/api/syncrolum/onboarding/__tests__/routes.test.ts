/* eslint-disable @typescript-eslint/no-explicit-any -- pre-existing catch(err: any) in error branches. */
import { mockNextCookies } from '@/test-utils/mock-cookies';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

mockNextCookies();

vi.mock('@/lib/server/middleware', () => ({
  requireAuth: vi.fn(),
}));

vi.mock('@/lib/server/auth', () => ({
  verifySessionSSR: vi.fn(),
  createAccessToken: vi.fn().mockResolvedValue('access-token'),
  createRefreshToken: vi.fn().mockResolvedValue('refresh-token'),
  setAuthCookies: vi.fn().mockResolvedValue(undefined),
  setCsrfCookie: vi.fn().mockResolvedValue('csrf-token'),
  // Fix E-03c : stubber verifyCsrf pour que les tests unitaires n'aient pas
  // à poser cookie + header CSRF à chaque requête (le double-submit est
  // couvert en intégration par les tests de verifyCsrf lui-même).
  verifyCsrf: vi.fn().mockReturnValue(null),
}));

vi.mock('@/lib/server/onboarding/service', () => ({
  processSignup: vi.fn(),
  getOnboardingState: vi.fn(),
  setOnboardingPassword: vi.fn(),
  verifyEmailOtp: vi.fn(),
  resendEmailOtp: vi.fn(),
  updateOnboardingEmail: vi.fn(),
  updateOnboardingStepData: vi.fn(),
  completeOnboarding: vi.fn(),
}));

import { requireAuth } from '@/lib/server/middleware';
import {
  processSignup,
  getOnboardingState,
  setOnboardingPassword,
  verifyEmailOtp,
  resendEmailOtp,
  updateOnboardingEmail,
  updateOnboardingStepData,
  completeOnboarding,
} from '@/lib/server/onboarding/service';

import { POST as signupPOST } from '../signup/route';
import { GET as stateGET } from '../state/route';
import { POST as passwordPOST } from '../password/route';
import { POST as verifyEmailPOST } from '../verify-email/route';
import { POST as resendOtpPOST } from '../resend-otp/route';
import { POST as updateEmailPOST } from '../update-email/route';
import { PATCH as stepPATCH } from '../step/route';
import { POST as completePOST } from '../complete/route';

const mockRequireAuth = vi.mocked(requireAuth);
const mockProcessSignup = vi.mocked(processSignup);
const mockGetState = vi.mocked(getOnboardingState);
const mockSetPassword = vi.mocked(setOnboardingPassword);
const mockVerifyEmail = vi.mocked(verifyEmailOtp);
const mockResendOtp = vi.mocked(resendEmailOtp);
const mockUpdateEmail = vi.mocked(updateOnboardingEmail);
const mockUpdateStep = vi.mocked(updateOnboardingStepData);
const mockComplete = vi.mocked(completeOnboarding);

beforeEach(() => {
  vi.clearAllMocks();
  mockRequireAuth.mockResolvedValue({
    user: {
      sub: 'usr_mock_123',
      email: 'test@syncrolum.com',
    },
  } as any);
});

describe('API Routes : /api/syncrolum/onboarding/*', () => {
  it('POST /signup valide le payload et renvoie 200', async () => {
    mockProcessSignup.mockResolvedValueOnce({
      user: { id: 'usr_1', email: 'test@domain.com', step: 1 },
      redirectUrl: '/fr/onboarding',
    } as any);

    const req = new NextRequest('http://localhost:3003/api/syncrolum/onboarding/signup', {
      method: 'POST',
      body: JSON.stringify({
        companyName: 'Acme Corp',
        fullName: 'John Doe',
        email: 'john@acme.com',
        plan: 'STARTER',
        acceptedTerms: true,
      }),
      headers: { 'Content-Type': 'application/json' },
    });

    const res = await signupPOST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.redirectUrl).toBe('/fr/onboarding');
  });

  it('POST /signup renvoie 409 si un compte existe déjà pour cet email', async () => {
    mockProcessSignup.mockRejectedValueOnce(
      new Error('Un compte avec cet email existe déjà. Veuillez vous connecter.'),
    );

    const req = new NextRequest('http://localhost:3003/api/syncrolum/onboarding/signup', {
      method: 'POST',
      body: JSON.stringify({
        companyName: 'Acme Corp',
        fullName: 'John Doe',
        email: 'john@acme.com',
        plan: 'STARTER',
        acceptedTerms: true,
      }),
      headers: { 'Content-Type': 'application/json' },
    });

    const res = await signupPOST(req);
    expect(res.status).toBe(409);
    const body = await res.json();
    expect(body.success).toBeUndefined();
    expect(body.redirectUrl).toBeUndefined();
  });

  it('GET /state renvoie 401 si non authentifié', async () => {
    mockRequireAuth.mockResolvedValueOnce(
      NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) as any,
    );

    const req = new NextRequest('http://localhost:3003/api/syncrolum/onboarding/state');
    const res = await stateGET(req);
    expect(res.status).toBe(401);
  });

  it('GET /state renvoie 200 avec l’état actuel', async () => {
    mockGetState.mockResolvedValueOnce({
      step: 4,
      onboardingCompleted: false,
      emailVerified: true,
      user: { id: 'usr_mock_123', email: 'test@syncrolum.com' } as any,
      profile: { companyName: 'Acme' } as any,
    });

    const req = new NextRequest('http://localhost:3003/api/syncrolum/onboarding/state');
    const res = await stateGET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.step).toBe(4);
    expect(body.emailVerified).toBe(true);
  });

  it('POST /password met à jour le mot de passe', async () => {
    mockSetPassword.mockResolvedValueOnce({
      success: true,
      step: 2,
      email: 'test@syncrolum.com',
    });

    const req = new NextRequest('http://localhost:3003/api/syncrolum/onboarding/password', {
      method: 'POST',
      body: JSON.stringify({ password: 'StrongPassword123!' }),
      headers: { 'Content-Type': 'application/json' },
    });

    const res = await passwordPOST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
  });

  it('POST /verify-email valide le code OTP', async () => {
    mockVerifyEmail.mockResolvedValueOnce({
      success: true,
      step: 3,
    });

    const req = new NextRequest('http://localhost:3003/api/syncrolum/onboarding/verify-email', {
      method: 'POST',
      body: JSON.stringify({ code: '123456' }),
      headers: { 'Content-Type': 'application/json' },
    });

    const res = await verifyEmailPOST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.step).toBe(3);
  });

  it('POST /resend-otp déclenche le renvoi de code', async () => {
    mockResendOtp.mockResolvedValueOnce({
      success: true,
    });

    const req = new NextRequest('http://localhost:3003/api/syncrolum/onboarding/resend-otp', {
      method: 'POST',
    });

    const res = await resendOtpPOST(req);
    expect(res.status).toBe(200);
  });

  it('POST /update-email met à jour l’adresse email', async () => {
    mockUpdateEmail.mockResolvedValueOnce({
      success: true,
      email: 'nouveau@syncrolum.com',
    });

    const req = new NextRequest('http://localhost:3003/api/syncrolum/onboarding/update-email', {
      method: 'POST',
      body: JSON.stringify({ email: 'nouveau@syncrolum.com' }),
      headers: { 'Content-Type': 'application/json' },
    });

    const res = await updateEmailPOST(req);
    expect(res.status).toBe(200);
  });

  it('PATCH /step sauvegarde les données d’une étape', async () => {
    mockUpdateStep.mockResolvedValueOnce({
      success: true,
      step: 5,
    });

    const req = new NextRequest('http://localhost:3003/api/syncrolum/onboarding/step', {
      method: 'PATCH',
      body: JSON.stringify({
        step: 4,
        data: { billingCountry: 'Sénégal', billingCity: 'Dakar' },
      }),
      headers: { 'Content-Type': 'application/json' },
    });

    const res = await stepPATCH(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.step).toBe(5);
  });

  it('POST /complete provisionne l’espace et finalise l’onboarding', async () => {
    mockComplete.mockResolvedValueOnce({
      success: true,
      redirectUrl: '/fr/app/dashboard',
      organizationId: 'org_test_1',
    });

    const req = new NextRequest('http://localhost:3003/api/syncrolum/onboarding/complete', {
      method: 'POST',
      body: JSON.stringify({ platforms: ['HubSpot'] }),
      headers: { 'Content-Type': 'application/json' },
    });

    const res = await completePOST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.redirectUrl).toBe('/fr/app/dashboard');
  });
});
