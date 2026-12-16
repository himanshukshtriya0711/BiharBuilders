"use client";

import { useEffect, useRef } from "react";
import { gsap, reduced } from "@/lib/gsap";

export function Footer() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (reduced()) return;
    const ctx = gsap.context((self) => {
      // Last frame mirrors the first: the pulled-apart name closes up again
      const c = self.selector!(".c");
      const mid = (c.length - 1) / 2;
      gsap.fromTo(
        c,
        { x: (i: number) => (i - mid) * window.innerWidth * 0.03, yPercent: (i: number) => (i % 2 ? -22 : 28), opacity: 0.1 },
        { x: 0, yPercent: 0, opacity: 1, ease: "none", scrollTrigger: { trigger: root.current, start: "top 92%", end: "bottom bottom", scrub: true } },
      );
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <footer ref={root} data-nav="light" className="relative z-10 overflow-hidden bg-navy text-white">
      <div className="gutter pb-6 pt-16 md:pt-24">
        <div className="flex flex-col gap-8 md:flex-row md:justify-between">
          <p className="max-w-[62ch] text-[0.95rem] leading-relaxed text-white/80">
            The building in the opening film is a digital model made for this site. Photographs and renders are illustrative and do not show completed Bihar Builders projects.
          </p>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-7 gap-y-2 font-medium">
            {[["Architecture", "#architecture"], ["Interiors", "#interiors"], ["Sectors", "#sectors"], ["Contact", "#contact"], ["Back to top", "#top"]].map(([l, h]) => (
              <a key={h} href={h} className="underline-offset-4 hover:underline">{l}</a>
            ))}
          </nav>
        </div>
        <p className="display mt-16 flex flex-wrap justify-between text-[19vw] !leading-[0.95] !tracking-[-0.045em] md:mt-28 md:flex-nowrap md:text-[11.2vw]" aria-label="Bihar Builders" role="text">
          {["BIHAR", "BUILDERS"].map((w) => (
            <span key={w} aria-hidden="true" className="whitespace-nowrap">
              {[...w].map((c, i) => <span key={i} className="c">{c}</span>)}
            </span>
          ))}
        </p>
        <p className="mt-5 text-[0.9rem] text-white/75">© {new Date().getFullYear()} Bihar Builders</p>
      </div>
    </footer>
  );
}
