/* Regler for fanen "3D leads": hvem der må ringes til, hvem der må skrives til, og import fra Excel.
   Repoet er offentligt: ingen kontakter, priser eller manusser her. De ligger i databasen. */

export const STATUSES = [
  "Ikke ringet", "Intet svar", "Ring igen", "Ja til sms", "Møde aftalt",
  "Ja til prøve", "Mangler materiale", "Leveret", "Nej tak",
] as const;
export type Status = (typeof STATUSES)[number];
export type CvrCheck = "ok" | "protected" | "unknown";
export type Outcome = "intet-svar" | "ring-igen" | "ja-til-sms" | "moede" | "nej";

/* Alle datoer er tekst som "2027-01-25". Tom tekst betyder ingen dato. */
export interface Lead3D {
  id: string;
  name: string;
  group: string;
  city: string;
  phone: string;
  cvr: string;
  contact: string;
  role: string;
  email: string;
  website: string;
  need: string;
  question: string;
  cvrCheck: CvrCheck;
  cvrCheckedOn: string;
  status: Status;
  attempts: number;
  lastCalledOn: string;
  smsConsentOn: string;
  nextCallOn: string;
  meetingOn: string;
  theySaid: string;
  notes: string;
}
export type ParsedLead = Omit<Lead3D, "id">;

export interface Texts3D {
  packages: { name: string; gets: string; price: string }[];
  groups: { name: string; offer: string; price: string }[];
  scripts: { when: string; text: string }[];
  sms: { status: string; text: string }[];
}

export const CHECK_DAYS = 30;
const MAX_ATTEMPTS = 3;
const MAX_TEXT = 1000;

export function newLead(id: string): Lead3D {
  return {
    id, name: "", group: "", city: "", phone: "", cvr: "", contact: "", role: "", email: "", website: "",
    need: "", question: "", cvrCheck: "unknown", cvrCheckedOn: "", status: "Ikke ringet", attempts: 0,
    lastCalledOn: "", smsConsentOn: "", nextCallOn: "", meetingOn: "", theySaid: "", notes: "",
  };
}

// ── Datoer ────────────────────────────────────────────────────────────────

