"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger, reduced } from "@/lib/gsap";
import { sectors } from "@/lib/site";
import { useNear } from "@/lib/useNear";
import { Letters } from "./Letters";

export function Sectors() {
  const root = useRef<HTMLElement>(null);
  const [on, setOn] = useState(0);
  const near = useNear(root);

  useEffect(() => {
    const calm = reduced();
    const ctx = gsap.context((self) => {
      const q = self.selector!;
      (q(".row") as HTMLElement[]).forEach((r, i) => {
        ScrollTrigger.create({
          trigger: r,
          start: () => (window.innerWidth < 768 ? "top 72%" : "top 56%"),
          end: () => (window.innerWidth < 768 ? "bottom 72%" : "bottom 56%"),
          onEnter: () => setOn(i),
          onEnterBack: () => setOn(i),
        });
        if (!calm)
          gsap.fromTo(
            r.querySelector(".name"),
            { xPercent: 10 },
            { xPercent: 0, ease: "none", scrollTrigger: { trigger: r, start: "top bottom", end: "top 56%", scrub: true } },
          );
      });
      if (calm) return;
      gsap.fromTo(
        q(".head .c"),
        { yPercent: 115 },
        { yPercent: 0, ease: "power2.out", stagger: 0.03, scrollTrigger: { trigger: q(".head")[0], start: "top 92%", end: "top 48%", scrub: true } },
      );
      gsap.fromTo(
        q(".stack"),
        { clipPath: "inset(100% 0% 0% 0%)" },
        { clipPath: "inset(0% 0% 0% 0%)", ease: "none", scrollTrigger: { trigger: q(".list")[0], start: "top 88%", end: "top 40%", scrub: true } },
      );
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="sectors" data-nav="dark" className="relative overflow-x-clip bg-ice text-navy">
      <div className="head gutter pb-12 pt-28 md:pb-20 md:pt-44">
        <Letters text="Eight kinds of building" className="display max-w-[14ch] text-[11.5vw] md:text-[clamp(2.8rem,6.6vw,7.8rem)]" />
        <p className="mt-6 max-w-[46ch] text-[1.05rem] leading-relaxed text-graphite">
          Each one asks for something different. Here is what we take on in each sector.
        </p>
      </div>
      <div className="list gutter grid pb-28 md:grid-cols-[1fr_minmax(0,40vw)] md:gap-[4vw] md:pb-44">
        <div className="pointer-events-none sticky top-20 z-10 order-first mb-8 h-[38svh] md:top-[14svh] md:order-last md:mb-0 md:h-[72svh]">
          <div className="stack absolute inset-0 overflow-hidden">
            {sectors.map((s, i) => (
              <div
                key={s.name}
                aria-hidden={i !== on}
                className="absolute inset-0 transition-[clip-path] duration-[850ms] ease-[cubic-bezier(.76,0,.24,1)]"
                style={{ clipPath: i <= on ? "inset(0% 0% 0% 0%)" : "inset(100% 0% 0% 0%)", zIndex: i }}
              >
                <Image
                  src={s.img}
                  alt={s.alt}
                  fill
                  loading={near ? "eager" : "lazy"}
                  sizes="(min-width:768px) max(40vw, 108vh), 100vw"
                  className="object-cover transition-transform duration-[1300ms] ease-out"
                  style={{ objectPosition: s.pos, transform: i === on ? "scale(1.02)" : i < on ? "scale(1.12) translateY(-4%)" : "scale(1.2)" }}
                />
              </div>
            ))}
          </div>
        </div>
        <ul className="relative">
          {sectors.map((s, i) => (
            <li
              key={s.name}
              id={`sector-${s.name.toLowerCase().replace(/\s+/g, "-")}`}
              data-on={i === on}
              onMouseEnter={() => setOn(i)}
              className="row group border-t border-navy/20 py-7 last:border-b md:py-10"
            >
              <h3 className="name display text-[10vw] opacity-35 transition-opacity duration-500 group-data-[on=true]:opacity-100 md:text-[clamp(2.4rem,4.7vw,5.6rem)]">
                {s.name}
              </h3>
              <p className="mt-3 text-[1.02rem] text-graphite">{s.does.join(", ")}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
