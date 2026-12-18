"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { gsap, ScrollTrigger, reduced } from "@/lib/gsap";
import { boot, landed, opened } from "@/lib/boot";
import { Letters } from "@/components/Letters";
import type { Stage } from "./stage";

/** The last slice of scroll is spent folding the frame into a card. */
const FILM_END = 0.955;

const beats = [
  {
    in: 9.5, out: 21.5,
    title: "Drawn before it is built",
    service: "Architecture and planning.",
    line: "Concepts, layouts, floor plans and 3D views, settled while changes are still free.",
    still: "/images/still-drawing.jpg",
    alt: "The planned building drawn in white lines over a blueprint of the empty plot",
  },
  {
    in: 29, out: 49,
    title: "From the ground up",
    service: "Construction.",
    line: "Foundation, columns and slabs, raised one level at a time.",
    still: "/images/still-structure.jpg",
    alt: "Concrete frame with scaffolding and a tower crane on site",
  },
  {
    in: 55, out: 67,
    title: "The shell closes",
    service: "Execution.",
    line: "Walls, glazing and the facade turn a frame into a building.",
    still: "/images/still-facade.jpg",
    alt: "Finished white building with vertical fins in daylight",
  },
  {
    in: 72, out: 80.5,
    title: "Lights on",
    service: "Finishing.",
    line: "Paving, planting and lighting go in, and the site becomes a place.",
    still: "/images/still-dusk.jpg",
    alt: "The building at dusk with warm light in every room",
  },
];

const chapters = [
  ["Site", 0, 0],
  ["Drawing", 0.17, 0.06],
  ["Foundation", 0.29, 0.22],
  ["Structure", 0.44, 0.31],
  ["Facade", 0.64, 0.53],
  ["Interior", 0.95, 0.84],
] as const; // label, where a click lands, where it becomes current

