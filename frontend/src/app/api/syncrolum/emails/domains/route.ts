import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { getExpectedDnsRecords } from '@/lib/syncrolum/emails/dns-verifier';

export const runtime = 'nodejs';

const CreateDomainSchema = z.object({
  domain: z
    .string()
    .trim()
    .toLowerCase()
    .refine(
      (val) =>
        /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/.test(val),
      {
        message: 'Nom de domaine invalide (ex: mail.mondomaine.com)',
      },
    ),
});

export async function GET(req: NextRequest) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const ctx = await requireUserAndOrg(req, { needCsrf: false });
    if (ctx instanceof NextResponse) return ctx;

    const domains = await prisma.emailDomain.findMany({
      where: { organizationId: ctx.organizationId },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      domains: domains.map((d) => ({
        id: d.id,
        domain: d.domain,
        status: d.status,
        dkimSelector: d.dkimSelector,
        spfVerified: d.spfVerified,
        dkimVerified: d.dkimVerified,
        dmarcVerified: d.dmarcVerified,
        verifiedAt: d.verifiedAt ? d.verifiedAt.toISOString() : null,
        createdAt: d.createdAt.toISOString(),
        expectedRecords: getExpectedDnsRecords(d.domain, d.dkimSelector).map((rec) => {
          let configured = false;
          if (rec.purpose === 'SPF') configured = d.spfVerified;
          if (rec.purpose === 'DKIM') configured = d.dkimVerified;
          if (rec.purpose === 'DMARC') configured = d.dmarcVerified;
          return { ...rec, isConfigured: configured };
        }),
      })),
    });
  });
}

export async function POST(req: NextRequest) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const ctx = await requireUserAndOrg(req, { needCsrf: false });
    if (ctx instanceof NextResponse) return ctx;

    const body = await req.json().catch(() => null);
    const parsed = CreateDomainSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    const { domain } = parsed.data;

    // Vérifie si déjà existant
    const existing = await prisma.emailDomain.findUnique({
      where: {
        organizationId_domain: {
          organizationId: ctx.organizationId,
          domain,
        },
      },
    });

    if (existing) {
      return NextResponse.json(
        {
          error: 'DOMAIN_ALREADY_EXISTS',
          message: 'Ce domaine est déjà enregistré dans votre compte.',
        },
        { status: 409 },
      );
    }

    const dkimSelector = 'syncrolum';
    const created = await prisma.emailDomain.create({
      data: {
        organizationId: ctx.organizationId,
        domain,
        dkimSelector,
        status: 'PENDING',
      },
    });

    const expectedRecords = getExpectedDnsRecords(domain, dkimSelector);

    return NextResponse.json({
      ok: true,
      domain: {
        id: created.id,
        domain: created.domain,
        status: created.status,
        dkimSelector: created.dkimSelector,
        spfVerified: created.spfVerified,
        dkimVerified: created.dkimVerified,
        dmarcVerified: created.dmarcVerified,
        expectedRecords,
        createdAt: created.createdAt.toISOString(),
      },
    });
  });
}
