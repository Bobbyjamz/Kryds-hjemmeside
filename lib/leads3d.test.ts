import { describe, expect, it } from "vitest";
import {
  addDays, addWeekdays, applyOutcome, callBlock, cleanChange, mergeImport, newLead, parseLeadSheet,
  parseTextSheets, smsText, textBlock, todaysCalls, type Lead3D, type ParsedLead,
} from "./leads3d";

const TODAY = "2027-01-25"; // en mandag
let n = 0;
const id = () => `id${++n}`;

const lead = (over: Partial<Lead3D> = {}): Lead3D => ({
  ...newLead(`t${++n}`), name: "Prøvefirma ApS", phone: "00 00 00 01",
  cvrCheck: "ok", cvrCheckedOn: "2027-01-10", ...over,
});
const parsed = (over: Partial<ParsedLead> = {}): ParsedLead => {
  const { id: _id, ...rest } = lead(over);
  return rest;
};

const HEAD = ["Nr.", "Firma", "By", "Telefon", "Må du ringe? (CVR-tjek)", "Kontaktperson", "Det kan de nok bruge (Claudes gæt)",
  "Spørg om det her", "Status", "Ringet den", "Ja til sms den", "Det siger de, de skal bruge", "Ring igen den", "Sms, du kan sende",
  "Hjemmeside", "CVR-nr.", "Gruppe", "Navn og rolle (fra deres side)", "Mail (skriv kun efter ja)"];
const row = (over: Record<number, unknown> = {}) => {
  const base: unknown[] = ["Anneks 1", "Prøvefirma ApS", "Testby", "00 00 00 01", "OK", "Bo", "3D af anneks", "Hvad viser I kunden?",
    "Ikke ringet", "", "", "", "", "", "https://example.dk", "00000001", "Anneks", "Bo, ejer", "bo@example.dk"];
  return base.map((v, i) => (i in over ? over[i] : v));
};
const sheet = (...rows: unknown[][]) => [["Titel"], [], [], [], HEAD, ...rows];
const opts = { fileName: "Ringeliste - prøve.xlsx", checkedOn: "2027-01-10", allChecked: false };

describe("må der ringes?", () => {
  it("ja, når CVR er OK og tjekket for nylig", () => expect(callBlock(lead(), TODAY)).toBeNull());
  it("nej, når CVR ikke er tjekket", () => expect(callBlock(lead({ cvrCheck: "unknown" }), TODAY)).toMatch(/ikke tjekket/));
  it("nej, når firmaet er reklamebeskyttet", () => expect(callBlock(lead({ cvrCheck: "protected" }), TODAY)).toMatch(/reklamebeskyttet/));
  it("nej, når OK ikke har en dato", () => expect(callBlock(lead({ cvrCheckedOn: "" }), TODAY)).toMatch(/dato/));
  it("ja på dag 30 og nej på dag 31 efter tjekket", () => {
    expect(callBlock(lead({ cvrCheckedOn: "2026-12-26" }), TODAY)).toBeNull();
    expect(callBlock(lead({ cvrCheckedOn: "2026-12-25" }), TODAY)).toMatch(/30 dage/);
  });
  it("nej, når de har sagt nej tak", () => expect(callBlock(lead({ status: "Nej tak" }), TODAY)).toMatch(/sagt nej/));
  it("nej, når telefonnummeret mangler", () => expect(callBlock(lead({ phone: "" }), TODAY)).toMatch(/telefonnummer/));
});

describe("må der skrives?", () => {
  it("nej uden dato for ja", () => expect(textBlock(lead(), TODAY)).toMatch(/sagt ja/));
  it("ja, når de har sagt ja", () => expect(textBlock(lead({ smsConsentOn: TODAY }), TODAY)).toBeNull());
  it("nej, når datoen ligger i fremtiden", () => expect(textBlock(lead({ smsConsentOn: "2027-02-01" }), TODAY)).not.toBeNull());
  it("nej, når de senere har sagt nej tak", () => expect(textBlock(lead({ smsConsentOn: TODAY, status: "Nej tak" }), TODAY)).toMatch(/sagt nej/));
});

describe("ring i dag", () => {
  it("tager aftalte opkald først, fylder op med nye og springer spærrede over", () => {
    const due = lead({ status: "Ring igen", nextCallOn: "2027-01-24" });
    const fresh = [lead(), lead(), lead()];
    const list = [...fresh, lead({ cvrCheck: "unknown" }), lead({ status: "Ring igen", nextCallOn: "2027-02-10" }), due];
    expect(todaysCalls(list, TODAY, 3).map((l) => l.id)).toEqual([due.id, fresh[0].id, fresh[1].id]);
  });
  it("skjuler aldrig et aftalt opkald, selv om der er flere end fem", () => {
    const due = Array.from({ length: 7 }, () => lead({ status: "Ring igen", nextCallOn: TODAY }));
    expect(todaysCalls(due, TODAY, 5)).toHaveLength(7);
  });
  it("tæller dagens opkald med, så der ikke kommer nye hele dagen", () => {
    const done = lead({ status: "Intet svar", lastCalledOn: TODAY, nextCallOn: "2027-01-27" });
    expect(todaysCalls([done, lead(), lead()], TODAY, 2)).toHaveLength(1);
  });
});

