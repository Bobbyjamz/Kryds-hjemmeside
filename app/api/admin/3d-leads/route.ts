import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { readLead3D, readLeads3D, readTexts3D, saveLeads3D } from "@/lib/db";
import { applyOutcome, callBlock, cleanChange, todayInCopenhagen, type Outcome } from "@/lib/leads3d";

const OUTCOMES: Outcome[] = ["intet-svar", "ring-igen", "ja-til-sms", "moede", "nej"];
const DB_DOWN = "Databasen svarer ikke. Intet er ændret. Prøv igen om lidt.";
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function GET() {
  if (!(await getAdminSession())) return fail("Unauthorized", 401);
  try {
    const [leads, texts] = await Promise.all([readLeads3D(), readTexts3D()]);
    return NextResponse.json({ leads, texts, today: todayInCopenhagen() });
  } catch {
    return fail(DB_DOWN, 503);
  }
}

/** Body: { id, outcome, date? } efter et opkald, eller { id, change } ved en rettelse. */
export async function PATCH(req: NextRequest) {
  if (!(await getAdminSession())) return fail("Unauthorized", 401);
  const body = await req.json().catch(() => null);
  if (!body || typeof body.id !== "string") return fail("Firmaet mangler.", 400);

  let lead;
  try {
    lead = await readLead3D(body.id);
  } catch {
    return fail(DB_DOWN, 503);
  }
  if (!lead) return fail("Firmaet findes ikke mere.", 404);

  const today = todayInCopenhagen();
  let next;
  try {
    if (body.outcome !== undefined) {
      if (!OUTCOMES.includes(body.outcome)) return fail("Ukendt svar.", 400);
      const blocked = callBlock(lead, today);
      if (blocked) return fail(blocked, 409);
      next = applyOutcome(lead, body.outcome, today, String(body.date ?? ""));
    } else {
      next = { ...lead, ...cleanChange(body.change ?? {}) };
    }
  } catch (err) {
    return fail(err instanceof Error ? err.message : "Ugyldig værdi.", 400);
  }

  try {
    await saveLeads3D([next]);
  } catch {
    return fail(DB_DOWN, 503);
  }
  return NextResponse.json({ lead: next });
}
