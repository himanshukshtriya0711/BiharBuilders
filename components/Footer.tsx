"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { gsap, ScrollTrigger, reduced } from "@/lib/gsap";
import { site } from "@/lib/site";

const explore = [
  ["Home", "#top"],
  ["Architecture", "#architecture"],
  ["Construction", "#construction"],
  ["Interiors", "#interiors"],
  ["Sectors", "#sectors"],
  ["Concepts", "#concepts"],
  ["Contact", "#contact"],
];
const work = [
  ["Architectural design", "#architecture"],
  ["Construction", "#construction"],
  ["Interior design", "#interiors"],
  ["Building types", "#sectors"],
  ["Concept studies", "#concepts"],
];

/** The wordmark is laid in courses, so it rises one row of bricks at a time. */
const COURSE = 0.1257; // em, matches the brick tile in globals.css
const HEIGHT = 16; // metres, the height of the building in the opening film

const icon = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" className="mt-[0.2em] h-[1.05em] w-[1.05em] shrink-0 text-white/70" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);
const icons = {
  phone: icon(<path d="M5 4h3.5l1.7 4.3-2.2 1.4a11 11 0 0 0 6.3 6.3l1.4-2.2L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5A16 16 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4Z" />),
  chat: icon(<path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.9L4 20Z" />),
  mail: icon(<><rect x="3" y="5" width="18" height="14" rx="1.5" /><path d="m3.5 6 8.5 7 8.5-7" /></>),
  pin: icon(<><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></>),
};

const Arrow = ({ up }: { up?: boolean }) => (
  <svg viewBox="0 0 16 16" className={`h-3.5 w-3.5 ${up ? "" : "transition-transform duration-500 group-hover:rotate-45"}`} fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
    {up ? <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" /> : <path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" />}
  </svg>
);

export function Footer() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current!;
    const mark = el.querySelector<HTMLElement>(".mark")!;
    const level = el.querySelector<HTMLElement>(".level-v")!;
    let k = 0;
    const set = (v: number) => {
      k = v;
      // Whole courses only: the wall goes up a row at a time
      const px = parseFloat(getComputedStyle(mark).fontSize) * COURSE;
      const courses = Math.max(1, Math.ceil(mark.offsetHeight / px));
      const n = Math.round(k * courses);
      mark.style.setProperty("--fill", n === courses ? "100%" : `${n * px}px`);
      level.textContent = `+${((n / courses) * HEIGHT).toFixed(2)} m`;
      mark.dataset.done = String(n === courses);
    };
    const again = () => set(k);
    window.addEventListener("resize", again);
    if (reduced()) {
      set(1);
      return () => window.removeEventListener("resize", again);
    }
    set(0);
    const st = ScrollTrigger.create({
      // From the moment the outline shows until the page can scroll no further
      trigger: mark,
      start: "top bottom",
      endTrigger: el,
      end: "bottom bottom",
      onUpdate: (s) => set(s.progress),
    });
    // The rest of the footer settles in once, as the wall starts
    const ctx = gsap.context(() => {
      gsap.from(".settle", { y: 28, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.06, scrollTrigger: { trigger: el, start: "top 80%", once: true } });
    }, el);
    return () => {
      window.removeEventListener("resize", again);
      st.kill();
      ctx.revert();
    };
  }, []);

  const { phone, whatsapp, email, address } = site.contact;
  const reach: [keyof typeof icons, string, string | undefined, string][] = [
    ["phone", "Phone", phone ? `tel:${phone.replace(/\s/g, "")}` : undefined, phone],
    ["chat", "WhatsApp", whatsapp ? `https://wa.me/${whatsapp}` : undefined, whatsapp ? "Message us on WhatsApp" : ""],
    ["mail", "Email", email ? `mailto:${email}` : undefined, email],
    ["pin", "Office", undefined, address],
  ];

  return (
    <footer ref={root} className="relative z-10 overflow-hidden border-t border-white/15 bg-navy text-white">
      <div className="blueprint pointer-events-none absolute inset-0 opacity-70 [mask-image:linear-gradient(to_bottom,#000,transparent_75%)]" />

      <div className="gutter relative grid gap-12 pb-10 pt-16 md:grid-cols-12 md:gap-8 md:pt-24">
        <div className="settle md:col-span-5">
          <a href="#top" className="inline-block font-display text-[1.55rem] font-extrabold uppercase leading-[0.92] tracking-[-0.02em]">
            Bihar
            <br />
            Builders
          </a>
          <p className="mt-6 max-w-[40ch] text-[1.02rem] leading-relaxed text-white/80">
            Architecture, construction and interior design, planned, built and finished by one team.
          </p>
          <a href="#contact" className="group mt-9 inline-flex items-center gap-4 font-display text-[1.3rem] font-bold tracking-[-0.02em]">
            Start a project
            <span className="grid h-11 w-11 place-items-center rounded-full bg-white text-navy transition-colors duration-300 group-hover:bg-mist">
              <Arrow />
            </span>
          </a>
        </div>

        <nav aria-label="Footer" className="settle grid grid-cols-2 gap-8 md:col-span-4 md:gap-6">
          {[
            ["Explore", explore],
            ["What we do", work],
          ].map(([title, links]) => (
            <div key={title as string}>
              <h2 className="text-[0.85rem] text-white/55">{title as string}</h2>
              <ul className="mt-4 space-y-2.5">
                {(links as string[][]).map(([l, h]) => (
                  <li key={l}>
                    <a href={h} className="foot-link text-[1.02rem]">
                      {l}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="settle md:col-span-3">
          <h2 className="text-[0.85rem] text-white/55">Reach us</h2>
          <ul className="mt-4 space-y-3.5">
            {reach.map(([k, label, href, value]) => (
              <li key={k} className="flex gap-3 text-[1.02rem] leading-snug">
                {icons[k]}
                {value && href ? (
                  <a href={href} className="foot-link" {...(k === "chat" ? { target: "_blank", rel: "noreferrer" } : {})}>
                    {value}
                  </a>
                ) : value ? (
                  <span className="whitespace-pre-line">{value}</span>
                ) : (
                  <span className="text-white/55">
                    {label}: to be added
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* The name, laid in brick courses as the page reaches the ground */}
      <div className="gutter relative">
        <div className="mark relative text-[18.5vw] md:text-[11.5vw]" data-done="false">
          <p className="display whitespace-nowrap !leading-[0.82] !tracking-[-0.04em]" aria-label="Bihar Builders" role="text">
            {["outline block w-max pr-[0.06em]", "pour absolute inset-y-0 left-0 block w-max pr-[0.06em]"].map((c) => (
              <span key={c} aria-hidden="true" className={`${c} pt-[0.06em]`}>
                Bihar
                <br className="md:hidden" /> Builders
              </span>
            ))}
          </p>
          <div className="level pointer-events-none absolute inset-x-0" aria-hidden="true">
            <span className="level-v absolute right-0 -translate-y-full pb-1.5 text-[0.8rem] font-semibold tabular-nums text-white/80">+0.00 m</span>
          </div>
        </div>
      </div>

      <div className="gutter relative mt-10 flex flex-col gap-6 border-t border-white/15 py-7 text-[0.88rem] text-white/65 md:mt-14 md:flex-row md:items-center md:justify-between">
        <p className="shrink-0">© {new Date().getFullYear()} Bihar Builders</p>
        <p className="max-w-[64ch] leading-relaxed md:text-center">
          The building in the opening film is a digital model made for this site. Photographs and renders are illustrative and do not show completed Bihar Builders projects.
        </p>
        <a href="#top" className="group inline-flex shrink-0 items-center gap-3 self-start rounded-full border border-white/25 py-1.5 pl-4 pr-1.5 text-white transition-colors hover:border-white/60 md:self-auto">
          Back to top
          <span className="grid h-8 w-8 place-items-center rounded-full bg-white/10 transition-transform duration-500 group-hover:-translate-y-0.5">
            <Arrow up />
          </span>
        </a>
      </div>

      <p className="relative border-t border-white/10 py-5 text-center text-[0.86rem] text-white/55">
        Made with
        <svg viewBox="0 0 16 20" className="ember mx-1.5 inline-block h-[1.05em] w-[0.85em] -translate-y-px align-middle" aria-label="fire" role="img">
          <path d="M8 1c.6 3.2 5.5 5.3 5.5 10.6A5.5 5.5 0 0 1 8 19a5.5 5.5 0 0 1-5.5-7.4C3.3 9.3 5 8.7 5.4 6c1.6 1.4 1.8 3 1.6 4.4C8.8 8.7 9.2 4.8 8 1Z" fill="#ff7a2f" />
          <path d="M8 10.5c.3 1.7 2.6 2.6 2.6 4.9A2.6 2.6 0 0 1 8 18a2.6 2.6 0 0 1-2.6-2.6c0-1.5 1.3-2.3 1.7-3.6.5.6.7 1.2.6 1.8.9-.9 1-2 .3-3.1Z" fill="#ffd166" />
        </svg>
        by{" "}
        <a href="https://theangaarlabs.com/" target="_blank" rel="noopener" className="foot-link font-semibold text-white">
          The Angaar Labs
        </a>
      </p>
    </footer>
  );
}
