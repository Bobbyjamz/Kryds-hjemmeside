"use client";

import { useState } from "react";
import { FIELD, H2, PRIMARY } from "./ui";

export default function ImportBox({ empty, today, onDone }: { empty: boolean; today: string; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  // Kun startværdien: ellers klapper boksen i efter første import og skjuler beskeden.
  const [startOpen] = useState(empty);

  const upload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setMessage("");
    const res = await fetch("/api/admin/3d-leads/import", { method: "POST", body: new FormData(form) }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setBusy(false);
    if (!res?.ok || !data) {
      setMessage(data?.error ?? "Filen blev ikke hentet ind. Prøv igen.");
      return;
    }
    setMessage(data.kind === "tekster"
      ? `Klar: ${data.packages} priser og ${data.scripts} tekster.`
      : `Klar: ${data.added} nye firmaer, ${data.updated} fandtes i forvejen. Dine noter er ikke ændret.`);
    form.reset();
    onDone();
  };

  return (
    <details open={startOpen} className="mt-12 pt-4 border-t border-gray2">
      <summary className={`${H2} min-h-[44px] flex items-center cursor-pointer`}>Hent en Excel-fil ind</summary>
      <form onSubmit={upload} className="grid gap-4 mt-3 max-w-[520px]">
        <p className="text-[16px] leading-relaxed text-muted">Vælg en ringeliste eller filen med priser. Noter og status på firmaer, der findes i forvejen, bliver ikke slettet.</p>
        <label className="text-[16px] text-cream">Fil
          <input type="file" name="file" accept=".xlsx" required className={`${FIELD} mt-1`} />
        </label>
        <label className="text-[16px] text-cream">Hvilken dag blev CVR tjekket?
          <input type="date" name="checkedOn" max={today} className={`${FIELD} mt-1`} />
          <span className="block mt-1 text-[15px] text-muted">Gælder dem, der står som OK. Efter 30 dage skal de tjekkes igen.</span>
        </label>
        <label className="flex items-start gap-3 min-h-[44px] text-[16px] text-cream">
          <input type="checkbox" name="allChecked" value="ja" className="w-5 h-5 mt-1 shrink-0 accent-[#F5C400]" />
          <span>Filen har ingen CVR-kolonne, men alle i den er tjekket og må ringes op</span>
        </label>
        <button type="submit" disabled={busy} className={PRIMARY}>{busy ? "Henter ind" : "Hent ind"}</button>
      </form>
      <p role="status" className="mt-3 text-[16px] text-cream">{message}</p>
    </details>
  );
}
