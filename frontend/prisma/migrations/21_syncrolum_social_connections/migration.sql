-- Social Planner → 100% functional: OAuth connections to Facebook / Instagram /
-- LinkedIn, with real publish via the platforms' APIs (no more "mark as
-- published manually" MVP). Tokens are encrypted at rest with ENCRYPTION_KEY.

CREATE TABLE "SocialConnection" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "accountName" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "pageId" TEXT,
    "tokensEnc" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3),
    "scopes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "totalPublished" INTEGER NOT NULL DEFAULT 0,
    "totalFailed" INTEGER NOT NULL DEFAULT 0,
    "lastPublishAt" TIMESTAMP(3),
    "lastErrorAt" TIMESTAMP(3),
    "lastErrorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SocialConnection_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SocialConnection_organizationId_platform_accountId_key"
    ON "SocialConnection"("organizationId", "platform", "accountId");
CREATE INDEX "SocialConnection_organizationId_isActive_idx"
    ON "SocialConnection"("organizationId", "isActive");
ALTER TABLE "SocialConnection" ADD CONSTRAINT "SocialConnection_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

-- Extend SocialPost with publish-tracking fields.
ALTER TABLE "SocialPost"
    ADD COLUMN "providerPostId" TEXT,
    ADD COLUMN "errorMessage" TEXT,
    ADD COLUMN "publishAttempts" INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN "connectionId" TEXT;

ALTER TABLE "SocialPost" ADD CONSTRAINT "SocialPost_connectionId_fkey"
    FOREIGN KEY ("connectionId") REFERENCES "SocialConnection"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