export function Film() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [still, setStill] = useState(false);
  const [lobby, setLobby] = useState(false);

  useEffect(() => {
    if (reduced()) {
      setStill(true);
      return;
    }
    const el = root.current!;
    const q = gsap.utils.selector(el);
    let stage: Stage | null = null;
    let gone = false;
    let film = 0;
    const cleanup: (() => void)[] = [];

    const ctx = gsap.context(() => {
      const rail = q("[data-chapter]");
      const photo = q(".photo")[0] as HTMLElement;
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: "bottom bottom",
          scrub: true,
          onUpdate: (s) => {
            film = Math.min(1, s.progress / FILM_END);
            stage?.set(film);
            if (film > 0.5) setLobby(true);
            // Once the camera is through the doors, the photograph itself takes
            // over from its texture, at the screen's own resolution
            photo.style.opacity = String(gsap.utils.clamp(0, 1, (film - 0.905) / 0.02));
            let on = 0;
            chapters.forEach(([, , from], i) => {
              if (film >= from) on = i;
            });
            rail.forEach((r, i) => r.setAttribute("data-on", String(i === on)));
          },
        },
      });
      // Positions below are film percentages
      const at = (p: number) => p * FILM_END;
      tl.set({}, {}, 100);

      // The name is pulled apart like a drawing being exploded
      const name = q(".wordmark .c");
      const mid = (name.length - 1) / 2;
      tl.to(
        name,
        {
          x: (i) => (i - mid) * window.innerWidth * 0.052,
          yPercent: (i) => (i % 2 ? -26 : 22),
          opacity: 0,
          duration: at(6),
          ease: "power1.in",
          stagger: { each: 0.06, from: "center" },
        },
        at(0.6),
      );
      tl.to(q(".scrim"), { opacity: 0, duration: at(4) }, at(3));
      tl.to(q(".hero-copy"), { opacity: 0, y: -40, duration: at(3) }, at(0.5));

      q(".beat").forEach((b, i) => {
        const { in: a, out: z } = beats[i] ?? { in: 90, out: 999 };
        const s = gsap.utils.selector(b);
        tl.set(b, { visibility: "visible" }, at(a));
        tl.fromTo(
          s(".c"),
          { yPercent: 115 },
          { yPercent: 0, duration: at(2.2), ease: "power3.out", stagger: { amount: at(2) } },
          at(a),
        );
        tl.fromTo(s(".sub"), { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: at(2), ease: "power2.out" }, at(a + 2.4));
        if (z < 100) {
          tl.to(b, { opacity: 0, y: -46, duration: at(2.4), ease: "power1.in" }, at(z));
          tl.set(b, { visibility: "hidden" }, at(z + 2.4));
        }
      });

      // Full bleed folds into a card and hands over to the page
      tl.fromTo(
        q(".frame"),
        { clipPath: "inset(0% 0% 0% 0% round 0px)" },
        { clipPath: "inset(2.5% 3.2% 4% 3.2% round 22px)", duration: 100 - at(100), ease: "power1.inOut" },
        at(100),
      );
      tl.to(q(".rail"), { opacity: 0, duration: 1.4 }, at(98.5));
    }, el);

    const start = async () => {
      const mod = await import("./stage").catch(() => null);
      if (gone) return;
      boot.set(0.08);
      try {
        if (!mod) throw new Error("The film could not be loaded");
        stage = mod.createStage(canvas.current!, {
          lite: window.matchMedia("(pointer: coarse)").matches || (navigator.hardwareConcurrency || 8) <= 4,
          progress: (v) => boot.set(0.08 + v * 0.92),
          photo: (r) => {
            const p = el.querySelector<HTMLElement>(".photo");
            if (p) p.style.cssText += `;left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`;
          },
        });
      } catch {
        setStill(true);
        boot.set(1);
        return;
      }
      const s = stage;
      s.set(film);
      const io = new IntersectionObserver(([e]) => s.active(e.isIntersecting));
      io.observe(el);
      const ro = new ResizeObserver(() => s.resize());
      ro.observe(canvas.current!);
      const move = (e: PointerEvent) =>
        e.pointerType === "mouse" &&
        s.pointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
      window.addEventListener("pointermove", move, { passive: true });
      cleanup.push(() => io.disconnect(), () => ro.disconnect(), () => window.removeEventListener("pointermove", move));

      await Promise.race([s.ready, new Promise((r) => setTimeout(r, 16000))]);
      boot.set(1);
      await opened.passed;
      if (gone) return;
      // Entrance: the plot appears and the drawing grows out of it. The name is
      // the one the preloader built, so it is simply there once that one lands.
      const k = { v: 0 };
      const intro = gsap.timeline();
      intro
        .to(q(".poster"), { opacity: 0, duration: 0.9, ease: "power1.inOut" })
        .to(k, { v: 1, duration: 2.4, ease: "power2.inOut", onUpdate: () => s.intro(k.v) }, 0.25)
        .fromTo(q(".hero-in"), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.12 }, 1);
      cleanup.push(() => intro.kill());
      await landed.passed;
      if (!gone) gsap.set(q(".wordmark .rise"), { opacity: 1 });
    };
    start();

    return () => {
      gone = true;
      cleanup.forEach((f) => f());
      ctx.revert();
      stage?.dispose();
    };
  }, []);

  // The still version has a different height, so everything below re-measures
  useEffect(() => {
    if (still) ScrollTrigger.refresh();
  }, [still]);

  const jump = (p: number) => {
    const el = root.current!;
    const y = el.offsetTop + p * FILM_END * (el.offsetHeight - window.innerHeight);
    window.scrollTo({ top: y, behavior: "smooth" });
  };

  if (still)
    return (
      <section ref={root} id="top" data-nav="light" className="bg-navy text-white">
        <FilmStill />
      </section>
    );

  return (
    <section ref={root} id="top" data-nav="light" className="relative h-[900svh] bg-navy md:h-[1150svh]">
      <span id="construction" className="absolute top-[27%]" aria-hidden="true" />
      <div className="sticky top-0 h-svh overflow-hidden">
        <div className="frame absolute inset-0 overflow-hidden will-change-[clip-path] bg-navy">
          <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-hidden="true" />
          <div className="photo pointer-events-none absolute opacity-0" aria-hidden="true">
            {lobby && <Image src="/images/film-lobby.jpg" alt="" fill quality={82} sizes="(max-aspect-ratio: 1/1) 400vw, 135vw" className="object-fill" />}
          </div>
          <div className="poster absolute inset-0">
            <Image src="/images/still-plot.jpg" alt="" fill priority sizes="(max-width:767px) 80vh, max(100vw, 150vh)" className="object-cover" />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(115%_85%_at_0%_100%,rgb(9_44_80/0.9)_0%,rgb(9_44_80/0.62)_34%,transparent_68%),linear-gradient(to_bottom,rgb(9_44_80/0.5),transparent_18%)] md:bg-[radial-gradient(78%_80%_at_0%_100%,rgb(9_44_80/0.9)_0%,rgb(9_44_80/0.58)_36%,transparent_70%),linear-gradient(to_bottom,rgb(9_44_80/0.5),transparent_18%)]" />
          <div className="scrim pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgb(9_44_80/0.82)_0%,rgb(9_44_80/0.42)_24%,transparent_46%)]" />
          <div className="rail pointer-events-none absolute inset-y-0 right-0 hidden w-[24vw] bg-[radial-gradient(100%_46%_at_100%_50%,rgb(9_44_80/0.78),rgb(9_44_80/0.4)_48%,transparent)] lg:block" />

          {/* Scene 01 */}
          <div className="gutter absolute inset-x-0 bottom-0 pb-6 text-white md:pb-9">
            <p className="wordmark display flex flex-wrap justify-between text-[19vw] !leading-[0.9] !tracking-[-0.045em] md:flex-nowrap md:text-[11.2vw]" aria-label="Bihar Builders" role="text">
              {["BIHAR", "BUILDERS"].map((w) => (
                <span key={w} aria-hidden="true" className="whitespace-nowrap">
                  {[...w].map((c, i) => (
                    <span key={i} className="c">
                      <span className="inline-block pb-[0.04em] align-top">
                        <span className="rise inline-block opacity-0">
                          {c}
                        </span>
                      </span>
                    </span>
                  ))}
                </span>
              ))}
            </p>
            <div className="hero-copy mt-4 flex flex-col gap-4 md:mt-5 md:flex-row md:items-end md:justify-between">
              <h1 className="hero-in display max-w-[17ch] text-[6.2vw] opacity-0 md:max-w-none md:text-[clamp(1.4rem,2.15vw,2.6rem)]">
                Spaces that build a better tomorrow.
              </h1>
              <p className="hero-in max-w-[38ch] text-[0.98rem] leading-relaxed text-white/90 opacity-0 md:text-right">
                Architecture, construction and interior design, from the first line to the finished room.
              </p>
            </div>
          </div>

          {/* Scenes 02 to 04 */}
          {beats.map((b) => (
            <div key={b.title} className="beat gutter invisible absolute inset-x-0 bottom-0 pb-12 text-white md:pb-16">
              <Letters text={b.title} className="display max-w-[12ch] text-[12.4vw] md:text-[clamp(3rem,6.4vw,7.6rem)]" />
              <p className="sub mt-4 max-w-[46ch] text-[1.02rem] leading-relaxed md:mt-6 md:text-[1.12rem]">
                <strong className="font-semibold">{b.service}</strong> {b.line}
              </p>
            </div>
          ))}
          <div className="beat gutter invisible absolute inset-x-0 bottom-0 pb-12 text-white md:pb-20">
            <Letters text="Step inside" className="display max-w-[12ch] text-[12.4vw] md:text-[clamp(3rem,6.4vw,7.6rem)]" />
            <div className="sub mt-4 md:mt-6">
              <p className="max-w-[46ch] text-[1.02rem] leading-relaxed md:text-[1.12rem]">
                <strong className="font-semibold">Interior design.</strong> Space planning, lighting, furniture, materials and flooring.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href="#contact" className="pill h-12 bg-white px-6 text-navy hover:bg-ice">Start a project</a>
                <a href="#interiors" className="pill h-12 border border-white/60 px-6 hover:bg-white hover:text-navy">See the interiors</a>
              </div>
            </div>
          </div>

          <nav aria-label="Film chapters" className="rail gutter absolute right-0 top-1/2 hidden -translate-y-1/2 text-right text-[0.9rem] text-white lg:block">
            <ol>
              {chapters.map(([c, p], i) => (
                <li key={c}>
                  <button
                    type="button"
                    data-chapter
                    data-on={i === 0}
                    onClick={() => jump(p)}
                    className="group flex w-full items-center justify-end gap-3 py-1.5 opacity-75 transition-opacity hover:opacity-100 data-[on=true]:font-semibold data-[on=true]:opacity-100"
                  >
                    {c}
                    <span className="h-px w-4 bg-current transition-[width] duration-500 group-data-[on=true]:w-10" />
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </div>
    </section>
  );
}

/** Reduced motion, or no WebGL: the same story as a calm sequence of stills. */
function FilmStill() {
  return (
    <>
      <div className="relative flex min-h-svh items-end">
        <Image src="/images/still-dusk.jpg" alt={beats[3].alt} fill priority sizes="(max-width:767px) 80vh, max(100vw, 150vh)" className="object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(9_44_80/0.9),transparent_60%)]" />
        <div className="gutter relative w-full pb-9">
          <p className="display text-[17.6vw] !leading-[0.9] md:text-[11.2vw]">Bihar Builders</p>
          <h1 className="display mt-4 text-[6.2vw] md:text-[2.15vw]">Spaces that build a better tomorrow.</h1>
        </div>
      </div>
      {[
        ...beats,
        { title: "Step inside", service: "Interior design.", line: "Space planning, lighting, furniture, materials and flooring.", still: "/images/film-lobby.jpg", alt: "Lobby with timber slat walls and lounge seating" },
      ].map((b, i) => (
        <div key={b.title} id={i === 1 ? "construction" : undefined} className="gutter grid items-center gap-8 py-12 md:grid-cols-[1.4fr_1fr]">
          <div className="relative aspect-video overflow-hidden rounded-[22px]">
            <Image src={b.still} alt={b.alt} fill sizes="(min-width:768px) 58vw, 100vw" className="object-cover" />
          </div>
          <div>
            <h2 className="display text-5xl md:text-6xl">{b.title}</h2>
            <p className="mt-5 max-w-[42ch] leading-relaxed">
              <strong className="font-semibold">{b.service}</strong> {b.line}
            </p>
          </div>
        </div>
      ))}
    </>
  );
}
