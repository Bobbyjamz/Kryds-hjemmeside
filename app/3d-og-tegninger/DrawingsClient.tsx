"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Nav from "@/components/Nav";
import MobileHeader from "@/components/MobileHeader";
import Footer from "@/components/Footer";
import BuildStage from "@/components/BuildStage";
import BeforeAfter from "@/components/BeforeAfter";
import DrawingViewer from "@/components/DrawingViewer";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  COPY, DETAILS, MODEL_AFTER, MODEL_BEFORE, MODEL_SIZE, OFFERS, PLAN, SECTIONS,
  type Drawing,
} from "@/lib/drawings";
import type { Lang } from "@/lib/translations";

const ALL: Drawing[] = [...SECTIONS, PLAN, ...DETAILS];

const MAIL: Record<Lang, string> = {
  da: `mailto:kontakt@krydsbyg.com?subject=${encodeURIComponent("Opgave: 3D eller tegning")}&body=${encodeURIComponent("Hej Krystian\n\nOpgaven er:\n\nJeg har vedhæftet billeder og mål.\n\nNavn og telefon:\n")}`,
  en: `mailto:kontakt@krydsbyg.com?subject=${encodeURIComponent("Project: 3D or drawing")}&body=${encodeURIComponent("Hi Krystian\n\nThe project is:\n\nI have attached photos and measurements.\n\nName and phone:\n")}`,
};

const H2 = "font-condensed font-black text-[clamp(32px,4vw,52px)] uppercase leading-[1] tracking-[-.01em] text-cream";
const LEAD = "text-[17px] leading-[1.65] text-muted max-w-[58ch] mt-4";

/* En tegning på hvidt ark. Et klik åbner den stort. */
function Sheet({ item, lang, sizes, onOpen }: { item: Drawing; lang: Lang; sizes: string; onOpen: () => void }) {
  const img = item.crop ?? item;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${COPY.open[lang]}: ${item.title[lang]}`}
      className="block w-full cursor-zoom-in focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-[#0C0C0A]"
    >
      <Image src={img.src} alt={item.title[lang]} width={img.w} height={img.h} sizes={sizes} className="block w-full h-auto" />
    </button>
  );
}

function Caption({ item, lang }: { item: Drawing; lang: Lang }) {
  return (
    <p className="mt-4 text-[16px] leading-[1.5] text-[#55524B]">
      <strong className="block font-condensed font-bold text-[22px] leading-tight text-[#0C0C0A]">{item.title[lang]}</strong>
      {item.note[lang]}
    </p>
  );
}

/* Ét knudepunkt ad gangen i fuld bredde, så teksten på tegningen kan læses. */
function Details({ lang, onOpen }: { lang: Lang; onOpen: (d: Drawing) => void }) {
  const [picked, setPicked] = useState(0);
  const item = DETAILS[picked];
  const box = useRef<HTMLDivElement>(null);

  // På telefon er tegningen bredere end skærmen: start ved selve samlingen og ikke ved teksten i siden.
  useEffect(() => {
    const el = box.current;
    if (el) el.scrollLeft = (el.scrollWidth - el.clientWidth) * 0.62;
  }, [picked]);

  return (
    <div className="mt-8 bg-white text-[#0C0C0A] p-8 max-[900px]:p-5">
      <div role="group" aria-label={COPY.detailsPick[lang]} className="flex flex-wrap gap-x-8 gap-y-1">
        {DETAILS.map((d, i) => (
          <button
            key={d.src}
            type="button"
            aria-pressed={i === picked}
            onClick={() => setPicked(i)}
            className={`min-h-[44px] font-condensed font-bold text-[22px] border-b-[3px] transition-colors ${i === picked ? "border-[#0C0C0A] text-[#0C0C0A]" : "border-transparent text-[#6B6760] hover:text-[#0C0C0A]"}`}
          >
            {d.title[lang]}
          </button>
        ))}
      </div>
      <p className="mt-3 text-[16px] text-[#55524B]">{item.note[lang]}</p>
      <div ref={box} tabIndex={0} role="region" aria-label={item.title[lang]} className="mt-6 overflow-x-auto">
        <div className="min-w-[900px] aspect-[2000/1123]">
          <Sheet item={item} lang={lang} sizes="(max-width: 1300px) 900px, 1180px" onOpen={() => onOpen(item)} />
        </div>
      </div>
      <p className="mt-3 text-[15px] text-[#55524B] min-[1064px]:hidden">{COPY.pan[lang]}</p>
    </div>
  );
}

function Contact({ lang, onDark = false }: { lang: Lang; onDark?: boolean }) {
  const base = "inline-flex items-center min-h-[48px] px-7 font-condensed font-extrabold text-[16px] tracking-[.04em] uppercase no-underline whitespace-nowrap transition-[background-color,border-color,color,transform] duration-150 active:scale-[.97]";
  return (
    <div className="flex flex-wrap gap-3">
      <a href={MAIL[lang]} className={`${base} bg-[#F5C400] text-[#0C0C0A] hover:bg-[#FFD633]`}>{COPY.mail[lang]}</a>
      <a href="tel:+4542778866" className={`${base} border ${onDark ? "build-call" : "border-[var(--color-muted)] text-cream hover:border-yellow hover:text-yellow"}`}>{COPY.call[lang]}</a>
    </div>
  );
}

