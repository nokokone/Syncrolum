import { prisma } from '@/lib/server/prisma';
import { log } from '@/lib/server/observability/log';
import { decryptTokens } from './crypto';
import { requireSocialProvider } from './registry';
import { SocialPublishError } from './types';

/**
 * Publish a SocialPost: resolves the active SocialConnection for the post's
 * platform (or uses the pinned connectionId), decrypts tokens, calls the
 * provider adapter, and updates the post row atomically.
 *
 * Idempotency: if the post already has a providerPostId we return success
 * without re-publishing. Status transitions:
 *   DRAFT/SCHEDULED/FAILED → PUBLISHING → PUBLISHED | FAILED
 */
export async function publishSocialPost(postId: string): Promise<
  | {
      ok: true;
      providerPostId: string;
    }
  | { ok: false; error: string; retryable: boolean }
> {
  const post = await prisma.socialPost.findUnique({ where: { id: postId } });
  if (!post) return { ok: false, error: 'POST_NOT_FOUND', retryable: false };
  if (post.status === 'PUBLISHED' && post.providerPostId) {
    return { ok: true, providerPostId: post.providerPostId };
  }

  // Resolve connection: pinned, or first active for the platform.
  const connection = post.connectionId
    ? await prisma.socialConnection.findFirst({
        where: {
          id: post.connectionId,
          organizationId: post.organizationId,
          isActive: true,
        },
      })
    : await prisma.socialConnection.findFirst({
        where: {
          organizationId: post.organizationId,
          platform: post.platform,
          isActive: true,
        },
        orderBy: { createdAt: 'asc' },
      });

  if (!connection) {
    await prisma.socialPost.update({
      where: { id: postId },
      data: {
        status: 'FAILED',
        errorMessage: `Aucun compte ${post.platform} connecté actif.`,
        publishAttempts: { increment: 1 },
      },
    });
    return { ok: false, error: 'NO_CONNECTION', retryable: false };
  }

  // Atomic claim: flip to PUBLISHING to prevent concurrent publishes.
  const claimed = await prisma.socialPost.updateMany({
    where: {
      id: postId,
      status: { in: ['DRAFT', 'SCHEDULED', 'FAILED'] },
    },
    data: {
      status: 'PUBLISHING',
      connectionId: connection.id,
      publishAttempts: { increment: 1 },
    },
  });
  if (claimed.count === 0) {
    return { ok: false, error: 'ALREADY_PUBLISHING', retryable: false };
  }

  try {
    const provider = requireSocialProvider(post.platform);
    const tokens = decryptTokens(connection.tokensEnc);
    const result = await provider.publish({
      caption: post.caption,
      mediaUrls: post.mediaUrls,
      linkUrl: post.linkUrl,
      tokens,
      accountId: connection.accountId,
      pageId: connection.pageId,
    });

    await prisma.$transaction([
      prisma.socialPost.update({
        where: { id: postId },
        data: {
          status: 'PUBLISHED',
          publishedAt: new Date(),
          providerPostId: result.providerPostId,
          errorMessage: null,
        },
      }),
      prisma.socialConnection.update({
        where: { id: connection.id },
        data: {
          totalPublished: { increment: 1 },
          lastPublishAt: new Date(),
        },
      }),
    ]);

    log.info('social.publish.success', {
      postId,
      platform: post.platform,
      providerPostId: result.providerPostId,
    });
    return { ok: true, providerPostId: result.providerPostId };
  } catch (err) {
    const msg =
      err instanceof SocialPublishError
        ? err.message
        : err instanceof Error
          ? err.message
          : String(err);
    const retryable = err instanceof SocialPublishError ? err.retryable : true;

    await prisma.$transaction([
      prisma.socialPost.update({
        where: { id: postId },
        data: { status: 'FAILED', errorMessage: msg.slice(0, 1000) },
      }),
      prisma.socialConnection.update({
        where: { id: connection.id },
        data: {
          totalFailed: { increment: 1 },
          lastErrorAt: new Date(),
          lastErrorMessage: msg.slice(0, 500),
        },
      }),
    ]);
    log.warn('social.publish.failed', { postId, platform: post.platform, error: msg });
    return { ok: false, error: msg, retryable };
  }
}

/**
 * Drain SCHEDULED posts whose scheduledAt has elapsed. Called from the
 * /api/cron/social-publish-drain cron (every minute).
 */
export async function drainScheduledSocialPosts(batchSize = 25): Promise<{
  processed: number;
  succeeded: number;
  failed: number;
}> {
  const now = new Date();
  const candidates = await prisma.socialPost.findMany({
    where: {
      status: 'SCHEDULED',
      scheduledAt: { lte: now, not: null },
    },
    orderBy: { scheduledAt: 'asc' },
    take: batchSize,
    select: { id: true },
  });

  let succeeded = 0;
  let failed = 0;
  for (const c of candidates) {
    const r = await publishSocialPost(c.id);
    if (r.ok) succeeded++;
    else failed++;
  }
  return { processed: candidates.length, succeeded, failed };
}
