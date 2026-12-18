"use client";

import { useEffect, useRef } from "react";
import { gsap, reduced } from "@/lib/gsap";
import { ServiceIndex } from "./ServiceIndex";

const text =
  "Bihar Builders is an architecture, construction and interior design company. We draw the plan, raise the structure and finish the rooms, so one idea holds from the first line to the last light fitting.";

export function Statement() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (reduced()) return;
    const ctx = gsap.context((self) => {
      const q = self.selector!;
      gsap.fromTo(
        q(".lit"),
        { opacity: 0.2 },
        { opacity: 1, ease: "none", stagger: 0.1, scrollTrigger: { trigger: q(".say")[0], start: "top 82%", end: "bottom 48%", scrub: true } },
      );
      // Rules draw outwards, then each column settles at its own pace
      q(".col").forEach((c: HTMLElement, i: number) => {
        gsap.fromTo(
          c,
          { yPercent: 18 + i * 16 },
          { yPercent: 0, ease: "none", scrollTrigger: { trigger: q(".cols")[0], start: "top bottom", end: "top 45%", scrub: true } },
        );
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="about" data-nav="light" className="overflow-x-clip bg-navy text-white">
      <div className="gutter pb-[8vw] pt-28 md:pb-[5vw] md:pt-48">
        <p className="say max-w-[25ch] font-display text-[7.2vw] font-semibold leading-[1.16] tracking-[-0.03em] md:text-[clamp(2rem,3.9vw,4.6rem)]">
          {text.split(" ").map((w, i) => (
            <span key={i} className="lit">
              {w}{" "}
            </span>
          ))}
        </p>
        <ServiceIndex />
      </div>
    </section>
  );
}
