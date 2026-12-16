"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { gsap, reduced } from "@/lib/gsap";
import { Letters } from "./Letters";
import { Elevation, FloorPlan } from "./Drawings";

const steps = [
  { name: "The elevation", line: "Heights, levels and the rhythm of the facade, set out to scale before anything else." },
  { name: "The floor plan", line: "Rooms, routes, structure and services resolved together on one sheet." },
  { name: "The model", line: "A plain white model shows mass, shade and proportion, with nothing to hide behind." },
  { name: "The view", line: "Materials, planting and daylight, so you approve the building and not a description of it." },
];

export function PlanTrack() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (reduced()) return;
    const ctx = gsap.context((self) => {
      const q = self.selector!;
      const track = q(".track")[0] as HTMLElement;
      const travel = () => track.scrollWidth - window.innerWidth;
      const run = gsap.to(track, {
        x: () => -travel(),
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: true, invalidateOnRefresh: true },
      });
      gsap.fromTo(
        q(".head .c"),
        { yPercent: 115 },
        { yPercent: 0, ease: "power2.out", stagger: 0.03, scrollTrigger: { trigger: root.current, start: "top 62%", end: "top 8%", scrub: true } },
      );
      q(".panel").forEach((p: HTMLElement) => {
        const st = (start: string, end: string) => ({ trigger: p, containerAnimation: run, start, end, scrub: true });
        // The picture drifts inside its frame, slower than the frame itself
        if (!p.querySelector("svg"))
          gsap.fromTo(p.querySelector(".drift"), { xPercent: -7 }, { xPercent: 7, ease: "none", scrollTrigger: st("left right", "right left") });
        gsap.fromTo(p.querySelector(".cap"), { x: () => (window.innerWidth < 768 ? 36 : 90) }, { x: () => (window.innerWidth < 768 ? 0 : -30), ease: "none", scrollTrigger: st("left right", "right left") });
        const lines = p.querySelectorAll(".dr");
        if (lines.length) {
          gsap.set(lines, { strokeDasharray: 1 });
          gsap.fromTo(lines, { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: "none", stagger: { amount: 1.6 }, scrollTrigger: st("left 92%", "left 22%") });
          gsap.fromTo(p.querySelectorAll(".ink"), { opacity: 0 }, { opacity: 1, ease: "none", scrollTrigger: st("left 40%", "left 18%") });
        }
      });
    }, root);
    return () => ctx.revert();
  }, []);

  const art = [
    <Elevation key="e" />,
    <FloorPlan key="p" />,
    <Image key="m" src="/images/render-model.jpg" alt="White study model of the building seen from above" fill sizes="(min-width:768px) 60vw, 100vw" className="object-cover" />,
    <Image key="v" src="/images/render-day.jpg" alt="Daylight render of the finished building with paving and lawns" fill sizes="(min-width:768px) 60vw, 100vw" className="object-cover" />,
  ];

  return (
    <section ref={root} id="architecture" data-nav="dark" className="relative h-[420svh] bg-white md:h-[460svh] motion-reduce:!h-auto">
      <div className="sticky top-0 flex h-svh items-center overflow-hidden motion-reduce:static motion-reduce:h-auto motion-reduce:py-24">
        <div className="track gutter flex w-max items-center gap-[10vw] will-change-transform md:gap-[7vw] motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:gap-y-16">
          <div className="head w-[80vw] shrink-0 md:w-[43vw]">
            <Letters text="One building, drawn four ways" className="display text-[11.5vw] text-navy md:text-[clamp(2.6rem,5.1vw,6rem)]" />
            <p className="mt-6 max-w-[40ch] text-[1.05rem] leading-relaxed">
              Architecture and planning, shown on the building you just watched go up.
            </p>
          </div>
          {steps.map((s, i) => (
            <figure key={s.name} className="panel flex shrink-0 flex-col gap-5 md:flex-row md:items-end md:gap-8">
              <div className={`relative h-[46svh] overflow-hidden bg-mist ring-1 ring-navy/10 md:h-[66svh] md:w-[calc(66svh*1.28)] ${i < 2 ? "w-[calc(46svh*1.333)] motion-reduce:max-w-full" : "w-[82vw]"}`}>
                <div className={`drift absolute inset-y-0 ${i < 2 ? "inset-x-0 scale-[1.02]" : "-inset-x-[9%]"}`}>{art[i]}</div>
              </div>
              <figcaption className="cap w-[74vw] md:w-[19rem]">
                <h3 className="font-display text-[1.9rem] font-extrabold tracking-[-0.03em] text-navy md:text-[2.2rem]">{s.name}</h3>
                <p className="mt-2 leading-relaxed">{s.line}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
