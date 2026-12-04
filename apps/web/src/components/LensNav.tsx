"use client";

import { useLayoutEffect, useRef, useState } from "react";

/**
 * Pill nav with one liquid-glass lens that flows to the active tab and
 * stretches as it travels. Children must be the tab links, each with data-active when current.
 */
export function LensNav({ children, className = "", activeKey, label }: { children: React.ReactNode; className?: string; activeKey: string; label: string }) {
  const ref = useRef<HTMLElement>(null);
  const lens = useRef<HTMLSpanElement>(null);
  const [box, setBox] = useState<{ left: number; width: number; top: number; height: number } | null>(null);
  const first = useRef(true);

  useLayoutEffect(() => {
    const measure = () => {
      const el = ref.current?.querySelector<HTMLElement>("[data-active]");
      setBox(el ? { left: el.offsetLeft, width: el.offsetWidth, top: el.offsetTop, height: el.offsetHeight } : null);
    };
    measure();
    if (!first.current && lens.current) {
      const l = lens.current;
      l.removeAttribute("data-moving");
      void l.offsetWidth;
      l.setAttribute("data-moving", "");
    }
    first.current = false;
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [activeKey]);

  return (
    <nav ref={ref} aria-label={label} className={`relative ${className}`}>
      {box && (
        <span
          ref={lens}
          aria-hidden
          className="lens liquid"
          style={box}
        />
      )}
      {children}
    </nav>
  );
}
