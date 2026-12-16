"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { gsap, reduced } from "@/lib/gsap";
import { concepts } from "@/lib/site";
import { Letters } from "./Letters";

export function Concepts() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (reduced()) return;
    const ctx = gsap.context((self) => {
      const q = self.selector!;
      gsap.fromTo(
        q(".head .c"),
        { yPercent: 115 },
        { yPercent: 0, ease: "power2.out", stagger: 0.03, scrollTrigger: { trigger: q(".head")[0], start: "top 85%", end: "top 35%", scrub: true } },
      );
      const slots = q(".slot") as HTMLElement[];
      slots.forEach((s, i) => {
        const plate = s.querySelector(".plate");
        const img = s.querySelector("img");
        // Arrives as a framed sheet, opens to full bleed, then sinks under the next one
        gsap.fromTo(
          plate,
          { clipPath: "inset(0% 9% 0% 9%)" },
          { clipPath: "inset(0% 0% 0% 0%)", ease: "none", scrollTrigger: { trigger: s, start: "top 85%", end: "top top", scrub: true } },
        );
        gsap.fromTo(img, { scale: 1.28, yPercent: -7 }, { scale: 1.05, yPercent: 0, ease: "none", scrollTrigger: { trigger: s, start: "top bottom", end: "top top", scrub: true } });
        gsap.fromTo(
          s.querySelectorAll(".c"),
          { yPercent: 115 },
          { yPercent: 0, ease: "power2.out", stagger: 0.03, scrollTrigger: { trigger: s, start: "top 45%", end: "top -5%", scrub: true } },
        );
        gsap.fromTo(s.querySelector(".note"), { opacity: 0 }, { opacity: 1, ease: "none", scrollTrigger: { trigger: s, start: "top 12%", end: "top -10%", scrub: true } });
        if (i < slots.length - 1)
          gsap.fromTo(plate, { scale: 1, filter: "brightness(1)" }, {
            scale: 0.9,
            filter: "brightness(.5)",
            ease: "none",
            immediateRender: false,
            scrollTrigger: { trigger: slots[i + 1], start: "top bottom", end: "top top", scrub: true },
          });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="concepts" data-nav="light" className="relative bg-navy text-white">
      <div className="head gutter flex flex-col gap-6 pb-16 pt-28 md:flex-row md:items-end md:justify-between md:pb-24 md:pt-44">
        <Letters text="Seen at full scale" className="display max-w-[9ch] text-[14vw] md:text-[clamp(3.2rem,9vw,10.5rem)]" />
        <p className="max-w-[38ch] text-[1.05rem] leading-relaxed text-white/85 md:pb-3">
          Four concept directions. The images are illustrative and do not show completed Bihar Builders projects.
        </p>
      </div>
      {concepts.map((c, i) => (
        <article key={c.name} className="slot relative h-[145svh] last:h-svh motion-reduce:h-svh" style={{ zIndex: i + 1 }}>
          <div className="sticky top-0 h-svh motion-reduce:relative">
            <div className="plate relative h-full overflow-hidden bg-navy">
            <Image src={c.img} alt={c.alt} fill sizes="(max-width:767px) 80vh, max(100vw, 150vh)" className="object-cover" style={{ objectPosition: c.pos }} />
            <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(9_44_80/.9),rgb(9_44_80/.3)_38%,transparent_62%)]" />
            <div className="gutter absolute inset-x-0 bottom-0 pb-10 md:pb-14">
              <Letters as="h3" text={c.name} className="display text-[13.6vw] md:text-[clamp(3.4rem,9.4vw,11rem)]" />
              <p className="note mt-5 max-w-[56ch] text-[1.02rem] leading-relaxed md:text-[1.12rem]">
                <strong className="font-semibold">{c.type} concept.</strong> {c.line}
              </p>
            </div>
            </div>
          </div>
        </article>
      ))}
    </section>
  );
}
