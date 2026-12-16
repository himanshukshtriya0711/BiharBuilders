"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * True once a section is about two screens away. Images hidden behind a
 * clip-path never count as visible to native lazy loading until they open, so
 * the scroll scenes switch theirs to eager just before the visitor arrives.
 */
export function useNear(ref: RefObject<HTMLElement | null>) {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setNear(true), io.disconnect()), {
      rootMargin: "200% 0%",
    });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, [ref]);
  return near;
}
