import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  fetchContactProfile360,
  sendContactMessage,
  addContactTag,
  updateContactStage,
} from './contact-profile';

const mockRevalidatePath = vi.fn();
const mockContactFindFirst = vi.fn();
const mockContactUpdate = vi.fn();
const mockSmsMessageLogFindMany = vi.fn();
const mockSendSmsForOrg = vi.fn();
const mockEmailJobCreate = vi.fn();
const mockEnqueueOutbox = vi.fn();
const mockTransaction = vi.fn();

// Isolation multi-tenant : l'action authentifie l'appelant et vérifie son accès
// à l'organisation. Ici on simule un membre autorisé de l'organisation demandée.
vi.mock('@/lib/server/tenant/action-org', () => ({
  requireActionOrg: vi.fn(async (orgId?: string | null) => ({
    userId: 'user_test',
    organizationId: orgId || 'org_resolved',
  })),
}));

vi.mock('next/cache', () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    contact: {
      findFirst: (...args: unknown[]) => mockContactFindFirst(...args),
      update: (...args: unknown[]) => mockContactUpdate(...args),
    },
    smsMessageLog: {
      findMany: (...args: unknown[]) => mockSmsMessageLogFindMany(...args),
    },
    emailJob: {
      create: (...args: unknown[]) => mockEmailJobCreate(...args),
    },
    $transaction: (fn: (tx: unknown) => unknown) => mockTransaction(fn),
  },
}));

vi.mock('@/lib/syncrolum/sms/dispatcher', () => ({
  sendSmsForOrg: (...args: unknown[]) => mockSendSmsForOrg(...args),
}));

vi.mock('@/lib/server/outbox', () => ({
  enqueueOutbox: (...args: unknown[]) => mockEnqueueOutbox(...args),
}));

