"use client";
// Adapted from 21st.dev "scroll-trigger-animations" (motion + lenis).
// Changes: smooth scrolling is opt-in (`smooth`), and the Lenis options are stable
// so the scroller is not re-created on every render.
import * as React from "react";
import { cn } from "@/lib/utils";
import { type HTMLMotionProps, type MapInputRange, motion, type MotionValue, useMotionTemplate, useScroll, useTransform } from "motion/react";
import Lenis from "lenis";

interface UseSmoothScrollOptions {
  duration?: number;
  lerp?: number;
  smoothWheel?: boolean;
  touchMultiplier?: number;
  infinite?: boolean;
  orientation?: "vertical" | "horizontal";
  gestureOrientation?: "vertical" | "horizontal";
  easing?: (t: number) => number;
}
const defaultOptions: UseSmoothScrollOptions = {
  duration: 0.08,
  lerp: 0.1,
  smoothWheel: true,
  touchMultiplier: 2,
  infinite: false,
  orientation: "vertical",
  gestureOrientation: "vertical",
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
};
const NO_OPTIONS: UseSmoothScrollOptions = {};

export function useSmoothScroll(options: UseSmoothScrollOptions = NO_OPTIONS, enabled = true) {
  const lenisRef = React.useRef<Lenis | null>(null);
  React.useEffect(() => {
    if (!enabled || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    lenisRef.current = new Lenis({ ...defaultOptions, ...options });
    let id = 0;
    const raf = (time: number) => {
      lenisRef.current?.raf(time);
      id = requestAnimationFrame(raf);
    };
    id = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(id);
      lenisRef.current?.destroy();
      lenisRef.current = null;
    };
  }, [options, enabled]);
  return { lenis: lenisRef };
}

interface ContainerScrollAnimationContextValue {
  scrollYProgress: MotionValue<number>;
}
const ContainerScrollAnimationContext = React.createContext<ContainerScrollAnimationContextValue | undefined>(undefined);

export function useContainerScrollAnimationContext() {
  const context = React.useContext(ContainerScrollAnimationContext);
  if (!context) throw new Error("useContainerScrollAnimationContext must be used within a ContainerScrollAnimation");
  return context;
}

export function ContainerScrollAnimation({
  spacerClass,
  smooth = false,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & { spacerClass?: string; smooth?: boolean }) {
  const scrollRef = React.useRef<HTMLDivElement>(null);
  useSmoothScroll(NO_OPTIONS, smooth);
  const { scrollYProgress } = useScroll({ target: scrollRef });
  return (
    <ContainerScrollAnimationContext.Provider value={{ scrollYProgress }}>
      <div ref={scrollRef} className={cn("relative", className)} {...props}>
        {children}
        <div className={cn("h-96 w-full", spacerClass)} />
      </div>
    </ContainerScrollAnimationContext.Provider>
  );
}

type Range = { inputRange?: number[] };

export function ContainerScrollInsetX({ insetRange = [48, 0], inputRange = [0, 1], className, style, ...props }: HTMLMotionProps<"div"> & Range & { insetRange?: number[] }) {
  const { scrollYProgress } = useContainerScrollAnimationContext();
  const xInset = useTransform(scrollYProgress, inputRange, insetRange);
  const clipPath = useMotionTemplate`inset(0px ${xInset}px)`;
  return <motion.div className={className} style={{ clipPath, ...style }} {...props} />;
}

export function ContainerScrollInsetY({ insetRange = [48, 0], inputRange = [0, 1], className, style, ...props }: HTMLMotionProps<"div"> & Range & { insetRange?: number[] }) {
  const { scrollYProgress } = useContainerScrollAnimationContext();
  const yInset = useTransform(scrollYProgress, inputRange, insetRange);
  const clipPath = useMotionTemplate`inset(${yInset}px 0px)`;
  return <motion.div className={className} style={{ clipPath, ...style }} {...props} />;
}

export function ContainerScrollInset({
  inputRange = [0, 1],
  insetRangeY = [45, 0],
  insetXRange = [45, 0],
  roundednessRange = [16, 16],
  className,
  style,
  ...props
}: HTMLMotionProps<"div"> & { inputRange?: MapInputRange; insetRangeY?: number[]; insetXRange?: number[]; roundednessRange?: number[] }) {
  const { scrollYProgress } = useContainerScrollAnimationContext();
  const insetY = useTransform(scrollYProgress, inputRange, insetRangeY);
  const insetX = useTransform(scrollYProgress, inputRange, insetXRange);
  const roundedness = useTransform(scrollYProgress, inputRange, roundednessRange);
  const clipPath = useMotionTemplate`inset(${insetY}% ${insetX}% ${insetY}% ${insetX}% round ${roundedness}px)`;
  return <motion.div className={className} style={{ clipPath, ...style }} {...props} />;
}

export function ContainerScrollTranslate({ yRange = [0, 384], inputRange = [0, 1], style, className, ...props }: HTMLMotionProps<"div"> & Range & { yRange?: Array<number | string> }) {
  const { scrollYProgress } = useContainerScrollAnimationContext();
  const y = useTransform(scrollYProgress, inputRange, yRange);
  return <motion.div style={{ y, ...style }} className={cn("relative", className)} {...props} />;
}

export function ContainerScrollScale({ scaleRange = [1.2, 1], inputRange = [0, 1], className, style, ...props }: HTMLMotionProps<"div"> & Range & { scaleRange?: number[] }) {
  const { scrollYProgress } = useContainerScrollAnimationContext();
  const scale = useTransform(scrollYProgress, inputRange, scaleRange);
  return <motion.div className={className} style={{ scale, ...style }} {...props} />;
}

export function ContainerScrollRadius({ radiusRange = [9999, 16], inputRange = [0, 1], className, style, ...props }: HTMLMotionProps<"div"> & Range & { radiusRange?: number[] }) {
  const { scrollYProgress } = useContainerScrollAnimationContext();
  const borderRadius = useTransform(scrollYProgress, inputRange, radiusRange);
  return <motion.div layout className={className} style={{ borderRadius, ...style }} {...props} />;
}
