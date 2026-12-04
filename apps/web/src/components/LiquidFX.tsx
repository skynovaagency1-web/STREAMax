"use client";

import { useEffect } from "react";

/**
 * Drives the liquid-glass press for every `.liquid-press` and `.btn` element on the page:
 * the light follows the pointer, pressing swells the glass, releasing wobbles it back.
 * Keyboard presses (Enter / Space) get the same wobble.
 */
export function LiquidFX() {
  useEffect(() => {
    let pressed: HTMLElement | null = null;
    const timers = new WeakMap<HTMLElement, number>();

    const release = (el: HTMLElement) => {
      el.removeAttribute("data-pressed");
      el.removeAttribute("data-released");
      void el.offsetWidth; // restart the animation
      el.setAttribute("data-released", "");
      window.clearTimeout(timers.get(el));
      timers.set(el, window.setTimeout(() => el.removeAttribute("data-released"), 600));
    };
    const light = (el: HTMLElement, e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--px", `${e.clientX - r.left}px`);
      el.style.setProperty("--py", `${e.clientY - r.top}px`);
    };
    const target = (e: Event) => (e.target as Element | null)?.closest?.<HTMLElement>(".liquid-press, .btn") ?? null;

    const down = (e: PointerEvent) => {
      const el = target(e);
      if (!el) return;
      pressed = el;
      light(el, e);
      el.removeAttribute("data-released");
      el.setAttribute("data-pressed", "");
    };
    const move = (e: PointerEvent) => {
      if (pressed) light(pressed, e);
      else {
        const el = target(e);
        if (el) light(el, e);
      }
    };
    const up = () => {
      if (pressed) release(pressed);
      pressed = null;
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const el = target(e);
      if (el) release(el);
    };

    document.addEventListener("pointerdown", down);
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerup", up);
    document.addEventListener("pointercancel", up);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", up);
      document.removeEventListener("keydown", key);
    };
  }, []);
  return null;
}

/** Glass switch whose knob becomes a clear lens while it slides. */
export function LiquidSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className="lswitch shrink-0"
      onClick={(e) => {
        const el = e.currentTarget;
        el.setAttribute("data-moving", "");
        window.setTimeout(() => el.removeAttribute("data-moving"), 420);
        onChange(!checked);
      }}
    >
      <span className="knob" aria-hidden />
    </button>
  );
}
