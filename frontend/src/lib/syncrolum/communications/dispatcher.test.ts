import { describe, it, expect, beforeEach, vi } from 'vitest';
import { sendOmnichannelMessage } from './dispatcher';

const mockFindUnique = vi.fn();
const mockSendSmsForOrg = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    contact: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
    },
  },
}));

vi.mock('@/lib/syncrolum/sms/dispatcher', () => ({
  sendSmsForOrg: (...args: unknown[]) => mockSendSmsForOrg(...args),
}));

describe('sendOmnichannelMessage', () => {
  beforeEach(() => {
    mockFindUnique.mockReset();
    mockSendSmsForOrg.mockReset();
  });

  it('routes SMS to destination with explicit phone number', async () => {
    mockSendSmsForOrg.mockResolvedValueOnce({
      ok: true,
      logId: 'log_123',
      providerConfigId: 'cfg_1',
      providerMessageId: 'msg_1',
      attempts: 1,
    });

    const result = await sendOmnichannelMessage({
      organizationId: 'org_test',
      to: '+2250700000000',
      channel: 'SMS',
      body: 'Message de test',
    });

    expect(result.ok).toBe(true);
    expect(mockSendSmsForOrg).toHaveBeenCalledWith({
      organizationId: 'org_test',
      to: '+2250700000000',
      body: 'Message de test',
    });
  });

  it('resolves recipient phone from contactId when to is omitted', async () => {
    mockFindUnique.mockResolvedValueOnce({
      id: 'contact_456',
      phone: '+221770000000',
      email: 'lead@test.com',
      firstName: 'Awa',
      lastName: 'Diallo',
    });

    mockSendSmsForOrg.mockResolvedValueOnce({
      ok: true,
      logId: 'log_456',
      providerConfigId: 'cfg_1',
      providerMessageId: 'msg_2',
      attempts: 1,
    });

    const result = await sendOmnichannelMessage({
      organizationId: 'org_test',
      contactId: 'contact_456',
      channel: 'SMS',
      body: 'Message vers contact',
      isAiGenerated: true,
    });

    expect(result.ok).toBe(true);
    expect(mockFindUnique).toHaveBeenCalledWith({
      where: { id: 'contact_456' },
      select: { phone: true, email: true, firstName: true, lastName: true },
    });
    expect(mockSendSmsForOrg).toHaveBeenCalledWith({
      organizationId: 'org_test',
      to: '+221770000000',
      body: 'Message vers contact',
    });
  });

  it('returns CONTACT_NOT_FOUND when contactId does not exist', async () => {
    mockFindUnique.mockResolvedValueOnce(null);

    const result = await sendOmnichannelMessage({
      organizationId: 'org_test',
      contactId: 'unknown_contact',
      channel: 'SMS',
      body: 'Hello',
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe('CONTACT_NOT_FOUND');
    }
    expect(mockSendSmsForOrg).not.toHaveBeenCalled();
  });

  it('returns MISSING_DESTINATION when contact has no phone for SMS', async () => {
    mockFindUnique.mockResolvedValueOnce({
      id: 'contact_no_phone',
      phone: null,
      email: 'lead@test.com',
    });

    const result = await sendOmnichannelMessage({
      organizationId: 'org_test',
      contactId: 'contact_no_phone',
      channel: 'SMS',
      body: 'Hello',
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe('MISSING_DESTINATION');
    }
  });

  it('returns failure when underlying SMS dispatcher fails', async () => {
    mockSendSmsForOrg.mockResolvedValueOnce({
      ok: false,
      logId: 'log_fail',
      reason: 'FUNDS_EXHAUSTED',
      error: 'Solde insuffisant.',
      attempts: 0,
    });

    const result = await sendOmnichannelMessage({
      organizationId: 'org_test',
      to: '+2250700000000',
      channel: 'SMS',
      body: 'Message de test',
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe('FUNDS_EXHAUSTED');
    }
  });
});
