"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { gsap, reduced } from "@/lib/gsap";
import { sectors, services, site } from "@/lib/site";

export function Contact() {
  const root = useRef<HTMLElement>(null);
  const [note, setNote] = useState("");
  const { phone, whatsapp, email, address } = site.contact;

  useEffect(() => {
    if (reduced()) return;
    const ctx = gsap.context((self) => {
      const q = self.selector!;
      const st = { trigger: q(".big")[0], start: "top 95%", end: "top 22%", scrub: true };
      // Two halves of the sentence meet on the centre line
      gsap.fromTo(q(".l1"), { xPercent: -38 }, { xPercent: 0, ease: "power1.out", scrollTrigger: st });
      gsap.fromTo(q(".l2"), { xPercent: 38 }, { xPercent: 0, ease: "power1.out", scrollTrigger: { ...st } });
      gsap.fromTo(q(".sheet"), { y: 120 }, { y: 0, ease: "none", scrollTrigger: { trigger: q(".sheet")[0], start: "top bottom", end: "top 60%", scrub: true } });
    }, root);
    return () => ctx.revert();
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) || "").trim();
    const brief = [
      `Project enquiry for ${site.name}`,
      `Name: ${v("name")}`,
      `Phone: ${v("phone")}`,
      `Service: ${v("service")}`,
      `Building type: ${v("type")}`,
      v("message") && `Details: ${v("message")}`,
    ]
      .filter(Boolean)
      .join("\n");
    if (whatsapp) {
      window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(brief)}`, "_blank", "noopener");
      setNote("WhatsApp is open with your brief. Press send there to reach us.");
    } else if (email) {
      window.location.href = `mailto:${email}?subject=${encodeURIComponent("Project enquiry")}&body=${encodeURIComponent(brief)}`;
      setNote("Your email app is open with the brief. Press send there to reach us.");
    } else {
      try {
        await navigator.clipboard.writeText(brief);
        setNote("Nothing has been sent yet: our contact line is not connected on this site. Your brief is copied, ready to paste.");
      } catch {
        setNote("Nothing has been sent yet: our contact line is not connected on this site.");
      }
    }
  }

  const rows: [string, string, string?][] = [
    ["Phone", phone, phone && `tel:${phone.replace(/\s/g, "")}`],
    ["WhatsApp", whatsapp && `+${whatsapp}`, whatsapp && `https://wa.me/${whatsapp}`],
    ["Email", email, email && `mailto:${email}`],
    ["Office", address],
  ];

  return (
    <section ref={root} id="contact" data-nav="light" className="relative z-10 overflow-x-clip bg-royal text-white">
      <div className="gutter pb-24 pt-32 md:pb-36 md:pt-52">
        <h2 className="big display text-[12.6vw] !leading-[0.94] md:text-[9.4vw]">
          <span className="l1 block">Have a vision?</span>
          <span className="l2 block md:text-right">Let&rsquo;s make it real.</span>
        </h2>
        <div className="sheet mt-20 grid gap-16 md:mt-32 md:grid-cols-[1fr_1.25fr] md:gap-[8vw]">
          <div>
            <p className="max-w-[36ch] text-[1.2rem] leading-relaxed">
              Tell us what you want to build and where it stands today: an idea, an empty plot, or a shell waiting for its interior.
            </p>
            <dl className="mt-10">
              {rows.map(([k, val, href]) => (
                <div key={k} className="flex gap-6 border-t border-white/30 py-3.5 last:border-b">
                  <dt className="w-24 shrink-0">{k}</dt>
                  <dd className="font-medium">
                    {val ? href ? <a href={href} className="underline-offset-4 hover:underline">{val}</a> : val : <span className="font-normal text-white/80">To be added</span>}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <form onSubmit={submit} className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
            <label>
              Name
              <input name="name" required autoComplete="name" className="field" />
            </label>
            <label>
              Phone
              <input name="phone" type="tel" required autoComplete="tel" inputMode="tel" className="field" />
            </label>
            <label>
              Service
              <select name="service" className="field -ml-1">
                {services.map((s) => <option key={s.name}>{s.name}</option>)}
                <option>All three</option>
              </select>
            </label>
            <label>
              Building type
              <select name="type" className="field -ml-1">
                {sectors.map((s) => <option key={s.name}>{s.name}</option>)}
              </select>
            </label>
            <label className="sm:col-span-2">
              About the project (optional)
              <textarea name="message" rows={3} className="field resize-y" />
            </label>
            <div className="sm:col-span-2">
              <button type="submit" className="pill h-14 w-full bg-white px-8 text-[1.05rem] text-navy hover:bg-navy hover:text-white">
                Start a project
              </button>
              <p role="status" className="mt-4 min-h-6 max-w-[60ch]">{note}</p>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
