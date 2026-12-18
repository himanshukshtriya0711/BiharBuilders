"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { gsap, reduced } from "@/lib/gsap";
import { landed } from "@/lib/boot";
import { scroll } from "@/lib/scroll";
import { site } from "@/lib/site";

const wants = ["Architecture", "Construction", "Interior design", "All three", "Not sure yet"];
const DELAY = 4500; // ms after the preloader hands over to the page
const SEEN = "quote-seen";

/**
 * A short enquiry card that opens once per visit, a few seconds after the
 * page has landed. It sends through whichever contact line is configured,
 * and says so plainly when none is.
 */
export function QuoteCard() {
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [want, setWant] = useState<string | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [bad, setBad] = useState(false);
  const back = useRef<HTMLElement | null>(null);
  const { whatsapp, email } = site.contact;

  // Open once, a few seconds after landing, unless the visitor is already busy
  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(SEEN) === "1";
    } catch {}
    if (seen) return;
    let timer = 0;
    let dead = false;
    const busy = () => {
      const main = document.querySelector("main");
      const contact = document.getElementById("contact")?.getBoundingClientRect();
      const typing = document.activeElement?.matches("input, textarea, select");
      return !!main?.inert || typing || (contact && contact.top < window.innerHeight && contact.bottom > 0);
    };
    const attempt = () => {
      if (dead) return;
      if (document.hidden || busy()) {
        timer = window.setTimeout(attempt, 3000);
        return;
      }
      try {
        sessionStorage.setItem(SEEN, "1");
      } catch {}
      setOpen(true);
    };
    landed.passed.then(() => (timer = window.setTimeout(attempt, DELAY)));
    return () => {
      dead = true;
      clearTimeout(timer);
    };
  }, []);

  // While open: the page behind is held, inert and out of the tab order
  useEffect(() => {
    if (!open) return;
    const el = root.current!;
    back.current = document.activeElement as HTMLElement | null;
    const others = Array.from(document.body.children).filter((c) => c !== el && !c.contains(el)) as HTMLElement[];
    const was = others.map((c) => c.inert);
    others.forEach((c) => (c.inert = true));
    scroll.hold();
    const native = !scroll.lenis;
    if (native) document.documentElement.style.overflow = "hidden";

    const card = el.querySelector<HTMLElement>(".card")!;
    if (!reduced()) {
      gsap.fromTo(el.querySelector(".veil"), { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "power2.out" });
      gsap.fromTo(card, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.75, ease: "expo.out" });
      gsap.fromTo(el.querySelector(".tick-run"), { scaleX: 0 }, { scaleX: 1, duration: 0.9, ease: "expo.out", delay: 0.15 });
      gsap.fromTo(el.querySelectorAll(".chip"), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: "power3.out", stagger: 0.04, delay: 0.25 });
    }
    el.querySelector<HTMLElement>("[data-first]")?.focus({ preventScroll: true });

    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close();
      if (e.key !== "Tab") return;
      const f = Array.from(card.querySelectorAll<HTMLElement>("button, input, a[href]")).filter((x) => !x.hasAttribute("disabled"));
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      others.forEach((c, i) => (c.inert = was[i]));
      scroll.release();
      if (native) document.documentElement.style.overflow = "";
      back.current?.focus?.({ preventScroll: true });
    };
    // close is stable for this purpose
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function close() {
    const el = root.current;
    if (!el || reduced()) return setOpen(false);
    gsap.to(el.querySelector(".card"), { y: 40, opacity: 0, duration: 0.35, ease: "power2.in" });
    gsap.to(el.querySelector(".veil"), { opacity: 0, duration: 0.4, onComplete: () => setOpen(false) });
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") || "").trim();
    const digits = String(f.get("phone") || "").replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setBad(true);
      e.currentTarget.querySelector<HTMLInputElement>("input[name=phone]")?.focus();
      return;
    }
    setBad(false);
    const brief = [`Quote request for ${site.name}`, name && `Name: ${name}`, `Phone: +91 ${digits}`, want && `Looking for: ${want}`].filter(Boolean).join("\n");
    if (whatsapp) {
      window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(brief)}`, "_blank", "noopener");
      setNote({ ok: true, text: "WhatsApp is open with your details. Press send there and we will call you back." });
    } else if (email) {
      window.location.href = `mailto:${email}?subject=${encodeURIComponent("Quote request")}&body=${encodeURIComponent(brief)}`;
      setNote({ ok: true, text: "Your email app is open with your details. Press send there and we will call you back." });
    } else {
      let copied = false;
      try {
        await navigator.clipboard.writeText(brief);
        copied = true;
      } catch {}
      setNote({
        ok: false,
        text: `Nothing has been sent yet: our contact line is not connected on this site.${copied ? " Your details are copied, ready to paste." : ""}`,
      });
    }
  }

  if (!open) return null;

  return (
    <div ref={root} className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-6">
      <div className="veil absolute inset-0 bg-navy/70 backdrop-blur-[3px]" onClick={close} aria-hidden="true" />

      <div
        className="card relative max-h-[92svh] outline-none w-full overflow-y-auto rounded-t-[14px] bg-mist text-navy shadow-[0_30px_80px_rgb(9_44_80/0.45)] sm:max-w-[34rem] sm:rounded-[14px]"
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        data-first=""
        aria-labelledby="quote-title"
        aria-describedby="quote-line"
      >
        {/* A measuring tape runs along the top edge */}
        <div className="relative h-4 overflow-hidden bg-navy" aria-hidden="true">
          <div className="tick-run absolute inset-0 origin-left bg-[repeating-linear-gradient(90deg,rgb(255_255_255/0.75)_0_1px,transparent_1px_10px)] [mask-image:linear-gradient(to_bottom,#000_45%,transparent_45%)]" />
          <div className="tick-run absolute inset-0 origin-left bg-[repeating-linear-gradient(90deg,#fff_0_1.5px,transparent_1.5px_50px)] [mask-image:linear-gradient(to_bottom,#000_75%,transparent_75%)]" />
        </div>

        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute right-4 top-8 grid h-11 w-11 place-items-center rounded-[8px] border border-navy/15 bg-white transition-colors hover:border-navy/40 sm:right-6"
        >
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="m3 3 10 10M13 3 3 13" />
          </svg>
        </button>

        <div className="px-6 pb-7 pt-8 sm:px-9 sm:pb-9">
          <p className="text-[0.88rem] font-semibold text-navy/60">Free consultation</p>
          <h2 id="quote-title" className="mt-2 max-w-[16ch] font-display text-[1.9rem] font-extrabold leading-[1.08] tracking-[-0.025em] sm:text-[2.3rem]">
            Get a quote in a minute
          </h2>
          <p id="quote-line" className="mt-3 max-w-[40ch] leading-relaxed text-graphite">
            No long forms. Leave your number and we will call you back about your project.
          </p>

          {note ? (
            <div role="status" className={`mt-8 rounded-[10px] border p-5 leading-relaxed ${note.ok ? "border-navy/15 bg-white" : "border-navy/20 bg-ice"}`}>
              {note.text}
              {!note.ok && (
                <a
                  href="#contact"
                  onClick={(e) => {
                    // The page scroll is held while the card is open, so move once it has let go
                    e.preventDefault();
                    close();
                    setTimeout(() => {
                      const t = document.getElementById("contact");
                      if (!t) return;
                      if (scroll.lenis) scroll.lenis.scrollTo(t, { duration: 1.6 });
                      else t.scrollIntoView();
                    }, 550);
                  }}
                  className="mt-4 block font-semibold underline underline-offset-4"
                >
                  See the full enquiry form
                </a>
              )}
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="mt-7">
              <fieldset>
                <legend className="text-[0.88rem] font-semibold text-navy/60">Looking for (optional)</legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {wants.map((w) => (
                    <button
                      key={w}
                      type="button"
                      aria-pressed={want === w}
                      onClick={() => setWant(want === w ? null : w)}
                      className="chip rounded-[8px] border border-navy/15 bg-white px-4 py-2.5 text-[0.97rem] font-semibold transition-colors hover:border-navy/45 aria-pressed:border-navy aria-pressed:bg-navy aria-pressed:text-white"
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </fieldset>

              <label className="mt-6 block">
                <span className="sr-only">Your name</span>
                <input
                  name="name"
                  autoComplete="name"
                  placeholder="Your name"
                  className="h-14 w-full rounded-[8px] border border-navy/15 bg-white px-4 text-[1.05rem] outline-none transition-colors placeholder:text-navy/40 focus:border-navy"
                />
              </label>

              <div className={`mt-3 flex h-14 overflow-hidden rounded-[8px] border bg-white transition-colors focus-within:border-navy ${bad ? "border-red-600" : "border-navy/15"}`}>
                <span className="grid place-items-center border-r border-navy/10 bg-ice px-4 text-[1rem] text-navy/70" aria-hidden="true">
                  +91
                </span>
                <label className="min-w-0 flex-1">
                  <span className="sr-only">Mobile number</span>
                  <input
                    name="phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    placeholder="Mobile number"
                    aria-invalid={bad}
                    aria-describedby="quote-hint"
                    className="h-full w-full bg-transparent px-4 text-[1.05rem] outline-none placeholder:text-navy/40"
                  />
                </label>
                <button type="submit" className="shrink-0 bg-navy px-4 font-semibold text-white transition-colors hover:bg-[#0d3a69] sm:px-6">
                  <span className="sm:hidden">Call me</span>
                  <span className="hidden sm:inline">Get a call back</span>
                </button>
              </div>
              <p id="quote-hint" className={`mt-2.5 text-[0.88rem] ${bad ? "text-red-700" : "text-graphite/80"}`}>
                {bad ? "Enter a 10 digit mobile number." : "We only use your number to call you about this project."}
              </p>

              {whatsapp && (
                <>
                  <div className="my-6 flex items-center gap-4 text-[0.85rem] text-navy/50" aria-hidden="true">
                    <span className="h-px flex-1 bg-navy/15" />
                    or chat now
                    <span className="h-px flex-1 bg-navy/15" />
                  </div>
                  <a
                    href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hello ${site.name}, I would like a quote${want ? ` for ${want.toLowerCase()}` : ""}.`)}`}
                    target="_blank"
                    rel="noopener"
                    className="flex h-14 items-center justify-center gap-3 rounded-[8px] bg-[#1f9d55] font-semibold text-white transition-colors hover:bg-[#188247]"
                  >
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                      <path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.9L4 20Z" />
                    </svg>
                    Ask on WhatsApp
                  </a>
                </>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
