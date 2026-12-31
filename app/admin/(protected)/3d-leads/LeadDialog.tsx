"use client";

import { useEffect, useRef, useState } from "react";
import { STATUSES, addDays, callBlock, smsText, textBlock, type Lead3D, type Outcome, type Status, type Texts3D } from "@/lib/leads3d";
import { FIELD, H2, PRIMARY, SECONDARY, showDate, telHref } from "./ui";

/* Felterne, som et svar kan ændre. Bruges til "Fortryd". */
const undoFields = ({ status, attempts, lastCalledOn, smsConsentOn, nextCallOn, meetingOn }: Lead3D) =>
  ({ status, attempts, lastCalledOn, smsConsentOn, nextCallOn, meetingOn });

export default function LeadDialog({ lead, texts, today, onChange, onClose }: {
  lead: Lead3D; texts: Texts3D | null; today: string; onChange: (l: Lead3D) => void; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [date, setDate] = useState(addDays(today, 7));
  const [notes, setNotes] = useState(lead.notes);
  const [theySaid, setTheySaid] = useState(lead.theySaid);
  const [before, setBefore] = useState<Lead3D | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { ref.current?.showModal(); }, []);

  const blocked = callBlock(lead, today);
  const noText = textBlock(lead, today);
  const sms = texts && !noText ? smsText(lead, texts) : null;
  const offer = texts?.groups.find((g) => g.name.toLowerCase() === lead.group.toLowerCase());
  const dirty = notes !== lead.notes || theySaid !== lead.theySaid;

  const patch = async (body: Record<string, unknown>, done: string): Promise<boolean> => {
    setBusy(true);
    const res = await fetch("/api/admin/3d-leads", {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: lead.id, ...body }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setBusy(false);
    if (!res?.ok || !data?.lead) {
      setMessage(data?.error ?? "Det blev ikke gemt. Prøv igen.");
      return false;
    }
    onChange(data.lead);
    setMessage(done);
    return true;
  };
  const saveNotes = () => patch({ change: { notes, theySaid } }, "Gemt.");
  const close = async () => {
    if (dirty && !(await saveNotes())) return;
    onClose();
  };
  const answer = async (outcome: Outcome, done: string) => {
    const old = lead;
    if (await patch({ outcome, date }, done)) setBefore(old);
  };
  const undo = async () => {
    if (before && (await patch({ change: undoFields(before) }, "Fortrudt."))) setBefore(null);
  };
  const copy = async () => {
    if (!sms) return;
    await navigator.clipboard.writeText(sms).then(() => setMessage("Kopieret."), () => setMessage("Kunne ikke kopiere. Markér teksten selv."));
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="lead-navn"
      onCancel={(e) => { e.preventDefault(); close(); }}
      className="m-auto w-full max-w-[640px] max-h-[92dvh] p-0 bg-black2 text-cream border border-muted font-normal backdrop:bg-[rgba(20,20,18,.75)] max-[700px]:m-0 max-[700px]:max-w-none max-[700px]:w-screen max-[700px]:h-dvh max-[700px]:max-h-none max-[700px]:border-0"
    >
      <div className="sticky top-0 z-10 flex items-start justify-between gap-4 px-5 py-3 bg-black2 border-b border-gray2">
        <div className="min-w-0">
          <h2 id="lead-navn" className="font-condensed font-black text-[26px] leading-tight">{lead.name}</h2>
          <p className="text-[15px] text-muted">{[lead.group, lead.city, lead.status].filter(Boolean).join(" · ")}</p>
        </div>
        <button type="button" onClick={close} className={`${SECONDARY} shrink-0`}>Luk</button>
      </div>

      <div className="grid gap-8 px-5 py-5">
        <section>
          {blocked ? (
            <>
              <p className="text-[18px] font-medium">{blocked}</p>
              {lead.status !== "Nej tak" && lead.phone && (
                <>
                  {lead.cvr && (
                    <a href={`https://datacvr.virk.dk/enhed/virksomhed/${lead.cvr}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center min-h-[44px] text-[16px] underline underline-offset-4">Slå CVR {lead.cvr} op</a>
                  )}
                  {!lead.cvr && <p className="mt-1 text-[16px] text-muted">Vi har ikke CVR-nummeret. Slå firmaet op på navnet.</p>}
                  <div className="flex flex-wrap gap-3 mt-2">
                    <button type="button" disabled={busy} onClick={() => patch({ change: { cvrCheck: "ok", cvrCheckedOn: today } }, "Firmaet må ringes op.")} className={SECONDARY}>Tjekket i dag: må ringes op</button>
                    <button type="button" disabled={busy} onClick={() => patch({ change: { cvrCheck: "protected", cvrCheckedOn: today } }, "Firmaet er spærret.")} className={SECONDARY}>Beskyttet</button>
                  </div>
                </>
              )}
            </>
          ) : (
            <a href={telHref(lead.phone)} className={`${PRIMARY} w-full text-[21px] min-h-[56px]`}>Ring {lead.phone}</a>
          )}
          {(lead.contact || lead.role) && <p className="mt-3 text-[16px] text-muted">Spørg efter {lead.role || lead.contact}</p>}
        </section>

        <section>
          <h3 className={H2}>Sig det her</h3>
          {lead.question && <p className="mt-2 text-[20px] leading-relaxed">“{lead.question}”</p>}
          {offer
            ? <p className="mt-3 text-[20px] leading-relaxed">“{offer.offer} {offer.price}”</p>
            : <p className="mt-3 text-[16px] text-muted">Der er ingen pris for gruppen {lead.group}. Hent filen med priser ind.</p>}
          {lead.need && <p className="mt-3 text-[16px] text-muted">Gæt på behov: {lead.need}</p>}
          {lead.website && <a href={lead.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center min-h-[44px] text-[16px] underline underline-offset-4">Se deres side</a>}
        </section>

        {!blocked && (
          <section>
            <h3 className={H2}>Hvad svarede de?</h3>
            <div className="grid grid-cols-2 gap-3 mt-3">
              <button type="button" disabled={busy} onClick={() => answer("intet-svar", "Gemt. Prøv igen en anden dag.")} className={SECONDARY}>Tog den ikke</button>
              <button type="button" disabled={busy} onClick={() => answer("nej", "Gemt. De bliver ikke ringet op igen.")} className={SECONDARY}>Nej tak</button>
              <button type="button" disabled={busy} onClick={() => answer("ja-til-sms", "Gemt med dagens dato som deres ja.")} className={`${SECONDARY} col-span-full`}>Ja, jeg må skrive til dem</button>
              <label className="col-span-full text-[16px]">Dato for nyt opkald eller møde
                <input type="date" value={date} min={today} onChange={(e) => setDate(e.target.value)} className={`${FIELD} mt-1`} />
              </label>
              <button type="button" disabled={busy} onClick={() => answer("ring-igen", "Nyt opkald er gemt.")} className={SECONDARY}>Ring igen</button>
              <button type="button" disabled={busy} onClick={() => answer("moede", "Mødet er gemt.")} className={SECONDARY}>Aftalt møde</button>
            </div>
          </section>
        )}

        <div role="status" className="flex flex-wrap items-center gap-4 text-[17px] empty:hidden">
          {message && <span>{message}</span>}
          {before && <button type="button" disabled={busy} onClick={undo} className={SECONDARY}>Fortryd</button>}
        </div>

        <section className="grid gap-4">
          <h3 className={H2}>Noter</h3>
          <label className="text-[16px]">Det mangler de
            <textarea rows={2} value={theySaid} onChange={(e) => setTheySaid(e.target.value)} className={`${FIELD} mt-1`} />
          </label>
          <label className="text-[16px]">Dine noter
            <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className={`${FIELD} mt-1`} />
          </label>
          <button type="button" disabled={busy || !dirty} onClick={saveNotes} className={`${SECONDARY} justify-self-start`}>Gem noter</button>
        </section>

        <section>
          <h3 className={H2}>Sms</h3>
          {noText && <p className="mt-2 text-[16px] text-muted">{noText}</p>}
          {!noText && !sms && <p className="mt-2 text-[16px] text-muted">Der er ingen tekst til status “{lead.status}”.</p>}
          {sms && (
            <>
              <p className="mt-2 text-[17px] leading-relaxed whitespace-pre-line select-all">{sms}</p>
              <button type="button" onClick={copy} className={`${SECONDARY} mt-3`}>Kopiér teksten</button>
            </>
          )}
        </section>

        <section>
          <h3 className={H2}>Status</h3>
          <select aria-label="Status" value={lead.status} disabled={busy} onChange={(e) => patch({ change: { status: e.target.value as Status } }, "Status er ændret.")} className={`${FIELD} mt-2`}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1 mt-4 text-[16px]">
            {([["Ringet sidst", lead.lastCalledOn], ["Ring igen", lead.nextCallOn], ["Møde", lead.meetingOn], ["Ja til at skrive", lead.smsConsentOn], ["CVR tjekket", lead.cvrCheckedOn]] as const)
              .filter(([, d]) => d)
              .map(([label, d]) => <div key={label} className="contents"><dt className="text-muted">{label}</dt><dd>{showDate(d)}</dd></div>)}
          </dl>
        </section>
      </div>
    </dialog>
  );
}
