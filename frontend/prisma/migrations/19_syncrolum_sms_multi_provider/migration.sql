-- Multi-provider SMS architecture: pluggable providers, per-country routing
-- rules with failover, send logs.

-- SmsProviderConfig
CREATE TABLE "SmsProviderConfig" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "providerKey" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "credentialsEnc" TEXT NOT NULL,
    "fromAddress" TEXT,
    "allowedCountries" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "priority" INTEGER NOT NULL DEFAULT 100,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "totalSent" INTEGER NOT NULL DEFAULT 0,
    "totalFailed" INTEGER NOT NULL DEFAULT 0,
    "lastSendAt" TIMESTAMP(3),
    "lastErrorAt" TIMESTAMP(3),
    "lastErrorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SmsProviderConfig_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SmsProviderConfig_organizationId_isActive_idx" ON "SmsProviderConfig"("organizationId", "isActive");
ALTER TABLE "SmsProviderConfig" ADD CONSTRAINT "SmsProviderConfig_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

-- SmsRoutingRule
CREATE TABLE "SmsRoutingRule" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SmsRoutingRule_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SmsRoutingRule_organizationId_country_key" ON "SmsRoutingRule"("organizationId", "country");
CREATE INDEX "SmsRoutingRule_organizationId_idx" ON "SmsRoutingRule"("organizationId");
ALTER TABLE "SmsRoutingRule" ADD CONSTRAINT "SmsRoutingRule_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

-- SmsRoutingRuleProvider (join)
CREATE TABLE "SmsRoutingRuleProvider" (
    "id" TEXT NOT NULL,
    "routingRuleId" TEXT NOT NULL,
    "providerConfigId" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "SmsRoutingRuleProvider_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SmsRoutingRuleProvider_routingRuleId_position_key" ON "SmsRoutingRuleProvider"("routingRuleId", "position");
CREATE INDEX "SmsRoutingRuleProvider_providerConfigId_idx" ON "SmsRoutingRuleProvider"("providerConfigId");
ALTER TABLE "SmsRoutingRuleProvider" ADD CONSTRAINT "SmsRoutingRuleProvider_routingRuleId_fkey"
    FOREIGN KEY ("routingRuleId") REFERENCES "SmsRoutingRule"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SmsRoutingRuleProvider" ADD CONSTRAINT "SmsRoutingRuleProvider_providerConfigId_fkey"
    FOREIGN KEY ("providerConfigId") REFERENCES "SmsProviderConfig"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

-- SmsMessageLog
CREATE TABLE "SmsMessageLog" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "providerConfigId" TEXT,
    "toNumber" TEXT NOT NULL,
    "fromNumber" TEXT,
    "country" TEXT,
    "body" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "providerMessageId" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SmsMessageLog_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SmsMessageLog_organizationId_createdAt_idx" ON "SmsMessageLog"("organizationId", "createdAt");
CREATE INDEX "SmsMessageLog_organizationId_status_idx" ON "SmsMessageLog"("organizationId", "status");
ALTER TABLE "SmsMessageLog" ADD CONSTRAINT "SmsMessageLog_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SmsMessageLog" ADD CONSTRAINT "SmsMessageLog_providerConfigId_fkey"
    FOREIGN KEY ("providerConfigId") REFERENCES "SmsProviderConfig"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
