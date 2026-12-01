import { prisma } from "@/lib/prisma";
import { TERMS_VERSION } from "@/src/config/site";

export async function readTermsAcceptance(userId: string) {
  const record = await prisma.termsAcceptance.findUnique({
    where: { userId_version: { userId, version: TERMS_VERSION } },
    select: { acceptedAt: true },
  });
  return { version: TERMS_VERSION, acceptedAt: record?.acceptedAt ?? null };
}

export async function recordTermsAcceptance(userId: string, version: string) {
  if (version !== TERMS_VERSION) throw new Error("Terms version changed");
  // Unique key + ON CONFLICT DO NOTHING preserves the original acceptance timestamp.
  await prisma.termsAcceptance.createMany({ data: [{ userId, version }], skipDuplicates: true });
  return readTermsAcceptance(userId);
}
