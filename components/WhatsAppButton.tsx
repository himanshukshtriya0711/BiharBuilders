"use client";

import { useEffect, useState } from "react";
import { landed } from "@/lib/boot";
import { site } from "@/lib/site";

const preview = process.env.NODE_ENV !== "production";

/**
 * A WhatsApp shortcut in the bottom right corner. It appears once the
 * preloader has handed over, and only when a WhatsApp number is set in
 * lib/site.ts; in development it shows a marked preview without one.
 */
export function WhatsAppButton() {
  const [on, setOn] = useState(false);
  const { whatsapp } = site.contact;

  useEffect(() => {
    let dead = false;
    landed.passed.then(() => !dead && setTimeout(() => !dead && setOn(true), 900));
    return () => {
      dead = true;
    };
  }, []);

  if (!whatsapp && !preview) return null;

  const text = `Hello ${site.name}, I would like to talk about a project.`;
  const href = whatsapp ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}` : undefined;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      aria-label="Chat with us on WhatsApp"
      title={whatsapp ? undefined : "Preview: add a WhatsApp number in lib/site.ts"}
      data-on={on}
      onClick={(e) => !whatsapp && e.preventDefault()}
      className={`wa group fixed bottom-5 right-5 z-[80] flex h-14 items-center rounded-full bg-[#1fa855] pl-4 pr-4 text-white shadow-[0_14px_34px_rgb(9_44_80/0.35)] md:bottom-7 md:right-7 ${whatsapp ? "" : "outline-2 outline-offset-4 outline-dashed outline-white/70"}`}
    >
      <span className="ring pointer-events-none absolute inset-0 rounded-full" aria-hidden="true" />
      <svg viewBox="0 0 32 32" className="relative h-6 w-6 shrink-0" aria-hidden="true">
        <path
          fill="currentColor"
          d="M16 3.2A12.7 12.7 0 0 0 5.1 22.5L3.3 28.8l6.5-1.7A12.7 12.7 0 1 0 16 3.2Zm0 23.1c-1.9 0-3.8-.5-5.4-1.5l-.4-.2-3.9 1 1-3.8-.2-.4a10.5 10.5 0 1 1 8.9 4.9Zm5.8-7.9c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6.3-.5v-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.4c.2.2 2.4 3.6 5.7 5 .8.4 1.4.6 1.9.7.8.3 1.5.2 2.1.1.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.7-.4Z"
        />
      </svg>
      <span className="label relative grid overflow-hidden whitespace-nowrap font-semibold">
        <span className="min-w-0">{whatsapp ? "Chat on WhatsApp" : "Add WhatsApp number"}</span>
      </span>
    </a>
  );
}
