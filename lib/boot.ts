/**
 * The hand-over between the preloader and the film.
 * boot    how much of the 3D scene is really loaded, 0 to 1
 * opened  the preloader starts to lift, so the film may begin
 * landed  the preloader's name has reached the hero, so the real one takes over
 */
let value = 0;
const subs = new Set<(v: number) => void>();

export const boot = {
  set(v: number) {
    value = Math.max(value, v);
    subs.forEach((f) => f(value));
  },
  on(f: (v: number) => void) {
    subs.add(f);
    f(value);
    return () => void subs.delete(f);
  },
};

function gate() {
  let open = () => {};
  const passed = new Promise<void>((r) => (open = r));
  return { open, passed };
}

export const opened = gate();
export const landed = gate();
