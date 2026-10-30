-- Custom domains + agency billing.

-- CustomDomain
CREATE TABLE "CustomDomain" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "hostname" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING_DNS',
    "verificationToken" TEXT NOT NULL,
    "verifiedAt" TIMESTAMP(3),
    "lastCheckedAt" TIMESTAMP(3),
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomDomain_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "CustomDomain_hostname_key" ON "CustomDomain"("hostname");
CREATE INDEX "CustomDomain_organizationId_idx" ON "CustomDomain"("organizationId");
CREATE INDEX "CustomDomain_status_idx" ON "CustomDomain"("status");
ALTER TABLE "CustomDomain" ADD CONSTRAINT "CustomDomain_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

-- AgencySubscription
CREATE TABLE "AgencySubscription" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "stripeCustomerId" TEXT,
    "stripeSubscriptionId" TEXT,
    "plan" TEXT NOT NULL DEFAULT 'AGENCY_STARTER',
    "status" TEXT NOT NULL DEFAULT 'TRIALING',
    "subAccountQuota" INTEGER NOT NULL DEFAULT 5,
    "subAccountUsed" INTEGER NOT NULL DEFAULT 0,
    "renewalAt" TIMESTAMP(3),
    "trialEndsAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AgencySubscription_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AgencySubscription_organizationId_key" ON "AgencySubscription"("organizationId");
CREATE UNIQUE INDEX "AgencySubscription_stripeSubscriptionId_key" ON "AgencySubscription"("stripeSubscriptionId");
ALTER TABLE "AgencySubscription" ADD CONSTRAINT "AgencySubscription_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
