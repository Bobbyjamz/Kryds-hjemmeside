"use client";

import { useState } from "react";
import Image from "next/image";

type Props = {
  before: string;
  after: string;
  width: number;
  height: number;
  labels: { before: string; after: string; slider: string };
};

/* To billeder fra samme vinkel. En usynlig skyder ovenpå flytter stregen,
   så det virker med mus, finger og piletaster. */
export default function BeforeAfter({ before, after, width, height, labels }: Props) {
  const [pos, setPos] = useState(50);
  const tag =
    "absolute top-3 font-condensed font-bold text-[13px] tracking-[.06em] uppercase px-3 py-1";
  const ink = "#0C0C0A"; // fast farve: billedet er hvidt i både lyst og mørkt tema
  const tagStyle = { background: ink, color: "#F2EEE6" };

  return (
    <div
      className="relative bg-white overflow-hidden select-none focus-within:outline focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-yellow"
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      <Image src={after} alt={labels.after} fill priority sizes="(max-width: 900px) 100vw, 680px" className="object-cover" />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <Image src={before} alt={labels.before} fill priority sizes="(max-width: 900px) 100vw, 680px" className="object-cover" />
      </div>
      <span className={`${tag} left-3`} style={tagStyle}>{labels.before}</span>
      <span className={`${tag} right-3`} style={tagStyle}>{labels.after}</span>
      <div className="absolute inset-y-0 w-[3px] -ml-[1.5px] pointer-events-none" style={{ left: `${pos}%`, background: ink }}>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-11 h-11 bg-[#F5C400] border-[3px] border-[#0C0C0A] flex items-center justify-center">
          <svg width="22" height="14" viewBox="0 0 22 14" fill="none" stroke="#0C0C0A" strokeWidth="2.5" aria-hidden="true">
            <path d="M7 1 1 7l6 6M15 1l6 6-6 6" />
          </svg>
        </div>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label={labels.slider}
        className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize touch-pan-y"
      />
    </div>
  );
}
