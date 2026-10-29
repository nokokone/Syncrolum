-- ============================================================================
-- SYNCROLUM CRM — contacts, pipelines, deals, tasks, forms, campaigns,
-- appointments. All multi-tenant via organizationId FK.
--
-- Also adds billing/plan/trial columns to Organization.
-- ============================================================================

-- Organization extensions (billing / trial)
ALTER TABLE "Organization"
  ADD COLUMN IF NOT EXISTS "plan"          TEXT NOT NULL DEFAULT 'STARTER',
  ADD COLUMN IF NOT EXISTS "billingStatus" TEXT NOT NULL DEFAULT 'TRIALING',
  ADD COLUMN IF NOT EXISTS "trialEndsAt"   TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "Organization_billingStatus_idx"
  ON "Organization"("billingStatus");

-- ─── Contact ────────────────────────────────────────────────────────────
CREATE TABLE "Contact" (
  "id"               TEXT NOT NULL,
  "organizationId"   TEXT NOT NULL,
  "firstName"        TEXT,
  "lastName"         TEXT,
  "email"            TEXT,
  "phone"            TEXT,
  "company"          TEXT,
  "jobTitle"         TEXT,
  "tags"             TEXT[] DEFAULT ARRAY[]::TEXT[],
  "source"           TEXT,
  "stage"            TEXT NOT NULL DEFAULT 'LEAD',
  "assignedToUserId" TEXT,
  "customFields"     JSONB DEFAULT '{}',
  "notes"            TEXT,
  "createdAt"        TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"        TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Contact_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Contact_organizationId_email_key"
  ON "Contact"("organizationId", "email");
CREATE INDEX "Contact_organizationId_createdAt_idx"
  ON "Contact"("organizationId", "createdAt");
CREATE INDEX "Contact_organizationId_stage_idx"
  ON "Contact"("organizationId", "stage");
CREATE INDEX "Contact_organizationId_assignedToUserId_idx"
  ON "Contact"("organizationId", "assignedToUserId");
CREATE INDEX "Contact_email_idx" ON "Contact"("email");

ALTER TABLE "Contact"
  ADD CONSTRAINT "Contact_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- ─── Pipeline ───────────────────────────────────────────────────────────
CREATE TABLE "Pipeline" (
  "id"             TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "name"           TEXT NOT NULL,
  "isDefault"      BOOLEAN NOT NULL DEFAULT false,
  "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"      TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Pipeline_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Pipeline_organizationId_idx" ON "Pipeline"("organizationId");

ALTER TABLE "Pipeline"
  ADD CONSTRAINT "Pipeline_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- ─── PipelineStage ──────────────────────────────────────────────────────
CREATE TABLE "PipelineStage" (
  "id"         TEXT NOT NULL,
  "pipelineId" TEXT NOT NULL,
  "name"       TEXT NOT NULL,
  "position"   INTEGER NOT NULL,
  "color"      TEXT NOT NULL DEFAULT '#06b6d4',
  "isWon"      BOOLEAN NOT NULL DEFAULT false,
  "isLost"     BOOLEAN NOT NULL DEFAULT false,
  "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PipelineStage_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PipelineStage_pipelineId_position_key"
  ON "PipelineStage"("pipelineId", "position");
CREATE INDEX "PipelineStage_pipelineId_idx" ON "PipelineStage"("pipelineId");

ALTER TABLE "PipelineStage"
  ADD CONSTRAINT "PipelineStage_pipelineId_fkey"
  FOREIGN KEY ("pipelineId") REFERENCES "Pipeline"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- ─── Deal ───────────────────────────────────────────────────────────────
CREATE TABLE "Deal" (
  "id"               TEXT NOT NULL,
  "organizationId"   TEXT NOT NULL,
  "pipelineId"       TEXT NOT NULL,
  "stageId"          TEXT NOT NULL,
  "contactId"        TEXT,
  "title"            TEXT NOT NULL,
  "valueCents"       INTEGER,
  "currency"         TEXT NOT NULL DEFAULT 'USD',
  "probability"      INTEGER NOT NULL DEFAULT 50,
  "expectedCloseAt"  TIMESTAMP(3),
  "closedAt"         TIMESTAMP(3),
  "assignedToUserId" TEXT,
  "createdAt"        TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"        TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Deal_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Deal_organizationId_pipelineId_stageId_idx"
  ON "Deal"("organizationId", "pipelineId", "stageId");
CREATE INDEX "Deal_organizationId_assignedToUserId_idx"
  ON "Deal"("organizationId", "assignedToUserId");
CREATE INDEX "Deal_contactId_idx" ON "Deal"("contactId");

ALTER TABLE "Deal"
  ADD CONSTRAINT "Deal_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
  ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "Deal_pipelineId_fkey"
  FOREIGN KEY ("pipelineId") REFERENCES "Pipeline"("id")
  ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "Deal_stageId_fkey"
  FOREIGN KEY ("stageId") REFERENCES "PipelineStage"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "Deal_contactId_fkey"
  FOREIGN KEY ("contactId") REFERENCES "Contact"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- ─── Task ───────────────────────────────────────────────────────────────
CREATE TABLE "Task" (
  "id"               TEXT NOT NULL,
  "organizationId"   TEXT NOT NULL,
  "title"            TEXT NOT NULL,
  "description"      TEXT,
  "dueAt"            TIMESTAMP(3),
  "status"           TEXT NOT NULL DEFAULT 'TODO',
  "priority"         TEXT NOT NULL DEFAULT 'NORMAL',
  "contactId"        TEXT,
  "assignedToUserId" TEXT,
  "completedAt"      TIMESTAMP(3),
  "createdAt"        TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"        TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Task_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Task_organizationId_status_idx" ON "Task"("organizationId", "status");
CREATE INDEX "Task_organizationId_dueAt_idx" ON "Task"("organizationId", "dueAt");
CREATE INDEX "Task_assignedToUserId_status_idx" ON "Task"("assignedToUserId", "status");
CREATE INDEX "Task_contactId_idx" ON "Task"("contactId");

ALTER TABLE "Task"
  ADD CONSTRAINT "Task_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
  ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "Task_contactId_fkey"
  FOREIGN KEY ("contactId") REFERENCES "Contact"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- ─── Form ───────────────────────────────────────────────────────────────
CREATE TABLE "Form" (
  "id"             TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "slug"           TEXT NOT NULL,
  "name"           TEXT NOT NULL,
  "isPublished"    BOOLEAN NOT NULL DEFAULT false,
  "fields"         JSONB NOT NULL DEFAULT '[]',
  "redirectUrl"    TEXT,
  "thankYouText"   TEXT,
  "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"      TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Form_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Form_slug_key" ON "Form"("slug");
CREATE INDEX "Form_organizationId_idx" ON "Form"("organizationId");

ALTER TABLE "Form"
  ADD CONSTRAINT "Form_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- ─── FormSubmission ─────────────────────────────────────────────────────
CREATE TABLE "FormSubmission" (
  "id"        TEXT NOT NULL,
  "formId"    TEXT NOT NULL,
  "contactId" TEXT,
  "payload"   JSONB NOT NULL,
  "ip"        TEXT,
  "userAgent" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "FormSubmission_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "FormSubmission_formId_createdAt_idx" ON "FormSubmission"("formId", "createdAt");
CREATE INDEX "FormSubmission_contactId_idx" ON "FormSubmission"("contactId");

ALTER TABLE "FormSubmission"
  ADD CONSTRAINT "FormSubmission_formId_fkey"
  FOREIGN KEY ("formId") REFERENCES "Form"("id")
  ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "FormSubmission_contactId_fkey"
  FOREIGN KEY ("contactId") REFERENCES "Contact"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- ─── Campaign ───────────────────────────────────────────────────────────
CREATE TABLE "Campaign" (
  "id"             TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "name"           TEXT NOT NULL,
  "channel"        TEXT NOT NULL DEFAULT 'EMAIL',
  "status"         TEXT NOT NULL DEFAULT 'DRAFT',
  "segment"        JSONB DEFAULT '{}',
  "content"        TEXT,
  "subject"        TEXT,
  "scheduledAt"    TIMESTAMP(3),
  "sentAt"         TIMESTAMP(3),
  "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"      TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Campaign_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Campaign_organizationId_status_idx" ON "Campaign"("organizationId", "status");
CREATE INDEX "Campaign_organizationId_createdAt_idx" ON "Campaign"("organizationId", "createdAt");

ALTER TABLE "Campaign"
  ADD CONSTRAINT "Campaign_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- ─── Appointment ────────────────────────────────────────────────────────
CREATE TABLE "Appointment" (
  "id"               TEXT NOT NULL,
  "organizationId"   TEXT NOT NULL,
  "contactId"        TEXT,
  "title"            TEXT NOT NULL,
  "description"      TEXT,
  "startAt"          TIMESTAMP(3) NOT NULL,
  "endAt"            TIMESTAMP(3) NOT NULL,
  "status"           TEXT NOT NULL DEFAULT 'SCHEDULED',
  "meetingUrl"       TEXT,
  "location"         TEXT,
  "assignedToUserId" TEXT,
  "createdAt"        TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"        TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Appointment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Appointment_organizationId_startAt_idx" ON "Appointment"("organizationId", "startAt");
CREATE INDEX "Appointment_assignedToUserId_startAt_idx" ON "Appointment"("assignedToUserId", "startAt");
CREATE INDEX "Appointment_contactId_idx" ON "Appointment"("contactId");

ALTER TABLE "Appointment"
  ADD CONSTRAINT "Appointment_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
  ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "Appointment_contactId_fkey"
  FOREIGN KEY ("contactId") REFERENCES "Contact"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
