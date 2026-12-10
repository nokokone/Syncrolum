-- V11 — Flag `mlmEnabled` par organisation.
-- Les 13 routes `/api/syncrolum/network-marketing/*` câblées en V1→V10
-- renvoient 403 MLM_DISABLED quand cette colonne vaut `false`.
-- Par défaut, le module est activé (true) — opt-out par org, pas opt-in.

ALTER TABLE "Organization" ADD COLUMN "mlmEnabled" BOOLEAN NOT NULL DEFAULT true;
