import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { GET as getCalendars } from './route';
import { PATCH as updateCalendar } from './[id]/route';
import { POST as duplicateCalendar } from './[id]/duplicate/route';
import { prisma } from '@/lib/server/prisma';
import * as helpers from '../_helpers';

type AuthResult = Awaited<ReturnType<typeof helpers.requireUserAndOrg>>;

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    calendar: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

describe('Admin Calendars API — Multi-Tenant Isolation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('isole strictement la liste des calendriers au sous-compte de la session (tenant org_A)', async () => {
    vi.spyOn(helpers, 'requireUserAndOrg').mockResolvedValue({
      userId: 'user_A',
      organizationId: 'org_A',
    } as unknown as AuthResult);

    vi.mocked(prisma.calendar.findMany).mockResolvedValue([]);

    const req = new NextRequest('http://localhost:3000/api/syncrolum/calendars');
    const res = await getCalendars(req);
    expect(res.status).toBe(200);

    expect(prisma.calendar.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          organizationId: 'org_A',
        }),
      }),
    );
  });

  it('interdit la modification d’un calendrier appartenant à un autre tenant (404)', async () => {
    vi.spyOn(helpers, 'requireUserAndOrg').mockResolvedValue({
      userId: 'user_B',
      organizationId: 'org_B',
    } as unknown as AuthResult);

    // Le calendrier cal_victim appartient à org_A, donc findFirst avec org_B retourne null
    vi.mocked(prisma.calendar.findFirst).mockResolvedValue(null);

    const req = new NextRequest('http://localhost:3000/api/syncrolum/calendars/cal_victim', {
      method: 'PATCH',
      body: JSON.stringify({ name: 'Hack Name' }),
    });

    const res = await updateCalendar(req, {
      params: Promise.resolve({ id: 'cal_victim' }),
    });

    expect(res.status).toBe(404);
    expect(prisma.calendar.update).not.toHaveBeenCalled();
  });

  it('interdit la duplication d’un calendrier appartenant à un autre tenant (404)', async () => {
    vi.spyOn(helpers, 'requireUserAndOrg').mockResolvedValue({
      userId: 'user_B',
      organizationId: 'org_B',
    } as unknown as AuthResult);

    vi.mocked(prisma.calendar.findFirst).mockResolvedValue(null);

    const req = new NextRequest(
      'http://localhost:3000/api/syncrolum/calendars/cal_victim/duplicate',
      { method: 'POST' },
    );

    const res = await duplicateCalendar(req, {
      params: Promise.resolve({ id: 'cal_victim' }),
    });

    expect(res.status).toBe(404);
    expect(prisma.calendar.create).not.toHaveBeenCalled();
  });
});
