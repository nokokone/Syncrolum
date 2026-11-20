export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import crypto from 'node:crypto';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

const IndexRagSchema = z.object({
  agentId: z.string().optional(),
});

function computeHash(content: string): string {
  return crypto.createHash('sha256').update(content).digest('hex');
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    // 1. Récupère le Course scopé sur organizationId
    const course = await prisma.course.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        modules: {
          orderBy: { position: 'asc' },
          include: {
            lessons: {
              orderBy: { position: 'asc' },
            },
          },
        },
      },
    });

    if (!course) {
      return NextResponse.json(
        { error: 'NOT_FOUND', message: 'Formation introuvable.' },
        { status: 404 },
      );
    }

    let body: unknown = {};
    try {
      body = await req.json();
    } catch {
      // Body optionnel
    }
    const parsed = IndexRagSchema.safeParse(body);
    const specificAgentId = parsed.success ? parsed.data.agentId : undefined;

    // 2. Dossier RAG dédié : Recherche ou crée le KnowledgeFolder
    const folderName = `Formation : ${course.title}`;
    let folder = await prisma.knowledgeFolder.findFirst({
      where: {
        organizationId: auth.organizationId,
        name: folderName,
      },
    });

    if (!folder) {
      folder = await prisma.knowledgeFolder.create({
        data: {
          organizationId: auth.organizationId,
          name: folderName,
        },
      });
    }

    // 3. Liaison automatique au Coach Duplication (TRAINING)
    const targetAgents = await prisma.aiAgent.findMany({
      where: {
        organizationId: auth.organizationId,
        ...(specificAgentId ? { id: specificAgentId } : { role: 'TRAINING' }),
      },
      select: { id: true, name: true },
    });

    for (const agent of targetAgents) {
      await prisma.agentKnowledgeAccess.upsert({
        where: {
          agentId_folderId: {
            agentId: agent.id,
            folderId: folder.id,
          },
        },
        update: {},
        create: {
          agentId: agent.id,
          folderId: folder.id,
        },
      });
    }

    // 4. Enfilement asynchrone par leçon (avec contrôle d'idempotence via contentHash)
    let queuedDocumentsCount = 0;

    for (const mod of course.modules) {
      for (const lesson of mod.lessons) {
        // A. Vidéo YouTube
        if (lesson.videoProvider === 'YOUTUBE' && lesson.videoUrl && lesson.videoUrl.trim()) {
          const videoUrl = lesson.videoUrl.trim();
          const hash = computeHash(`YOUTUBE:${videoUrl}`);
          const docTitle = `${mod.title} - ${lesson.title} (Vidéo)`;

          const existingDoc = await prisma.knowledgeDocument.findFirst({
            where: {
              organization_id: auth.organizationId,
              folderId: folder.id,
              sourceUrl: videoUrl,
            },
          });

          if (!existingDoc || existingDoc.contentHash !== hash) {
            let docId = existingDoc?.id;
            if (existingDoc) {
              await prisma.knowledgeDocument.update({
                where: { id: existingDoc.id },
                data: {
                  title: docTitle,
                  status: 'QUEUED',
                  contentHash: hash,
                  errorMessage: null,
                },
              });
            } else {
              const created = await prisma.knowledgeDocument.create({
                data: {
                  organization_id: auth.organizationId,
                  title: docTitle,
                  type: 'YOUTUBE',
                  sourceType: 'YOUTUBE',
                  sourceUrl: videoUrl,
                  folderId: folder.id,
                  contentHash: hash,
                  status: 'QUEUED',
                },
              });
              docId = created.id;
            }

            if (docId) {
              await prisma.outboxEvent.create({
                data: {
                  kind: 'KNOWLEDGE_INGESTION_REQUESTED',
                  payload: {
                    documentId: docId,
                    organizationId: auth.organizationId,
                    folderId: folder.id,
                    sourceType: 'YOUTUBE',
                    sourceUrl: videoUrl,
                    title: docTitle,
                  },
                  status: 'PENDING',
                },
              });
              queuedDocumentsCount++;
            }
          }
        }

        // B. Contenu textuel / Scripts Markdown
        if (lesson.contentMd && lesson.contentMd.trim()) {
          const content = lesson.contentMd.trim();
          const hash = computeHash(`TXT:${content}`);
          const docTitle = `${mod.title} - ${lesson.title}`;

          const existingDoc = await prisma.knowledgeDocument.findFirst({
            where: {
              organization_id: auth.organizationId,
              folderId: folder.id,
              title: docTitle,
              sourceType: 'TXT',
            },
          });

          if (!existingDoc || existingDoc.contentHash !== hash) {
            let docId = existingDoc?.id;
            if (existingDoc) {
              await prisma.knowledgeDocument.update({
                where: { id: existingDoc.id },
                data: {
                  status: 'QUEUED',
                  contentHash: hash,
                  errorMessage: null,
                },
              });
            } else {
              const created = await prisma.knowledgeDocument.create({
                data: {
                  organization_id: auth.organizationId,
                  title: docTitle,
                  type: 'TXT',
                  sourceType: 'TXT',
                  folderId: folder.id,
                  contentHash: hash,
                  status: 'QUEUED',
                },
              });
              docId = created.id;
            }

            if (docId) {
              await prisma.outboxEvent.create({
                data: {
                  kind: 'KNOWLEDGE_INGESTION_REQUESTED',
                  payload: {
                    documentId: docId,
                    organizationId: auth.organizationId,
                    folderId: folder.id,
                    sourceType: 'TXT',
                    title: docTitle,
                    text: content,
                  },
                  status: 'PENDING',
                },
              });
              queuedDocumentsCount++;
            }
          }
        }
      }
    }

    return NextResponse.json(
      {
        folderId: folder.id,
        queuedDocumentsCount,
        linkedAgentsCount: targetAgents.length,
        message: `${queuedDocumentsCount} document(s) envoyé(s) au cerveau du Coach Duplication (indexation en cours).`,
      },
      { status: 202 },
    );
  });
}