describe("efter opkaldet", () => {
  it("intet svar: prøv igen om to hverdage, og hvil 90 dage efter tredje forsøg", () => {
    const first = applyOutcome(lead(), "intet-svar", TODAY);
    expect(first).toMatchObject({ status: "Intet svar", attempts: 1, nextCallOn: "2027-01-27", lastCalledOn: TODAY });
    expect(applyOutcome({ ...first, attempts: 2 }, "intet-svar", TODAY).nextCallOn).toBe("2027-04-25");
  });
  it("ja til sms gemmer datoen for ja", () =>
    expect(applyOutcome(lead(), "ja-til-sms", TODAY)).toMatchObject({ status: "Ja til sms", smsConsentOn: TODAY, nextCallOn: "2027-01-28" }));
  it("nej tak fjerner næste opkald", () =>
    expect(applyOutcome(lead({ nextCallOn: TODAY }), "nej", TODAY)).toMatchObject({ status: "Nej tak", nextCallOn: "" }));
  it("ring igen og møde kræver en dato, der ikke er passeret", () => {
    expect(() => applyOutcome(lead(), "ring-igen", TODAY)).toThrow(/dato/);
    expect(() => applyOutcome(lead(), "moede", TODAY, "2027-01-24")).toThrow(/dato/);
    expect(applyOutcome(lead(), "moede", TODAY, "2027-02-02")).toMatchObject({ status: "Møde aftalt", meetingOn: "2027-02-02" });
  });
  it("ændrer ikke det oprindelige firma", () => {
    const l = lead();
    applyOutcome(l, "nej", TODAY);
    expect(l.status).toBe("Ikke ringet");
  });
  it("regner hverdage hen over en weekend og sommertid", () => {
    expect(addWeekdays("2027-01-29", 2)).toBe("2027-02-02");
    expect(addDays("2027-03-27", 2)).toBe("2027-03-29");
  });
});

describe("læs Excel", () => {
  it("finder overskrifterne i række 5 og springer eksemplet og tomme rækker over", () => {
    const r = parseLeadSheet(sheet(row({ 0: "Eks.", 1: "Eksempelfirma" }), row(), row({ 1: "" })), opts);
    expect(r.leads).toHaveLength(1);
    expect(r.leads[0]).toMatchObject({ name: "Prøvefirma ApS", group: "Anneks", cvr: "00000001", cvrCheck: "ok", cvrCheckedOn: "2027-01-10", email: "bo@example.dk" });
  });
  it("oversætter CVR-kolonnen og gætter aldrig på OK", () => {
    const checks = ["OK", "Ikke tjekket", "Beskyttet", "", "ok?"].map((v) => parseLeadSheet(sheet(row({ 4: v })), opts).leads[0].cvrCheck);
    expect(checks).toEqual(["ok", "unknown", "protected", "unknown", "unknown"]);
  });
  it("uden CVR-kolonne er alle ukendte, medmindre Krystian siger, at filen er tjekket", () => {
    const aoa = sheet(row()).map((r) => r.filter((_, i) => i !== 4 && i !== 15 && i !== 16));
    expect(parseLeadSheet(aoa, opts).leads[0]).toMatchObject({ cvrCheck: "unknown", cvrCheckedOn: "", group: "Prøve" });
    expect(parseLeadSheet(aoa, { ...opts, allChecked: true }).leads[0]).toMatchObject({ cvrCheck: "ok", cvrCheckedOn: "2027-01-10" });
  });
  it("læser datoer som Excel-tal, dato og dansk tekst", () => {
    for (const v of [46412, "25-01-2027", "2027-01-25"]) expect(parseLeadSheet(sheet(row({ 12: v })), opts).leads[0].nextCallOn).toBe(TODAY);
  });
  it("tager kun almindelige webadresser med", () => {
    expect(parseLeadSheet(sheet(row({ 14: "javascript:alert(1)" })), opts).leads[0].website).toBe("");
  });
  it("siger nej til et ark uden Firma og Telefon", () => expect(() => parseLeadSheet([["A", "B"], [1, 2]], opts)).toThrow(/Firma/));
});

