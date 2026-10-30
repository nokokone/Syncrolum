-- Snapshot: serialized blueprint of an org's config, used to export a working
-- setup and re-apply it to another org (or the same org after a rebuild).

CREATE TABLE "Snapshot" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "sizeBytes" INTEGER NOT NULL DEFAULT 0,
    "itemCount" INTEGER NOT NULL DEFAULT 0,
    "contentJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Snapshot_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Snapshot_organizationId_createdAt_idx" ON "Snapshot"("organizationId", "createdAt");

ALTER TABLE "Snapshot" ADD CONSTRAINT "Snapshot_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
