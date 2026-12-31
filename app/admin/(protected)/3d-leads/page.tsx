"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { STATUSES, callBlock, todaysCalls, type Lead3D, type Texts3D } from "@/lib/leads3d";
import ImportBox from "./ImportBox";
import LeadDialog from "./LeadDialog";
import PricesTab from "./PricesTab";
import { FIELD, H2, PRIMARY, SECONDARY, showDate, telHref } from "./ui";

const PAGE = 40;

function LeadRow({ lead, today, onOpen }: { lead: Lead3D; today: string; onOpen: () => void }) {
  const blocked = callBlock(lead, today);
  const meta = [lead.group, lead.city, lead.status, lead.nextCallOn && `ring ${showDate(lead.nextCallOn)}`, lead.meetingOn && `møde ${showDate(lead.meetingOn)}`];
  return (
    <li className="flex items-stretch gap-3 py-2 border-b border-gray2">
      <button type="button" onClick={onOpen} className="flex-1 min-w-0 min-h-[56px] text-left py-1">
        <span className="block font-condensed font-bold text-[19px] leading-tight text-cream">{lead.name}</span>
        <span className="block text-[15px] leading-snug text-muted mt-1">{meta.filter(Boolean).join(" · ")}</span>
      </button>
      {blocked
        ? <span className="self-center w-[104px] text-right text-[14px] leading-snug text-muted">Må ikke ringes op</span>
        : <a href={telHref(lead.phone)} onClick={onOpen} aria-label={`Ring til ${lead.name}`} className={`${PRIMARY} self-center w-[104px]`}>Ring</a>}
    </li>
  );
}

export default function Leads3DPage() {
  const [leads, setLeads] = useState<Lead3D[]>([]);
  const [texts, setTexts] = useState<Texts3D | null>(null);
  const [today, setToday] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"kontakter" | "priser">("kontakter");
  const [openId, setOpenId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("");
  const [status, setStatus] = useState("");
  const [callableOnly, setCallableOnly] = useState(false);
  const [limit, setLimit] = useState(PAGE);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/3d-leads").catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok || !data) {
      setError(res?.status === 401 ? "Du er logget ud. Log ind igen." : data?.error ?? "Listen kan ikke hentes. Tjek din forbindelse.");
      return;
    }
    setError("");
    setLeads(data.leads);
    setTexts(data.texts);
    setToday(data.today);
  }, []);
  useEffect(() => { load(); }, [load]);

  const groups = useMemo(() => [...new Set(leads.map((l) => l.group))].filter(Boolean).sort((a, b) => a.localeCompare(b, "da")), [leads]);
  const found = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads
      .filter((l) => (!group || l.group === group) && (!status || l.status === status))
      .filter((l) => !callableOnly || callBlock(l, today) === null)
      .filter((l) => !q || [l.name, l.city, l.contact, l.phone, l.phone.replace(/\s/g, ""), l.cvr, l.notes].some((v) => v.toLowerCase().includes(q)))
      .sort((a, b) => a.name.localeCompare(b.name, "da"));
  }, [leads, query, group, status, callableOnly, today]);

  const calls = today ? todaysCalls(leads, today) : [];
  const callable = leads.filter((l) => callBlock(l, today) === null).length;
  const open = leads.find((l) => l.id === openId) ?? null;
  const replace = (next: Lead3D) => setLeads((all) => all.map((l) => (l.id === next.id ? next : l)));
  const tabClass = (on: boolean) => `min-h-[48px] px-1 mr-6 font-condensed font-bold text-[19px] border-b-[3px] ${on ? "border-yellow text-cream" : "border-transparent text-muted hover:text-cream"}`;

  return (
    <div className="max-w-[860px] font-normal">
      <h1 className="font-condensed font-black text-[36px] leading-none text-cream">3D leads</h1>
      <div className="mt-4 border-b border-gray2">
        <button type="button" aria-pressed={tab === "kontakter"} onClick={() => setTab("kontakter")} className={tabClass(tab === "kontakter")}>Kontakter</button>
        <button type="button" aria-pressed={tab === "priser"} onClick={() => setTab("priser")} className={tabClass(tab === "priser")}>Priser</button>
      </div>

      {error && (
        <div role="alert" className="mt-5 p-4 border border-cream text-cream text-[16px]">
          <p>{error}</p>
          <button type="button" onClick={load} className={`${SECONDARY} mt-3`}>Prøv igen</button>
        </div>
      )}
      {!today && !error && <p className="mt-6 text-[16px] text-muted">Henter firmaerne.</p>}

      {today && tab === "priser" && <PricesTab texts={texts} />}

      {today && tab === "kontakter" && (
        <>
          {leads.length > 0 && (
            <section className="mt-6">
              <h2 className={H2}>Ring i dag</h2>
              {calls.length > 0
                ? <ul className="list-none mt-2 border-t border-gray2">{calls.map((l) => <LeadRow key={l.id} lead={l} today={today} onOpen={() => setOpenId(l.id)} />)}</ul>
                : <p className="mt-2 text-[16px] text-muted">{callable > 0 ? "Du er færdig for i dag." : "Ingen firmaer må ringes op endnu. Tjek dem i CVR først."}</p>}
            </section>
          )}

          {leads.length > 0 && (
            <section className="mt-10">
              <h2 className={H2}>Alle firmaer</h2>
              <p className="mt-1 text-[16px] text-muted">{leads.length} i alt. {callable} må ringes op.</p>
              <div className="grid grid-cols-2 gap-3 mt-4 max-[480px]:grid-cols-1">
                <input type="search" aria-label="Søg efter firma, by eller telefon" placeholder="Søg firma, by eller telefon" value={query} onChange={(e) => { setQuery(e.target.value); setLimit(PAGE); }} className={`${FIELD} col-span-full`} />
                <select aria-label="Gruppe" value={group} onChange={(e) => { setGroup(e.target.value); setLimit(PAGE); }} className={FIELD}>
                  <option value="">Alle grupper</option>
                  {groups.map((g) => <option key={g}>{g}</option>)}
                </select>
                <select aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setLimit(PAGE); }} className={FIELD}>
                  <option value="">Alle statusser</option>
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
                <label className="col-span-full flex items-center gap-3 min-h-[44px] text-[16px] text-cream">
                  <input type="checkbox" checked={callableOnly} onChange={(e) => setCallableOnly(e.target.checked)} className="w-5 h-5 accent-[#F5C400]" />
                  Vis kun dem, jeg må ringe til
                </label>
              </div>
              {found.length > 0
                ? <ul className="list-none mt-2 border-t border-gray2">{found.slice(0, limit).map((l) => <LeadRow key={l.id} lead={l} today={today} onOpen={() => setOpenId(l.id)} />)}</ul>
                : <p className="mt-4 text-[16px] text-muted">Ingen firmaer passer til din søgning.</p>}
              {found.length > limit && (
                <button type="button" onClick={() => setLimit(limit + PAGE)} className={`${SECONDARY} w-full mt-4`}>Vis flere ({found.length - limit} tilbage)</button>
              )}
            </section>
          )}
        </>
      )}

      {today && <ImportBox empty={leads.length === 0} today={today} onDone={load} />}
      {open && <LeadDialog key={open.id} lead={open} texts={texts} today={today} onChange={replace} onClose={() => setOpenId(null)} />}
    </div>
  );
}
