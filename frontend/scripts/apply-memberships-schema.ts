import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS "Course" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "thumbnail_url" TEXT,
    "access_type" TEXT NOT NULL DEFAULT 'FREE',
    "price_xof" INTEGER NOT NULL DEFAULT 0,
    "required_tag" TEXT,
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Course_pkey" PRIMARY KEY ("id")
  )`,

  `CREATE TABLE IF NOT EXISTS "CourseModule" (
    "id" TEXT NOT NULL,
    "course_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CourseModule_pkey" PRIMARY KEY ("id")
  )`,

  `CREATE TABLE IF NOT EXISTS "Lesson" (
    "id" TEXT NOT NULL,
    "module_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "video_provider" TEXT NOT NULL DEFAULT 'YOUTUBE',
    "video_url" TEXT,
    "duration_sec" INTEGER NOT NULL DEFAULT 0,
    "content_md" TEXT,
    "attachment_url" TEXT,
    "is_free_preview" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Lesson_pkey" PRIMARY KEY ("id")
  )`,

  `CREATE TABLE IF NOT EXISTS "CourseEnrollment" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "course_id" TEXT NOT NULL,
    "contact_id" TEXT NOT NULL,
    "order_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "access_token" TEXT NOT NULL,
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CourseEnrollment_pkey" PRIMARY KEY ("id")
  )`,

  `CREATE TABLE IF NOT EXISTS "LessonProgress" (
    "id" TEXT NOT NULL,
    "contact_id" TEXT NOT NULL,
    "lesson_id" TEXT NOT NULL,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "watched_sec" INTEGER NOT NULL DEFAULT 0,
    "completed_at" TIMESTAMP(3),
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LessonProgress_pkey" PRIMARY KEY ("id")
  )`,

  `CREATE UNIQUE INDEX IF NOT EXISTS "Course_organization_id_slug_key" ON "Course"("organization_id", "slug")`,
  `CREATE INDEX IF NOT EXISTS "Course_organization_id_is_published_idx" ON "Course"("organization_id", "is_published")`,
  `CREATE INDEX IF NOT EXISTS "CourseModule_course_id_position_idx" ON "CourseModule"("course_id", "position")`,
  `CREATE INDEX IF NOT EXISTS "Lesson_module_id_position_idx" ON "Lesson"("module_id", "position")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "CourseEnrollment_access_token_key" ON "CourseEnrollment"("access_token")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "CourseEnrollment_course_id_contact_id_key" ON "CourseEnrollment"("course_id", "contact_id")`,
  `CREATE INDEX IF NOT EXISTS "CourseEnrollment_organization_id_contact_id_idx" ON "CourseEnrollment"("organization_id", "contact_id")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "LessonProgress_contact_id_lesson_id_key" ON "LessonProgress"("contact_id", "lesson_id")`,
  `CREATE INDEX IF NOT EXISTS "LessonProgress_contact_id_idx" ON "LessonProgress"("contact_id")`,

  `DO $$
  BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Course_organization_id_fkey') THEN
          ALTER TABLE "Course" ADD CONSTRAINT "Course_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CourseModule_course_id_fkey') THEN
          ALTER TABLE "CourseModule" ADD CONSTRAINT "CourseModule_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Lesson_module_id_fkey') THEN
          ALTER TABLE "Lesson" ADD CONSTRAINT "Lesson_module_id_fkey" FOREIGN KEY ("module_id") REFERENCES "CourseModule"("id") ON DELETE CASCADE ON UPDATE CASCADE;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CourseEnrollment_organization_id_fkey') THEN
          ALTER TABLE "CourseEnrollment" ADD CONSTRAINT "CourseEnrollment_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CourseEnrollment_course_id_fkey') THEN
          ALTER TABLE "CourseEnrollment" ADD CONSTRAINT "CourseEnrollment_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CourseEnrollment_contact_id_fkey') THEN
          ALTER TABLE "CourseEnrollment" ADD CONSTRAINT "CourseEnrollment_contact_id_fkey" FOREIGN KEY ("contact_id") REFERENCES "Contact"("id") ON DELETE CASCADE ON UPDATE CASCADE;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CourseEnrollment_order_id_fkey') THEN
          ALTER TABLE "CourseEnrollment" ADD CONSTRAINT "CourseEnrollment_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'LessonProgress_contact_id_fkey') THEN
          ALTER TABLE "LessonProgress" ADD CONSTRAINT "LessonProgress_contact_id_fkey" FOREIGN KEY ("contact_id") REFERENCES "Contact"("id") ON DELETE CASCADE ON UPDATE CASCADE;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'LessonProgress_lesson_id_fkey') THEN
          ALTER TABLE "LessonProgress" ADD CONSTRAINT "LessonProgress_lesson_id_fkey" FOREIGN KEY ("lesson_id") REFERENCES "Lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;
      END IF;
  END $$;`,
];

async function main() {
  console.log('[Migration] Application des tables Formations / Memberships sur Neon...');
  for (let i = 0; i < STATEMENTS.length; i++) {
    await prisma.$executeRawUnsafe(STATEMENTS[i]);
  }

  const tables = await prisma.$queryRaw<Array<{ tablename: string }>>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename IN ('Course', 'CourseModule', 'Lesson', 'CourseEnrollment', 'LessonProgress') ORDER BY tablename;
  `;
  console.log(
    '[Migration] Tables confirmées en base Neon :',
    tables.map((t) => t.tablename),
  );
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error('[Migration] Erreur :', e);
  process.exit(1);
});
