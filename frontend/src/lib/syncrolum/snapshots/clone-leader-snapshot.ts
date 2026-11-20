import { prisma } from '@/lib/server/prisma';
import { Prisma } from '@prisma/client';

export class LeaderSnapshotError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status = 400) {
    super(message);
    this.name = 'LeaderSnapshotError';
    this.code = code;
    this.status = status;
  }
}

export interface CloneLeaderSnapshotParams {
  shareCode: string;
  targetOrganizationId: string;
}

export interface CloneLeaderSnapshotResult {
  ok: true;
  snapshot: {
    id: string;
    name: string;
    shareCode: string;
    sourceOrgName: string;
  };
  summary: {
    clonedFunnels: number;
    clonedAgents: number;
    clonedFolders: number;
    clonedCourses: number;
  };
}

export async function cloneLeaderSnapshot({
  shareCode,
  targetOrganizationId,
}: CloneLeaderSnapshotParams): Promise<CloneLeaderSnapshotResult> {
  const normalizedCode = shareCode.trim().toUpperCase();

  const snapshot = await prisma.leaderSnapshot.findUnique({
    where: { shareCode: normalizedCode },
    include: {
      organization: {
        select: { id: true, name: true, slug: true },
      },
    },
  });

  if (!snapshot || !snapshot.isActive) {
    throw new LeaderSnapshotError(
      'SNAPSHOT_NOT_FOUND',
      'Code de duplication introuvable ou inactif.',
      404,
    );
  }

  if (snapshot.organizationId === targetOrganizationId) {
    throw new LeaderSnapshotError(
      'CANNOT_CLONE_OWN_ORG',
      'Vous ne pouvez pas dupliquer votre propre organisation.',
      422,
    );
  }

  const sourceOrgId = snapshot.organizationId;

  const resultSummary = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    let clonedFunnels = 0;
    let clonedAgents = 0;
    let clonedFolders = 0;
    let clonedCourses = 0;

    // ─────────────────────────────────────────────────────────────────────────
    // 1. CLONAGE DES FORMATIONS (Courses, Modules, Lessons)
    // ─────────────────────────────────────────────────────────────────────────
    const courseIdMap = new Map<string, string>();

    if (snapshot.includeCourses) {
      const sourceCourses = await tx.course.findMany({
        where: { organizationId: sourceOrgId },
        include: {
          modules: {
            include: { lessons: { orderBy: { position: 'asc' } } },
            orderBy: { position: 'asc' },
          },
        },
      });

      for (const sc of sourceCourses) {
        // Resolve slug collision in target organization
        let targetSlug = sc.slug;
        const existingSlug = await tx.course.findUnique({
          where: {
            organizationId_slug: {
              organizationId: targetOrganizationId,
              slug: targetSlug,
            },
          },
        });

        if (existingSlug) {
          targetSlug = `${sc.slug}-${Date.now().toString(36).slice(-4)}`;
        }

        const newCourse = await tx.course.create({
          data: {
            organizationId: targetOrganizationId,
            slug: targetSlug,
            title: sc.title,
            description: sc.description,
            thumbnailUrl: sc.thumbnailUrl,
            accessType: sc.accessType,
            priceXof: sc.priceXof,
            requiredTag: sc.requiredTag,
            isPublished: sc.isPublished,
          },
        });

        courseIdMap.set(sc.id, newCourse.id);
        clonedCourses++;

        for (const mod of sc.modules) {
          const newMod = await tx.courseModule.create({
            data: {
              courseId: newCourse.id,
              title: mod.title,
              position: mod.position,
            },
          });

          for (const les of mod.lessons) {
            await tx.lesson.create({
              data: {
                moduleId: newMod.id,
                title: les.title,
                position: les.position,
                videoProvider: les.videoProvider,
                videoUrl: les.videoUrl,
                durationSec: les.durationSec,
                contentMd: les.contentMd,
                attachmentUrl: les.attachmentUrl,
                isFreePreview: les.isFreePreview,
              },
            });
          }
        }
      }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 2. CLONAGE DES TUNNELS DE VENTE (Funnels, Steps, Offers)
    // ─────────────────────────────────────────────────────────────────────────
    if (snapshot.includeFunnels) {
      const sourceFunnels = await tx.funnel.findMany({
        where: { organizationId: sourceOrgId, status: { not: 'ARCHIVED' } },
        include: {
          steps: {
            include: { offers: true },
            orderBy: { position: 'asc' },
          },
        },
      });

      for (const sf of sourceFunnels) {
        // Ensure slug uniqueness in target organization
        let targetSlug = sf.slug;
        const existingFunnelSlug = await tx.funnel.findFirst({
          where: { organizationId: targetOrganizationId, slug: targetSlug },
        });

        if (existingFunnelSlug) {
          targetSlug = `${sf.slug}-${Date.now().toString(36).slice(-4)}`;
        }

        const newFunnel = await tx.funnel.create({
          data: {
            organizationId: targetOrganizationId,
            name: `${sf.name} (Dupliqué)`,
            slug: targetSlug,
            type: sf.type,
            status: 'DRAFT', // Clone starts in DRAFT so the downline can inspect before publishing
            settings: sf.settings ?? Prisma.DbNull,
          },
        });

        clonedFunnels++;

        // Map old step IDs to new step IDs for conditional nextStepId/altStepId routing
        const stepIdMap = new Map<string, string>();
        const stepRoutingPending: Array<{
          newStepId: string;
          originalNextStepId: string | null;
          originalAltStepId: string | null;
        }> = [];

        // First pass: create steps and offers
        for (const st of sf.steps) {
          const newStep = await tx.funnelStep.create({
            data: {
              funnelId: newFunnel.id,
              name: st.name,
              slug: st.slug,
              stepType: st.stepType,
              position: st.position,
              contentJson: (st.contentJson ?? []) as Prisma.InputJsonValue,
              abTestEnabled: false,
              variantBJson: st.variantBJson
                ? (st.variantBJson as Prisma.InputJsonValue)
                : Prisma.JsonNull,
              abSplitPercent: st.abSplitPercent,
            },
          });

          stepIdMap.set(st.id, newStep.id);
          stepRoutingPending.push({
            newStepId: newStep.id,
            originalNextStepId: st.nextStepId,
            originalAltStepId: st.altStepId,
          });

          // Clone offers for this step
          for (const off of st.offers) {
            const remappedCourseId = off.courseId ? (courseIdMap.get(off.courseId) ?? null) : null;
            await tx.funnelOffer.create({
              data: {
                stepId: newStep.id,
                offerType: off.offerType,
                title: off.title,
                description: off.description,
                priceXof: off.priceXof,
                billingCycle: off.billingCycle ?? 'ONE_TIME',
                applyTag: off.applyTag,
                courseId: remappedCourseId,
              },
            });
          }
        }

        // Second pass: remap conditional routing (nextStepId / altStepId)
        for (const pending of stepRoutingPending) {
          const resolvedNextStepId = pending.originalNextStepId
            ? (stepIdMap.get(pending.originalNextStepId) ?? null)
            : null;
          const resolvedAltStepId = pending.originalAltStepId
            ? (stepIdMap.get(pending.originalAltStepId) ?? null)
            : null;

          if (resolvedNextStepId || resolvedAltStepId) {
            await tx.funnelStep.update({
              where: { id: pending.newStepId },
              data: {
                ...(resolvedNextStepId ? { nextStepId: resolvedNextStepId } : {}),
                ...(resolvedAltStepId ? { altStepId: resolvedAltStepId } : {}),
              },
            });
          }
        }
      }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 3. CLONAGE DE LA BASE DE CONNAISSANCES RAG & AGENTS IA
    // ─────────────────────────────────────────────────────────────────────────
    const folderIdMap = new Map<string, string>();

    if (snapshot.includeAgents) {
      const sourceFolders = await tx.knowledgeFolder.findMany({
        where: { organizationId: sourceOrgId },
        include: {
          documents: true,
        },
      });

      for (const fold of sourceFolders) {
        const newFolder = await tx.knowledgeFolder.create({
          data: {
            organizationId: targetOrganizationId,
            name: fold.name,
          },
        });

        folderIdMap.set(fold.id, newFolder.id);
        clonedFolders++;

        for (const doc of fold.documents) {
          const newDoc = await tx.knowledgeDocument.create({
            data: {
              organization_id: targetOrganizationId,
              title: doc.title,
              type: doc.type,
              sourceType: doc.sourceType,
              sourceUrl: doc.sourceUrl,
              status: 'READY',
              folderId: newFolder.id,
              contentHash: doc.contentHash,
            },
          });

          // Duplicate chunks via raw SQL to copy pgvector embeddings directly without re-encoding
          await tx.$executeRawUnsafe(
            `INSERT INTO "DocumentChunk" ("id", "document_id", "content", "embedding")
             SELECT gen_random_uuid(), '${newDoc.id}', "content", "embedding"
             FROM "DocumentChunk"
             WHERE "document_id" = '${doc.id}'`,
          );
        }
      }

      // Clone AI Agents
      const sourceAgents = await tx.aiAgent.findMany({
        where: { organizationId: sourceOrgId, isActive: true },
        include: {
          folderAccess: true,
        },
      });

      for (const ag of sourceAgents) {
        const newAgent = await tx.aiAgent.create({
          data: {
            organizationId: targetOrganizationId,
            name: `${ag.name} (Dupliqué)`,
            role: ag.role,
            modelProvider: ag.modelProvider,
            modelId: ag.modelId,
            systemPrompt: ag.systemPrompt,
            tone: ag.tone,
            ragThreshold: ag.ragThreshold,
            allowedTools: ag.allowedTools,
            isActive: true,
          },
        });

        clonedAgents++;

        // Remap folder access
        for (const fa of ag.folderAccess) {
          const remappedFolderId = folderIdMap.get(fa.folderId);
          if (remappedFolderId) {
            await tx.agentKnowledgeAccess.create({
              data: {
                agentId: newAgent.id,
                folderId: remappedFolderId,
              },
            });
          }
        }
      }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 4. INCÉMENTATION DU COMPTEUR DE DUPLICATION DU LEADER
    // ─────────────────────────────────────────────────────────────────────────
    await tx.leaderSnapshot.update({
      where: { id: snapshot.id },
      data: { cloneCount: { increment: 1 } },
    });

    return {
      clonedFunnels,
      clonedAgents,
      clonedFolders,
      clonedCourses,
    };
  });

  return {
    ok: true,
    snapshot: {
      id: snapshot.id,
      name: snapshot.name,
      shareCode: snapshot.shareCode,
      sourceOrgName: snapshot.organization.name,
    },
    summary: resultSummary,
  };
}
