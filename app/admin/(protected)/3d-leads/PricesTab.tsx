import type { Texts3D } from "@/lib/leads3d";
import { H2 } from "./ui";

export default function PricesTab({ texts }: { texts: Texts3D | null }) {
  if (!texts) {
    return <p className="mt-6 text-[16px] leading-relaxed text-cream">Der er ingen priser endnu. Hent filen med priser og manusser ind herunder.</p>;
  }
  return (
    <>
      <section className="mt-6">
        <h2 className={H2}>Priser</h2>
        <p className="mt-1 text-[16px] text-muted">Uden moms.</p>
        <dl className="mt-3 border-t border-gray2">
          {texts.packages.map((p) => (
            <div key={p.name} className="grid grid-cols-[1fr_auto] gap-x-4 py-3 border-b border-gray2">
              <dt className="font-condensed font-bold text-[19px] text-cream">{p.name}</dt>
              <dd className="font-condensed font-bold text-[19px] text-cream text-right whitespace-nowrap">{p.price}</dd>
              <dd className="col-span-full text-[16px] leading-snug text-muted">{p.gets}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="mt-10">
        <h2 className={H2}>Det siger du</h2>
        <dl className="mt-3 border-t border-gray2">
          {texts.scripts.map((s) => (
            <div key={s.when} className="py-4 border-b border-gray2">
              <dt className="text-[16px] text-muted">{s.when}</dt>
              <dd className="mt-1 text-[19px] leading-relaxed text-cream whitespace-pre-line">{s.text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
