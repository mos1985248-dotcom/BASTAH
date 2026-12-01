import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser, AuthError } from "@/lib/auth";
import { TERMS_VERSION } from "@/src/config/site";
import { readTermsAcceptance, recordTermsAcceptance } from "@/lib/terms-acceptance";

const headers = { "Cache-Control": "private, no-store" };
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers });
function failure(error: unknown) {
  if (error instanceof AuthError) return reply({ error: error.message }, error.status);
  console.error("[terms] unable to access acceptance record");
  return reply({ error: "تعذّر حفظ أو قراءة الموافقة مؤقتًا. حاول مجددًا." }, 503);
}

export async function GET() {
  try {
    const user = await requireUser();
    return reply(await readTermsAcceptance(user.id));
  } catch (error) { return failure(error); }
}
export async function POST(request: NextRequest) {
  try {
    const user = await requireUser();
    const parsed = z.object({ version: z.string().max(64), accepted: z.literal(true) }).strict().safeParse(await request.json().catch(() => null));
    if (!parsed.success) return reply({ error: "يلزم تأكيد الموافقة." }, 400);
    if (parsed.data.version !== TERMS_VERSION) return reply({ error: "تغيّر إصدار الشروط. أعد تحميل الصفحة." }, 409);
    return reply(await recordTermsAcceptance(user.id, parsed.data.version));
  } catch (error) { return failure(error); }
}
