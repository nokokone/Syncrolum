-- V5 §F-S9 — DocumentChunk.tsv generation expression.
--
-- Prisma 5's `Unsupported("tsvector")` field cannot express
-- `GENERATED ALWAYS AS (...) STORED`, so `prisma db push` / `migrate
-- diff` see the column as having "a default we don't know about" and
-- try to issue `ALTER COLUMN tsv DROP DEFAULT`. PostgreSQL rejects
-- that because `tsv` is a generated column — the column's value is
-- derived from `content` on every write, maintained by the DB itself.
--
-- This file documents the DDL that creates and recreates the
-- expression. Apply it to a fresh DB immediately after Prisma has
-- created the `DocumentChunk` table but before any production write,
-- via:
--
--   pnpm exec prisma db execute --schema prisma/schema.prisma \
--     --file prisma/sql/document-chunk-tsv.sql
--
-- On the existing Neon DB the expression is already in place — this
-- file is for fresh environments only. To verify it is present:
--
--   SELECT generation_expression
--     FROM information_schema.columns
--    WHERE table_name = 'DocumentChunk' AND column_name = 'tsv';
--
-- Rationale for 'french':
--   The knowledge-base documents are French-first; using the french
--   dictionary gives stemming + stopword removal in French. If the
--   content ever becomes multilingual, swap for a per-row `regconfig`
--   column + `to_tsvector(regconfig_col, content)`.

-- Ensure the column exists before adding the expression.
-- (The `GENERATED ALWAYS AS ... STORED` form cannot be added
-- afterwards — the column must be recreated. The idempotent dance:
-- drop + re-add if the expression differs.)

ALTER TABLE "DocumentChunk"
  DROP COLUMN IF EXISTS "tsv";

ALTER TABLE "DocumentChunk"
  ADD COLUMN "tsv" tsvector
  GENERATED ALWAYS AS (to_tsvector('french'::regconfig, COALESCE("content", ''::text))) STORED;

-- Optional but recommended index for FTS queries.
-- The project does not query DocumentChunk by `tsv` yet (retrieval is
-- vector-based via pgvector), but when it lands this GIN index avoids
-- a sequential scan. Commented out so bootstrap stays fast; uncomment
-- when FTS queries actually ship.
--
-- CREATE INDEX IF NOT EXISTS "DocumentChunk_tsv_idx"
--   ON "DocumentChunk" USING gin ("tsv");
