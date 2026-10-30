-- Syncrolum automations: rules that react to CRM events.

CREATE TABLE "Automation" (
  "id"             TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "name"           TEXT NOT NULL,
  "trigger"        TEXT NOT NULL,
  "triggerConfig"  JSONB DEFAULT '{}',
  "action"         TEXT NOT NULL,
  "actionConfig"   JSONB NOT NULL DEFAULT '{}',
  "enabled"        BOOLEAN NOT NULL DEFAULT true,
  "runCount"       INTEGER NOT NULL DEFAULT 0,
  "lastRunAt"      TIMESTAMP(3),
  "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"      TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Automation_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Automation_organizationId_trigger_enabled_idx"
  ON "Automation"("organizationId", "trigger", "enabled");

ALTER TABLE "Automation"
  ADD CONSTRAINT "Automation_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "AutomationRun" (
  "id"           TEXT NOT NULL,
  "automationId" TEXT NOT NULL,
  "status"       TEXT NOT NULL DEFAULT 'SUCCESS',
  "contextJson"  JSONB,
  "errorMessage" TEXT,
  "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AutomationRun_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AutomationRun_automationId_createdAt_idx"
  ON "AutomationRun"("automationId", "createdAt");

ALTER TABLE "AutomationRun"
  ADD CONSTRAINT "AutomationRun_automationId_fkey"
  FOREIGN KEY ("automationId") REFERENCES "Automation"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