describe("ny import", () => {
  it("beholder noter, status og datoer på et firma, der findes", () => {
    const old = lead({ cvr: "00000001", status: "Ring igen", notes: "Ring efter ferien", nextCallOn: "2027-02-01", attempts: 2, group: "Anneks" });
    const r = mergeImport([old], [parsed({ cvr: "00000001", group: "Anneks", city: "Ny by" })], id);
    expect(r).toMatchObject({ added: 0, updated: 1 });
    expect(r.leads[0]).toMatchObject({ id: old.id, status: "Ring igen", notes: "Ring efter ferien", nextCallOn: "2027-02-01", attempts: 2, city: "Ny by" });
  });
  it("sletter ikke firmaer, der mangler i den nye fil", () => {
    const old = lead({ cvr: "00000009", phone: "00 00 00 09" });
    expect(mergeImport([old], [parsed({ cvr: "00000001" })], id).leads).toHaveLength(2);
  });
  it("matcher på telefon, når CVR mangler, uanset mellemrum og +45", () => {
    const r = mergeImport([lead({ cvr: "", phone: "00 00 00 01" })], [parsed({ cvr: "00000001", phone: "+45 00000001" })], id);
    expect(r).toMatchObject({ added: 0, updated: 1 });
    expect(r.leads[0].cvr).toBe("00000001");
  });
  it("holder to firmaer med samme telefon og hvert sit CVR adskilt", () =>
    expect(mergeImport([lead({ cvr: "00000001" })], [parsed({ cvr: "00000002" })], id).added).toBe(1));
  it("samler samme firma to gange i én fil", () =>
    expect(mergeImport([], [parsed({ cvr: "00000001" }), parsed({ cvr: "00000001" })], id).leads).toHaveLength(1));
  it("lader ikke et ældre eller manglende tjek slette en beskyttelse", () => {
    const old = lead({ cvr: "00000001", cvrCheck: "protected", cvrCheckedOn: "2027-01-20" });
    expect(mergeImport([old], [parsed({ cvr: "00000001", cvrCheck: "ok", cvrCheckedOn: "2027-01-10" })], id).leads[0].cvrCheck).toBe("protected");
    expect(mergeImport([old], [parsed({ cvr: "00000001", cvrCheck: "unknown", cvrCheckedOn: "" })], id).leads[0].cvrCheck).toBe("protected");
    expect(mergeImport([old], [parsed({ cvr: "00000001", cvrCheck: "ok", cvrCheckedOn: "2027-01-24" })], id).leads[0].cvrCheck).toBe("ok");
  });
  it("beholder et nej tak, også når filen siger noget andet", () => {
    const old = lead({ cvr: "00000001", status: "Nej tak" });
    expect(mergeImport([old], [parsed({ cvr: "00000001", status: "Ja til sms", smsConsentOn: TODAY })], id).leads[0]).toMatchObject({ status: "Nej tak", smsConsentOn: "" });
  });
});

describe("nej tak i filen", () => {
  it("gælder, også når firmaet er i gang på siden", () => {
    const old = lead({ cvr: "00000001", status: "Ring igen", nextCallOn: "2027-02-01", lastCalledOn: TODAY });
    expect(mergeImport([old], [parsed({ cvr: "00000001", status: "Nej tak" })], id).leads[0]).toMatchObject({ status: "Nej tak", nextCallOn: "" });
  });
});

describe("rettelser fra siden", () => {
  it("tager kun kendte felter med gyldige værdier", () => {
    expect(cleanChange({ notes: "Hej", id: "x", phone: "1" })).toEqual({ notes: "Hej" });
    expect(() => cleanChange({ status: "Hvad som helst" })).toThrow();
    expect(() => cleanChange({ nextCallOn: "i morgen" })).toThrow();
    expect(() => cleanChange({ nextCallOn: "2027-02-31" })).toThrow();
    expect(cleanChange({ nextCallOn: "" })).toEqual({ nextCallOn: "" });
  });
});

describe("priser og tekster", () => {
  const texts = parseTextSheets({
    Priser: [["Pakke", "Det får kunden", "Pris"], ["Prøvepakke", "Ét billede", "1 kr."]],
    Grupper: [["Gruppe", "Det laver vi", "Pris"], ["Anneks", "Vi tegner.", "Prisen er 1 kr."]],
    Manusser: [["Hvornår", "Det siger du"], ["Start", "Hej"]],
    Sms: [["Status", "Tekst"], ["Ja til sms", "Hej [navn]. [ydelse] [pris] Farvel"]],
  });
  it("sætter navn, ydelse og pris ind", () =>
    expect(smsText(lead({ group: "Anneks", status: "Ja til sms", contact: "Bo" }), texts)).toBe("Hej Bo. Vi tegner. Prisen er 1 kr. Farvel"));
  it("udelader navnet, når det mangler", () =>
    expect(smsText(lead({ group: "Anneks", status: "Ja til sms", contact: "" }), texts)).toBe("Hej. Vi tegner. Prisen er 1 kr. Farvel"));
  it("giver ingen tekst, når gruppen ikke har en pris", () =>
    expect(smsText(lead({ group: "Ukendt", status: "Ja til sms" }), texts)).toBeNull());
  it("siger nej til en fil uden arkene", () => expect(() => parseTextSheets({ Ark1: [["A"]] })).toThrow(/Priser/));
});
