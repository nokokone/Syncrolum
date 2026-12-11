export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';
import { assertSafePublicUrl } from '@/lib/syncrolum/ai/parsers/web-parser';
import { YoutubeParser } from '@/lib/syncrolum/ai/parsers/youtube-parser';
import { log } from '@/lib/server/observability/log';

const PostSourceSchema = z.object({
  sourceType: z.enum(['WEB', 'YOUTUBE']),
  sourceUrl: z.string().trim().url(),
  title: z.string().trim().min(1).max(200).optional(),
  folderId: z.string().optional(),
});

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const resolved = await requireUserAndOrg(req, { needCsrf: true });
    if (resolved instanceof NextResponse) return resolved;

    const json = await req.json().catch(() => null);
    const parsed = PostSourceSchema.safeParse(json);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400, 'Format de requête de source invalide.');
    }

    const { sourceType, sourceUrl, folderId } = parsed.data;

    // Validation de sécurité spécifique
    if (sourceType === 'WEB') {
      try {
        assertSafePublicUrl(sourceUrl);
      } catch (err) {
        return jsonError(
          'SECURITY_BLOCKED',
          400,
          err instanceof Error ? err.message : 'URL non autorisée',
        );
      }
    } else if (sourceType === 'YOUTUBE') {
      const videoId = YoutubeParser.extractVideoId(sourceUrl);
      if (!videoId) {
        return jsonError(
          'INVALID_YOUTUBE_URL',
          400,
          'URL YouTube non valide (identifiant vidéo introuvable).',
        );
      }
    }

    const title = parsed.data.title || (sourceType === 'YOUTUBE' ? 'Vidéo YouTube' : sourceUrl);

    try {
      const doc = await prisma.knowledgeDocument.create({
        data: {
          organization_id: resolved.organizationId,
          title,
          type: sourceType,
          sourceType,
          sourceUrl,
          status: 'QUEUED',
          ...(folderId ? { folderId } : {}),
        },
      });

      // Émission de l'événement Outbox pour ingestion asynchrone par worker
      await prisma.outboxEvent.create({
        data: {
          kind: 'KNOWLEDGE_INGESTION_REQUESTED',
          payload: {
            documentId: doc.id,
            organizationId: resolved.organizationId,
            title,
            rawText: '', // Sera extrait de façon asynchrone par le parser
            sourceType,
            sourceUrl,
            ...(folderId ? { folderId } : {}),
          },
          status: 'PENDING',
        },
      });

      log.info("[Knowledge Source API] Source mise en file d'attente", {
        documentId: doc.id,
        sourceType,
        sourceUrl,
        organizationId: resolved.organizationId,
      });

      return NextResponse.json(
        {
          ok: true,
          documentId: doc.id,
          status: 'QUEUED',
          message: 'Source enregistrée et programmée pour ingestion asynchrone.',
        },
        { status: 201 },
      );
    } catch (err) {
      log.error("[Knowledge Source API] Échec de mise en file d'attente", {
        err,
        organizationId: resolved.organizationId,
      });
      return jsonError('QUEUE_FAILED', 500, "Impossible d'enregistrer la source d'ingestion.");
    }
  });
}
