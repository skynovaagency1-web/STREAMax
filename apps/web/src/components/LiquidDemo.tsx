"use client";

import { useState } from "react";
import { LiquidSwitch } from "./LiquidFX";
import { LensNav } from "./LensNav";

/** Liquid-glass controls for the design preview page: press them, flip the switch, change tabs. */
export function LiquidDemo() {
  const [on, setOn] = useState(true);
  const [tab, setTab] = useState("For you");
  return (
    <div className="space-y-4">
      <p className="label">Liquid glass · press, slide, switch</p>
      <div className="flex flex-wrap items-center gap-4">
        <div className="liquid flex items-center gap-1 rounded-full p-1">
          {[
            ["Back", "M15 5l-7 7 7 7"],
            ["Add", "M12 5v14M5 12h14"],
            ["Play", "M8 5v14l11-7z"],
          ].map(([label, d]) => (
            <button key={label} aria-label={label} className="liquid-press grid h-11 w-11 place-items-center rounded-full">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d={d} />
              </svg>
            </button>
          ))}
        </div>
        <button className="liquid liquid-press h-14 w-14 rounded-full text-xl" aria-label="Add">+</button>
        <button className="liquid liquid-press rounded-full px-6 py-3 font-medium">Done</button>
        <LiquidSwitch checked={on} onChange={setOn} label="Example switch" />
      </div>
      <LensNav label="Example tabs" activeKey={tab} className="glass inline-flex gap-1 rounded-full p-1.5 text-sm">
        {["For you", "Search", "Library"].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            data-active={tab === t ? "" : undefined}
            aria-pressed={tab === t}
            className={`relative z-[1] rounded-full px-4 py-1.5 transition-colors ${tab === t ? "text-white" : "text-mist"}`}
          >
            {t}
          </button>
        ))}
      </LensNav>
    </div>
  );
}
