-- Agency mode: add kind + parentOrganizationId to Organization.
-- All existing rows are top-level PRIMARY accounts with no parent.

ALTER TABLE "Organization" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'PRIMARY';
ALTER TABLE "Organization" ADD COLUMN "parentOrganizationId" TEXT;

ALTER TABLE "Organization" ADD CONSTRAINT "Organization_parentOrganizationId_fkey"
    FOREIGN KEY ("parentOrganizationId") REFERENCES "Organization"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

CREATE INDEX "Organization_parentOrganizationId_idx" ON "Organization"("parentOrganizationId");
CREATE INDEX "Organization_kind_idx" ON "Organization"("kind");
