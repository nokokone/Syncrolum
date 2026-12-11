import { mockNextCookies } from '@/test-utils/mock-cookies';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

mockNextCookies();

vi.mock('@/app/api/syncrolum/_helpers', () => ({
  requireUserAndOrg: vi.fn(),
  jsonError: (msg: string, status = 400) => NextResponse.json({ error: msg }, { status }),
}));

vi.mock('@/lib/server/phone/service', () => ({
  listPhoneNumbers: vi.fn(),
  buyPhoneNumber: vi.fn(),
  updatePhoneNumber: vi.fn(),
  deletePhoneNumber: vi.fn(),
  searchAvailableNumbers: vi.fn(),
  listNumberPools: vi.fn(),
  createNumberPool: vi.fn(),
  deleteNumberPool: vi.fn(),
  listVerifiedCallerIds: vi.fn(),
  createVerifiedCallerId: vi.fn(),
  verifyCallerIdOtp: vi.fn(),
  deleteVerifiedCallerId: vi.fn(),
  getPhoneUsage: vi.fn(),
  listRegulatoryBundles: vi.fn(),
  createRegulatoryBundle: vi.fn(),
  deleteRegulatoryBundle: vi.fn(),
  getPhoneAdvancedSettings: vi.fn(),
  updatePhoneAdvancedSettings: vi.fn(),
}));

import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import {
  listPhoneNumbers,
  buyPhoneNumber,
  updatePhoneNumber,
  deletePhoneNumber,
  searchAvailableNumbers,
  listNumberPools,
  createNumberPool,
  listVerifiedCallerIds,
  createVerifiedCallerId,
  getPhoneUsage,
  listRegulatoryBundles,
  createRegulatoryBundle,
  getPhoneAdvancedSettings,
  updatePhoneAdvancedSettings,
} from '@/lib/server/phone/service';

import { GET as numbersGET, POST as numbersPOST } from '../numbers/route';
import { PATCH as numberPATCH, DELETE as numberDELETE } from '../numbers/[id]/route';
import { GET as searchGET } from '../numbers/search-available/route';
import { GET as poolsGET, POST as poolsPOST } from '../pools/route';
import { GET as callerIdsGET, POST as callerIdsPOST } from '../caller-ids/route';
import { GET as usageGET } from '../usage/route';
import { GET as regulatoryGET, POST as regulatoryPOST } from '../regulatory/route';
import { GET as advancedGET, PATCH as advancedPATCH } from '../advanced/route';

const mockRequireUserAndOrg = vi.mocked(requireUserAndOrg);
const mockListNumbers = vi.mocked(listPhoneNumbers);
const mockBuyNumber = vi.mocked(buyPhoneNumber);
const mockUpdateNumber = vi.mocked(updatePhoneNumber);
const mockDeleteNumber = vi.mocked(deletePhoneNumber);
const mockSearchAvailable = vi.mocked(searchAvailableNumbers);
const mockListPools = vi.mocked(listNumberPools);
const mockCreatePool = vi.mocked(createNumberPool);
const mockListCallerIds = vi.mocked(listVerifiedCallerIds);
const mockCreateCallerId = vi.mocked(createVerifiedCallerId);
const mockGetUsage = vi.mocked(getPhoneUsage);
const mockListRegulatory = vi.mocked(listRegulatoryBundles);
const mockCreateRegulatory = vi.mocked(createRegulatoryBundle);
const mockGetAdvanced = vi.mocked(getPhoneAdvancedSettings);
const mockUpdateAdvanced = vi.mocked(updatePhoneAdvancedSettings);

const authCtx = {
  userId: 'usr_mock_1',
  organizationId: 'org_mock_1',
};

beforeEach(() => {
  vi.clearAllMocks();
  mockRequireUserAndOrg.mockResolvedValue(authCtx as any);
});

