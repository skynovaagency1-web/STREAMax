"use client";

import { useRef, useState } from "react";

/**
 * Vertical slider after the user's reference: the line bends out around the round
 * handle and glows there, with a tick scale beside it. Colours come from the theme.
 * Keyboard: arrow keys, Home / End.
 */
export function BulgeSlider({
  value,
  onChange,
  label,
  height = 220,
  ticks = 10,
}: {
  value: number;
  onChange: (v: number) => void;
  label: string;
  height?: number;
  ticks?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState(false);
  const pad = 18;
  const y = pad + (1 - value) * (height - pad * 2);
  const bulge = drag ? 16 : 11;
  const x0 = 14;
  // Line from top to bottom that swells to the left around the handle (smooth cubic curves).
  const d = `M ${x0} 0 L ${x0} ${y - 34} C ${x0} ${y - 16}, ${x0 - bulge} ${y - 14}, ${x0 - bulge} ${y} C ${x0 - bulge} ${y + 14}, ${x0} ${y + 16}, ${x0} ${y + 34} L ${x0} ${height}`;

  const set = (clientY: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (r) onChange(Math.min(1, Math.max(0, 1 - (clientY - r.top - pad) / (r.height - pad * 2))));
  };

  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDrag(true);
        set(e.clientY);
      }}
      onPointerMove={(e) => drag && set(e.clientY)}
      onPointerUp={() => setDrag(false)}
      onPointerCancel={() => setDrag(false)}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 0.1 : 0.05;
        if (e.key === "ArrowUp" || e.key === "ArrowRight") onChange(Math.min(1, value + step));
        else if (e.key === "ArrowDown" || e.key === "ArrowLeft") onChange(Math.max(0, value - step));
        else if (e.key === "Home") onChange(0);
        else if (e.key === "End") onChange(1);
        else return;
        e.preventDefault();
      }}
      className="relative flex cursor-ns-resize touch-none select-none"
      style={{ height, width: 64 }}
    >
      {/* Tick scale */}
      <div className="absolute inset-y-[18px] left-0 flex w-3 flex-col justify-between" aria-hidden>
        {Array.from({ length: ticks + 1 }, (_, i) => (
          <span key={i} className={`h-px bg-current ${i % 5 === 0 ? "w-3 opacity-60" : "w-2 opacity-30"}`} />
        ))}
      </div>
      <svg className="absolute left-6 overflow-visible" width="20" height={height} aria-hidden>
        <defs>
          <radialGradient id="bulge-glow">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.55" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="bulge-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset={`${(y / height) * 100}%`} stopColor="currentColor" stopOpacity="0.25" />
            <stop offset={`${(y / height) * 100}%`} stopColor="var(--accent)" />
          </linearGradient>
        </defs>
        <ellipse cx={x0 - bulge} cy={y} rx={30} ry={46} fill="url(#bulge-glow)" style={{ transition: "cy 120ms" }} />
        <path d={d} fill="none" stroke="url(#bulge-fill)" strokeWidth="2" strokeLinecap="round" style={{ transition: drag ? "none" : "d 300ms var(--spring)" }} />
      </svg>
      {/* Round handle sitting in the bulge */}
      <span
        className="liquid absolute grid h-9 w-9 place-items-center rounded-full"
        style={{ left: 25, top: y - 18, transition: drag ? "none" : "top 300ms var(--spring)", scale: drag ? "1.08" : "1" }}
        aria-hidden
      >
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 opacity-70" fill="currentColor"><path d="M12 5l4 5H8zm0 14l-4-5h8z" /></svg>
      </span>
    </div>
  );
}
