import { prisma } from "../src/config/db.js";

async function main() {
  const before = await prisma.$queryRaw`
    SELECT platform::text AS platform, COUNT(*)::int AS count
    FROM "JobPosting"
    GROUP BY platform
    ORDER BY platform
  `;

  console.log("Before cleanup:", before);

  await prisma.$executeRawUnsafe(`
    DELETE FROM "JobPosting"
    WHERE platform IN ('UPWORK', 'FIVERR')
  `);

  await prisma.$executeRawUnsafe(`
    DO $$
    BEGIN
      IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'JobPlatform_new') THEN
        DROP TYPE "JobPlatform_new";
      END IF;

      CREATE TYPE "JobPlatform_new" AS ENUM ('REMOTEOK', 'ARBEITNOW');

      ALTER TABLE "JobPosting"
      ALTER COLUMN "platform" TYPE "JobPlatform_new"
      USING (platform::text::"JobPlatform_new");

      DROP TYPE "JobPlatform";
      ALTER TYPE "JobPlatform_new" RENAME TO "JobPlatform";
    END
    $$;
  `);

  const after = await prisma.$queryRaw`
    SELECT platform::text AS platform, COUNT(*)::int AS count
    FROM "JobPosting"
    GROUP BY platform
    ORDER BY platform
  `;

  console.log("After cleanup:", after);
}

main()
  .catch((error) => {
    console.error("Cleanup failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
