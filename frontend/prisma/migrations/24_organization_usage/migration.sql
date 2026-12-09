-- V5.5 §F-C1 — per-tenant usage counters.
--
-- Counts billable units of work per organization per bucket per period.
-- Writes go through `incrementUsage()` (src/lib/server/usage), which does
-- a concurrent-safe upsert on the (organizationId, bucket, period) key.
-- The admin SUPERADMIN endpoint `GET /api/admin/usage` reads this table
-- to drive the "coût par sous-compte" dashboard.
--
-- This migration was applied to Neon via raw SQL on 2026-12-09 (see the
-- scratchpad `create-organization-usage.sql` of the V5.5 F-C1 chantier)
-- and the file is kept here so the migration history is complete and a
-- fresh DB can `prisma migrate deploy` without reaching for raw SQL.

CREATE TABLE IF NOT EXISTS "OrganizationUsage" (
  "id"             TEXT        NOT NULL PRIMARY KEY,
  "organizationId" TEXT        NOT NULL,
  "bucket"         TEXT        NOT NULL,
  "period"         TEXT        NOT NULL,
  "count"          BIGINT      NOT NULL DEFAULT 0,
  "costCentsXof"   INTEGER,
  "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"      TIMESTAMP(3) NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "OrganizationUsage_organizationId_bucket_period_key"
  ON "OrganizationUsage" ("organizationId", "bucket", "period");

CREATE INDEX IF NOT EXISTS "OrganizationUsage_organizationId_period_idx"
  ON "OrganizationUsage" ("organizationId", "period");

CREATE INDEX IF NOT EXISTS "OrganizationUsage_bucket_period_idx"
  ON "OrganizationUsage" ("bucket", "period");
