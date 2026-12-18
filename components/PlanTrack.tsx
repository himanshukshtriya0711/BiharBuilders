"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger, reduced } from "@/lib/gsap";
import { scroll } from "@/lib/scroll";
import { useNear } from "@/lib/useNear";
import { Letters } from "./Letters";

/**
 * Four sheets of one building, rendered from the same camera so they line up
 * pixel for pixel. Scrolling sweeps each sheet over the last; pointing at the
 * picture opens a soft lens onto the next one.
 */
const sheets = [
  { no: "A-01", name: "The drawing", src: "drawing", settles: "Heights, levels and frontage", line: "Heights, levels and the rhythm of the facade, set out to scale before anything else." },
  { no: "A-02", name: "The frame", src: "frame", settles: "Columns, slabs and the core", line: "Columns, slabs and the stair core worked out early, so the structure carries the plan." },
  { no: "A-03", name: "The model", src: "model", settles: "Mass, shade and proportion", line: "A plain white model shows mass, shade and proportion, with nothing to hide behind." },
  { no: "A-04", name: "The view", src: "view", settles: "Materials, planting and light", line: "Materials, planting and daylight, so you approve the building and not a description of it." },
];
const files = [...sheets.map((s) => s.src), "lit"];
const ahead = ["The frame", "The model", "The view", "After dark"];

const smooth = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

