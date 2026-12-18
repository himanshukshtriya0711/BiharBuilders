"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, reduced } from "@/lib/gsap";
import { sectors, services } from "@/lib/site";

/**
 * Two measuring tapes pulled across the fold between sections. They creep on
 * their own, speed up with the scroll and reverse when it does.
 */
export function Tapes() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduced()) return;
    const el = root.current!;
    const runs = Array.from(el.querySelectorAll<HTMLElement>(".run")).map((r, i) => ({
      r,
      dir: i ? 1 : -1,
      half: r.scrollWidth / 2,
      x: i ? -r.scrollWidth / 2 : 0,
    }));
    let on = false;
    let speed = 1;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: "top bottom",
        end: "bottom top",
        onToggle: (s) => (on = s.isActive),
        onRefresh: () => runs.forEach((k) => (k.half = k.r.scrollWidth / 2)),
        onUpdate: (s) => {
          const v = gsap.utils.clamp(-9, 9, s.getVelocity() / 220);
          if (Math.abs(v) > Math.abs(speed)) speed = v;
          else if (v * speed < 0) speed = Math.sign(v) * Math.max(1, Math.abs(v));
        },
      });
      gsap.utils.toArray<HTMLElement>(".pull", el).forEach((p, i) => {
        gsap.fromTo(
          p,
          { xPercent: i ? 104 : -104 },
          { xPercent: 0, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 96%", end: "top 58%", scrub: true } },
        );
      });
    }, root);
    const step = (_: number, ms: number) => {
      if (!on) return;
      speed += (Math.sign(speed) - speed) * Math.min(1, ms / 420);
      for (const k of runs) {
        k.x += k.dir * speed * ms * 0.055;
        if (k.x <= -k.half) k.x += k.half;
        if (k.x > 0) k.x -= k.half;
        k.r.style.transform = `translate3d(${k.x}px,0,0)`;
      }
    };
    gsap.ticker.add(step);
    return () => {
      gsap.ticker.remove(step);
      ctx.revert();
    };
  }, []);

  const front = services.map((s) => s.name);
  const behind = sectors.map((s) => s.name);
  return (
    <div ref={root} className="tapes pointer-events-none relative z-20 -mb-[20vw] h-[40vw] overflow-x-clip bg-[linear-gradient(var(--color-navy)_50%,transparent_50%)] md:-mb-[9.5vw] md:h-[19vw]" aria-hidden="true">
      <div className="absolute -inset-x-[4vw] top-1/2 -translate-y-1/2 rotate-[7deg] md:rotate-[4deg]">
        <div className="pull">
          <div className="tape tape-dark overflow-hidden bg-navy text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.35),inset_0_-1px_0_rgb(255_255_255/0.35)]">
            <div className="run display flex w-max items-center py-[3.4vw] text-[6.4vw] !leading-none md:py-[1.6vw] md:text-[2.9vw]">
              {[...behind, ...behind].map((w, i) => (
                <span key={i} className="flex shrink-0 items-center">
                  <span className={i % 2 ? "outline-type" : ""}>{w}</span>
                  <span className="mx-[3vw] h-[0.72em] w-px bg-white/70 md:mx-[1.6vw]" />
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="absolute -inset-x-[4vw] top-1/2 -translate-y-1/2 -rotate-[6deg] md:-rotate-[3.6deg]">
        <div className="pull">
          <div className="tape overflow-hidden bg-white text-navy shadow-[0_1.2vw_2.6vw_rgb(9_44_80/0.28)]">
            <div className="run display flex w-max items-center py-[3.8vw] text-[8.4vw] !leading-none md:py-[1.9vw] md:text-[3.9vw]">
              {Array.from({ length: 12 }, (_, i) => (
                <span key={i} className="flex shrink-0 items-center">
                  {front[i % 3]}
                  <span className="mx-[0.5em] inline-flex h-[1.02em] min-w-[1.3em] items-center justify-center bg-navy px-[0.2em] text-[0.62em] tabular-nums tracking-normal text-white">
                    {((i % 6) + 1) * 10}
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
