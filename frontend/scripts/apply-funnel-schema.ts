import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('[Funnel DDL] Applying Funnel Engine schema to Neon PostgreSQL...');

  const ddlStatements = [
    // 1. Order extensions
    `ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "parent_order_id" TEXT;`,
    `ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "funnel_step_id" TEXT;`,

    // 2. Funnel table
    `CREATE TABLE IF NOT EXISTS "Funnel" (
      "id" TEXT NOT NULL,
      "organization_id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "slug" TEXT NOT NULL,
      "type" TEXT NOT NULL DEFAULT 'SALES',
      "status" TEXT NOT NULL DEFAULT 'DRAFT',
      "custom_domain" TEXT,
      "settings" JSONB,
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "Funnel_pkey" PRIMARY KEY ("id")
    );`,

    // 3. FunnelStep table
    `CREATE TABLE IF NOT EXISTS "FunnelStep" (
      "id" TEXT NOT NULL,
      "funnel_id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "slug" TEXT NOT NULL,
      "step_type" TEXT NOT NULL,
      "position" INTEGER NOT NULL DEFAULT 0,
      "content_json" JSONB NOT NULL DEFAULT '[]',
      "ab_test_enabled" BOOLEAN NOT NULL DEFAULT false,
      "variant_b_json" JSONB,
      "ab_split_percent" INTEGER NOT NULL DEFAULT 50,
      "next_step_id" TEXT,
      "alt_step_id" TEXT,
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "FunnelStep_pkey" PRIMARY KEY ("id")
    );`,

    // 4. FunnelOffer table
    `CREATE TABLE IF NOT EXISTS "FunnelOffer" (
      "id" TEXT NOT NULL,
      "step_id" TEXT NOT NULL,
      "offer_type" TEXT NOT NULL,
      "title" TEXT NOT NULL,
      "description" TEXT,
      "price_xof" INTEGER NOT NULL,
      "billing_cycle" TEXT DEFAULT 'ONE_TIME',
      "course_id" TEXT,
      "apply_tag" TEXT,
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "FunnelOffer_pkey" PRIMARY KEY ("id")
    );`,

    // 5. FunnelEvent table
    `CREATE TABLE IF NOT EXISTS "FunnelEvent" (
      "id" TEXT NOT NULL,
      "funnel_id" TEXT NOT NULL,
      "step_id" TEXT NOT NULL,
      "session_id" TEXT NOT NULL,
      "contact_id" TEXT,
      "variant" TEXT NOT NULL DEFAULT 'A',
      "event_type" TEXT NOT NULL,
      "revenue_xof" INTEGER NOT NULL DEFAULT 0,
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "FunnelEvent_pkey" PRIMARY KEY ("id")
    );`,

    // 6. Indexes
    `CREATE UNIQUE INDEX IF NOT EXISTS "Funnel_organization_id_slug_key" ON "Funnel"("organization_id", "slug");`,
    `CREATE INDEX IF NOT EXISTS "Funnel_organization_id_status_idx" ON "Funnel"("organization_id", "status");`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "FunnelStep_funnel_id_slug_key" ON "FunnelStep"("funnel_id", "slug");`,
    `CREATE INDEX IF NOT EXISTS "FunnelStep_funnel_id_position_idx" ON "FunnelStep"("funnel_id", "position");`,
    `CREATE INDEX IF NOT EXISTS "FunnelOffer_step_id_offer_type_idx" ON "FunnelOffer"("step_id", "offer_type");`,
    `CREATE INDEX IF NOT EXISTS "FunnelOffer_course_id_idx" ON "FunnelOffer"("course_id");`,
    `CREATE INDEX IF NOT EXISTS "FunnelEvent_funnel_id_step_id_event_type_idx" ON "FunnelEvent"("funnel_id", "step_id", "event_type");`,
    `CREATE INDEX IF NOT EXISTS "FunnelEvent_funnel_id_created_at_idx" ON "FunnelEvent"("funnel_id", "created_at");`,
    `CREATE INDEX IF NOT EXISTS "FunnelEvent_contact_id_idx" ON "FunnelEvent"("contact_id");`,
    `CREATE INDEX IF NOT EXISTS "Order_parent_order_id_idx" ON "Order"("parent_order_id");`,
    `CREATE INDEX IF NOT EXISTS "Order_funnel_step_id_idx" ON "Order"("funnel_step_id");`,

    // 7. Foreign Keys (safe DO blocks)
    `DO $$ BEGIN
      ALTER TABLE "Funnel" ADD CONSTRAINT "Funnel_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,

    `DO $$ BEGIN
      ALTER TABLE "FunnelStep" ADD CONSTRAINT "FunnelStep_funnel_id_fkey" FOREIGN KEY ("funnel_id") REFERENCES "Funnel"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,

    `DO $$ BEGIN
      ALTER TABLE "FunnelOffer" ADD CONSTRAINT "FunnelOffer_step_id_fkey" FOREIGN KEY ("step_id") REFERENCES "FunnelStep"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,

    `DO $$ BEGIN
      ALTER TABLE "FunnelOffer" ADD CONSTRAINT "FunnelOffer_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "Course"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,

    `DO $$ BEGIN
      ALTER TABLE "FunnelEvent" ADD CONSTRAINT "FunnelEvent_funnel_id_fkey" FOREIGN KEY ("funnel_id") REFERENCES "Funnel"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,

    `DO $$ BEGIN
      ALTER TABLE "FunnelEvent" ADD CONSTRAINT "FunnelEvent_step_id_fkey" FOREIGN KEY ("step_id") REFERENCES "FunnelStep"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,

    `DO $$ BEGIN
      ALTER TABLE "FunnelEvent" ADD CONSTRAINT "FunnelEvent_contact_id_fkey" FOREIGN KEY ("contact_id") REFERENCES "Contact"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,

    `DO $$ BEGIN
      ALTER TABLE "Order" ADD CONSTRAINT "Order_parent_order_id_fkey" FOREIGN KEY ("parent_order_id") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,

    `DO $$ BEGIN
      ALTER TABLE "Order" ADD CONSTRAINT "Order_funnel_step_id_fkey" FOREIGN KEY ("funnel_step_id") REFERENCES "FunnelStep"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
  ];

  for (const sql of ddlStatements) {
    try {
      await prisma.$executeRawUnsafe(sql);
    } catch (err) {
      console.error('[Funnel DDL] Error executing statement:', sql.slice(0, 80), err);
      throw err;
    }
  }

  console.log(
    '[Funnel DDL] Schema applied successfully! All 4 tables, columns, indexes, and FKs created.',
  );
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error('[Funnel DDL] Failed to apply schema:', err);
  process.exit(1);
});