export function todayInCopenhagen(now = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Copenhagen" }).format(now);
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function addWeekdays(date: string, days: number): string {
  let d = date;
  for (let left = days; left > 0; ) {
    d = addDays(d, 1);
    const day = new Date(`${d}T00:00:00Z`).getUTCDay();
    if (day !== 0 && day !== 6) left--;
  }
  return d;
}

function isDate(v: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

// ── Må der ringes, og må der skrives? ─────────────────────────────────────

/** Giver grunden til, at der ikke må ringes. null betyder, at der må ringes. */
export function callBlock(l: Lead3D, today: string): string | null {
  if (l.status === "Nej tak") return "De har sagt nej tak. Ring ikke igen.";
  if (l.cvrCheck === "protected") return "Firmaet er reklamebeskyttet i CVR. Ring ikke.";
  if (l.cvrCheck !== "ok") return "CVR er ikke tjekket endnu.";
  if (!l.cvrCheckedOn) return "CVR-tjekket har ingen dato. Tjek igen.";
  if (addDays(l.cvrCheckedOn, CHECK_DAYS) < today) return `CVR-tjekket er over ${CHECK_DAYS} dage gammelt. Tjek igen.`;
  if (!l.phone) return "Der mangler et telefonnummer.";
  return null;
}

/** Giver grunden til, at der ikke må skrives. null betyder, at de har sagt ja. */
export function textBlock(l: Lead3D, today: string): string | null {
  if (l.status === "Nej tak") return "De har sagt nej tak. Skriv ikke.";
  if (!l.smsConsentOn) return "De har ikke sagt ja til sms eller mail endnu. Spørg i telefonen.";
  if (l.smsConsentOn > today) return "Datoen for deres ja ligger i fremtiden.";
  return null;
}

/** Aftalte opkald først. Derefter nye firmaer, til der er nok til dagen. */
export function todaysCalls(leads: Lead3D[], today: string, max = 5): Lead3D[] {
  const open = leads.filter((l) => callBlock(l, today) === null && l.lastCalledOn !== today);
  const due = open
    .filter((l) => l.nextCallOn && l.nextCallOn <= today)
    .sort((a, b) => a.nextCallOn.localeCompare(b.nextCallOn));
  const calledToday = leads.filter((l) => l.lastCalledOn === today).length;
  const fresh = open.filter((l) => l.status === "Ikke ringet" && !l.nextCallOn);
  return [...due, ...fresh.slice(0, Math.max(0, max - due.length - calledToday))];
}

// ── Efter opkaldet ────────────────────────────────────────────────────────

export function applyOutcome(l: Lead3D, outcome: Outcome, today: string, date = ""): Lead3D {
  const called = { ...l, lastCalledOn: today };
  if ((outcome === "ring-igen" || outcome === "moede") && (!isDate(date) || date < today)) {
    throw new Error("Vælg en dato fra i dag og frem.");
  }
  switch (outcome) {
    case "intet-svar": {
      const attempts = l.attempts + 1;
      const nextCallOn = attempts >= MAX_ATTEMPTS ? addDays(today, 90) : addWeekdays(today, 2);
      return { ...called, status: "Intet svar", attempts, nextCallOn };
    }
    case "ring-igen":
      return { ...called, status: "Ring igen", attempts: 0, nextCallOn: date };
    case "ja-til-sms":
      return { ...called, status: "Ja til sms", attempts: 0, smsConsentOn: today, nextCallOn: addWeekdays(today, 3) };
    case "moede":
      return { ...called, status: "Møde aftalt", attempts: 0, meetingOn: date, nextCallOn: "" };
    case "nej":
      return { ...called, status: "Nej tak", nextCallOn: "", meetingOn: "" };
  }
}

const DATE_FIELDS = ["lastCalledOn", "smsConsentOn", "nextCallOn", "meetingOn", "cvrCheckedOn"] as const;
const TEXT_FIELDS = ["notes", "theySaid"] as const;

/** Tager kun de felter med, som siden må ændre. Kaster en fejl ved ugyldige værdier. */
export function cleanChange(input: Record<string, unknown>): Partial<Lead3D> {
  const out: Partial<Lead3D> = {};
  for (const k of TEXT_FIELDS) {
    if (k in input) out[k] = String(input[k] ?? "").slice(0, 4000);
  }
  for (const k of DATE_FIELDS) {
    if (!(k in input)) continue;
    const v = String(input[k] ?? "");
    if (v && !isDate(v)) throw new Error("Datoen er ikke gyldig.");
    out[k] = v;
  }
  if ("status" in input) {
    if (!STATUSES.includes(input.status as Status)) throw new Error("Status er ikke gyldig.");
    out.status = input.status as Status;
  }
  if ("cvrCheck" in input) {
    if (!["ok", "protected", "unknown"].includes(input.cvrCheck as string)) throw new Error("CVR-tjekket er ikke gyldigt.");
    out.cvrCheck = input.cvrCheck as CvrCheck;
  }
  if ("attempts" in input) out.attempts = Math.min(99, Math.max(0, Math.trunc(Number(input.attempts) || 0)));
  return out;
}

// ── Læs Excel ─────────────────────────────────────────────────────────────

const text = (v: unknown) => String(v ?? "").trim().slice(0, MAX_TEXT);
const digits = (v: string) => v.replace(/\D/g, "").replace(/^(00)?45(?=\d{8}$)/, "");

function toDate(v: unknown): string {
  if (typeof v === "number" && v > 40000 && v < 80000) return addDays("1899-12-30", Math.floor(v));
  const s = text(v);
  const dk = s.match(/^(\d{1,2})[-./](\d{1,2})[-./](\d{4})$/);
  const iso = dk ? `${dk[3]}-${dk[2].padStart(2, "0")}-${dk[1].padStart(2, "0")}` : s.slice(0, 10);
  return isDate(iso) ? iso : "";
}

function toCheck(v: unknown): CvrCheck {
  const s = text(v).toLowerCase();
  return s === "ok" ? "ok" : s === "beskyttet" ? "protected" : "unknown";
}

function groupFromFile(fileName: string): string {
  const s = fileName.replace(/\.xlsx$/i, "").replace(/^.*?\s[-–—]\s/, "").trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export interface ImportOptions {
  fileName: string;
  /** Dagen, hvor CVR blev tjekket. Bruges på alle, der står som OK eller beskyttet. */
  checkedOn: string;
  /** Kun til filer uden kolonnen "Må du ringe?". */
  allChecked: boolean;
}

export function parseLeadSheet(rows: unknown[][], opts: ImportOptions): { leads: ParsedLead[]; skipped: number } {
  const headAt = rows.slice(0, 15).findIndex((r) => {
    const h = r.map((c) => text(c).toLowerCase());
    return h.includes("firma") && h.includes("telefon");
  });
  if (headAt < 0) throw new Error("Filen har ikke kolonnerne Firma og Telefon.");
  const heads = rows[headAt].map((c) => text(c).toLowerCase());
  const col = (start: string) => heads.findIndex((h) => h.startsWith(start));
  const at = {
    nr: col("nr"), name: heads.indexOf("firma"), city: col("by"), phone: heads.indexOf("telefon"), check: col("må du ringe"),
    contact: col("kontaktperson"), need: col("det kan de"), question: col("spørg om"), status: col("status"), called: col("ringet den"),
    consent: col("ja til sms"), said: col("det siger de"), next: col("ring igen"), website: col("hjemmeside"), cvr: col("cvr-nr"),
    group: col("gruppe"), role: col("navn og rolle"), email: col("mail"),
  };

  const body = rows.slice(headAt + 1).filter((r) => r.some((c) => text(c)));
  const real = body.filter((r) => text(r[at.name]) && !text(r[at.nr]).toLowerCase().startsWith("eks"));
  const leads = real.map((r): ParsedLead => {
    const get = (i: number) => (i < 0 ? "" : text(r[i]));
    const cvrCheck = at.check < 0 ? (opts.allChecked ? "ok" : "unknown") : toCheck(r[at.check]);
    const status = STATUSES.find((s) => s === get(at.status)) ?? "Ikke ringet";
    const cvr = digits(get(at.cvr));
    const website = get(at.website);
    const { id: _id, ...empty } = newLead("");
    return {
      ...empty,
      name: get(at.name), group: get(at.group) || groupFromFile(opts.fileName), city: get(at.city), phone: get(at.phone),
      cvr: cvr.length === 8 ? cvr : "", contact: get(at.contact), role: get(at.role), email: get(at.email),
      website: /^https?:\/\//i.test(website) ? website : "", need: get(at.need), question: get(at.question),
      cvrCheck, cvrCheckedOn: cvrCheck === "unknown" ? "" : opts.checkedOn,
      status, lastCalledOn: toDate(r[at.called]), smsConsentOn: toDate(r[at.consent]), nextCallOn: toDate(r[at.next]),
      theySaid: get(at.said),
    };
  });
  return { leads, skipped: body.length - leads.length };
}

// ── Saml en ny fil med det, der findes ────────────────────────────────────

const FACTS = ["name", "city", "phone", "cvr", "contact", "role", "email", "website", "need", "question"] as const;

function sameFirm(a: ParsedLead, b: ParsedLead): boolean {
  if (a.cvr && b.cvr) return a.cvr === b.cvr;
  const phone = digits(a.phone);
  return phone.length >= 8 && phone === digits(b.phone);
}

function mergeOne(old: Lead3D, next: ParsedLead): Lead3D {
  const sameGroup = old.group === next.group;
  const facts = Object.fromEntries(
    FACTS.map((k) => [k, sameGroup ? next[k] || old[k] : old[k] || next[k]]),
  ) as Pick<Lead3D, (typeof FACTS)[number]>;
  const newerCheck = next.cvrCheck !== "unknown" &&
    (next.cvrCheckedOn > old.cvrCheckedOn || (next.cvrCheckedOn === old.cvrCheckedOn && next.cvrCheck === "protected"));
  const untouched = old.status === "Ikke ringet" && !old.lastCalledOn;
  const work = untouched
    ? { status: next.status, lastCalledOn: next.lastCalledOn, smsConsentOn: old.smsConsentOn || next.smsConsentOn,
        nextCallOn: old.nextCallOn || next.nextCallOn, theySaid: old.theySaid || next.theySaid }
    : next.status === "Nej tak" ? { status: next.status, nextCallOn: "", meetingOn: "" } : {};
  return {
    ...old, ...facts, ...work,
    ...(newerCheck ? { cvrCheck: next.cvrCheck, cvrCheckedOn: next.cvrCheckedOn } : {}),
  };
}

/** Sletter aldrig et firma og overskriver aldrig noter, status eller datoer, som er sat på siden. */
export function mergeImport(existing: Lead3D[], incoming: ParsedLead[], makeId: () => string) {
  const leads = [...existing];
  const touched = new Set<string>();
  let added = 0;
  for (const next of incoming) {
    const i = leads.findIndex((l) => sameFirm(l, next));
    if (i < 0) {
      const created = { ...next, id: makeId() };
      leads.push(created);
      touched.add(created.id);
      added++;
    } else {
      leads[i] = mergeOne(leads[i], next);
      touched.add(leads[i].id);
    }
  }
  return { leads, changed: leads.filter((l) => touched.has(l.id)), added, updated: touched.size - added };
}

// ── Priser og tekster ─────────────────────────────────────────────────────

export function parseTextSheets(sheets: Record<string, unknown[][]>): Texts3D {
  const rows = (name: string) => {
    if (!sheets[name]) throw new Error(`Filen mangler arket ${name}. Den skal have Priser, Grupper, Manusser og Sms.`);
    return sheets[name].slice(1).map((r) => [0, 1, 2].map((i) => String(r[i] ?? "").trim().slice(0, 4000))).filter((r) => r[0]);
  };
  return {
    packages: rows("Priser").map(([name, gets, price]) => ({ name, gets, price })),
    groups: rows("Grupper").map(([name, offer, price]) => ({ name, offer, price })),
    scripts: rows("Manusser").map(([when, t]) => ({ when, text: t })),
    sms: rows("Sms").map(([status, t]) => ({ status, text: t })),
  };
}

export function smsText(l: Lead3D, texts: Texts3D): string | null {
  const template = texts.sms.find((s) => s.status === l.status)?.text;
  const group = texts.groups.find((g) => g.name.toLowerCase() === l.group.toLowerCase());
  if (!template || !group) return null;
  return template
    .replaceAll(" [navn]", l.contact ? ` ${l.contact}` : "")
    .replaceAll("[ydelse]", group.offer)
    .replaceAll("[pris]", group.price);
}
