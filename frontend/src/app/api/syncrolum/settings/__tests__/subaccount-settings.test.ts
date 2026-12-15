import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mockRequireUserAndOrg = vi.fn();
const mockCheckUserIsAdmin = vi.fn();

// Mock dependencies
vi.mock('@/app/api/syncrolum/_helpers', () => ({
  requireUserAndOrg: (...args: any[]) => mockRequireUserAndOrg(...args),
  jsonError: (status: number, message: string) => NextResponse.json({ error: message }, { status }),
}));

vi.mock('@/lib/server/settings/service', () => ({
  SettingsNotFoundError: class SettingsNotFoundError extends Error {
    readonly status = 404;
  },
  checkUserIsAdmin: (...args: any[]) => mockCheckUserIsAdmin(...args),
  isUserAgencyAdmin: vi.fn().mockResolvedValue(true),
  getBusinessProfile: vi.fn().mockImplementation((orgId) =>
    Promise.resolve({
      id: orgId,
      name: 'Entreprise Test',
      friendlyName: 'Mon Entreprise',
      currency: 'XOF',
      platformLanguage: 'fr',
    }),
  ),
  updateBusinessProfile: vi
    .fn()
    .mockImplementation((orgId, data) => Promise.resolve({ id: orgId, ...data })),
  getOpportunitiesSettings: vi
    .fn()
    .mockImplementation((orgId) => Promise.resolve({ allowMultipleOpportunitiesPerContact: true })),
  updateOpportunitiesSettings: vi
    .fn()
    .mockImplementation((orgId, allowMultiple) =>
      Promise.resolve({ allowMultipleOpportunitiesPerContact: allowMultiple }),
    ),
  listStaffMembers: vi.fn().mockImplementation((orgId) =>
    Promise.resolve([
      { id: 'mem-1', userId: 'user-1', email: 'admin@syncrolum.com', role: 'ACCOUNT_ADMIN' },
      { id: 'mem-2', userId: 'user-2', email: 'user@syncrolum.com', role: 'ACCOUNT_USER' },
    ]),
  ),
  createStaffMember: vi
    .fn()
    .mockImplementation((orgId, data) =>
      Promise.resolve({ id: 'mem-new', organizationId: orgId, ...data }),
    ),
  getStaffMember: vi.fn().mockImplementation((orgId, id) =>
    Promise.resolve({
      id,
      organizationId: orgId,
      email: 'user@syncrolum.com',
      role: 'ACCOUNT_USER',
    }),
  ),
  updateStaffMember: vi
    .fn()
    .mockImplementation((orgId, id, data) => Promise.resolve({ id, ...data })),
  deleteStaffMember: vi.fn().mockResolvedValue({ count: 1 }),
  copyStaffPermissions: vi
    .fn()
    .mockImplementation((orgId, targetId, sourceId) =>
      Promise.resolve({ id: targetId, permissions: { contacts: true, deals: true } }),
    ),
  listCustomFields: vi.fn().mockImplementation((orgId, query) => {
    if (query?.view === 'deleted') {
      return Promise.resolve([
        { id: 'cf-del', name: 'Ancien Champ', fieldKey: 'ancien_champ', deletedAt: new Date() },
      ]);
    }
    return Promise.resolve([
      { id: 'cf-1', name: 'WhatsApp Pro', fieldKey: 'whatsapp_pro', deletedAt: null },
    ]);
  }),
  createCustomField: vi
    .fn()
    .mockImplementation((orgId, data) =>
      Promise.resolve({ id: 'cf-new', organizationId: orgId, ...data }),
    ),
  updateCustomField: vi
    .fn()
    .mockImplementation((orgId, id, data) => Promise.resolve({ id, ...data })),
  deleteCustomField: vi.fn().mockResolvedValue({ count: 1 }),
  restoreCustomField: vi.fn().mockResolvedValue({ count: 1 }),
  reorderCustomFields: vi.fn().mockResolvedValue({ success: true }),
  listCustomValues: vi.fn().mockImplementation((orgId) =>
    Promise.resolve([
      {
        id: 'cv-1',
        name: 'Lien Booking',
        key: 'custom_values.lien_booking',
        value: 'https://...',
      },
    ]),
  ),
  createCustomValue: vi
    .fn()
    .mockImplementation((orgId, data) =>
      Promise.resolve({ id: 'cv-new', organizationId: orgId, ...data }),
    ),
  deleteCustomValue: vi.fn().mockResolvedValue({ count: 1 }),
}));

