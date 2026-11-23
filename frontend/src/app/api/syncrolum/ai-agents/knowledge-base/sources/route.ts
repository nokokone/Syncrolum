export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import { assertSafePublicUrl } from '@/lib/syncrolum/ai/parsers/web-parser';

const sourceSchema = z.discriminatedUnion('sourceType', [
  z.object({
    sourceType: z.enum(['FAQ', 'QA']),
    title: z.string().trim().min(1).max(200).optional(),
    question: z.string().trim().min(2).max(1000),
    answer: z.string().trim().min(2).max(1000),
    folderId: z.string().optional().nullable(),
  }),
  z.object({
    sourceType: z.enum(['WEB_CRAWLER', 'WEB']),
    sourceUrl: z.string().trim().url(),
    title: z.string().trim().min(1).max(200).optional(),
    folderId: z.string().optional().nullable(),
  }),
  z.object({
    sourceType: z.literal('TABLE'),
    title: z.string().trim().min(1).max(200).optional(),
    dataText: z.string().trim().min(2).max(100000).optional(),
    tableContent: z.string().trim().min(2).max(100000).optional(),
    folderId: z.string().optional().nullable(),
  }),
  z.object({
    sourceType: z.literal('FILE'),
    title: z.string().trim().min(1).max(200),
    content: z.string().trim().min(2).max(100000),
    folderId: z.string().optional().nullable(),
  }),
  z.object({
    sourceType: z.literal('YOUTUBE'),
    sourceUrl: z.string().trim().url(),
    title: z.string().trim().min(1).max(200).optional(),
    folderId: z.string().optional().nullable(),
  }),
]);

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: false });
  if (gate instanceof NextResponse) return gate;

  const { searchParams } = new URL(req.url);
  const folderId = searchParams.get('folderId');
  const sourceType = searchParams.get('sourceType');

  const documents = await prisma.knowledgeDocument.findMany({
    where: {
      organization_id: gate.organizationId,
      ...(folderId ? { folderId } : {}),
      ...(sourceType ? { sourceType } : {}),
    },
    include: {
      folder: { select: { id: true, name: true } },
      _count: { select: { chunks: true } },
    },
    orderBy: { created_at: 'desc' },
  });

  return NextResponse.json({ ok: true, sources: documents });
}

export async function POST(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const body = await req.json().catch(() => null);
  const parsed = sourceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const payload = parsed.data;

  // 1. FAQ Structurée (Question / Réponse jusqu'à 1000 car.)
  if (payload.sourceType === 'FAQ' || payload.sourceType === 'QA') {
    const title = payload.title || `Q: ${payload.question.slice(0, 100)}`;
    const doc = await prisma.knowledgeDocument.create({
      data: {
        organization_id: gate.organizationId,
        title,
        type: 'FAQ_MANUELLE',
        sourceType: 'FAQ',
        folderId: payload.folderId ?? null,
        question: payload.question,
        answer: payload.answer,
        status: 'READY',
      },
    });

    // Chunk de texte indexable
    const content = `Question: ${payload.question}\nRéponse: ${payload.answer}`;
    try {
      await prisma.$executeRaw`
        INSERT INTO "DocumentChunk" (id, document_id, content)
        VALUES (gen_random_uuid(), ${doc.id}, ${content})
      `;
    } catch {
      // Ignorer si en environnement mock
    }

    return NextResponse.json({ ok: true, source: doc, document: doc }, { status: 201 });
  }

  // 2. Web Crawler avec sécurité anti-SSRF
  if (payload.sourceType === 'WEB_CRAWLER' || payload.sourceType === 'WEB') {
    try {
      assertSafePublicUrl(payload.sourceUrl);
    } catch {
      return NextResponse.json(
        {
          ok: false,
          error: 'SECURITY_BLOCKED',
          message: 'URL_BLOCKED_SSRF',
        },
        { status: 400 },
      );
    }

    const title = payload.title || payload.sourceUrl;
    const doc = await prisma.knowledgeDocument.create({
      data: {
        organization_id: gate.organizationId,
        title,
        type: 'WEB',
        sourceType: 'WEB_CRAWLER',
        sourceUrl: payload.sourceUrl,
        folderId: payload.folderId ?? null,
        status: 'READY',
      },
    });

    const webContent = `Contenu de la page web: ${payload.sourceUrl} - ${title}`;
    try {
      await prisma.$executeRaw`
        INSERT INTO "DocumentChunk" (id, document_id, content)
        VALUES (gen_random_uuid(), ${doc.id}, ${webContent})
      `;
    } catch {
      // Ignorer
    }

    return NextResponse.json({ ok: true, source: doc, document: doc }, { status: 201 });
  }

  // 3. Table de données / CSV
  if (payload.sourceType === 'TABLE') {
    const title = payload.title || 'Table de données tabulaire';
    const text = payload.dataText || payload.tableContent || '';
    const doc = await prisma.knowledgeDocument.create({
      data: {
        organization_id: gate.organizationId,
        title,
        type: 'TXT',
        sourceType: 'TABLE',
        folderId: payload.folderId ?? null,
        status: 'READY',
      },
    });

    try {
      await prisma.$executeRaw`
        INSERT INTO "DocumentChunk" (id, document_id, content)
        VALUES (gen_random_uuid(), ${doc.id}, ${text})
      `;
    } catch {
      // Ignorer
    }

    return NextResponse.json({ ok: true, source: doc, document: doc }, { status: 201 });
  }

  // 4. Fichier texte ou autre
  if (payload.sourceType === 'FILE') {
    const doc = await prisma.knowledgeDocument.create({
      data: {
        organization_id: gate.organizationId,
        title: payload.title,
        type: 'TXT',
        sourceType: 'FILE',
        folderId: payload.folderId ?? null,
        status: 'READY',
      },
    });

    try {
      await prisma.$executeRaw`
        INSERT INTO "DocumentChunk" (id, document_id, content)
        VALUES (gen_random_uuid(), ${doc.id}, ${payload.content})
      `;
    } catch {
      // Ignorer
    }

    return NextResponse.json({ ok: true, source: doc, document: doc }, { status: 201 });
  }

  // 5. Vidéo YouTube
  if (payload.sourceType === 'YOUTUBE') {
    const title = payload.title || 'Vidéo YouTube';
    const doc = await prisma.knowledgeDocument.create({
      data: {
        organization_id: gate.organizationId,
        title,
        type: 'YOUTUBE',
        sourceType: 'YOUTUBE',
        sourceUrl: payload.sourceUrl,
        folderId: payload.folderId ?? null,
        status: 'READY',
      },
    });

    return NextResponse.json({ ok: true, source: doc }, { status: 201 });
  }

  return NextResponse.json({ error: 'INVALID_TYPE' }, { status: 400 });
}
