"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ScrollTrigger } from "@/lib/gsap";
import { opened } from "@/lib/boot";
import { scroll } from "@/lib/scroll";
import { site } from "@/lib/site";
import { TopStrip } from "./TopStrip";

const links = [
  { name: "Architecture", id: "architecture", img: "/images/still-drawing.jpg" },
  { name: "Construction", id: "construction", img: "/images/still-structure.jpg" },
  { name: "Interiors", id: "interiors", img: "/images/room-living.jpg" },
  { name: "Sectors", id: "sectors", img: "/images/sector-hotel.jpg" },
  { name: "Concepts", id: "concepts", img: "/images/render-dusk.jpg" },
];
/** Page order, which is not the same as menu order. */
const places: [string, string][] = [
  ["top", "Bihar Builders"],
  ["construction", "Construction"],
  ["about", "What we do"],
  ["architecture", "Architecture"],
  ["interiors", "Interiors"],
  ["sectors", "Sectors"],
  ["concepts", "Concepts"],
  ["contact", "Start a project"],
];
/** The menu button is the building itself: four slabs, stepping back as they rise. */
const slabs = [14, 18, 24, 24];

export function Nav() {
  const ref = useRef<HTMLElement>(null);
  const row = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false);
  const [look, setLook] = useState(0);
  const [here, setHere] = useState("top");
  const [over, setOver] = useState<string | null>(null);
  const [mark, setMark] = useState<{ x: number; w: number } | null>(null);

  useEffect(() => {
    const el = ref.current!;
    opened.passed.then(() => (el.dataset.ready = "true"));
    let tops: [string, number][] = [];
    const read = () => {
      tops = places
        .map(([id]) => [id, document.getElementById(id)] as const)
        .filter((p): p is [string, HTMLElement] => !!p[1])
        .map(([id, e]) => [id, e.getBoundingClientRect().top + window.scrollY]);
    };
    const update = (y: number, dir: number, p: number) => {
      const film = document.getElementById("top")!;
      const past = y > film.offsetHeight - window.innerHeight * 0.9;
      el.style.setProperty("--p", String(p));
      el.dataset.past = String(past);
      if (dir) {
        el.dataset.strip = String(y < 60 || dir < 0);
        el.dataset.compact = String(past && dir > 0);
      }
      const at = y + window.innerHeight * 0.4;
      let now = "top";
      for (const [id, t] of tops) if (t <= at) now = id;
      setHere(now);
    };
    const st = ScrollTrigger.create({
      start: 0,
      end: "max",
      onRefresh: (s) => {
        read();
        update(s.scroll(), 0, s.progress);
      },
      onUpdate: (s) => update(s.scroll(), s.direction, s.progress),
    });
    return () => st.kill();
  }, []);

  // The dimension line measures whichever link is hovered, else the current one
  useEffect(() => {
    const place = () => {
      const a = row.current?.querySelector<HTMLElement>(`[data-link="${over ?? here}"]`);
      setMark(a && a.offsetWidth ? { x: a.offsetLeft, w: a.offsetWidth } : null);
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [over, here]);

  useEffect(() => {
    if (!open) return;
    const main = document.querySelector("main")!;
    scroll.hold();
    main.inert = true;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => {
      scroll.release();
      main.inert = false;
      window.removeEventListener("keydown", esc);
    };
  }, [open]);

  const label = places.find(([id]) => id === here)![1];
  const { phone, email, address } = site.contact;

  return (
    <>
      <header
        ref={ref}
        data-open={open}
        data-ready="false"
        data-strip="true"
        data-compact="false"
        data-past="false"
        className="head-bar group fixed inset-x-0 top-0 z-50"
      >
        <TopStrip />
        <div className="px-3 pt-3 md:px-[clamp(1.25rem,3.2vw,3.5rem)]">
          <div className="bar relative mx-auto flex h-[3.75rem] items-center justify-between rounded-[14px] pl-4 pr-2 md:h-16 md:pl-5">
            <a href="#top" onClick={() => setOpen(false)} className="display shrink-0 text-[1rem] !leading-[0.92] !tracking-[-0.03em] md:text-[1.08rem]" aria-label="Bihar Builders, back to top">
              <span className="block">Bihar</span>
              <span className="block">Builders</span>
            </a>

            <nav aria-label="Main" className="links absolute left-1/2 top-0 hidden h-full -translate-x-1/2 lg:block">
              <ul ref={row} className="relative flex h-full items-center" onMouseLeave={() => setOver(null)}>
                {links.map((l) => (
                  <li key={l.id}>
                    <a
                      data-link={l.id}
                      href={`#${l.id}`}
                      aria-current={here === l.id ? "location" : undefined}
                      onMouseEnter={() => setOver(l.id)}
                      onFocus={() => setOver(l.id)}
                      onBlur={() => setOver(null)}
                      className="link mx-[0.95rem] block py-3 text-[0.95rem] font-medium xl:mx-[1.15rem]"
                    >
                      <span className="roll block overflow-hidden">
                        <span className="block" data-text={l.name}>{l.name}</span>
                      </span>
                    </a>
                  </li>
                ))}
                <li
                  aria-hidden="true"
                  className="dimension absolute left-0 bottom-[0.62rem] h-2.5"
                  style={{ transform: `translateX(${mark?.x ?? 0}px)`, width: mark?.w ?? 0, opacity: mark ? 1 : 0 }}
                />
              </ul>
            </nav>

            <p className="place absolute left-[41%] top-1/2 hidden -translate-x-1/2 whitespace-nowrap text-[0.95rem] font-semibold lg:block" aria-hidden="true">
              {label}
            </p>

            <div className="flex items-center gap-1.5 md:gap-2">
              <a href="#contact" onClick={() => setOpen(false)} className="cta pill relative h-11 overflow-hidden rounded-[9px] px-4 text-[0.92rem] max-[359px]:hidden md:px-5">
                <span className="relative z-10">Start a project</span>
              </a>
              <button
                type="button"
                aria-expanded={open}
                aria-controls="menu"
                aria-label={open ? "Close menu" : "Open menu"}
                onClick={() => {
                  setSeen(true);
                  setOpen(!open);
                }}
                className="tower flex h-11 w-12 flex-col items-center justify-center gap-[3px] rounded-[9px]"
              >
                {slabs.map((w, i) => (
                  <span key={i} className="slab relative block h-[3px] overflow-hidden" style={{ width: w, "--i": slabs.length - 1 - i } as CSSProperties}>
                    <span className="absolute inset-0 bg-current" />
                  </span>
                ))}
              </button>
            </div>
          </div>
        </div>
      </header>

      <div
        id="menu"
        data-open={open}
        inert={!open}
        className="menu blueprint fixed inset-0 z-40 overflow-y-auto overscroll-contain bg-navy text-white"
      >
        <div className="gutter grid min-h-full items-end gap-10 pb-8 pt-32 lg:grid-cols-[1.25fr_1fr] lg:items-stretch lg:pb-12 lg:pt-36">
          <div className="flex flex-col justify-end">
            <nav aria-label="Menu">
              <ul className="floors">
                {links.map((l, i) => (
                  <li key={l.id} className="overflow-hidden border-t border-white/20 last:border-b">
                    <a
                      href={`#${l.id}`}
                      onClick={() => setOpen(false)}
                      onMouseEnter={() => setLook(i)}
                      onFocus={() => setLook(i)}
                      className="floor display block py-[1.5vh] text-[min(10vw,8.5svh)] lg:text-[min(6.4vw,10.5svh)]"
                      style={{ "--i": links.length - i } as CSSProperties}
                    >
                      <span className="inline-block">{l.name}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            {(phone || email || address) && (
              <p className="mt-7 flex flex-wrap gap-x-8 gap-y-2 text-[1rem]">
                {phone && <a href={`tel:${phone.replace(/\s/g, "")}`} className="hover:underline">{phone}</a>}
                {email && <a href={`mailto:${email}`} className="hover:underline">{email}</a>}
                {address && <span>{address}</span>}
              </p>
            )}
          </div>
          <div className="look relative hidden min-h-[40vh] overflow-hidden lg:block">
            {seen &&
              links.map((l, i) => (
                <div key={l.id} className="absolute inset-0 transition-[clip-path] duration-700 ease-[cubic-bezier(.76,0,.24,1)]" style={{ clipPath: i <= look ? "inset(0% 0% 0% 0%)" : "inset(100% 0% 0% 0%)", zIndex: i }}>
                  <Image src={l.img} alt="" fill loading="eager" sizes="(min-width:1024px) max(42vw, 110vh), 1px" className="object-cover" />
                </div>
              ))}
          </div>
        </div>
      </div>
    </>
  );
}
