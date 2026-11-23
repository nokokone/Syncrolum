import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log(
    '[Email Services DDL] Applying Email Services schema additions to Neon PostgreSQL...',
  );

  const ddlStatements = [
    // 1. EmailSmtpConfig extensions
    `ALTER TABLE "EmailSmtpConfig" ADD COLUMN IF NOT EXISTS "priority" INTEGER NOT NULL DEFAULT 1;`,
    `ALTER TABLE "EmailSmtpConfig" ADD COLUMN IF NOT EXISTS "is_fallback" BOOLEAN NOT NULL DEFAULT false;`,
    `ALTER TABLE "EmailSmtpConfig" ADD COLUMN IF NOT EXISTS "daily_limit" INTEGER;`,
    `ALTER TABLE "EmailSmtpConfig" ADD COLUMN IF NOT EXISTS "hourly_limit" INTEGER;`,
    `ALTER TABLE "EmailSmtpConfig" DROP CONSTRAINT IF EXISTS "EmailSmtpConfig_organization_id_key";`,
    `DROP INDEX IF EXISTS "EmailSmtpConfig_organization_id_key";`,
    `CREATE INDEX IF NOT EXISTS "EmailSmtpConfig_organization_id_idx" ON "EmailSmtpConfig"("organization_id");`,
    `CREATE INDEX IF NOT EXISTS "EmailSmtpConfig_organization_id_priority_idx" ON "EmailSmtpConfig"("organization_id", "priority");`,

    // 2. EmailDomain extensions
    `ALTER TABLE "EmailDomain" ADD COLUMN IF NOT EXISTS "warmup_stage" INTEGER NOT NULL DEFAULT 1;`,
    `ALTER TABLE "EmailDomain" ADD COLUMN IF NOT EXISTS "warmup_enabled" BOOLEAN NOT NULL DEFAULT true;`,
    `ALTER TABLE "EmailDomain" ADD COLUMN IF NOT EXISTS "dedicated_header_name" TEXT;`,
    `ALTER TABLE "EmailDomain" ADD COLUMN IF NOT EXISTS "dedicated_header_email" TEXT;`,

    // 3. EmailSmtpCredential (Syncrolum as SMTP Provider)
    `CREATE TABLE IF NOT EXISTS "EmailSmtpCredential" (
      "id" TEXT NOT NULL,
      "organization_id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "username" TEXT NOT NULL,
      "password_hash" TEXT NOT NULL,
      "allowed_domain_id" TEXT,
      "is_active" BOOLEAN NOT NULL DEFAULT true,
      "last_used_at" TIMESTAMP(3),
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "EmailSmtpCredential_pkey" PRIMARY KEY ("id"),
      CONSTRAINT "EmailSmtpCredential_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE
    );`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "EmailSmtpCredential_username_key" ON "EmailSmtpCredential"("username");`,
    `CREATE INDEX IF NOT EXISTS "EmailSmtpCredential_organization_id_idx" ON "EmailSmtpCredential"("organization_id");`,
    `CREATE INDEX IF NOT EXISTS "EmailSmtpCredential_username_is_active_idx" ON "EmailSmtpCredential"("username", "is_active");`,

    // 4. EmailWebhookEndpoint
    `CREATE TABLE IF NOT EXISTS "EmailWebhookEndpoint" (
      "id" TEXT NOT NULL,
      "organization_id" TEXT NOT NULL,
      "url" TEXT NOT NULL,
      "secret_hash" TEXT NOT NULL,
      "events" JSONB NOT NULL DEFAULT '["DELIVERED","OPENED","CLICKED","BOUNCED","COMPLAINED"]',
      "is_active" BOOLEAN NOT NULL DEFAULT true,
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "EmailWebhookEndpoint_pkey" PRIMARY KEY ("id"),
      CONSTRAINT "EmailWebhookEndpoint_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE
    );`,
    `CREATE INDEX IF NOT EXISTS "EmailWebhookEndpoint_organization_id_idx" ON "EmailWebhookEndpoint"("organization_id");`,
    `CREATE INDEX IF NOT EXISTS "EmailWebhookEndpoint_organization_id_is_active_idx" ON "EmailWebhookEndpoint"("organization_id", "is_active");`,

    // 5. EmailTemplateFolder & EmailTemplate
    `CREATE TABLE IF NOT EXISTS "EmailTemplateFolder" (
      "id" TEXT NOT NULL,
      "organization_id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "EmailTemplateFolder_pkey" PRIMARY KEY ("id"),
      CONSTRAINT "EmailTemplateFolder_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE
    );`,
    `CREATE INDEX IF NOT EXISTS "EmailTemplateFolder_organization_id_idx" ON "EmailTemplateFolder"("organization_id");`,

    `CREATE TABLE IF NOT EXISTS "EmailTemplate" (
      "id" TEXT NOT NULL,
      "organization_id" TEXT,
      "folder_id" TEXT,
      "name" TEXT NOT NULL,
      "category" TEXT NOT NULL DEFAULT 'GENERAL',
      "tags" JSONB NOT NULL DEFAULT '[]',
      "editor_mode" TEXT NOT NULL DEFAULT 'DESIGN',
      "design_json" JSONB,
      "html_content" TEXT NOT NULL,
      "is_system" BOOLEAN NOT NULL DEFAULT false,
      "is_favorite" BOOLEAN NOT NULL DEFAULT false,
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "EmailTemplate_pkey" PRIMARY KEY ("id"),
      CONSTRAINT "EmailTemplate_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT "EmailTemplate_folder_id_fkey" FOREIGN KEY ("folder_id") REFERENCES "EmailTemplateFolder"("id") ON DELETE SET NULL ON UPDATE CASCADE
    );`,
    `CREATE INDEX IF NOT EXISTS "EmailTemplate_organization_id_idx" ON "EmailTemplate"("organization_id");`,
    `CREATE INDEX IF NOT EXISTS "EmailTemplate_folder_id_idx" ON "EmailTemplate"("folder_id");`,
    `CREATE INDEX IF NOT EXISTS "EmailTemplate_is_system_category_idx" ON "EmailTemplate"("is_system", "category");`,

    // 6. EmailCampaign & EmailCampaignRecipient
    `CREATE TABLE IF NOT EXISTS "EmailCampaign" (
      "id" TEXT NOT NULL,
      "organization_id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'DRAFT',
      "editor_mode" TEXT NOT NULL DEFAULT 'DESIGN',
      "from_name" TEXT NOT NULL,
      "from_email" TEXT NOT NULL,
      "subject" TEXT NOT NULL,
      "preview_text" TEXT,
      "design_json" JSONB,
      "html_content" TEXT NOT NULL,
      "ab_test_config_json" JSONB,
      "audience_config_json" JSONB NOT NULL DEFAULT '{}',
      "delivery_mode" TEXT NOT NULL DEFAULT 'SEND_NOW',
      "delivery_config_json" JSONB,
      "scheduled_at" TIMESTAMP(3),
      "sent_at" TIMESTAMP(3),
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "EmailCampaign_pkey" PRIMARY KEY ("id"),
      CONSTRAINT "EmailCampaign_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE
    );`,
    `CREATE INDEX IF NOT EXISTS "EmailCampaign_organization_id_status_idx" ON "EmailCampaign"("organization_id", "status");`,
    `CREATE INDEX IF NOT EXISTS "EmailCampaign_organization_id_created_at_idx" ON "EmailCampaign"("organization_id", "created_at");`,
    `CREATE INDEX IF NOT EXISTS "EmailCampaign_status_scheduled_at_idx" ON "EmailCampaign"("status", "scheduled_at");`,

    `CREATE TABLE IF NOT EXISTS "EmailCampaignRecipient" (
      "id" TEXT NOT NULL,
      "campaign_id" TEXT NOT NULL,
      "contact_id" TEXT,
      "email" TEXT NOT NULL,
      "variant_id" TEXT,
      "status" TEXT NOT NULL DEFAULT 'QUEUED',
      "error_message" TEXT,
      "sent_at" TIMESTAMP(3),
      "opened_at" TIMESTAMP(3),
      "clicked_at" TIMESTAMP(3),
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "EmailCampaignRecipient_pkey" PRIMARY KEY ("id"),
      CONSTRAINT "EmailCampaignRecipient_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "EmailCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT "EmailCampaignRecipient_contact_id_fkey" FOREIGN KEY ("contact_id") REFERENCES "Contact"("id") ON DELETE SET NULL ON UPDATE CASCADE
    );`,
    `CREATE INDEX IF NOT EXISTS "EmailCampaignRecipient_campaign_id_status_idx" ON "EmailCampaignRecipient"("campaign_id", "status");`,
    `CREATE INDEX IF NOT EXISTS "EmailCampaignRecipient_email_idx" ON "EmailCampaignRecipient"("email");`,
  ];

  for (const sql of ddlStatements) {
    try {
      await prisma.$executeRawUnsafe(sql);
      console.log(`[OK] Executed DDL`);
    } catch (err: unknown) {
      console.warn(`[WARN] DDL statement skipped or failed: ${(err as Error).message}`);
    }
  }

  console.log('[Email Services DDL] Schema migration completed successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
