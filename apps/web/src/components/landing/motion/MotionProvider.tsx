"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AmbientBackground } from "./AmbientBackground";
import { CursorSpotlight } from "./CursorSpotlight";
import motion from "./motion.module.css";

type MotionContextValue = {
  reducedMotion: boolean;
  isActive: boolean;
};

const MotionContext = createContext<MotionContextValue>({
  reducedMotion: false,
  isActive: true,
});

export function useMotion() {
  return useContext(MotionContext);
}

type MotionProviderProps = {
  children: ReactNode;
  className?: string;
};

export function MotionProvider({ children, className = "" }: MotionProviderProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const target = useRef({ mx: 0, my: 0 });
  const current = useRef({ mx: 0, my: 0 });
  const rafRef = useRef<number>();
  const isActiveRef = useRef(true);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const onVisibility = () => {
      const active = !document.hidden;
      isActiveRef.current = active;
      setIsActive(active);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;

    const onMove = (e: MouseEvent) => {
      target.current.mx = (e.clientX / window.innerWidth) * 2 - 1;
      target.current.my = (e.clientY / window.innerHeight) * 2 - 1;
    };

    const tick = () => {
      if (isActiveRef.current) {
        const lerp = 0.055;
        current.current.mx += (target.current.mx - current.current.mx) * lerp;
        current.current.my += (target.current.my - current.current.my) * lerp;

        const el = rootRef.current;
        if (el) {
          el.style.setProperty("--mx", current.current.mx.toFixed(4));
          el.style.setProperty("--my", current.current.my.toFixed(4));
          el.style.setProperty(
            "--cursor-x",
            `${((current.current.mx + 1) / 2) * 100}%`,
          );
          el.style.setProperty(
            "--cursor-y",
            `${((current.current.my + 1) / 2) * 100}%`,
          );
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("mousemove", onMove);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [reducedMotion]);

  return (
    <MotionContext.Provider value={{ reducedMotion, isActive }}>
      <div
        ref={rootRef}
        className={`${motion.motionRoot} ${className}`}
        data-reduced-motion={reducedMotion}
        data-motion-paused={!isActive}
      >
        <AmbientBackground paused={!isActive} reducedMotion={reducedMotion} />
        {!reducedMotion && <CursorSpotlight />}
        {children}
      </div>
    </MotionContext.Provider>
  );
}
