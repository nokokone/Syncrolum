import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('[Calendar DDL] Applying Calendar Module schema to Neon PostgreSQL...');

  const ddlStatements = [
    // 1. Appointment extensions
    `ALTER TABLE "Appointment" ADD COLUMN IF NOT EXISTS "assigned_user_id" TEXT;`,
    `ALTER TABLE "Appointment" ADD COLUMN IF NOT EXISTS "order_id" TEXT;`,
    `ALTER TABLE "Appointment" ADD COLUMN IF NOT EXISTS "reschedule_token" TEXT;`,
    `ALTER TABLE "Appointment" ADD COLUMN IF NOT EXISTS "cancel_token" TEXT;`,
    `ALTER TABLE "Appointment" ADD COLUMN IF NOT EXISTS "timezone" TEXT NOT NULL DEFAULT 'Africa/Abidjan';`,
    `ALTER TABLE "Appointment" ADD COLUMN IF NOT EXISTS "location_url" TEXT;`,
    `ALTER TABLE "Appointment" ADD COLUMN IF NOT EXISTS "guests_json" JSONB NOT NULL DEFAULT '[]';`,
    `ALTER TABLE "Appointment" ADD COLUMN IF NOT EXISTS "notes" TEXT;`,

    // Fill null tokens for existing rows before adding unique constraints
    `UPDATE "Appointment" SET "reschedule_token" = md5(random()::text || clock_timestamp()::text) WHERE "reschedule_token" IS NULL;`,
    `UPDATE "Appointment" SET "cancel_token" = md5(random()::text || clock_timestamp()::text) WHERE "cancel_token" IS NULL;`,

    `CREATE UNIQUE INDEX IF NOT EXISTS "Appointment_reschedule_token_key" ON "Appointment"("reschedule_token");`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "Appointment_cancel_token_key" ON "Appointment"("cancel_token");`,

    // 2. CalendarGroup extensions
    `ALTER TABLE "CalendarGroup" ADD COLUMN IF NOT EXISTS "template" TEXT NOT NULL DEFAULT 'NEO';`,

    // 3. AvailabilitySchedule table
    `CREATE TABLE IF NOT EXISTS "AvailabilitySchedule" (
      "id" TEXT NOT NULL,
      "organization_id" TEXT NOT NULL,
      "user_id" TEXT NOT NULL,
      "name" TEXT NOT NULL DEFAULT 'Work Hours',
      "timezone" TEXT NOT NULL DEFAULT 'Africa/Abidjan',
      "is_default" BOOLEAN NOT NULL DEFAULT false,
      "weekly_hours" JSONB NOT NULL DEFAULT '{"mon":[{"start":"08:00","end":"17:00"}],"tue":[{"start":"08:00","end":"17:00"}],"wed":[{"start":"08:00","end":"17:00"}],"thu":[{"start":"08:00","end":"17:00"}],"fri":[{"start":"08:00","end":"17:00"}]}',
      "date_overrides" JSONB NOT NULL DEFAULT '[]',
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "AvailabilitySchedule_pkey" PRIMARY KEY ("id")
    );`,
    `CREATE INDEX IF NOT EXISTS "AvailabilitySchedule_organization_id_user_id_idx" ON "AvailabilitySchedule"("organization_id", "user_id");`,

    // 4. Calendar extensions
    `ALTER TABLE "Calendar" ADD COLUMN IF NOT EXISTS "color_hex" TEXT NOT NULL DEFAULT '#178AF7';`,
    `ALTER TABLE "Calendar" ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'ACTIVE';`,
    `ALTER TABLE "Calendar" ADD COLUMN IF NOT EXISTS "invite_title_tpl" TEXT NOT NULL DEFAULT '{{contact.name}}';`,
    `ALTER TABLE "Calendar" ADD COLUMN IF NOT EXISTS "staff_config_json" JSONB NOT NULL DEFAULT '[]';`,
    `ALTER TABLE "Calendar" ADD COLUMN IF NOT EXISTS "booking_rules_json" JSONB;`,
    `ALTER TABLE "Calendar" ADD COLUMN IF NOT EXISTS "form_config_json" JSONB;`,
    `ALTER TABLE "Calendar" ADD COLUMN IF NOT EXISTS "payment_config_json" JSONB;`,
    `ALTER TABLE "Calendar" ADD COLUMN IF NOT EXISTS "notifications_json" JSONB;`,
    `ALTER TABLE "Calendar" ADD COLUMN IF NOT EXISTS "policies_json" JSONB;`,
    `ALTER TABLE "Calendar" ADD COLUMN IF NOT EXISTS "appearance_json" JSONB;`,
    `ALTER TABLE "Calendar" ADD COLUMN IF NOT EXISTS "client_portal_active" BOOLEAN NOT NULL DEFAULT false;`,
    `ALTER TABLE "Calendar" ADD COLUMN IF NOT EXISTS "availability_schedule_id" TEXT;`,
    `ALTER TABLE "Calendar" ADD COLUMN IF NOT EXISTS "cover_image_url" TEXT;`,
    `CREATE INDEX IF NOT EXISTS "Calendar_organization_id_status_idx" ON "Calendar"("organization_id", "status");`,

    // 5. CalendarOneTimeLink table
    `CREATE TABLE IF NOT EXISTS "CalendarOneTimeLink" (
      "id" TEXT NOT NULL,
      "calendar_id" TEXT NOT NULL,
      "token" TEXT NOT NULL,
      "used_at" TIMESTAMP(3),
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "CalendarOneTimeLink_pkey" PRIMARY KEY ("id")
    );`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "CalendarOneTimeLink_token_key" ON "CalendarOneTimeLink"("token");`,
    `CREATE INDEX IF NOT EXISTS "CalendarOneTimeLink_calendar_id_token_idx" ON "CalendarOneTimeLink"("calendar_id", "token");`,

    // 6. CalendarConnection extensions
    `ALTER TABLE "CalendarConnection" ADD COLUMN IF NOT EXISTS "encrypted_token" TEXT;`,
    `ALTER TABLE "CalendarConnection" ADD COLUMN IF NOT EXISTS "private_mode" BOOLEAN NOT NULL DEFAULT false;`,
    `ALTER TABLE "CalendarConnection" ADD COLUMN IF NOT EXISTS "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;`,
    `ALTER TABLE "CalendarConnection" ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "CalendarConnection_organization_id_user_id_provider_key" ON "CalendarConnection"("organization_id", "user_id", "provider");`,

    // 7. Foreign Keys (safe DO blocks)
    `DO $$ BEGIN
      ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_assigned_user_id_fkey" FOREIGN KEY ("assigned_user_id") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,

    `DO $$ BEGIN
      ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,

    `DO $$ BEGIN
      ALTER TABLE "AvailabilitySchedule" ADD CONSTRAINT "AvailabilitySchedule_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,

    `DO $$ BEGIN
      ALTER TABLE "AvailabilitySchedule" ADD CONSTRAINT "AvailabilitySchedule_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,

    `DO $$ BEGIN
      ALTER TABLE "Calendar" ADD CONSTRAINT "Calendar_availability_schedule_id_fkey" FOREIGN KEY ("availability_schedule_id") REFERENCES "AvailabilitySchedule"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,

    `DO $$ BEGIN
      ALTER TABLE "CalendarOneTimeLink" ADD CONSTRAINT "CalendarOneTimeLink_calendar_id_fkey" FOREIGN KEY ("calendar_id") REFERENCES "Calendar"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,

    // 8. CalendarResource table & Appointment compound index
    `CREATE TABLE IF NOT EXISTS "CalendarResource" (
      "id" TEXT NOT NULL,
      "organization_id" TEXT NOT NULL,
      "kind" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "description" TEXT,
      "total_capacity" INTEGER NOT NULL DEFAULT 1,
      "out_of_service_qty" INTEGER NOT NULL DEFAULT 0,
      "calendar_ids_json" JSONB NOT NULL DEFAULT '[]',
      "is_active" BOOLEAN NOT NULL DEFAULT true,
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "CalendarResource_pkey" PRIMARY KEY ("id")
    );`,
    `CREATE INDEX IF NOT EXISTS "CalendarResource_organization_id_kind_idx" ON "CalendarResource"("organization_id", "kind");`,
    `CREATE INDEX IF NOT EXISTS "Appointment_calendar_id_start_at_status_idx" ON "Appointment"("calendar_id", "startAt", "status");`,

    `DO $$ BEGIN
      ALTER TABLE "CalendarResource" ADD CONSTRAINT "CalendarResource_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
  ];

  for (const statement of ddlStatements) {
    try {
      await prisma.$executeRawUnsafe(statement);
      console.log('  ✓ Success:', statement.trim().split('\n')[0].substring(0, 70));
    } catch (error) {
      console.error('  ✗ Error executing:', statement.trim().split('\n')[0].substring(0, 70));
      console.error(error);
      throw error;
    }
  }

  console.log('[Calendar DDL] All statements executed successfully on Neon PostgreSQL.');
}

main()
  .catch((err) => {
    console.error('[Calendar DDL] Fatal error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
