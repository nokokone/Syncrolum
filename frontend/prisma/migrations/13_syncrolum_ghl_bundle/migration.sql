-- GHL 2026 bundle: TriggerLink + TriggerLinkClick + Snippet + SocialPost.
-- Three unrelated features kept in one migration since they ship together.

-- TriggerLink
CREATE TABLE "TriggerLink" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "destinationUrl" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "totalClicks" INTEGER NOT NULL DEFAULT 0,
    "uniqueClicks" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TriggerLink_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "TriggerLink_slug_key" ON "TriggerLink"("slug");
CREATE INDEX "TriggerLink_organizationId_idx" ON "TriggerLink"("organizationId");
ALTER TABLE "TriggerLink" ADD CONSTRAINT "TriggerLink_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

-- TriggerLinkClick
CREATE TABLE "TriggerLinkClick" (
    "id" TEXT NOT NULL,
    "triggerLinkId" TEXT NOT NULL,
    "contactId" TEXT,
    "ipHash" TEXT NOT NULL,
    "userAgent" TEXT,
    "referer" TEXT,
    "clickedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TriggerLinkClick_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "TriggerLinkClick_triggerLinkId_clickedAt_idx" ON "TriggerLinkClick"("triggerLinkId", "clickedAt");
CREATE INDEX "TriggerLinkClick_contactId_idx" ON "TriggerLinkClick"("contactId");
ALTER TABLE "TriggerLinkClick" ADD CONSTRAINT "TriggerLinkClick_triggerLinkId_fkey"
    FOREIGN KEY ("triggerLinkId") REFERENCES "TriggerLink"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

-- Snippet
CREATE TABLE "Snippet" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Snippet_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Snippet_organizationId_slug_key" ON "Snippet"("organizationId", "slug");
CREATE INDEX "Snippet_organizationId_idx" ON "Snippet"("organizationId");
ALTER TABLE "Snippet" ADD CONSTRAINT "Snippet_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

-- SocialPost
CREATE TABLE "SocialPost" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "caption" TEXT NOT NULL,
    "mediaUrls" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "linkUrl" TEXT,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "scheduledAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SocialPost_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SocialPost_organizationId_status_scheduledAt_idx" ON "SocialPost"("organizationId", "status", "scheduledAt");
ALTER TABLE "SocialPost" ADD CONSTRAINT "SocialPost_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