describe('Sub-Account Settings API & Permissions Test Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireUserAndOrg.mockResolvedValue({
      userId: 'user-admin-1',
      organizationId: 'org-sub-1',
    });
    mockCheckUserIsAdmin.mockResolvedValue(true);
  });

  // 1. Business Profile & Settings
  describe('Business Profile (/api/syncrolum/settings/business-profile)', () => {
    it('GET returns the business profile of the active organization', async () => {
      const { GET } = await import('../business-profile/route');
      const req = new NextRequest('http://localhost:3003/api/syncrolum/settings/business-profile');
      const res = await GET(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.profile.id).toBe('org-sub-1');
      expect(json.profile.friendlyName).toBe('Mon Entreprise');
    });

    it('PATCH updates the profile when caller has admin role', async () => {
      const { PATCH } = await import('../business-profile/route');
      const req = new NextRequest('http://localhost:3003/api/syncrolum/settings/business-profile', {
        method: 'PATCH',
        body: JSON.stringify({ friendlyName: 'Nouveau Nom Commercial', currency: 'EUR' }),
      });
      const res = await PATCH(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
    });

    it('PATCH blocks non-admin callers with 403 Forbidden', async () => {
      mockCheckUserIsAdmin.mockResolvedValue(false);
      const { PATCH } = await import('../business-profile/route');
      const req = new NextRequest('http://localhost:3003/api/syncrolum/settings/business-profile', {
        method: 'PATCH',
        body: JSON.stringify({ friendlyName: 'Nom Hack' }),
      });
      const res = await PATCH(req);

      expect(res.status).toBe(403);
    });
  });

  // 2. Objects & Opportunities
  describe('Objects / Opportunities (/api/syncrolum/settings/objects/opportunities)', () => {
    it('GET returns allowMultipleOpportunitiesPerContact setting', async () => {
      const { GET } = await import('../objects/opportunities/route');
      const req = new NextRequest(
        'http://localhost:3003/api/syncrolum/settings/objects/opportunities',
      );
      const res = await GET(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.allowMultipleOpportunitiesPerContact).toBe(true);
    });

    it('PATCH updates allowMultipleOpportunitiesPerContact', async () => {
      const { PATCH } = await import('../objects/opportunities/route');
      const req = new NextRequest(
        'http://localhost:3003/api/syncrolum/settings/objects/opportunities',
        {
          method: 'PATCH',
          body: JSON.stringify({ allowMultipleOpportunitiesPerContact: false }),
        },
      );
      const res = await PATCH(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
    });
  });

  // 3. Staff & Permissions
  describe('Staff (My Staff) (/api/syncrolum/settings/staff)', () => {
    it('GET lists members of the current sub-account', async () => {
      const { GET } = await import('../staff/route');
      const req = new NextRequest('http://localhost:3003/api/syncrolum/settings/staff');
      const res = await GET(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.members).toHaveLength(2);
    });

    it('POST invites a new team member', async () => {
      const { POST } = await import('../staff/route');
      const req = new NextRequest('http://localhost:3003/api/syncrolum/settings/staff', {
        method: 'POST',
        body: JSON.stringify({
          email: 'nouveau@syncrolum.com',
          role: 'ACCOUNT_USER',
          phone: '+225 07000000',
        }),
      });
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(201);
      expect(json.member.email).toBe('nouveau@syncrolum.com');
    });

    it('POST copy-permissions copies granular permissions from another member', async () => {
      const { POST } = await import('../staff/[id]/copy-permissions/route');
      const req = new NextRequest(
        'http://localhost:3003/api/syncrolum/settings/staff/mem-2/copy-permissions',
        {
          method: 'POST',
          body: JSON.stringify({ sourceMemberId: 'mem-1' }),
        },
      );
      const res = await POST(req, { params: Promise.resolve({ id: 'mem-2' }) });
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
    });
  });

  // 4. Custom Fields (All, Deleted, Restore, Reorder)
  describe('Custom Fields (/api/syncrolum/settings/custom-fields)', () => {
    it('GET returns active fields on view=all', async () => {
      const { GET } = await import('../custom-fields/route');
      const req = new NextRequest(
        'http://localhost:3003/api/syncrolum/settings/custom-fields?view=all',
      );
      const res = await GET(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.fields[0].fieldKey).toBe('whatsapp_pro');
    });

    it('GET returns trashed fields on view=deleted', async () => {
      const { GET } = await import('../custom-fields/route');
      const req = new NextRequest(
        'http://localhost:3003/api/syncrolum/settings/custom-fields?view=deleted',
      );
      const res = await GET(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.fields[0].fieldKey).toBe('ancien_champ');
    });

    it('POST creates a custom field with 2-step wizard schema', async () => {
      const { POST } = await import('../custom-fields/route');
      const req = new NextRequest('http://localhost:3003/api/syncrolum/settings/custom-fields', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Budget Estimé',
          fieldKey: 'budget_estime',
          dataType: 'MONETARY',
          objectType: 'OPPORTUNITY',
        }),
      });
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(201);
      expect(json.field.fieldKey).toBe('budget_estime');
    });

    it('PATCH with action=restore restores a soft-deleted field', async () => {
      const { PATCH } = await import('../custom-fields/route');
      const req = new NextRequest('http://localhost:3003/api/syncrolum/settings/custom-fields', {
        method: 'PATCH',
        body: JSON.stringify({ id: 'cf-del', action: 'restore' }),
      });
      const res = await PATCH(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.message).toContain('restauré');
    });

    it('POST reorder updates sortOrder of custom fields', async () => {
      const { POST } = await import('../custom-fields/reorder/route');
      const req = new NextRequest(
        'http://localhost:3003/api/syncrolum/settings/custom-fields/reorder',
        {
          method: 'POST',
          body: JSON.stringify({ orderedIds: ['cf-2', 'cf-1'] }),
        },
      );
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
    });
  });

  // 5. Custom Values
  describe('Custom Values (/api/syncrolum/settings/custom-values)', () => {
    it('POST creates a custom value with auto slug key', async () => {
      const { POST } = await import('../custom-values/route');
      const req = new NextRequest('http://localhost:3003/api/syncrolum/settings/custom-values', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Lien Google Maps',
          value: 'https://maps.google.com/...',
        }),
      });
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(201);
      expect(json.customValue.name).toBe('Lien Google Maps');
    });

    it('DELETE removes a custom value', async () => {
      const { DELETE } = await import('../custom-values/route');
      const req = new NextRequest(
        'http://localhost:3003/api/syncrolum/settings/custom-values?id=cv-1',
        {
          method: 'DELETE',
        },
      );
      const res = await DELETE(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
    });
  });
});
