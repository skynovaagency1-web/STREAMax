"use client";

import { useEffect, useRef } from "react";
import type { StoryPoints } from "./headsetStory3d";

/** Text chapters: where they show in the scroll (0..1) and which headset part the callout points at. */
const CHAPTERS: { from: number; to: number; point: keyof StoryPoints; eyebrow: string; title: string; text: string; callout: string }[] = [
  {
    from: 0.13, to: 0.33, point: "cushion",
    eyebrow: "Made for long listening",
    title: "Hours that feel like minutes",
    text: "Every track opens its own Now playing scene (a vinyl room, a liquid speaker, a particle portrait) that moves with the music.",
    callout: "Now playing scenes",
  },
  {
    from: 0.39, to: 0.62, point: "grill",
    eyebrow: "Every layer, every artist",
    title: "Built to be fair",
    text: "Artists keep 70% of every sale and every tip. The other 30% keeps Davimaxx running, with no hidden cut in between.",
    callout: "70% to the artist",
  },
  {
    from: 0.67, to: 0.85, point: "cap",
    eyebrow: "Free to start",
    title: "Classics, ready now",
    text: "Chopin and Bach in full, from public-domain and CC0 recordings. Press play, no account needed.",
    callout: "Free classics",
  },
];

const clamp = (x: number) => Math.min(1, Math.max(0, x));
/** 0 → 1 → 0 across [from, to] with soft edges. */
const window01 = (p: number, from: number, to: number, edge = 0.04) => clamp((p - from) / edge) * clamp((to - p) / edge);

/**
 * Scroll story at the top of Davimaxx Music (after the user's product-scroll reference): a tall
 * section with a sticky stage; scrolling turns the 3D headset, slides it aside for each chapter,
 * pulls it apart into its layers, then spins it back together for the closing title.
 */