describe('Contact Profile 360 Actions', () => {
  const orgId = 'org_ci_01';
  const contactId = 'c_yeo_1';

  beforeEach(() => {
    vi.clearAllMocks();
    mockTransaction.mockImplementation(async (callback: (tx: unknown) => unknown) => callback({}));
  });

  describe('fetchContactProfile360', () => {
    it('returns fully aggregated 360 profile with unified timeline, orders, and segmentation', async () => {
      const mockContact = {
        id: contactId,
        organizationId: orgId,
        firstName: 'Yeo',
        lastName: 'Mamadou',
        email: 'yeo.m@example.com',
        phone: '+2250123456789',
        company: "Abidjan, Côte d'Ivoire",
        stage: 'LEAD_CHAUD',
        tags: ['VIP', 'Webinaire Octobre', 'Iroporia'],
        orders: [
          {
            id: 'ord_1',
            amount: 25000,
            currency: 'XOF',
            status: 'PAID',
            provider: 'bictorys',
            product: { name: 'Pack Business Pro' },
            createdAt: new Date('2026-10-15T14:30:00Z'),
            paidAt: new Date('2026-10-15T14:30:00Z'),
          },
        ],
        appointments: [
          {
            id: 'apt_1',
            title: 'Appel Découverte',
            startAt: new Date('2026-10-16T10:00:00Z'),
            createdAt: new Date('2026-10-15T11:00:00Z'),
          },
        ],
        submissions: [
          {
            id: 'sub_1',
            form: { name: 'Capture Tunnel Pro' },
            createdAt: new Date('2026-10-15T09:00:00Z'),
          },
        ],
      };

      const mockSms = [
        {
          id: 'sms_log_1',
          fromNumber: '+2250123456789',
          toNumber: '+2250000000000',
          body: 'Bonjour, je suis intéressé par le pack Pro.',
          status: 'RECEIVED',
          createdAt: new Date('2026-10-15T10:00:00Z'),
        },
        {
          id: 'sms_log_2',
          fromNumber: '+2250000000000',
          toNumber: '+2250123456789',
          body: 'Félicitations pour ton démarrage Mamadou ! Voici ton accès.',
          status: 'SENT',
          createdAt: new Date('2026-10-15T14:35:00Z'),
        },
      ];

      mockContactFindFirst.mockResolvedValueOnce(mockContact);
      mockSmsMessageLogFindMany.mockResolvedValueOnce(mockSms);

      const res = await fetchContactProfile360(orgId, contactId);

      expect(res.success).toBe(true);
      expect(res.data).toBeDefined();

      const data = res.data!;
      expect(data.name).toBe('Yeo Mamadou');
      expect(data.stage).toBe('LEAD_CHAUD');
      expect(data.tags).toEqual(['VIP', 'Webinaire Octobre', 'Iroporia']);
      expect(data.totalValue).toBe('25 000 XOF');

      // Orders
      expect(data.orders).toHaveLength(1);
      expect(data.orders[0]?.product).toBe('Pack Business Pro');
      expect(data.orders[0]?.gateway).toBe('BICTORYS');
      expect(data.orders[0]?.status).toBe('PAID');

      // Timeline has events from SMS, Order PAID, Form submission, Appointment
      expect(data.communications.length).toBeGreaterThanOrEqual(4);
      const systemOrder = data.communications.find((c) => c.id === 'order_paid_ord_1');
      expect(systemOrder).toBeDefined();
      expect(systemOrder?.type).toBe('SYSTEM');
      expect(systemOrder?.text).toContain('25 000 XOF');

      const smsIn = data.communications.find((c) => c.id === 'sms_sms_log_1');
      expect(smsIn?.type).toBe('SMS_IN');
      expect(smsIn?.text).toBe('Bonjour, je suis intéressé par le pack Pro.');

      const smsOut = data.communications.find((c) => c.id === 'sms_sms_log_2');
      expect(smsOut?.type).toBe('SMS_OUT');
    });

    it('returns error when contact does not exist or access is unauthorized', async () => {
      mockContactFindFirst.mockResolvedValueOnce(null);

      const res = await fetchContactProfile360(orgId, 'c_unknown');

      expect(res.success).toBe(false);
      expect(res.error).toBe('Contact introuvable ou accès refusé.');
    });
  });

  describe('sendContactMessage', () => {
    it('sends an SMS message and revalidates /app/contacts path', async () => {
      mockContactFindFirst.mockResolvedValueOnce({
        id: contactId,
        organizationId: orgId,
        phone: '+2250123456789',
      });
      mockSendSmsForOrg.mockResolvedValueOnce({ ok: true, logId: 'log_abc' });

      const res = await sendContactMessage(orgId, contactId, 'SMS', 'Bienvenue sur Syncrolum');

      expect(res.success).toBe(true);
      expect(mockSendSmsForOrg).toHaveBeenCalledWith({
        organizationId: orgId,
        to: '+2250123456789',
        body: 'Bienvenue sur Syncrolum',
      });
      expect(mockRevalidatePath).toHaveBeenCalledWith('/app/contacts');
    });

    it('enqueues an Email job and Outbox event for EMAIL channel', async () => {
      mockContactFindFirst.mockResolvedValueOnce({
        id: contactId,
        organizationId: orgId,
        email: 'prospect@gmail.com',
      });
      mockEmailJobCreate.mockResolvedValueOnce({ id: 'job_1' });

      const res = await sendContactMessage(orgId, contactId, 'EMAIL', 'Voici votre devis');

      expect(res.success).toBe(true);
      expect(mockEmailJobCreate).toHaveBeenCalled();
      expect(mockEnqueueOutbox).toHaveBeenCalled();
      expect(mockRevalidatePath).toHaveBeenCalledWith('/app/contacts');
    });

    it('rejects sending when body is empty', async () => {
      const res = await sendContactMessage(orgId, contactId, 'SMS', '   ');

      expect(res.success).toBe(false);
      expect(res.error).toBe('Le corps du message ne peut pas être vide.');
      expect(mockSendSmsForOrg).not.toHaveBeenCalled();
    });

    it('rejects SMS when contact has no phone number', async () => {
      mockContactFindFirst.mockResolvedValueOnce({
        id: contactId,
        organizationId: orgId,
        phone: null,
      });

      const res = await sendContactMessage(orgId, contactId, 'SMS', 'Test message');

      expect(res.success).toBe(false);
      expect(res.error).toBe('Ce contact ne possède pas de numéro de téléphone.');
    });
  });

  describe('addContactTag', () => {
    it('appends tag atomically and revalidates path', async () => {
      mockContactFindFirst.mockResolvedValueOnce({
        id: contactId,
        organizationId: orgId,
        tags: ['VIP'],
      });
      mockContactUpdate.mockResolvedValueOnce({
        id: contactId,
        tags: ['VIP', 'Closing_Imminent'],
      });

      const res = await addContactTag(orgId, contactId, 'Closing_Imminent');

      expect(res.success).toBe(true);
      expect(res.tags).toEqual(['VIP', 'Closing_Imminent']);
      expect(mockContactUpdate).toHaveBeenCalledWith({
        where: { id: contactId },
        data: { tags: ['VIP', 'Closing_Imminent'] },
      });
      expect(mockRevalidatePath).toHaveBeenCalledWith('/app/contacts');
    });

    it('does not duplicate tag if already present', async () => {
      mockContactFindFirst.mockResolvedValueOnce({
        id: contactId,
        organizationId: orgId,
        tags: ['VIP'],
      });

      const res = await addContactTag(orgId, contactId, 'VIP');

      expect(res.success).toBe(true);
      expect(res.tags).toEqual(['VIP']);
      expect(mockContactUpdate).not.toHaveBeenCalled();
    });
  });

  describe('updateContactStage', () => {
    it('updates stage and revalidates path', async () => {
      mockContactFindFirst.mockResolvedValueOnce({
        id: contactId,
        organizationId: orgId,
        stage: 'LEAD',
      });
      mockContactUpdate.mockResolvedValueOnce({
        id: contactId,
        stage: 'CUSTOMER',
      });

      const res = await updateContactStage(orgId, contactId, 'CUSTOMER');

      expect(res.success).toBe(true);
      expect(res.stage).toBe('CUSTOMER');
      expect(mockContactUpdate).toHaveBeenCalledWith({
        where: { id: contactId },
        data: { stage: 'CUSTOMER' },
      });
      expect(mockRevalidatePath).toHaveBeenCalledWith('/app/contacts');
    });
  });
});
