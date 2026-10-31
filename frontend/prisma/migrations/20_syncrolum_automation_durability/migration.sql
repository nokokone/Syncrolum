-- Make automation execution durable: a crash between trigger and action can
-- no longer silently drop the side-effect. We write PENDING AutomationRun
-- rows synchronously with the triggering mutation; a cron drainer picks
-- them up with exponential backoff, up to maxAttempts.

ALTER TABLE "AutomationRun"
  ADD COLUMN "attempts" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "maxAttempts" INTEGER NOT NULL DEFAULT 5,
  ADD COLUMN "scheduledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE INDEX "AutomationRun_status_scheduledAt_idx"
  ON "AutomationRun"("status", "scheduledAt");
