"use client";

import { useEffect, useRef } from "react";
import type { Drawing } from "@/lib/drawings";
import { COPY } from "@/lib/drawings";
import type { Lang } from "@/lib/translations";

type Props = {
  items: Drawing[];
  index: number | null;
  lang: Lang;
  onChange: (index: number | null) => void;
};

/* Stor visning i browserens egen dialog: Esc lukker, og fokus går tilbage til billedet. */
export default function DrawingViewer({ items, index, lang, onChange }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const item = index === null ? null : items[index];

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (item && !dialog.open) dialog.showModal();
    if (!item && dialog.open) dialog.close();
    scrollRef.current?.scrollTo(0, 0);
  }, [item]);

  useEffect(() => {
    if (index === null) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [index === null]); // eslint-disable-line react-hooks/exhaustive-deps

  const step = (delta: number) => {
    if (index !== null) onChange((index + delta + items.length) % items.length);
  };

  const btn =
    "min-h-[44px] px-4 font-condensed font-bold text-[15px] uppercase tracking-[.04em] border border-[rgba(255,255,255,.35)] hover:border-[#F5C400] transition-colors";
  const light = { color: "#F2EEE6" }; // fast farve: feltet er mørkt i begge temaer
  const soft = { color: "#B5B1A8" };

  return (
    <dialog
      ref={ref}
      onClose={() => onChange(null)}
      onClick={(e) => { if (e.target === e.currentTarget) onChange(null); }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      }}
      aria-label={item?.title[lang]}
      className="m-auto w-[min(1240px,calc(100vw-24px))] max-w-none max-h-[calc(100dvh-24px)] p-0 border-0 backdrop:bg-[rgba(0,0,0,.8)]"
      style={{ background: "#0C0C0A" }}
    >
      {item && (
        <div className="flex flex-col max-h-[calc(100dvh-26px)]">
          <div ref={scrollRef} className="overflow-auto bg-white min-h-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.src}
              width={item.w}
              height={item.h}
              alt={item.title[lang]}
              className={
                item.h > item.w
                  ? "block mx-auto w-auto h-auto max-w-full max-h-[calc(100dvh-170px)]"
                  : "block mx-auto h-auto w-full min-w-[860px] max-w-[1240px]"
              }
            />
          </div>
          <div className="flex items-center justify-between gap-4 p-4 flex-wrap">
            <div>
              <p className="font-condensed font-extrabold text-[22px] leading-tight" style={light}>{item.title[lang]}</p>
              <p className="text-[15px] font-normal" style={soft}>{item.note[lang]}</p>
              {item.w > item.h && <p className="text-[14px] font-normal mt-1 min-[901px]:hidden" style={soft}>{COPY.pan[lang]}</p>}
            </div>
            <div className="flex gap-2">
              <button type="button" className={btn} style={light} onClick={() => step(-1)}>{COPY.prev[lang]}</button>
              <button type="button" className={btn} style={light} onClick={() => step(1)}>{COPY.next[lang]}</button>
              <button type="button" className={btn} style={light} onClick={() => onChange(null)}>{COPY.close[lang]}</button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
