"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { gsap, reduced } from "@/lib/gsap";
import { rooms } from "@/lib/site";
import { useNear } from "@/lib/useNear";
import { Letters } from "./Letters";

/** Every room opens like the lobby doors did: a seam, then two leaves parting. */
export function Interiors() {
  const root = useRef<HTMLElement>(null);
  const near = useNear(root);

  useEffect(() => {
    if (reduced()) return;
    const ctx = gsap.context((self) => {
      const q = self.selector!;
      const layers = q(".room") as HTMLElement[];
      const names = q("[data-room]") as HTMLElement[];
      const portrait = window.innerWidth < 768;
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: root.current,
          start: "top top",
          end: "bottom bottom",
          scrub: true,
          onUpdate: (s) => {
            const i = Math.max(0, Math.min(rooms.length - 1, Math.floor(s.progress * tl.duration() - 0.55)));
            names.forEach((n, k) => (n.dataset.on = String(k === i)));
          },
        },
      });

      // Room one grows from a window in the page to the whole frame
      tl.fromTo(
        layers[0],
        { clipPath: portrait ? "inset(44% 8% 14% 8%)" : "inset(40% 31% 12% 31%)" },
        { clipPath: "inset(0% 0% 0% 0%)", duration: 1, ease: "power2.inOut" },
        0,
      );
      tl.fromTo(q(".intro"), { y: 0 }, { y: "-34vh", duration: 1, ease: "power2.in" }, 0);
      layers.forEach((l, i) => {
        const img = l.querySelector("img");
        const at = i;
        // One full-bleed layer is painted at a time, just before it opens,
        // and dropped again once the next room covers it
        if (i) tl.fromTo(l, { visibility: "hidden" }, { visibility: "visible", duration: 0.001, immediateRender: true }, at - 0.45);
        if (i < layers.length - 1) tl.set(l, { visibility: "hidden" }, at + 1.64);
        if (i) {
          const shut = i % 2 ? "inset(0% 50% 0% 50%)" : "inset(50% 0% 50% 0%)";
          tl.fromTo(l, { clipPath: shut }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.62, ease: "power2.inOut" }, at);
        }
        tl.fromTo(img, { scale: 1.32 }, { scale: 1.04, duration: 1.1, ease: "power1.out" }, at);
        if (i < layers.length - 1)
          tl.fromTo(img, { filter: "brightness(1)" }, { filter: "brightness(.6)", duration: 0.6, immediateRender: false }, at + 1.05);
        const t = l.querySelectorAll(".c");
        tl.fromTo(t, { yPercent: 115 }, { yPercent: 0, duration: 0.34, ease: "power3.out", stagger: { amount: 0.16 } }, at + (i ? 0.36 : 0.74));
        tl.fromTo(l.querySelector(".note"), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.24 }, at + (i ? 0.58 : 0.96));
      });
      tl.fromTo(q(".index"), { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.8);
      tl.set({}, {}, rooms.length + 0.35);
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="interiors" data-nav="light" className="relative h-[720svh] bg-navy motion-reduce:h-auto">
      <div className="sticky top-0 h-svh overflow-hidden motion-reduce:static motion-reduce:h-auto">
        <div className="intro gutter absolute inset-x-0 top-[14svh] text-center text-white motion-reduce:static motion-reduce:py-20">
          <h2 className="display mx-auto max-w-[15ch] text-[11.5vw] !leading-[1.1] !tracking-[-0.015em] md:text-[clamp(2.6rem,5.6vw,6.4rem)]">Then we design the inside</h2>
        </div>
        {rooms.map((r, i) => (
          <div key={r.name} className="room absolute inset-0 overflow-hidden will-change-[clip-path] motion-reduce:relative motion-reduce:h-[80svh]" style={{ zIndex: i + 1 }}>
            <Image src={r.img} alt={r.alt} fill loading={near ? "eager" : "lazy"} sizes="(max-width:767px) 80vh, max(100vw, 150vh)" className="object-cover" style={{ objectPosition: r.pos }} />
            <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(9_44_80/.88),rgb(9_44_80/.32)_32%,transparent_56%),linear-gradient(to_bottom,rgb(9_44_80/.4),transparent_16%)]" />
            <div className="gutter absolute inset-x-0 bottom-0 pb-24 text-white md:pb-16">
              <Letters as="h3" text={r.name} className="display text-[12.4vw] md:text-[clamp(3rem,6.8vw,8rem)]" />
              <p className="note mt-4 max-w-[44ch] text-[1.02rem] leading-relaxed md:text-[1.12rem]">{r.line}</p>
            </div>
          </div>
        ))}
        <ol className="index gutter absolute inset-x-0 bottom-6 z-20 flex gap-2 text-white motion-reduce:hidden md:bottom-16 md:left-auto md:right-0 md:w-auto md:flex-col md:items-end md:gap-1.5" aria-hidden="true">
          {rooms.map((r, i) => (
            <li key={r.name} data-room data-on={i === 0} className="group flex-1 text-[0.95rem] opacity-55 transition-opacity duration-300 data-[on=true]:font-semibold data-[on=true]:opacity-100 md:flex-none">
              <span className="hidden md:inline">{r.name}</span>
              <span className="block h-[3px] bg-white md:hidden" />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
