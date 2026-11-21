import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { POST as bookAppointment } from './book/route';
import { POST as cancelAppointment } from './cancel/[token]/route';
import { POST as rescheduleAppointment } from './reschedule/[token]/route';
import { prisma } from '@/lib/server/prisma';

type MockCalendar = NonNullable<Awaited<ReturnType<typeof prisma.calendar.findFirst>>>;
type MockOtl = NonNullable<Awaited<ReturnType<typeof prisma.calendarOneTimeLink.findFirst>>>;
type MockAppointment = NonNullable<Awaited<ReturnType<typeof prisma.appointment.findUnique>>>;

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    calendar: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
    },
    calendarOneTimeLink: {
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    contact: {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    appointment: {
      count: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    order: {
      create: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

vi.mock('@/lib/syncrolum/calendars/appointment-notifier', () => ({
  dispatchAppointmentNotification: vi.fn().mockResolvedValue({ success: true }),
}));

vi.mock('@/lib/syncrolum/calendar/google-calendar', () => ({
  generateGoogleMeetLink: vi.fn().mockReturnValue('https://meet.google.com/abc-defg-hij'),
}));

describe('Public Calendars API Endpoints', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('bloque une double réservation simultanée sur le même créneau (409 Conflict)', async () => {
    vi.mocked(prisma.calendar.findUnique).mockResolvedValue({
      id: 'cal_vip',
      organizationId: 'org_test',
      slug: 'vip',
      name: 'Consultation VIP',
      type: 'PERSONAL',
      isActive: true,
      status: 'ACTIVE',
      maxBookingsPerSlot: 1,
      paymentRequired: false,
      autoConfirm: true,
      staff: [{ userId: 'user_1', locationType: 'GOOGLE_MEET' }],
    } as unknown as MockCalendar);

    // Simuler le rejet transactionnel si collision
    vi.mocked(prisma.$transaction).mockImplementation((async (fn: unknown) => {
      const mockTx = {
        appointment: {
          count: vi.fn().mockResolvedValue(1), // Déjà 1 réservation présente
        },
      };
      return (fn as (tx: unknown) => unknown)(mockTx);
    }) as unknown as typeof prisma.$transaction);

    const req = new NextRequest('http://localhost:3000/api/public/calendars/book', {
      method: 'POST',
      body: JSON.stringify({
        calendarId: 'cal_vip',
        startAt: '2026-11-25T10:00:00.000Z',
        durationMinutes: 30,
        firstName: 'Koffi',
        lastName: 'Kone',
        email: 'koffi@syncrolum.com',
      }),
    });

    const res = await bookAppointment(req);
    expect(res.status).toBe(409);
    const data = await res.json();
    expect(data.error).toBe('SLOT_NO_LONGER_AVAILABLE');
  });

  it('invalide un OneTimeLink après son utilisation avec succès', async () => {
    vi.mocked(prisma.calendar.findUnique).mockResolvedValue({
      id: 'cal_vip',
      organizationId: 'org_test',
      slug: 'vip',
      name: 'Consultation VIP',
      type: 'PERSONAL',
      isActive: true,
      status: 'ACTIVE',
      maxBookingsPerSlot: 1,
      paymentRequired: false,
      autoConfirm: true,
      staff: [{ userId: 'user_1', locationType: 'GOOGLE_MEET' }],
    } as unknown as MockCalendar);

    vi.mocked(prisma.calendarOneTimeLink.findFirst).mockResolvedValue({
      id: 'otl_1',
      calendarId: 'cal_vip',
      token: 'valid_otl_token',
      usedAt: null,
    } as unknown as MockOtl);

    const updateOtlSpy = vi.fn().mockResolvedValue({});

    vi.mocked(prisma.$transaction).mockImplementation((async (fn: unknown) => {
      const mockTx = {
        appointment: {
          count: vi.fn().mockResolvedValue(0),
          create: vi.fn().mockResolvedValue({
            id: 'appt_new_1',
            rescheduleToken: 'resched_token_1',
            cancelToken: 'cancel_token_1',
            status: 'CONFIRMED',
          }),
        },
        contact: {
          findFirst: vi.fn().mockResolvedValue(null),
          create: vi.fn().mockResolvedValue({ id: 'contact_1' }),
        },
        calendarOneTimeLink: {
          update: updateOtlSpy,
        },
      };
      return (fn as (tx: unknown) => unknown)(mockTx);
    }) as unknown as typeof prisma.$transaction);

    const req = new NextRequest('http://localhost:3000/api/public/calendars/book', {
      method: 'POST',
      body: JSON.stringify({
        calendarId: 'cal_vip',
        oneTimeToken: 'valid_otl_token',
        startAt: '2026-11-25T10:00:00.000Z',
        durationMinutes: 30,
        firstName: 'Awa',
        lastName: 'Traore',
        email: 'awa@syncrolum.com',
      }),
    });

    const res = await bookAppointment(req);
    expect(res.status).toBe(201);
    expect(updateOtlSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'otl_1' },
        data: expect.objectContaining({ usedAt: expect.any(Date) }),
      }),
    );
  });

  it('calcule côté serveur un acompte de 50 % XOF et génère une commande PENDING', async () => {
    vi.mocked(prisma.calendar.findUnique).mockResolvedValue({
      id: 'cal_paid',
      organizationId: 'org_test',
      slug: 'pack-leader',
      name: 'Séance Coaching Leader',
      type: 'PERSONAL',
      isActive: true,
      status: 'ACTIVE',
      maxBookingsPerSlot: 1,
      paymentRequired: true,
      totalPriceCents: 50000, // 50 000 XOF
      currency: 'XOF',
      depositType: 'PERCENTAGE',
      depositValue: 50, // 50%
      autoConfirm: false,
      staff: [{ userId: 'user_1' }],
    } as unknown as MockCalendar);

    const orderCreateSpy = vi.fn().mockResolvedValue({ id: 'order_123' });

    vi.mocked(prisma.$transaction).mockImplementation((async (fn: unknown) => {
      const mockTx = {
        appointment: {
          count: vi.fn().mockResolvedValue(0),
          create: vi.fn().mockResolvedValue({
            id: 'appt_paid_1',
            rescheduleToken: 'resched_1',
            cancelToken: 'cancel_1',
            status: 'UNCONFIRMED',
            orderId: 'order_123',
          }),
        },
        contact: {
          findFirst: vi.fn().mockResolvedValue({ id: 'c_1' }),
          update: vi.fn().mockResolvedValue({ id: 'c_1' }),
        },
        order: {
          create: orderCreateSpy,
        },
      };
      return (fn as (tx: unknown) => unknown)(mockTx);
    }) as unknown as typeof prisma.$transaction);

    const req = new NextRequest('http://localhost:3000/api/public/calendars/book', {
      method: 'POST',
      body: JSON.stringify({
        calendarId: 'cal_paid',
        startAt: '2026-11-26T14:00:00.000Z',
        durationMinutes: 60,
        firstName: 'Moussa',
        lastName: 'Coulibaly',
        email: 'moussa@syncrolum.com',
      }),
    });

    const res = await bookAppointment(req);
    expect(res.status).toBe(201);
    const data = await res.json();

    expect(data.paymentRequired).toBe(true);
    expect(data.paymentAmount).toBe(25000); // 50% de 50 000 = 25 000 XOF
    expect(orderCreateSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          amount: 25000,
          currency: 'XOF',
          status: 'PENDING',
        }),
      }),
    );
  });

  it('refuse l’annulation ou la reprogrammation si le délai de préavis est dépassé', async () => {
    const nearDate = new Date(Date.now() + 1 * 3600 * 1000); // Dans 1h
    vi.mocked(prisma.appointment.findUnique).mockResolvedValue({
      id: 'appt_urgent',
      startAt: nearDate,
      endAt: new Date(nearDate.getTime() + 30 * 60 * 1000),
      status: 'CONFIRMED',
      calendar: {
        rescheduleNoticeHours: 4, // Préavis de 4h obligatoire
        cancelNoticeHours: 4,
      },
    } as unknown as MockAppointment);

    const cancelReq = new NextRequest(
      'http://localhost:3000/api/public/calendars/cancel/token123',
      {
        method: 'POST',
        body: JSON.stringify({ reason: 'Empêchement' }),
      },
    );

    const cancelRes = await cancelAppointment(cancelReq, {
      params: Promise.resolve({ token: 'token123' }),
    });

    expect(cancelRes.status).toBe(403);
    const cancelData = await cancelRes.json();
    expect(cancelData.error).toBe('TOO_LATE_TO_CANCEL');

    const reschedReq = new NextRequest(
      'http://localhost:3000/api/public/calendars/reschedule/token123',
      {
        method: 'POST',
        body: JSON.stringify({ startAt: '2026-11-28T10:00:00.000Z' }),
      },
    );

    const reschedRes = await rescheduleAppointment(reschedReq, {
      params: Promise.resolve({ token: 'token123' }),
    });

    expect(reschedRes.status).toBe(403);
    const reschedData = await reschedRes.json();
    expect(reschedData.error).toBe('TOO_LATE_TO_RESCHEDULE');
  });
});
