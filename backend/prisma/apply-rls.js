require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');
const runtimePrisma = require('../src/config/db');

const directPrisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DIRECT_URL || process.env.DATABASE_URL,
    },
  },
});

async function applyRls() {
  const sql = fs.readFileSync(path.join(__dirname, 'enable-rls.sql'), 'utf8');
  await directPrisma.$executeRawUnsafe(sql);

  const [verified, policies, views] = await Promise.all([
    directPrisma.$queryRawUnsafe(
      "SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename"
    ),
    directPrisma.$queryRawUnsafe(
      "SELECT COUNT(*)::int AS count FROM pg_policies WHERE schemaname = 'public' AND policyname = 'Deny public API access'"
    ),
    directPrisma.$queryRawUnsafe(
      "SELECT viewname FROM pg_views WHERE schemaname = 'public'"
    ),
  ]);

  let anonBlocked = false;
  try {
    await directPrisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe('SET LOCAL ROLE anon');
      await tx.$queryRawUnsafe('SELECT id FROM public.users LIMIT 1');
    });
  } catch {
    anonBlocked = true;
  }

  const stillDisabled = verified.filter((t) => !t.rowsecurity);

  // Confirm runtime backend connection (DATABASE_URL) continues operating normally
  const [usersCount, campersCount, periodsCount] = await Promise.all([
    runtimePrisma.user.count(),
    runtimePrisma.camper.count(),
    runtimePrisma.period.count(),
  ]);

  console.log(`Enabled RLS on ${verified.length} public table(s). Unprotected: ${stillDisabled.length}`);
  console.log(`Deny policies active: ${policies[0]?.count ?? 0}. Anonymous read blocked: ${anonBlocked}`);
  console.log(`Public views: ${views.length}. Backend runtime check OK (users=${usersCount}, campers=${campersCount}, periods=${periodsCount}).`);
  verified.forEach((t) => console.log(`  - ${t.tablename}: rowsecurity=${t.rowsecurity}`));

  if (stillDisabled.length > 0 || !anonBlocked) {
    throw new Error('RLS verification check failed');
  }
}

applyRls()
  .catch((err) => {
    console.error('Failed to apply RLS:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await Promise.all([directPrisma.$disconnect(), runtimePrisma.$disconnect()]);
  });
