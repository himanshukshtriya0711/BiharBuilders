"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, reduced } from "@/lib/gsap";
import { boot, landed, opened } from "@/lib/boot";
import { scroll } from "@/lib/scroll";

/** Height of the building in the film, so the count means something. */
const HEIGHT = 16;
const steps: [number, string][] = [
  [0, "Marking out the plot"],
  [0.2, "Laying the first course"],
  [0.45, "Raising the walls"],
  [0.75, "Topping out"],
  [0.97, "Plastering"],
];
const TINT = ["#ffffff", "#e8f3fc", "#d3e6f6", "#b4d3ec", "#8fbce0", "#e8f3fc"];

type Glyph = { c: string; x: number; y: number; w: number; base: number };
type Brick = { x: number; y: number; w: number; h: number; at: number };

/**
 * Builds the name brick by brick while the 3D scene loads, then lowers it onto
 * the hero. Every letter is measured from the hero's own wordmark, so the one
 * you watch being built is the one that stays.
 */
export function Loader() {
  const root = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (reduced()) {
      opened.open();
      landed.open();
      setGone(true);
      return;
    }
    // A reload opens on the film again, where the name is built, unless the
    // address names a section. Further down the page the film has already run
    // and its letters are not where the wall would be raised.
    if (!location.hash) {
      history.scrollRestoration = "manual";
      window.scrollTo(0, 0);
      scroll.lenis?.scrollTo(0, { immediate: true, force: true });
    }
    const el = root.current!;
    const $ = <T extends Element>(s: string) => el.querySelector(s) as T;
    const sheet = $<HTMLElement>(".sheet-nav");
    const back = $<HTMLCanvasElement>(".crane");
    const front = $<HTMLCanvasElement>(".name");
    const tape = $<HTMLElement>(".tape-out");
    const metres = $<HTMLElement>(".metres");
    const step = $<HTMLElement>(".step");
    let dead = false;
    let real = 0;
    let shown = 0;
    let plaster = 0;
    let lift = 0;
    let trolley = 0;
    let last = 0;
    let begun = 0;
    let leaving = false;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let drop = 0; // how far the name sits above its place in the hero
    let glyphs: Glyph[] = [];
    let bricks: Brick[] = [];
    let px = 100;
    let font = "";
    let box = { x: 0, y: 0, w: 0, h: 0 };
    const wall = document.createElement("canvas");
    const solid = document.createElement("canvas");
    let exit: gsap.core.Timeline | null = null;

    scroll.hold();
    const off = boot.on((v) => (real = v));
    const bail = setTimeout(() => (real = 1), 20000);
    let seen = false;
    try {
      seen = sessionStorage.getItem("built") === "1";
    } catch {}
    const least = seen ? 1.1 : 2.7;

    function measure() {
      const cells = Array.from(document.querySelectorAll<HTMLElement>("#top .wordmark .c > span"));
      W = document.documentElement.clientWidth;
      H = window.innerHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      for (const c of [back, front]) {
        c.width = W * dpr;
        c.height = H * dpr;
      }
      if (!cells.length) return;
      const st = getComputedStyle(cells[0]);
      px = parseFloat(st.fontSize);
      font = `${st.fontWeight} ${px}px ${st.fontFamily}`;
      const g = front.getContext("2d")!;
      g.font = font;
      const m = g.measureText("B");
      const line = parseFloat(st.lineHeight) || px * 0.9;
      const asc = m.fontBoundingBoxAscent;
      const desc = m.fontBoundingBoxDescent;
      // Where the letters stand when the page is at the top and the film has
      // not begun, wherever the page really is: the film's own transforms are
      // lifted for this one read (nothing paints in between), and positions are
      // taken against the sticky frame, which sits at the top of the screen then.
      const hero = document.getElementById("top");
      hero?.classList.add("measuring");
      let frame: HTMLElement | null = cells[0].parentElement;
      while (frame && frame !== hero && getComputedStyle(frame).position !== "sticky") frame = frame.parentElement;
      const sticky = frame && frame !== hero ? frame : null;
      const oy = sticky ? sticky.getBoundingClientRect().top - (parseFloat(getComputedStyle(sticky).top) || 0) : -window.scrollY;
      glyphs = cells.map((s) => {
        const r = s.getBoundingClientRect();
        const y = r.top - oy;
        return { c: s.textContent!.trim(), x: r.left, y, w: r.width, base: y + (line - asc - desc) / 2 + asc };
      });
      hero?.classList.remove("measuring");
      const cap = m.actualBoundingBoxAscent;
      const top = Math.min(...glyphs.map((s) => s.base)) - cap;
      const bottom = Math.max(...glyphs.map((s) => s.base));
      box = { x: Math.min(...glyphs.map((s) => s.x)), y: top, w: 0, h: bottom - top };
      box.w = Math.max(...glyphs.map((s) => s.x + s.w)) - box.x;
      drop = top + box.h / 2 - H * 0.5;

      // The finished wall, cut to the letters once and then revealed brick by brick
      const pad = 4;
      for (const c of [wall, solid]) {
        c.width = (box.w + pad * 2) * dpr;
        c.height = (box.h + pad * 2) * dpr;
      }
      const paint = (c: HTMLCanvasElement) => {
        const k = c.getContext("2d", { willReadFrequently: true })!;
        k.setTransform(dpr, 0, 0, dpr, (pad - box.x) * dpr, (pad - box.y) * dpr);
        return k;
      };
      const s = paint(solid);
      s.font = font;
      s.fillStyle = "#fff";
      glyphs.forEach((o) => s.fillText(o.c, o.x, o.base));
      const k = paint(wall);
      const lines = [...new Set(glyphs.map((o) => Math.round(o.base)))].sort((a, b) => b - a);
      const rows = 9;
      const bh = cap / rows;
      const bw = bh * 2.25;
      const mask = s.getImageData(0, 0, solid.width, solid.height).data;
      const inside = (x: number, y: number) => {
        const ix = Math.round((x - box.x + pad) * dpr);
        const iy = Math.round((y - box.y + pad) * dpr);
        return ix >= 0 && iy >= 0 && ix < solid.width && iy < solid.height && mask[(iy * solid.width + ix) * 4 + 3] > 40;
      };
      bricks = [];
      lines.forEach((base, li) => {
        for (let r = 0; r < rows; r++) {
          const y = base - (r + 1) * bh;
          for (let i = -1; i * bw < box.w + bw; i++) {
            const x = box.x + i * bw + (r % 2 ? bw / 2 : 0);
            let hit = false;
            for (let a = 0.1; a < 1 && !hit; a += 0.2) hit = inside(x + a * bw, y + bh * 0.3) || inside(x + a * bw, y + bh * 0.75);
            if (!hit) continue;
            const n = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
            k.fillStyle = TINT[Math.floor(n * TINT.length)];
            const gap = Math.max(0.8, bh * 0.09);
            k.fillRect(x + gap / 2, y + gap / 2, bw - gap, bh - gap);
            // Courses climb from the ground while the front moves along the jib
            const along = (x - box.x) / box.w;
            const up = (r + li * rows) / (rows * lines.length);
            bricks.push({ x, y, w: bw, h: bh, at: up * 0.58 + along * 0.36 + n * 0.06 });
          }
        }
      });
      const most = Math.max(...bricks.map((b) => b.at));
      bricks.forEach((b) => (b.at = (b.at / most) * 0.9));
      k.globalCompositeOperation = "destination-in";
      k.setTransform(1, 0, 0, 1, 0, 0);
      k.drawImage(solid, 0, 0);
    }

    function drawCrane(time: number) {
      const g = back.getContext("2d")!;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      if (!glyphs.length) return;
      const up = gsap.parseEase("power3.out")(Math.min(1, time / 0.9));
      const top = box.y - drop;
      const bottom = top + box.h;
      const oneLine = Math.abs(glyphs[4].base - glyphs[5].base) < 2;
      const mx = oneLine ? (glyphs[4].x + glyphs[4].w + glyphs[5].x) / 2 : W * 0.76;
      const jib = Math.max(H * 0.16, top - Math.max(110, H * 0.24));
      const m = Math.max(5, Math.min(9, W * 0.007));
      g.lineWidth = 1;

      // Setting-out lines the name stands on
      g.strokeStyle = "rgba(232,243,252,.26)";
      g.beginPath();
      for (const y of [top, bottom]) {
        g.moveTo(W / 2 - (W / 2) * up, Math.round(y) + 0.5);
        g.lineTo(W / 2 + (W / 2) * up, Math.round(y) + 0.5);
      }
      g.stroke();

      // Mast
      g.strokeStyle = "rgba(232,243,252,.62)";
      const reach = H - (H - jib) * up;
      g.beginPath();
      g.moveTo(mx - m, H);
      g.lineTo(mx - m, reach);
      g.moveTo(mx + m, H);
      g.lineTo(mx + m, reach);
      let side = 1;
      for (let y = H; y > reach + m * 2; y -= m * 2.4) {
        g.moveTo(mx - m * side, y);
        g.lineTo(mx + m * side, y - m * 2.4);
        side *= -1;
      }
      g.stroke();

      // Jib, tie rods and cab
      const out = gsap.parseEase("power3.out")(Math.max(0, Math.min(1, (time - 0.35) / 0.9)));
      const l = mx - (mx - W * 0.03) * out;
      const r = mx + (W * 0.97 - mx) * out;
      const apex = jib - Math.max(34, H * 0.065) * out;
      const deep = m * 1.3;
      g.beginPath();
      g.moveTo(l, jib);
      g.lineTo(r, jib);
      g.moveTo(l, jib - deep);
      g.lineTo(r, jib - deep);
      side = 0;
      for (let x = l; x < r - deep; x += deep * 1.5) {
        g.moveTo(x, side ? jib - deep : jib);
        g.lineTo(x + deep * 1.5, side ? jib : jib - deep);
        side ^= 1;
      }
      g.moveTo(mx - m, jib - deep);
      g.lineTo(mx, apex);
      g.lineTo(mx + m, jib - deep);
      g.moveTo(mx, apex);
      g.lineTo(l + (mx - l) * 0.18, jib - deep);
      g.moveTo(mx, apex);
      g.lineTo(r - (r - mx) * 0.18, jib - deep);
      g.stroke();

      // Trolley, rope and the next pallet of bricks
      if (out > 0.5) {
        const tx = l + (r - l) * (0.04 + trolley * 0.9);
        const sway = Math.sin(time * 2.6) * 5 * (1 - plaster);
        const rope = jib + (top - jib - 46) * Math.min(1, (out - 0.5) * 2) * (1 - plaster * 0.75);
        g.fillStyle = "#e8f3fc";
        g.fillRect(tx - 9, jib + 1, 18, 4);
        g.beginPath();
        g.moveTo(tx - 4, jib + 5);
        g.lineTo(tx + sway, rope);
        g.moveTo(tx + 4, jib + 5);
        g.lineTo(tx + sway, rope);
        g.lineTo(tx + sway - 15, rope + 14);
        g.moveTo(tx + sway, rope);
        g.lineTo(tx + sway + 15, rope + 14);
        g.stroke();
        for (let row = 0; row < 3; row++)
          for (let i = 0; i < 3 - (row % 2); i++) {
            g.fillStyle = TINT[(row * 2 + i) % TINT.length];
            g.fillRect(tx + sway - 16 + (row % 2 ? 5.5 : 0) + i * 11, rope + 15 + row * 6, 10, 5);
          }
      }
    }

    function drawName(time: number) {
      const g = front.getContext("2d")!;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      if (!glyphs.length) return;
      const pad = 4;
      // The drawing comes first
      const line = Math.min(1, time / 1.1);
      if (plaster < 1) {
        g.font = font;
        g.lineWidth = 1;
        g.strokeStyle = `rgba(232,243,252,${0.6 * (1 - plaster)})`;
        g.setLineDash([px * 3.4 * line, px * 4]);
        glyphs.forEach((o) => g.strokeText(o.c, o.x, o.base));
        g.setLineDash([]);
        const fall = 0.1;
        for (const b of bricks) {
          const k = (shown - b.at) / fall;
          if (k <= 0) continue;
          const e = k >= 1 ? 1 : 1 - (1 - k) ** 3;
          g.globalAlpha = Math.min(1, k * 3);
          g.drawImage(
            wall,
            (b.x - box.x + pad) * dpr, (b.y - box.y + pad) * dpr, b.w * dpr, b.h * dpr,
            b.x, b.y - (1 - e) * px * 0.62, b.w, b.h,
          );
        }
        g.globalAlpha = 1;
      }
      // Plaster goes on with one long pass of the trowel
      if (plaster > 0) {
        const lean = box.h * 0.5;
        const x = box.x - pad + (box.w + lean + pad * 2) * plaster;
        g.save();
        g.beginPath();
        g.moveTo(box.x - pad * 2, box.y - pad);
        g.lineTo(x, box.y - pad);
        g.lineTo(x - lean, box.y + box.h + pad * 2);
        g.lineTo(box.x - pad * 2, box.y + box.h + pad * 2);
        g.clip();
        g.drawImage(solid, box.x - pad, box.y - pad, box.w + pad * 2, box.h + pad * 2);
        g.restore();
      }
      front.style.transform = `translate3d(0,${-drop * (1 - lift)}px,0)`;
    }

    function leave() {
      leaving = true;
      try {
        sessionStorage.setItem("built", "1");
      } catch {}
      const inPlace = glyphs.length > 0 && window.scrollY < 4;
      const k = { plaster: 0, lift: 0 };
      exit = gsap.timeline({
        onComplete: () => {
          landed.open();
          scroll.release();
          // One painted frame with both names in place, then this one goes
          requestAnimationFrame(() => requestAnimationFrame(() => setGone(true)));
        },
      });
      exit
        .to(k, { plaster: 1, duration: 0.8, ease: "power2.inOut", onUpdate: () => void (plaster = k.plaster) }, 0)
        .to(tape, { xPercent: -104, x: 0, duration: 0.42, ease: "power4.in" }, 0.45)
        .to([step], { opacity: 0, duration: 0.25 }, 0.45)
        .call(() => opened.open(), undefined, 0.95)
        .to(sheet, { clipPath: "inset(0% 0% 100% 0%)", duration: 1.15, ease: "expo.inOut" }, 0.8);
      // Lands on the hero only when the hero is on screen; otherwise it fades where it stands
      if (inPlace) exit.to(k, { lift: 1, duration: 1.15, ease: "expo.inOut", onUpdate: () => void (lift = k.lift) }, 0.8);
      else exit.to(front, { opacity: 0, duration: 0.5 }, 0.8);
    }

    function tick(now: number) {
      if (dead) return;
      raf = requestAnimationFrame(tick);
      if (!begun) begun = now;
      const time = (now - begun) / 1000;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!leaving) {
        // Never ahead of the real download, never faster than it can be read
        const goal = Math.min(real, Math.max(0, time - 0.35) / least);
        shown = Math.min(1, shown + Math.max(0, goal - shown) * Math.min(1, dt * 9) + (goal > shown ? dt * 0.04 : 0));
        const room = W - Math.min(W * 0.42, 150);
        tape.style.transform = `translate3d(${-(1 - shown) * room}px,0,0)`;
        metres.textContent = (shown * HEIGHT).toFixed(1);
        const s = steps.filter(([p]) => shown >= p).pop()![1];
        if (step.textContent !== s) step.textContent = s;
        el.setAttribute("aria-valuenow", String(Math.round(shown * 100)));
        if (shown > 0.995 && real >= 1) {
          shown = 1;
          metres.textContent = HEIGHT.toFixed(1);
          gsap.set(tape, { x: 0 });
          leave();
        }
      }
      trolley += (Math.min(1, shown * 1.04) - trolley) * Math.min(1, dt * 5);
      drawCrane(time);
      drawName(time);
    }
    let raf = 0;
    const resize = () => measure();
    document.fonts.load('800 40px ' + getComputedStyle(document.documentElement).getPropertyValue("--font-sora"), "BIHARUDES").catch(() => {}).then(() => {
      if (dead) return;
      measure();
      window.addEventListener("resize", resize);
      el.dataset.on = "true";
      raf = requestAnimationFrame(tick);
    });

    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      clearTimeout(bail);
      window.removeEventListener("resize", resize);
      off();
      exit?.kill();
      scroll.release();
    };
  }, []);

  if (gone) return null;
  return (
    <div
      ref={root}
      id="loader"
      role="progressbar"
      aria-label="Loading Bihar Builders"
      aria-valuemin={0}
      aria-valuemax={100}
      className="group fixed inset-0 z-[100] overflow-hidden text-white motion-reduce:hidden"
    >
      <div className="sheet-nav blueprint absolute inset-0 bg-navy" style={{ clipPath: "inset(0% 0% 0% 0%)" }}>
        <canvas className="crane absolute inset-0 h-full w-full" aria-hidden="true" />
        <div className="absolute inset-x-0 bottom-0" aria-hidden="true">
          <p className="step gutter pb-4 text-[1.02rem] font-medium opacity-0 transition-opacity duration-500 group-data-[on=true]:opacity-100 md:text-[1.12rem]">
            Marking out the plot
          </p>
          <div className="h-[4.5rem] overflow-hidden md:h-20">
            <div className="tape-out tape flex h-full w-full items-center justify-end bg-white text-navy opacity-0 group-data-[on=true]:opacity-100" style={{ transform: "translateX(-100%)" }}>
              <p className="font-display text-[1.9rem] font-extrabold tabular-nums tracking-[-0.04em] md:text-[2.3rem]">
                <span className="metres">0.0</span>
                <span className="ml-1 text-[0.55em] tracking-normal">m</span>
              </p>
              <span className="ml-4 h-full w-2 bg-royal" />
            </div>
          </div>
        </div>
      </div>
      <canvas className="name absolute inset-0 h-full w-full" aria-hidden="true" />
    </div>
  );
}
