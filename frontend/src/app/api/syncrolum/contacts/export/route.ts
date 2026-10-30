// GET /api/syncrolum/contacts/export - stream a CSV of all contacts of
// the caller's organization. One row per contact with the core fields
// plus any CustomField definitions as columns.
//
// Output is small enough to buffer in memory - a Syncrolum org with
// 100k contacts would need ~5MB; well under the Next route limit. If/when
// that becomes an issue, swap to a Readable stream.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../../_helpers';

// CSV escape: wrap in double quotes if the value contains a comma, newline,
// or double quote. Double-quotes inside are escaped by doubling them (RFC 4180).
function csvEscape(v: unknown): string {
  if (v == null) return '';
  const s = typeof v === 'string' ? v : String(v);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const [contacts, customFields] = await Promise.all([
      prisma.contact.findMany({
        where: { organizationId: auth.organizationId },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.customField
        .findMany({
          where: { organizationId: auth.organizationId },
          orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
          select: { slug: true, label: true, type: true },
        })
        .catch(() => []),
    ]);

    const header = [
      'id',
      'firstName',
      'lastName',
      'email',
      'phone',
      'company',
      'jobTitle',
      'stage',
      'tags',
      'source',
      'notes',
      'createdAt',
      ...customFields.map((cf) => `cf_${cf.slug}`),
    ];

    const rows = contacts.map((c) => {
      const cfMap = (c.customFields as Record<string, unknown> | null) ?? {};
      return [
        c.id,
        c.firstName,
        c.lastName,
        c.email,
        c.phone,
        c.company,
        c.jobTitle,
        c.stage,
        (c.tags ?? []).join(';'),
        c.source,
        c.notes,
        c.createdAt.toISOString(),
        ...customFields.map((cf) => cfMap[cf.slug] ?? ''),
      ]
        .map(csvEscape)
        .join(',');
    });

    const csv = [header.map(csvEscape).join(','), ...rows].join('\r\n');
    const filename = `contacts-syncrolum-${new Date().toISOString().slice(0, 10)}.csv`;

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  });
}