export default function DrawingsClient() {
  const { lang } = useLanguage();
  const [open, setOpen] = useState<number | null>(null);
  const show = (item: Drawing) => setOpen(ALL.indexOf(item));
  const [tall, ...others] = SECTIONS;

  return (
    <>
      <div className="max-[900px]:hidden"><Nav /></div>
      <div className="hidden max-[900px]:contents"><MobileHeader /></div>

      <main className="bg-black font-normal pb-[100px] max-[900px]:pb-16">
        <BuildStage lang={lang}>
          <h1>{COPY.h1a[lang]}<br /><span>{COPY.h1b[lang]}</span></h1>
          <p>{COPY.intro[lang]}</p>
          <Contact lang={lang} onDark />
        </BuildStage>

        <div className="max-w-[1344px] mx-auto px-[52px] max-[900px]:px-5">
          <section className="mt-[100px] grid grid-cols-[1fr_2.2fr] gap-12 max-[900px]:mt-16 max-[900px]:grid-cols-1 max-[900px]:gap-7">
            <div className="flex flex-col">
              <h2 className={H2}>{COPY.modelTitle[lang]}</h2>
              <p className={LEAD}>{COPY.modelNote[lang]}</p>
              <p className="text-[15px] leading-[1.6] text-muted max-w-[52ch] mt-auto pt-4">{COPY.practice[lang]}</p>
            </div>
            <BeforeAfter
              before={MODEL_BEFORE}
              after={MODEL_AFTER}
              width={MODEL_SIZE.w}
              height={MODEL_SIZE.h}
              labels={{ before: COPY.before[lang], after: COPY.after[lang], slider: COPY.slider[lang] }}
            />
          </section>

          <section className="mt-[110px] max-[900px]:mt-16">
            <h2 className={H2}>{COPY.offersTitle[lang]}</h2>
            <ul className="list-none mt-8 border-t border-[var(--color-muted)]">
              {OFFERS.map((o) => (
                <li key={o.title.da} className="grid grid-cols-[1fr_1.4fr_220px] gap-x-8 items-baseline py-5 border-b border-[var(--color-gray2)] max-[900px]:grid-cols-1 max-[900px]:gap-y-1">
                  <h3 className="font-condensed font-bold text-[26px] leading-tight text-cream">{o.title[lang]}</h3>
                  <p className="text-[16px] leading-[1.6] text-muted">{o.note[lang]}</p>
                  <p className="font-condensed font-bold text-[24px] text-cream whitespace-nowrap text-right max-[900px]:text-left">{o.price[lang]}</p>
                </li>
              ))}
            </ul>
            <p className="text-[16px] leading-[1.6] text-muted max-w-[68ch] mt-5">{COPY.offersNote[lang]}</p>
          </section>

          <section className="mt-[110px] max-[900px]:mt-16">
            <h2 className={H2}>{COPY.sectionsTitle[lang]}</h2>
            <p className={LEAD}>{COPY.sectionsNote[lang]}</p>
            <div className="mt-8 bg-white p-10 grid grid-cols-[1.32fr_1fr] gap-x-14 max-[900px]:p-5 max-[900px]:grid-cols-1 max-[900px]:gap-y-12">
              <div>
                <Sheet item={tall} lang={lang} sizes="(max-width: 900px) 100vw, 660px" onOpen={() => show(tall)} />
                <Caption item={tall} lang={lang} />
              </div>
              <div className="flex flex-col justify-between gap-12">
                {others.map((d) => (
                  <div key={d.src}>
                    <Sheet item={d} lang={lang} sizes="(max-width: 900px) 100vw, 500px" onOpen={() => show(d)} />
                    <Caption item={d} lang={lang} />
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="mt-[110px] max-[900px]:mt-16">
            <h2 className={H2}>{COPY.detailsTitle[lang]}</h2>
            <p className={LEAD}>{COPY.detailsNote[lang]}</p>
            <Details lang={lang} onOpen={show} />
          </section>

          <section className="mt-[110px] max-[900px]:mt-16">
            <h2 className={`${H2} mb-8`}>{COPY.planTitle[lang]}</h2>
            <div className="bg-white p-10 max-[900px]:p-5">
              <Sheet item={PLAN} lang={lang} sizes="(max-width: 1300px) 100vw, 1160px" onOpen={() => show(PLAN)} />
              <Caption item={PLAN} lang={lang} />
            </div>
          </section>

          <section className="mt-[110px] pt-12 border-t border-[var(--color-muted)] max-[900px]:mt-16">
            <h2 className={H2}>{COPY.ctaTitle[lang]}</h2>
            <p className={`${LEAD} mb-8`}>{COPY.ctaNote[lang]}</p>
            <Contact lang={lang} />
            <p className="text-[15px] leading-[1.6] text-muted max-w-[70ch] mt-10">{COPY.limits[lang]}</p>
          </section>

          <section className="mt-[90px] max-[900px]:mt-14">
            <h2 className="font-condensed font-bold text-[30px] leading-tight text-cream">{COPY.workTitle[lang]}</h2>
            <p className="text-[17px] leading-[1.65] text-muted max-w-[58ch] mt-2">{COPY.workNote[lang]}</p>
            <Link href="/medarbejder/registrer" className="inline-flex items-center min-h-[48px] mt-2 text-[18px] font-medium text-cream underline underline-offset-[6px] decoration-2 decoration-[#F5C400] hover:decoration-cream">{COPY.workLink[lang]}</Link>
          </section>
        </div>
      </main>

      <Footer />
      <DrawingViewer items={ALL} index={open} lang={lang} onChange={setOpen} />
    </>
  );
}