export function HeadsetStory() {
  const section = useRef<HTMLElement>(null);
  const gl = useRef<HTMLCanvasElement>(null);
  const waves = useRef<HTMLCanvasElement>(null);
  const word = useRef<HTMLDivElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const outro = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLDivElement>(null);
  const panels = useRef<(HTMLDivElement | null)[]>([]);
  const lines = useRef<(SVGLineElement | null)[]>([]);
  const dots = useRef<(SVGCircleElement | null)[]>([]);
  const labels = useRef<(HTMLSpanElement | null)[]>([]);
  const progress = useRef(0);
  const points = useRef<StoryPoints | null>(null);

  useEffect(() => {
    const el = section.current!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let story: { pause(): void; resume(): void; stop(): void } | undefined;
    let dead = false;
    let visible = true;

    const read = () => {
      const r = el.getBoundingClientRect();
      progress.current = clamp(-r.top / Math.max(1, r.height - innerHeight));
    };
    read();

    import("./headsetStory3d")
      .then(({ mountHeadsetStory }) => {
        if (dead || !gl.current) return;
        story = mountHeadsetStory(gl.current, () => progress.current, (pts) => (points.current = pts), { reduce });
        if (!visible) story.pause();
      })
      .catch(() => {});

    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible) story?.resume();
      else story?.pause();
    });
    io.observe(el);

    // Sound waves: thin sand lines that run through the headset at the start.
    const wc = waves.current!;
    const ctx = wc.getContext("2d")!;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const fitW = () => {
      wc.width = wc.clientWidth * dpr;
      wc.height = wc.clientHeight * dpr;
    };
    fitW();
    window.addEventListener("resize", fitW);

    let raf = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      read();
      const p = progress.current;
      const s = (now - t0) / 1000;
      const st = el.querySelector<HTMLElement>("[data-stage]")!;
      const W = st.clientWidth;
      const H = st.clientHeight;
      const wide = W / H > 0.85;

      // Waves
      const wa = clamp(1 - p / 0.1);
      wc.style.opacity = String(wa);
      if (wa > 0 && visible) {
        const w = wc.clientWidth;
        const h = wc.clientHeight;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        for (let k = 0; k < 7; k++) {
          ctx.beginPath();
          for (let x = 0; x <= w; x += 4) {
            const u = x / w;
            const env = Math.pow(Math.sin(Math.PI * u), 2.2);
            const y = h / 2 + Math.sin(u * 22 + s * (2 + k * 0.35) + k) * env * (18 + k * 9) * (reduce ? 0.5 : 1);
            if (x) ctx.lineTo(x, y);
            else ctx.moveTo(x, y);
          }
          ctx.strokeStyle = `rgba(205,182,158,${0.12 + 0.06 * (6 - k)})`;
          ctx.lineWidth = k === 0 ? 1.6 : 0.9;
          ctx.stroke();
        }
      }

      // Giant word behind the headset, and the intro / outro copy
      if (word.current) {
        word.current.style.opacity = String(0.9 * clamp(1 - p / 0.16));
        word.current.style.transform = `translate(-50%, -50%) scale(${1 + p * 0.6})`;
      }
      if (intro.current) {
        const a = clamp(1 - p / 0.08);
        intro.current.style.opacity = String(a);
        intro.current.style.transform = `translateY(${(1 - a) * -20}px)`;
      }
      if (hint.current) hint.current.style.opacity = String(clamp(1 - p / 0.03));
      if (outro.current) {
        const a = clamp((p - 0.88) / 0.06);
        outro.current.style.opacity = String(a);
        outro.current.style.transform = `translateY(${(1 - a) * 30}px)`;
        outro.current.style.pointerEvents = a > 0.5 ? "auto" : "none";
      }

      // Chapters with callout lines to the headset part
      CHAPTERS.forEach((c, i) => {
        const a = window01(p, c.from, c.to);
        const pn = panels.current[i];
        if (pn) {
          pn.style.opacity = String(a);
          pn.style.transform = `translateY(${(1 - a) * 24}px)`;
          pn.style.pointerEvents = a > 0.5 ? "auto" : "none";
        }
        const pt = points.current?.[c.point];
        const ln = lines.current[i];
        const dt = dots.current[i];
        const lb = labels.current[i];
        if (!pt || !ln || !dt || !lb) return;
        const [px, py] = pt;
        // Label sits between the text and the part; on narrow screens just above the part.
        const lx = wide ? Math.max(W * 0.42, px - W * 0.2) : px - 90;
        const ly = wide ? py + 60 : py - 70;
        ln.setAttribute("x1", String(lx));
        ln.setAttribute("y1", String(ly));
        ln.setAttribute("x2", String(px));
        ln.setAttribute("y2", String(py));
        const draw = clamp((a - 0.2) / 0.6);
        ln.style.strokeDashoffset = String((1 - draw) * 400);
        ln.style.opacity = String(a);
        dt.setAttribute("cx", String(px));
        dt.setAttribute("cy", String(py));
        dt.style.opacity = String(draw);
        lb.style.opacity = String(draw);
        lb.style.transform = `translate(${lx}px, ${ly + 8}px)`;
      });
      // Light header text while the dark stage is under it.
      const under = el.getBoundingClientRect().bottom > 80;
      if (under !== darkHero) {
        darkHero = under;
        if (under) document.documentElement.dataset.darkHero = "";
        else delete document.documentElement.dataset.darkHero;
      }
      raf = requestAnimationFrame(loop);
    };
    let darkHero = false;
    raf = requestAnimationFrame(loop);

    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", fitW);
      story?.stop();
      delete document.documentElement.dataset.darkHero;
    };
  }, []);

  const next = () => section.current?.nextElementSibling?.scrollIntoView({ behavior: "smooth" });

  return (
    <section ref={section} aria-label="Davimaxx Music" className="headset-story relative h-[640vh] lg:-ml-20">
      <div data-stage className="sticky top-0 h-dvh overflow-hidden">
        <div ref={word} aria-hidden className="story-word font-display pointer-events-none absolute top-[46%] left-1/2 whitespace-nowrap select-none">
          Davimaxx
        </div>
        <canvas ref={waves} aria-hidden className="pointer-events-none absolute inset-x-0 top-[calc(50%-120px)] h-[240px] w-full" />
        <canvas ref={gl} aria-hidden className="absolute inset-0 h-full w-full" />

        <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
          {CHAPTERS.map((c, i) => (
            <g key={c.point}>
              <line
                ref={(n) => {
                  lines.current[i] = n;
                }}
                stroke="#cdb69e"
                strokeWidth="1"
                strokeDasharray="400"
                strokeDashoffset="400"
                opacity="0"
              />
              <circle
                ref={(n) => {
                  dots.current[i] = n;
                }}
                r="5"
                fill="#f2e6d8"
                className="story-dot"
                opacity="0"
              />
            </g>
          ))}
        </svg>
        {CHAPTERS.map((c, i) => (
          <span
            key={c.point}
            ref={(n) => {
              labels.current[i] = n;
            }}
            className="pointer-events-none absolute top-0 left-0 font-mono text-[10px] tracking-[0.25em] whitespace-nowrap text-sand-200 uppercase opacity-0"
          >
            {c.callout}
          </span>
        ))}

        <div ref={intro} className="absolute bottom-[17vh] left-6 max-w-md sm:left-12 md:bottom-[14vh]">
          <p className="font-mono text-[10px] tracking-[0.3em] text-sand-300/80 uppercase">Davimaxx Music</p>
          <h1 className="font-display mt-2 text-5xl leading-[0.95] text-sand-50 sm:text-6xl">
            Lose yourself <em className="text-sand-200">in sound</em>
          </h1>
          <p className="mt-3 text-sm text-sand-300">Independent artists and timeless classics, made to be felt.</p>
        </div>
        <div ref={hint} className="absolute bottom-6 left-1/2 -translate-x-1/2 text-center font-mono text-[10px] tracking-[0.3em] text-sand-300/70 uppercase">
          Scroll
          <span className="story-hint mx-auto mt-2 block h-8 w-px bg-sand-300/60" />
        </div>

        {CHAPTERS.map((c, i) => (
          <div
            key={c.title}
            ref={(n) => {
              panels.current[i] = n;
            }}
            className="absolute inset-x-6 bottom-[17vh] max-w-sm opacity-0 sm:left-12 md:top-1/2 md:bottom-auto md:-translate-y-1/2 lg:left-[8vw]"
          >
            <p className="font-mono text-[10px] tracking-[0.3em] text-sand-300/80 uppercase">{c.eyebrow}</p>
            <h2 className="font-display mt-2 text-4xl leading-tight text-sand-50 sm:text-5xl">{c.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-sand-300">{c.text}</p>
          </div>
        ))}

        <div ref={outro} className="absolute inset-x-0 bottom-[17vh] md:bottom-[10vh] flex flex-col items-center gap-5 text-center opacity-0">
          <h2 className="font-display text-6xl leading-none text-sand-50 sm:text-8xl">
            Pure <em className="text-sand-200">sound.</em>
          </h2>
          <button onClick={next} className="shine-link rounded-full px-6 py-3 text-sm">
            <span>Start listening</span>
          </button>
        </div>
      </div>
    </section>
  );
}
