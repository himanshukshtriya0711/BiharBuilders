import type Lenis from "lenis";

/** The page's one Lenis instance, so the preloader and the menu can hold the scroll. */
export const scroll = {
  lenis: null as Lenis | null,
  held: 0,
  hold() {
    this.held++;
    this.lenis?.stop();
  },
  release() {
    this.held = Math.max(0, this.held - 1);
    if (!this.held) this.lenis?.start();
  },
};
