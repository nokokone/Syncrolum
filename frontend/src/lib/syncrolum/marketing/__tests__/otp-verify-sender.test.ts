import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';

vi.mock('server-only', () => ({}));

const mockFindUniqueSettings = vi.fn();
const mockUpsertSettings = vi.fn();
const mockRequireUserAndOrg = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    emailMarketingSettings: {
      findUnique: (...args: unknown[]) => mockFindUniqueSettings(...args),
      upsert: (...args: unknown[]) => mockUpsertSettings(...args),
    },
  },
}));

vi.mock('@/app/api/syncrolum/_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
}));

vi.mock('@/lib/server/redis', () => ({
  getRedis: () => null, // force memory store
}));

import { POST } from '@/app/api/syncrolum/marketing/emails/settings/verify-sender/route';

describe('OTP Verify Sender Route', () => {
  const orgId = 'org_yeo_test';

  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireUserAndOrg.mockResolvedValue({
      userId: 'user_1',
      organizationId: orgId,
    });
  });

  it('generates a 6-digit OTP code on SEND_CODE action', async () => {
    const req = new NextRequest(
      'http://localhost:3000/api/syncrolum/marketing/emails/settings/verify-sender',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'SEND_CODE',
          email: 'ceo@syncrolum.com',
        }),
      },
    );

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.devOtpCode).toBeDefined();
    expect(data.devOtpCode).toMatch(/^\d{6}$/);
  });

  it('rejects incorrect OTP code on VERIFY_CODE action', async () => {
    // 1. Send code first
    const sendReq = new NextRequest(
      'http://localhost:3000/api/syncrolum/marketing/emails/settings/verify-sender',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'SEND_CODE',
          email: 'founder@syncrolum.com',
        }),
      },
    );
    await POST(sendReq);

    // 2. Try verifying with wrong code
    const verifyReq = new NextRequest(
      'http://localhost:3000/api/syncrolum/marketing/emails/settings/verify-sender',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'VERIFY_CODE',
          email: 'founder@syncrolum.com',
          code: '000000',
        }),
      },
    );

    const res = await POST(verifyReq);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toBe('INVALID_CODE');
  });

  it('verifies sender and saves it to emailMarketingSettings when code is valid', async () => {
    mockFindUniqueSettings.mockResolvedValue(null);
    mockUpsertSettings.mockResolvedValue({ organizationId: orgId });

    // 1. Send code
    const sendReq = new NextRequest(
      'http://localhost:3000/api/syncrolum/marketing/emails/settings/verify-sender',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'SEND_CODE',
          email: 'contact@syncrolum.com',
        }),
      },
    );
    const sendRes = await POST(sendReq);
    const sendData = await sendRes.json();
    const validCode = sendData.devOtpCode;

    // 2. Verify with correct code
    const verifyReq = new NextRequest(
      'http://localhost:3000/api/syncrolum/marketing/emails/settings/verify-sender',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'VERIFY_CODE',
          email: 'contact@syncrolum.com',
          code: validCode,
        }),
      },
    );

    const verifyRes = await POST(verifyReq);
    expect(verifyRes.status).toBe(200);
    const verifyData = await verifyRes.json();
    expect(verifyData.success).toBe(true);
    expect(verifyData.verified).toBe(true);
    expect(verifyData.email).toBe('contact@syncrolum.com');
    expect(mockUpsertSettings).toHaveBeenCalled();
  });
});
