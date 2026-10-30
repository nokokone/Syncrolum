-- Public appointment booking configuration per organization. One row per org.
-- Visitors browse available slots at /book/<orgSlug> and reserve one. The API
-- cross-references existing Appointment rows to avoid double-booking.

CREATE TABLE "BookingSettings" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "pageTitle" TEXT,
    "pageDescription" TEXT,
    "slotMinutes" INTEGER NOT NULL DEFAULT 30,
    "bufferMinutes" INTEGER NOT NULL DEFAULT 0,
    "maxDaysAhead" INTEGER NOT NULL DEFAULT 14,
    "minHoursNotice" INTEGER NOT NULL DEFAULT 2,
    "timezone" TEXT NOT NULL DEFAULT 'Africa/Dakar',
    "weekly" JSONB NOT NULL DEFAULT '{"monday":{"open":"09:00","close":"17:00","enabled":true},"tuesday":{"open":"09:00","close":"17:00","enabled":true},"wednesday":{"open":"09:00","close":"17:00","enabled":true},"thursday":{"open":"09:00","close":"17:00","enabled":true},"friday":{"open":"09:00","close":"17:00","enabled":true},"saturday":{"open":"09:00","close":"13:00","enabled":false},"sunday":{"open":"09:00","close":"13:00","enabled":false}}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BookingSettings_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BookingSettings_organizationId_key" ON "BookingSettings"("organizationId");

ALTER TABLE "BookingSettings" ADD CONSTRAINT "BookingSettings_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
