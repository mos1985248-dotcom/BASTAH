import { PrismaClient } from "@prisma/client";
import { publicKnowledge, normalizeArabic } from "../lib/munira/public-guide";

const prisma = new PrismaClient();

async function seed() {
  const baseline = [...new Map(publicKnowledge.map(({ question, answer }) => {
    const questionKey = normalizeArabic(question);
    return [questionKey, { question, questionKey, answer, published: true, aliases: [] }];
  })).values()];

  const result = await prisma.$transaction(async tx => {
    // Use the same lock and library limit as the administration route.
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(73829104)::text`;
    const existing = await tx.muniraKnowledgeArticle.findMany({ select: { questionKey: true } });
    const keys = new Set(existing.map(row => row.questionKey));
    const missing = baseline.filter(row => !keys.has(row.questionKey));
    if (existing.length + missing.length > 100) throw new Error("Not enough room to seed the missing articles.");
    return tx.muniraKnowledgeArticle.createMany({ data: missing, skipDuplicates: true });
  });
  console.log(`Munira knowledge articles inserted: ${result.count}`);
}

seed().catch(error => {
  console.error(error instanceof Error ? error.message : "Knowledge seed failed.");
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