export function PlanTrack() {
  const root = useRef<HTMLElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const near = useNear(root);
  const [still, setStill] = useState(false);
  const [cur, setCur] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => setStill(reduced()), []);

  // Headline letters rise as the section arrives
  useEffect(() => {
    if (still) return;
    const ctx = gsap.context((self) => {
      gsap.fromTo(
        self.selector!(".head .c"),
        { yPercent: 115 },
        { yPercent: 0, ease: "power2.out", stagger: 0.03, scrollTrigger: { trigger: root.current, start: "top 75%", end: "top 15%", scrub: true } },
      );
    }, root);
    return () => ctx.revert();
  }, [still]);

  useEffect(() => {
    if (still || !near) return;
    const box = view.current!;
    const canvas = cv.current!;
    const ctx = canvas.getContext("2d")!;
    const sweep = box.querySelector<HTMLElement>(".sweep")!;
    const chip = box.querySelector<HTMLElement>(".chip")!;
    const tag = sweep.querySelector<HTMLElement>(".incoming")!;
    let dead = false;

    // The lens is painted into a half-size mask that fades like drying ink
    const mask = document.createElement("canvas");
    const mctx = mask.getContext("2d")!;
    const lens = document.createElement("canvas");
    const lctx = lens.getContext("2d")!;

    let W = 0;
    let H = 0;
    let dpr = 1;
    const size = () => {
      const r = box.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.6);
      W = Math.round(r.width * dpr);
      H = Math.round(r.height * dpr);
      canvas.width = lens.width = W;
      canvas.height = lens.height = H;
      mask.width = Math.ceil(W / 2);
      mask.height = Math.ceil(H / 2);
      dirty = true;
    };

    const pics: (ImageBitmap | null)[] = files.map(() => null);
    const big = Math.max(window.innerWidth, window.innerHeight) * Math.min(window.devicePixelRatio || 1, 1.6) > 1500;
    files.forEach((f, i) =>
      fetch(`/layers/${f}${big ? "" : "-sm"}.webp`)
        .then((r) => r.blob())
        .then((b) => createImageBitmap(b))
        .then((bm) => {
          if (dead) return bm.close();
          pics[i] = bm;
          dirty = true;
          if (pics.slice(0, 4).every(Boolean)) setReady(true);
        })
        .catch(() => {}),
    );

    // Object-fit: cover, centred on the building rather than on the frame
    const cover = (c: CanvasRenderingContext2D, img: ImageBitmap) => {
      const s = Math.max(W / img.width, H / img.height);
      const w = img.width * s;
      const h = img.height * s;
      const x = Math.min(0, Math.max(W - w, W / 2 - w * 0.56));
      c.drawImage(img, x, (H - h) * 0.5, w, h);
    };

    let p = 0;
    let dirty = true;
    let shown = 0;
    const ptr = { x: 0, y: 0, lx: 0, ly: 0, in: false, seen: 0 };
    let ink = 0; // seconds of ink left in the mask

    const st = ScrollTrigger.create({
      trigger: root.current,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        p = self.progress;
        dirty = true;
      },
    });
    p = st.progress;

    const stamp = (x: number, y: number, t: number) => {
      const R = Math.max(W, H) * 0.075;
      // A main blob with three satellites that wander, so the edge never reads as a circle
      const blobs: [number, number, number][] = [[0, 0, R]];
      for (let k = 0; k < 3; k++) {
        const a = t * (0.7 + k * 0.23) + k * 2.1;
        blobs.push([Math.cos(a) * R * 0.55, Math.sin(a * 1.3) * R * 0.5, R * (0.62 + 0.12 * Math.sin(t * 1.7 + k))]);
      }
      for (const [dx, dy, r] of blobs) {
        const cx = (x + dx) / 2;
        const cy = (y + dy) / 2;
        const g = mctx.createRadialGradient(cx, cy, 0, cx, cy, r / 2);
        g.addColorStop(0, "rgba(0,0,0,1)");
        g.addColorStop(0.55, "rgba(0,0,0,0.85)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        mctx.fillStyle = g;
        mctx.beginPath();
        mctx.arc(cx, cy, r / 2, 0, Math.PI * 2);
        mctx.fill();
      }
    };

    let last = performance.now();
    const frame = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!dirty && ink <= 0 && !ptr.in) return;
      dirty = false;

      // Three sweeps, each held still at both ends so every sheet can be read
      const u = Math.min(2.9999, p * 3);
      const i = Math.floor(u);
      const s = p >= 1 ? 1 : smooth(0.22, 0.86, u - i);
      const c = Math.min(3, s < 0.5 ? i : i + 1);
      if (c !== shown) {
        shown = c;
        setCur(c);
      }

      const base = pics[i];
      if (!base) return;
      ctx.globalCompositeOperation = "source-over";
      cover(ctx, base);
      const next = pics[i + 1];
      if (next && s > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, W * s, H);
        ctx.clip();
        cover(ctx, next);
        ctx.restore();
      }
      sweep.style.transform = `translateX(${(s * W) / dpr}px)`;
      if (next) tag.textContent = `${sheets[i + 1].no}  ${sheets[i + 1].name}`;
      sweep.style.opacity = s > 0.002 && s < 0.998 ? "1" : "0";

      // Lens
      if (ptr.in) {
        const steps = Math.max(1, Math.ceil(Math.hypot(ptr.x - ptr.lx, ptr.y - ptr.ly) / (W * 0.02)));
        for (let k = 1; k <= steps; k++) stamp(ptr.lx + ((ptr.x - ptr.lx) * k) / steps, ptr.ly + ((ptr.y - ptr.ly) * k) / steps, now / 1000);
        ptr.lx = ptr.x;
        ptr.ly = ptr.y;
        ink = 1.4;
      }
      if (ink > 0) {
        ink -= dt;
        mctx.globalCompositeOperation = "destination-out";
        mctx.fillStyle = `rgba(0,0,0,${ptr.in ? 0.16 : 0.1})`;
        mctx.fillRect(0, 0, mask.width, mask.height);
        mctx.globalCompositeOperation = "source-over";
        if (ink <= 0) mctx.clearRect(0, 0, mask.width, mask.height);
        const under = pics[c < 3 ? c + 1 : 4];
        if (under && ink > 0) {
          lctx.globalCompositeOperation = "source-over";
          lctx.clearRect(0, 0, W, H);
          cover(lctx, under);
          lctx.globalCompositeOperation = "destination-in";
          lctx.drawImage(mask, 0, 0, W, H);
          ctx.drawImage(lens, 0, 0);
        }
      }
    };

    const chipX = gsap.quickTo(chip, "x", { duration: 0.45, ease: "power3" });
    const chipY = gsap.quickTo(chip, "y", { duration: 0.45, ease: "power3" });
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = box.getBoundingClientRect();
      const x = (e.clientX - r.left) * dpr;
      const y = (e.clientY - r.top) * dpr;
      if (!ptr.in) {
        ptr.lx = x;
        ptr.ly = y;
        gsap.set(chip, { x: e.clientX - r.left, y: e.clientY - r.top });
      }
      ptr.x = x;
      ptr.y = y;
      ptr.in = true;
      chip.dataset.on = "true";
      chipX(e.clientX - r.left);
      chipY(e.clientY - r.top);
    };
    const leave = () => {
      ptr.in = false;
      chip.dataset.on = "false";
    };
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerleave", leave);

    size();
    const ro = new ResizeObserver(size);
    ro.observe(box);
    const run = ScrollTrigger.create({
      trigger: root.current,
      start: "top bottom",
      end: "bottom top",
      onToggle: (self) => (self.isActive ? gsap.ticker.add(frame) : gsap.ticker.remove(frame)),
    });
    if (run.isActive) gsap.ticker.add(frame);

    return () => {
      dead = true;
      gsap.ticker.remove(frame);
      st.kill();
      run.kill();
      ro.disconnect();
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerleave", leave);
      pics.forEach((b) => b?.close());
    };
  }, [still, near]);

  // A sheet tab scrolls to where that sheet sits still
  const open = (i: number) => {
    const el = root.current!;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const y = top + (i / 3) * (el.offsetHeight - window.innerHeight);
    if (scroll.lenis) scroll.lenis.scrollTo(y, { duration: 1.6 });
    else window.scrollTo({ top: y, behavior: still ? "auto" : "smooth" });
  };

  if (still)
    return (
      <section id="architecture" className="gutter bg-navy py-24 text-white">
        <Letters text="One building, drawn four ways" className="display max-w-[16ch] text-[11vw] md:text-[clamp(2.6rem,5.1vw,6rem)]" />
        <div className="mt-12 grid gap-10 md:grid-cols-2">
          {sheets.map((s) => (
            <figure key={s.no}>
              <div className="relative aspect-video overflow-hidden">
                <Image src={`/layers/${s.src}-sm.webp`} alt="" fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover" />
              </div>
              <figcaption className="mt-4">
                <h3 className="font-display text-2xl font-bold">{s.name}</h3>
                <p className="mt-1 max-w-[46ch] text-white/80">{s.line}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    );

  return (
    <section ref={root} id="architecture" className="relative h-[480svh] bg-navy text-white">
      <div className="sticky top-0 flex h-svh flex-col overflow-hidden md:block">
        <div className="head gutter order-1 pt-24 md:absolute md:left-0 md:top-0 md:z-10 md:pt-28">
          <Letters text="One building, drawn four ways" className="display max-w-[14ch] text-[8.4vw] leading-[0.95] md:text-[clamp(2.2rem,4.2vw,4.8rem)]" />
        </div>

        <div ref={view} className="sheet order-2 relative mt-5 min-h-[36svh] w-full flex-1 overflow-hidden md:absolute md:inset-0 md:mt-0 md:aspect-auto md:cursor-none">
          <Image
            src="/layers/drawing-sm.webp"
            alt=""
            fill
            sizes="100vw"
            priority={false}
            className={`object-cover object-[56%_50%] transition-opacity duration-700 ${ready ? "opacity-0" : "opacity-100"}`}
          />
          <canvas ref={cv} role="img" aria-label={`${sheets[cur].name} of a four-storey concept building`} className="absolute inset-0 h-full w-full" />
          <div className="scrim pointer-events-none absolute inset-0 hidden md:block" />

          <div className="sweep pointer-events-none absolute inset-y-0 left-0 w-0 opacity-0">
            <span className="rule" />
            <span className="incoming absolute left-3 top-[38%] whitespace-pre rounded-[3px] bg-white px-2.5 py-1 text-[0.8rem] font-semibold text-navy" />
          </div>

          <div className="chip pointer-events-none absolute left-0 top-0 hidden md:block" data-on="false">
            <span className="dot" />
            <span className="tag">{ahead[cur]}</span>
          </div>
        </div>

        <div className="names gutter order-3 mt-5 w-full md:absolute md:bottom-[clamp(2rem,6vh,4rem)] md:left-0 md:mt-0 md:w-[56%]">
          <div className="roll relative h-[1.05em] overflow-hidden font-display text-[11vw] font-extrabold uppercase leading-none tracking-[-0.03em] md:text-[clamp(3rem,6.2vw,7.4rem)]">
            {sheets.map((s, i) => (
              <span key={s.no} data-at={i === cur ? "on" : i < cur ? "past" : "next"} className="absolute inset-x-0 top-0 whitespace-nowrap">
                {s.name}
              </span>
            ))}
          </div>
          <div className="relative mt-2 min-h-[3.3em] max-w-[44ch] text-[0.98rem] leading-relaxed text-white/85 md:mt-5 md:text-[1.06rem]">
            {sheets.map((s, i) => (
              <p key={s.no} data-at={i === cur ? "on" : "off"} className="line absolute inset-x-0 top-0">
                {s.line}
              </p>
            ))}
          </div>
        </div>

        {/* Title block, as it sits in the corner of every drawing sheet */}
        <div className="block-title gutter order-4 mt-5 pb-5 md:absolute md:bottom-[clamp(2rem,6vh,4rem)] md:right-0 md:mt-0 md:w-[min(30rem,40vw)] md:pb-0">
          <div className="grid grid-cols-[1fr_auto] border border-white/30 bg-navy/80 text-[0.82rem] backdrop-blur-md">
            <div className="hidden border-b border-r border-white/30 px-3.5 py-2.5 md:block">
              <span className="block text-white/60">Project</span>
              Finned pavilion, concept study
            </div>
            <div className="hidden border-b border-white/30 px-3.5 py-2.5 md:block">
              <span className="block text-white/60">Sheet</span>
              <span className="font-display text-base font-bold">{sheets[cur].no}</span> of A-04
            </div>
            <div className="col-span-2 hidden border-b border-white/30 px-3.5 py-2.5 md:block">
              <span className="block text-white/60">This sheet settles</span>
              {sheets[cur].settles}
            </div>
            <div className="col-span-2 grid grid-cols-4" role="group" aria-label="Sheets">
              {sheets.map((s, i) => (
                <button
                  key={s.no}
                  type="button"
                  onClick={() => open(i)}
                  aria-current={i === cur ? "step" : undefined}
                  className="tab group border-r border-white/30 px-2 py-2.5 text-left last:border-r-0"
                >
                  <span className="block font-display text-[0.95rem] font-bold">{s.no}</span>
                  <span className="text-white/70 group-aria-[current=step]:text-navy">{s.name.replace("The ", "")}</span>
                </button>
              ))}
            </div>
          </div>
          <p className="hint mt-2.5 hidden text-[0.8rem] text-white/60 md:block">Move across the picture to look one sheet ahead.</p>
        </div>
      </div>
    </section>
  );
}
