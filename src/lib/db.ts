// Prisma Client singleton untuk Next.js (Prisma 7: wajib pakai driver adapter).
// DATABASE_URL = pooler PgBouncer port 6543 (connection: false) → runtime app.
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  pgPool?: Pool;
};

function createPgPool() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL!,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });

  // Mencegah unhandled error saat idle client diputus oleh PgBouncer Supabase
  pool.on("error", (err) => {
    console.warn("[pg.Pool] Supabase idle connection closed/error:", err.message);
  });

  return pool;
}

export const pool = globalForPrisma.pgPool ?? createPgPool();
if (process.env.NODE_ENV !== "production") globalForPrisma.pgPool = pool;

function createPrismaClient() {
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
