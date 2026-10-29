-- Syncrolum customizable dashboards

CREATE TABLE "Dashboard" (
  "id"             TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "name"           TEXT NOT NULL,
  "isDefault"      BOOLEAN NOT NULL DEFAULT false,
  "isPrivate"      BOOLEAN NOT NULL DEFAULT false,
  "ownerUserId"    TEXT NOT NULL,
  "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"      TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Dashboard_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Dashboard_organizationId_idx" ON "Dashboard"("organizationId");

ALTER TABLE "Dashboard"
  ADD CONSTRAINT "Dashboard_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "DashboardWidget" (
  "id"          TEXT NOT NULL,
  "dashboardId" TEXT NOT NULL,
  "title"       TEXT NOT NULL,
  "metric"      TEXT NOT NULL,
  "chartType"   TEXT NOT NULL DEFAULT 'NUMBER',
  "position"    INTEGER NOT NULL DEFAULT 0,
  "width"       INTEGER NOT NULL DEFAULT 1,
  "config"      JSONB,
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"   TIMESTAMP(3) NOT NULL,
  CONSTRAINT "DashboardWidget_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "DashboardWidget_dashboardId_position_idx"
  ON "DashboardWidget"("dashboardId", "position");

ALTER TABLE "DashboardWidget"
  ADD CONSTRAINT "DashboardWidget_dashboardId_fkey"
  FOREIGN KEY ("dashboardId") REFERENCES "Dashboard"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
