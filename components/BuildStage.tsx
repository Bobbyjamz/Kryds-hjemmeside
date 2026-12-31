"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { BuildScene } from "@/lib/buildScene";
import { BUILD_STEPS, COPY, MODEL_AFTER } from "@/lib/drawings";
import type { Lang } from "@/lib/translations";

const END = 12;
/* Når huset står færdigt, svajer kameraet roligt, så facaden altid er med */
const SWAY = 0.38, SWAY_SPEED = 0.35;

/* Afspiller byggeanimationen. Kører kun, når den er på skærmen.
   Har brugeren bedt om mindre bevægelse, vises det færdige hus med det samme. */
export default function BuildStage({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const barsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const seekRef = useRef<(step: number) => void>(() => {});
  const [step, setStep] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current, frame = frameRef.current;
    if (!canvas || !frame) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let scene: BuildScene | null = null;
    let cancelled = false, visible = false, raf = 0, last = 0, shown = -1;
    let time = reduce ? END : 0, spin = 0, idle = 0, dragX: number | null = null;

    const draw = () => {
      if (!scene) return;
      scene.setTime(time);
      scene.setSpin(spin + SWAY * Math.sin(idle * SWAY_SPEED));
      scene.render();
      BUILD_STEPS.forEach((s, i) => {
        const to = BUILD_STEPS[i + 1]?.at ?? END;
        const p = Math.min(1, Math.max(0, (time - s.at) / (to - s.at)));
        const bar = barsRef.current[i];
        if (bar) bar.style.transform = `scaleX(${p})`;
      });
      let current = 0;
      BUILD_STEPS.forEach((s, i) => { if (time >= s.at) current = i; });
      if (current !== shown) { shown = current; setStep(current); }
    };
    const tick = (stamp: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (stamp - last) / 1000);
      last = stamp;
      if (time < END) time = Math.min(END, time + dt);
      else if (dragX === null) idle += dt;
      draw();
    };
    const run = () => {
      cancelAnimationFrame(raf);
      if (!scene || reduce || !visible || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const resize = () => {
      const { width, height } = canvas.getBoundingClientRect();
      if (!scene || !width || !height) return;
      scene.resize(width, height, width > 900);
      draw();
    };

    seekRef.current = (index) => {
      spin = 0;
      idle = 0;
      /* Uden bevægelse vises trinnet færdigt; ellers spilles det derfra */
      time = reduce ? (BUILD_STEPS[index + 1]?.at ?? END + 0.01) - 0.01 : BUILD_STEPS[index].at;
      draw();
      run();
    };

    const down = (e: PointerEvent) => { if (time >= END) { dragX = e.clientX; canvas.setPointerCapture(e.pointerId); } };
    const move = (e: PointerEvent) => {
      if (dragX === null) return;
      spin -= (e.clientX - dragX) * 0.006;
      dragX = e.clientX;
      if (reduce) draw();
    };
    const up = () => { dragX = null; };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    document.addEventListener("visibilitychange", run);

    const sizes = new ResizeObserver(resize);
    const views = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); }, { threshold: 0.15 });

    import("@/lib/buildScene")
      .then(({ createBuildScene }) => {
        if (cancelled) return;
        const built = createBuildScene(canvas);
        const { width, height } = canvas.getBoundingClientRect();
        built.resize(width || 1, height || 1, width > 900);
        return built.warmUp().then(() => {
          if (cancelled) { built.dispose(); return; }
          scene = built;
          resize();
          sizes.observe(canvas);
          views.observe(frame);
          canvas.dataset.ready = "true";
        });
      })
      .catch(() => { if (!cancelled) setFailed(true); });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      sizes.disconnect();
      views.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      document.removeEventListener("visibilitychange", run);
      scene?.dispose();
    };
  }, []);

  /* Faste farver: scenen er mørk i både lyst og mørkt tema */
  return (
    <section ref={frameRef} className="build-stage">
      <div className="build-copy">{children}</div>
      {failed ? (
        <div className="build-canvas build-fallback">
          <Image src={MODEL_AFTER} alt={COPY.buildAlt[lang]} fill sizes="100vw" className="object-contain" />
        </div>
      ) : (
        <canvas ref={canvasRef} className="build-canvas" role="img" aria-label={COPY.buildAlt[lang]} />
      )}
      {!failed && (
        <div className="build-steps" role="group" aria-label={COPY.buildSteps[lang]}>
          {BUILD_STEPS.map((s, i) => (
            <button key={s.at} type="button" aria-current={i === step ? "step" : undefined} onClick={() => seekRef.current(i)}>
              <span className="build-bar"><span ref={(el) => { barsRef.current[i] = el; }} /></span>
              {s.label[lang]}
            </button>
          ))}
          <button type="button" className="build-replay" onClick={() => seekRef.current(0)}>{COPY.replay[lang]}</button>
        </div>
      )}
    </section>
  );
}
