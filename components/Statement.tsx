"use client";

import { useEffect, useRef } from "react";
import { gsap, reduced } from "@/lib/gsap";
import { services } from "@/lib/site";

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
      // Marquee is geared to the scroll, so it runs backwards when you do
      gsap.fromTo(
        q(".run"),
        { xPercent: 0 },
        { xPercent: -46, ease: "none", scrollTrigger: { trigger: q(".marquee")[0], start: "top bottom", end: "bottom top", scrub: true } },
      );
    }, root);
    return () => ctx.revert();
  }, []);

  const words = ["Design", "Build", "Transform"];
  return (
    <section ref={root} data-nav="light" className="overflow-x-clip bg-navy text-white">
      <div className="gutter pb-24 pt-28 md:pb-36 md:pt-48">
        <p className="say max-w-[25ch] font-display text-[7.2vw] font-semibold leading-[1.16] tracking-[-0.03em] md:text-[clamp(2rem,3.9vw,4.6rem)]">
          {text.split(" ").map((w, i) => (
            <span key={i} className="lit">
              {w}{" "}
            </span>
          ))}
        </p>
        <div className="cols mt-20 grid gap-12 md:mt-32 md:grid-cols-3 md:gap-0">
          {services.map((s) => (
            <div key={s.name} className="col border-white/25 md:border-l md:px-7 md:first:border-l-0 md:first:pl-0">
              <h3 className="font-display text-2xl font-bold tracking-[-0.02em] md:text-[1.75rem]">{s.name}</h3>
              <p className="mt-3 max-w-[34ch] leading-relaxed text-white/80">{s.line}</p>
              <ul className="mt-7 flex flex-col gap-1.5 text-[1.05rem]">
                {s.types.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="marquee border-t border-white/20 py-5 md:py-7" aria-hidden="true">
        <div className="run display flex w-max items-center gap-[2.5vw] text-[15vw] !leading-none will-change-transform md:text-[9.5vw]">
          {[...words, ...words, ...words].map((w, i) => (
            <span key={i} className="flex items-center gap-[2.5vw]">
              <span className={i % 2 ? "outline-type" : ""}>{w}</span>
              <span className="block h-[0.16em] w-[0.5em] bg-royal" />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
