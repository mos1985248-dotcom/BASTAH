// lib/prisma.ts
// Prisma Client Singleton
//
// لماذا singleton: في بيئة serverless (Vercel) وفي dev مع hot-reload،
// كل استدعاء لـ `new PrismaClient()` يفتح اتصال جديد بقاعدة البيانات.
// بدون هذا النموذج، التطوير المحلي يستهلك كل connections متاحة بسرعة
// (خاصية Next.js Fast Refresh تُعيد تحميل الموديولات كثيراً).

import { PrismaClient } from "@prisma/client";
import { connectionInfo } from "./db-connection-info";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};
if(!globalForPrisma.prisma && process.env.VERCEL_ENV==="production") console.info("[db-connection-config]",connectionInfo(process.env.DATABASE_URL));

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["error", "warn"]
        : ["error"],
    // Prisma Accelerate / PgBouncer متوافق — استخدمي DATABASE_URL مع ?pgbouncer=true
    // في الإنتاج لتجنّب استهلاك connections مباشرة من serverless functions
  });

// Reuse within a warm serverless process, including separately loaded server modules.
globalForPrisma.prisma = prisma;

export default prisma;
