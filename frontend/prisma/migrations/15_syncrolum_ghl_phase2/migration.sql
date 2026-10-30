-- GHL phase 2: CountdownTimer, BrandBoard, Affiliate, AffiliateCommission.

-- CountdownTimer
CREATE TABLE "CountdownTimer" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'FIXED',
    "targetAt" TIMESTAMP(3),
    "evergreenMinutes" INTEGER,
    "onExpire" TEXT NOT NULL DEFAULT 'HIDE',
    "expireMessage" TEXT,
    "redirectUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CountdownTimer_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "CountdownTimer_organizationId_idx" ON "CountdownTimer"("organizationId");
ALTER TABLE "CountdownTimer" ADD CONSTRAINT "CountdownTimer_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

-- BrandBoard
CREATE TABLE "BrandBoard" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "primaryColor" TEXT NOT NULL DEFAULT '#0e7490',
    "secondaryColor" TEXT NOT NULL DEFAULT '#0891b2',
    "accentColor" TEXT NOT NULL DEFAULT '#f59e0b',
    "neutralDark" TEXT NOT NULL DEFAULT '#0f172a',
    "neutralLight" TEXT NOT NULL DEFAULT '#f8fafc',
    "headingFont" TEXT NOT NULL DEFAULT 'Inter',
    "bodyFont" TEXT NOT NULL DEFAULT 'Inter',
    "logoLightUrl" TEXT,
    "logoDarkUrl" TEXT,
    "faviconUrl" TEXT,
    "tagline" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BrandBoard_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "BrandBoard_organizationId_key" ON "BrandBoard"("organizationId");
ALTER TABLE "BrandBoard" ADD CONSTRAINT "BrandBoard_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

-- Affiliate
CREATE TABLE "Affiliate" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "payoutEmail" TEXT,
    "commissionRate" INTEGER NOT NULL DEFAULT 20,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "totalClicks" INTEGER NOT NULL DEFAULT 0,
    "totalConversions" INTEGER NOT NULL DEFAULT 0,
    "totalEarnedCents" INTEGER NOT NULL DEFAULT 0,
    "totalPaidCents" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Affiliate_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Affiliate_slug_key" ON "Affiliate"("slug");
CREATE INDEX "Affiliate_organizationId_idx" ON "Affiliate"("organizationId");
ALTER TABLE "Affiliate" ADD CONSTRAINT "Affiliate_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

-- AffiliateCommission
CREATE TABLE "AffiliateCommission" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "affiliateId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "reference" TEXT,
    "approvedAt" TIMESTAMP(3),
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AffiliateCommission_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AffiliateCommission_organizationId_status_idx" ON "AffiliateCommission"("organizationId", "status");
CREATE INDEX "AffiliateCommission_affiliateId_createdAt_idx" ON "AffiliateCommission"("affiliateId", "createdAt");
ALTER TABLE "AffiliateCommission" ADD CONSTRAINT "AffiliateCommission_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AffiliateCommission" ADD CONSTRAINT "AffiliateCommission_affiliateId_fkey"
    FOREIGN KEY ("affiliateId") REFERENCES "Affiliate"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