describe('Phone System API Routes — HTTP Contract & Multi-Tenant', () => {
  it('GET /numbers renvoie la liste des numéros filtrée par organizationId', async () => {
    mockListNumbers.mockResolvedValueOnce([
      { id: 'num_1', e164Number: '+22507001122', friendlyName: 'Ligne Support' } as any,
    ]);

    const req = new NextRequest(
      'http://localhost:3003/api/syncrolum/settings/phone/numbers?query=07',
    );
    const res = await numbersGET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.numbers.length).toBe(1);
    expect(mockListNumbers).toHaveBeenCalledWith('org_mock_1', {
      query: '07',
      type: undefined,
      status: undefined,
    });
  });

  it('POST /numbers valide le payload Zod et achète le numéro', async () => {
    mockBuyNumber.mockResolvedValueOnce({
      id: 'num_new',
      e164Number: '+22507014589',
      isDefault: true,
    } as any);

    const req = new NextRequest('http://localhost:3003/api/syncrolum/settings/phone/numbers', {
      method: 'POST',
      body: JSON.stringify({
        e164Number: '+22507014589',
        countryCode: 'CI',
        friendlyName: 'Support VIP',
        numberType: 'MOBILE',
        capabilities: ['VOICE', 'SMS'],
      }),
      headers: { 'Content-Type': 'application/json' },
    });

    const res = await numbersPOST(req);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.number.id).toBe('num_new');
    expect(mockBuyNumber).toHaveBeenCalledWith(
      'org_mock_1',
      expect.objectContaining({
        e164Number: '+22507014589',
        countryCode: 'CI',
      }),
    );
  });

  it('PATCH /numbers/[id] met à jour la configuration du numéro', async () => {
    mockUpdateNumber.mockResolvedValueOnce({
      id: 'num_1',
      forwardingNumber: '+22507112233',
    } as any);

    const req = new NextRequest(
      'http://localhost:3003/api/syncrolum/settings/phone/numbers/num_1',
      {
        method: 'PATCH',
        body: JSON.stringify({
          forwardingNumber: '+22507112233',
          callTimeoutSec: 25,
        }),
        headers: { 'Content-Type': 'application/json' },
      },
    );

    const res = await numberPATCH(req, { params: Promise.resolve({ id: 'num_1' }) });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
  });

  it('DELETE /numbers/[id] libère le numéro', async () => {
    mockDeleteNumber.mockResolvedValueOnce({ success: true, id: 'num_1' });

    const req = new NextRequest(
      'http://localhost:3003/api/syncrolum/settings/phone/numbers/num_1',
      {
        method: 'DELETE',
      },
    );

    const res = await numberDELETE(req, { params: Promise.resolve({ id: 'num_1' }) });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
  });

  it('GET /numbers/search-available recherche les numéros disponibles', async () => {
    mockSearchAvailable.mockReturnValueOnce([
      { e164Number: '+22507014589', countryCode: 'CI', region: 'Abidjan' } as any,
    ]);

    const req = new NextRequest(
      'http://localhost:3003/api/syncrolum/settings/phone/numbers/search-available?countryCode=CI&types=MOBILE',
    );
    const res = await searchGET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.numbers.length).toBe(1);
    expect(mockSearchAvailable).toHaveBeenCalledWith(
      expect.objectContaining({ countryCode: 'CI', types: ['MOBILE'] }),
    );
  });

  it('POST /pools crée un pool de numéros', async () => {
    mockCreatePool.mockResolvedValueOnce({
      id: 'pool_1',
      name: 'Pool Ads',
      poolSize: 4,
    } as any);

    const req = new NextRequest('http://localhost:3003/api/syncrolum/settings/phone/pools', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Pool Ads',
        trackingOption: 'PPC_SEARCH',
        poolSize: 4,
        forwardingNumber: '+22507000000',
      }),
      headers: { 'Content-Type': 'application/json' },
    });

    const res = await poolsPOST(req);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.success).toBe(true);
  });

  it('GET /usage renvoie la consommation et le coût estimé', async () => {
    mockGetUsage.mockResolvedValueOnce({
      totalCostCents: 520,
      calls: { totalMinutes: 120 },
      sms: { total: 450 },
      dailyHistory: [],
    } as any);

    const req = new NextRequest('http://localhost:3003/api/syncrolum/settings/phone/usage?days=30');
    const res = await usageGET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.totalCostCents).toBe(520);
  });

  it('GET & PATCH /advanced gère les réglages avancés (Missed Call Text Back)', async () => {
    mockGetAdvanced.mockResolvedValueOnce({
      missedCallTextBackEnabled: true,
      missedCallTextBackMessage: 'Appel manqué, nous vous rappelons.',
    } as any);

    const getReq = new NextRequest('http://localhost:3003/api/syncrolum/settings/phone/advanced');
    const getRes = await advancedGET(getReq);
    expect(getRes.status).toBe(200);

    mockUpdateAdvanced.mockResolvedValueOnce({
      missedCallTextBackEnabled: false,
    } as any);

    const patchReq = new NextRequest(
      'http://localhost:3003/api/syncrolum/settings/phone/advanced',
      {
        method: 'PATCH',
        body: JSON.stringify({ missedCallTextBackEnabled: false }),
        headers: { 'Content-Type': 'application/json' },
      },
    );
    const patchRes = await advancedPATCH(patchReq);
    expect(patchRes.status).toBe(200);
    const patchBody = await patchRes.json();
    expect(patchBody.success).toBe(true);
  });

  it('rejette la requête si non authentifié (401)', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce(
      NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) as any,
    );

    const req = new NextRequest('http://localhost:3003/api/syncrolum/settings/phone/numbers');
    const res = await numbersGET(req);
    expect(res.status).toBe(401);
  });
});
