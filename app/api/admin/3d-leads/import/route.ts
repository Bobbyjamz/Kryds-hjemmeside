import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { generateId, readLeads3D, saveLeads3D, saveTexts3D } from "@/lib/db";
import { mergeImport, parseLeadSheet, parseTextSheets, todayInCopenhagen } from "@/lib/leads3d";

const MAX_BYTES = 2 * 1024 * 1024;
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: NextRequest) {
  if (!(await getAdminSession())) return fail("Unauthorized", 401);

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!form || !(file instanceof File)) return fail("Vælg en Excel-fil.", 400);
  if (!/\.xlsx$/i.test(file.name)) return fail("Filen skal være en .xlsx-fil.", 400);
  if (file.size > MAX_BYTES) return fail("Filen er over 2 MB.", 400);

  const checkedOn = String(form.get("checkedOn") ?? "");
  if (checkedOn && (!/^\d{4}-\d{2}-\d{2}$/.test(checkedOn) || checkedOn > todayInCopenhagen())) {
    return fail("Datoen for CVR-tjekket kan ikke ligge i fremtiden.", 400);
  }

  let sheets: Record<string, unknown[][]>;
  try {
    const XLSX = await import("xlsx");
    const book = XLSX.read(Buffer.from(await file.arrayBuffer()), { type: "buffer" });
    sheets = Object.fromEntries(
      book.SheetNames.map((n) => [n, XLSX.utils.sheet_to_json<unknown[]>(book.Sheets[n], { header: 1, defval: "", blankrows: false })]),
    );
  } catch {
    return fail("Filen kan ikke læses. Åbn den i Excel, og gem den igen.", 400);
  }

  let work: () => Promise<Record<string, unknown>>;
  try {
    if (sheets.Priser && sheets.Manusser) {
      const texts = parseTextSheets(sheets);
      work = async () => {
        await saveTexts3D(texts);
        return { kind: "tekster", packages: texts.packages.length, scripts: texts.scripts.length };
      };
    } else {
      const first = sheets.Ringeliste ?? Object.values(sheets)[0] ?? [];
      const parsed = parseLeadSheet(first, { fileName: file.name, checkedOn, allChecked: form.get("allChecked") === "ja" });
      if (parsed.leads.some((l) => l.cvrCheck === "ok") && !checkedOn) return fail("Vælg den dag, CVR blev tjekket.", 400);
      work = async () => {
        const merged = mergeImport(await readLeads3D(), parsed.leads, generateId);
        await saveLeads3D(merged.changed);
        return { kind: "kontakter", added: merged.added, updated: merged.updated, skipped: parsed.skipped, total: merged.leads.length };
      };
    }
  } catch (err) {
    return fail(err instanceof Error ? err.message : "Filen kan ikke læses.", 400);
  }

  try {
    return NextResponse.json(await work());
  } catch {
    return fail("Databasen svarer ikke. Prøv igen om lidt.", 503);
  }
}
