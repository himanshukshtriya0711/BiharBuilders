"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { useNear } from "@/lib/useNear";
import { rooms, sectors, services } from "@/lib/site";

/** The interior column shows the inside of each building type. */
const inside: Record<string, string> = {
  Residential: "Living rooms",
  Retail: "Retail floors",
  Hotels: "Hotel suites",
  Hospitals: "Hospital rooms",
  Schools: "Learning spaces",
  Gyms: "Gyms",
};
const slug = (s: string) => s.toLowerCase().replace(/\s+/g, "-");

type Item = { key: string; service: string; type: string; img: string; alt: string; drawn: boolean };
const items: Item[] = services.flatMap((s, col) =>
  s.types.map((type) => {
    const room = col === 2 ? rooms.find((r) => r.name === inside[type]) : undefined;
    const sector = sectors.find((x) => x.name === type)!;
    return {
      key: `${col}-${type}`,
      service: s.name,
      type,
      img: room?.img ?? sector.img,
      alt: room?.alt ?? sector.alt,
      drawn: col === 0,
    };
  }),
);

/**
 * The three services and what each one covers. Every building type is a link
 * to its sector, and pointing at one brings its picture up beside the cursor:
 * drawn for architecture, built for construction, furnished for interiors.
 */
export function ServiceIndex() {
  const root = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const near = useNear(root);
  const [on, setOn] = useState<number | null>(null);
  const [from, setFrom] = useState(1);
  const last = useRef<number | null>(null);
  const [prev, setPrev] = useState<number | null>(null);
  const over = useRef<HTMLElement | null>(null);
  // quickTo also takes a start value, which snaps the tween there first
  type Quick = (v: number, start?: number) => void;
  const move = useRef<{ x: Quick; y: Quick; r: Quick } | null>(null);

  useEffect(() => {
    const c = card.current!;
    gsap.set(c, { xPercent: -50, yPercent: -50 });
    move.current = {
      x: gsap.quickTo(c, "x", { duration: 0.65, ease: "power3" }) as Quick,
      y: gsap.quickTo(c, "y", { duration: 0.65, ease: "power3" }) as Quick,
      r: gsap.quickTo(c, "rotation", { duration: 0.9, ease: "power3" }),
    };
    let px = 0;
    const track = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const m = move.current!;
      // The picture stands just past the name it shows, on the side with
      // room for it, and leans a little after the pointer
      const w = c.offsetWidth;
      let x = e.clientX + w * 0.5 + 28;
      const a = over.current;
      if (a) {
        const t = a.querySelector(".label")!.getBoundingClientRect();
        const lean = (e.clientX - t.left) * 0.25;
        x = t.right + w + 48 < window.innerWidth ? t.right + w * 0.5 + 40 + lean : t.left - w * 0.5 - 40 + lean;
      }
      // While hidden it waits under the pointer, so it grows from there
      const snap = c.dataset.show !== "true";
      m.x(x, snap ? x : undefined);
      m.y(e.clientY, snap ? e.clientY : undefined);
      m.r(gsap.utils.clamp(-7, 7, (e.clientX - px) * 0.35));
      px = e.clientX;
    };
    window.addEventListener("pointermove", track, { passive: true });
    return () => window.removeEventListener("pointermove", track);
  }, []);

  const show = (i: number | null, a?: HTMLElement) => {
    over.current = a ?? null;
    if (i !== null && last.current !== null && i !== last.current) {
      setFrom(i > last.current ? 1 : -1);
      setPrev(last.current);
    }
    if (i !== null) last.current = i;
    setOn(i);
  };

  // Keyboard focus has no pointer, so the picture parks beside the link
  const park = (i: number, a: HTMLElement) => {
    show(i, a);
    if (!a.matches(":focus-visible") || !move.current) return;
    const r = a.getBoundingClientRect();
    const w = card.current!.offsetWidth;
    const side = r.right + w + 40 > window.innerWidth ? -1 : 1;
    move.current.x(side > 0 ? r.right + w / 2 + 28 : r.left - w / 2 - 28);
    move.current.y(r.top + r.height / 2);
  };

  // The last picture stays in the frame while the frame shrinks away
  const shown = on ?? last.current;

  return (
    <div ref={root} className="cols mt-20 grid gap-12 md:mt-32 md:grid-cols-3 md:gap-0">
      {services.map((s, col) => (
        <div key={s.name} className="col border-white/25 md:border-l md:px-7 md:first:border-l-0 md:first:pl-0">
          <h3 className="font-display text-2xl font-bold tracking-[-0.02em] md:text-[1.75rem]">{s.name}</h3>
          <p className="mt-3 max-w-[34ch] leading-relaxed text-white/80">{s.line}</p>
          <ul className="types mt-7 flex flex-col">
            {s.types.map((type) => {
              const i = items.findIndex((x) => x.key === `${col}-${type}`);
              const it = items[i];
              return (
                <li key={type}>
                  <a
                    href={`#sector-${slug(type)}`}
                    onMouseEnter={(e) => show(i, e.currentTarget)}
                    onMouseLeave={() => show(null)}
                    onFocus={(e) => park(i, e.currentTarget)}
                    onBlur={() => show(null)}
                    data-on={on === i}
                    className="type group flex items-center gap-3 py-[0.42rem] text-[1.05rem] md:text-[1.12rem]"
                  >
                    <span className="thumb relative block h-10 w-14 shrink-0 overflow-hidden rounded-[3px] [@media(hover:hover)]:hidden">
                      {near && <Pic it={it} sizes="112px" />}
                    </span>
                    <span className="mark h-px bg-current" />
                    <span className="label">{type}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      <div
        ref={card}
        aria-hidden="true"
        data-show={on !== null}
        className="preview pointer-events-none fixed left-0 top-0 z-30 hidden aspect-[4/3] w-[clamp(15rem,21vw,21rem)] [@media(hover:hover)]:block"
      >
        <div className="frame-in absolute inset-0 overflow-hidden rounded-[6px] bg-royal shadow-[0_24px_60px_rgb(0_0_0/0.35)]">
          {near &&
            items.map((it, i) => {
              const top = i === shown;
              const under = i === prev && !top;
              return (
                <div
                  key={it.key}
                  className="absolute inset-0"
                  style={{
                    clipPath: top || under ? "inset(0% 0% 0% 0%)" : from > 0 ? "inset(100% 0% 0% 0%)" : "inset(0% 0% 100% 0%)",
                    transition: top ? "clip-path 650ms cubic-bezier(.76,0,.24,1)" : "none",
                    zIndex: top ? 2 : under ? 1 : 0,
                  }}
                >
                  <Pic it={it} sizes="(hover: hover) 21rem, 1px" zoom={i === on} />
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}

/** Architecture pictures are printed as a blueprint of the same building. */
function Pic({ it, sizes, zoom }: { it: Item; sizes: string; zoom?: boolean }) {
  return (
    <>
      <Image
        src={it.img}
        alt=""
        fill
        sizes={sizes}
        className={`object-cover transition-transform duration-[1100ms] ease-out ${zoom ? "scale-100" : "scale-[1.18]"} ${it.drawn ? "grayscale contrast-125 brightness-110" : ""}`}
      />
      {it.drawn && (
        <>
          <span className="absolute inset-0 bg-royal mix-blend-multiply" />
          <span className="blueprint absolute inset-0 opacity-80" />
        </>
      )}
    </>
  );
}
