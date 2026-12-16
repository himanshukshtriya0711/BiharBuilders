"use client";

import { useEffect, useRef, useState } from "react";
import { ScrollTrigger } from "@/lib/gsap";

const links = [
  ["Architecture", "#architecture"],
  ["Construction", "#construction"],
  ["Interiors", "#interiors"],
  ["Sectors", "#sectors"],
  ["Concepts", "#concepts"],
];

export function Nav() {
  const ref = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = ref.current!;
    const tone = Array.from(document.querySelectorAll<HTMLElement>("[data-nav]")).map((s) =>
      ScrollTrigger.create({
        trigger: s,
        start: "top 40px",
        end: "bottom 40px",
        onToggle: (x) => x.isActive && (el.dataset.tone = s.dataset.nav),
      }),
    );
    // Stays through the film, then steps aside while reading down the page
    const film = document.getElementById("top")!;
    const hide = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (x) => {
        const past = x.scroll() > film.offsetTop + film.offsetHeight - window.innerHeight * 0.9;
        el.dataset.past = String(past);
        el.dataset.hidden = String(past && x.direction === 1);
      },
    });
    return () => {
      tone.forEach((x) => x.kill());
      hide.kill();
    };
  }, []);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);

  return (
    <>
      <header
        ref={ref}
        data-tone="light"
        data-hidden="false"
        className="group gutter fixed inset-x-0 top-0 z-50 flex items-center justify-between py-4 text-white transition-[transform,color,background-color] duration-500 ease-out data-[past=true]:bg-navy/90 data-[past=true]:backdrop-blur-md data-[past=true]:data-[tone=dark]:bg-white/90 data-[hidden=true]:-translate-y-full data-[tone=dark]:text-navy has-[:focus-visible]:!translate-y-0 md:py-5"
      >
        <a href="#top" className="display text-[0.98rem] !tracking-[-0.02em] sm:text-[1.05rem] md:text-[1.15rem]">
          Bihar Builders
        </a>
        <nav aria-label="Main" className="hidden items-center gap-8 text-[0.93rem] font-medium lg:flex">
          {links.map(([l, h]) => (
            <a key={h} href={h} className="underline-offset-8 hover:underline">
              {l}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <a
            href="#contact"
            className="pill h-11 bg-white px-4 text-[0.9rem] max-[379px]:hidden sm:px-5 sm:text-[0.93rem] text-navy hover:bg-ice group-data-[tone=dark]:bg-navy group-data-[tone=dark]:text-white group-data-[tone=dark]:hover:bg-royal"
          >
            Start a project
          </a>
          <button
            type="button"
            className="pill h-11 px-3 text-[0.93rem] lg:hidden"
            aria-expanded={open}
            aria-controls="menu"
            onClick={() => setOpen(true)}
          >
            Menu
          </button>
        </div>
      </header>
      <div
        id="menu"
        data-open={open}
        inert={!open}
        className="gutter fixed inset-0 z-[60] flex flex-col bg-navy py-4 text-white transition-[clip-path] duration-700 ease-[cubic-bezier(.76,0,.24,1)] [clip-path:inset(0_0_100%_0)] data-[open=true]:[clip-path:inset(0)] lg:hidden"
      >
        <div className="flex items-center justify-between">
          <span className="display text-[1.05rem]">Bihar Builders</span>
          <button type="button" className="pill h-11 px-3" onClick={() => setOpen(false)}>
            Close
          </button>
        </div>
        <nav aria-label="Menu" className="mt-auto flex flex-col gap-3 pb-10">
          {links.map(([l, h]) => (
            <a key={h} href={h} onClick={() => setOpen(false)} className="display text-[10vw] sm:text-6xl">
              {l}
            </a>
          ))}
          <a href="#contact" onClick={() => setOpen(false)} className="pill mt-6 h-14 bg-white text-[1.05rem] text-navy">
            Start a project
          </a>
        </nav>
      </div>
    </>
  );
}
