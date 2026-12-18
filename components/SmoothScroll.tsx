"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { scroll } from "@/lib/scroll";
import { gsap, ScrollTrigger, reduced } from "@/lib/gsap";

/** One clock: Lenis eases the wheel, GSAP's ticker drives it, ScrollTrigger reads it. */
export function SmoothScroll() {
  useEffect(() => {
    if (reduced()) return;
    const lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.95, anchors: { duration: 1.8 } });
    scroll.lenis = lenis;
    if (scroll.held) lenis.stop();
    const raf = (t: number) => lenis.raf(t * 1000);
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    const refresh = () => ScrollTrigger.refresh();
    document.fonts.ready.then(refresh);
    window.addEventListener("load", refresh);
    return () => {
      window.removeEventListener("load", refresh);
      gsap.ticker.remove(raf);
      lenis.destroy();
      scroll.lenis = null;
    };
  }, []);
  return null;
}
