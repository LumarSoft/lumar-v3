/*
 * One gesture, one scene. The wheel, a swipe or the keyboard only say "next"
 * or "back": the page jumps there at once and the scene plays on its own.
 */

type Deck = {
  /** Moves this many scenes. False when there is nowhere to go. */
  step: (by: number) => boolean;
  /** The part of the current scene that scrolls by itself, if it has one. */
  inner: () => HTMLElement | null;
};

const LOCK = 600;
const HELD = 1100;
const SWIPE = 26;

/** The menu or a case is open on top of the page. */
const covered = () => document.documentElement.style.overflow === "hidden";

export function createDeck({ step, inner }: Deck) {
  const has = (el: HTMLElement | null, by: number) =>
    !!el &&
    (by > 0
      ? el.scrollTop + el.clientHeight < el.scrollHeight - 2
      : el.scrollTop > 1);

  /* ── Wheel and trackpad ── */
  /*
   * A push on a trackpad keeps sending events for a second or two after the
   * fingers left. It counts as a new push only after a pause, or when it gains
   * strength again after losing it.
   */
  const push = {
    /** Nothing has come out of this push yet. */
    fresh: true,
    way: 0,
    sum: 0,
    recent: [] as number[],
    peak: 0,
    low: Infinity,
    last: { t: -1e4, size: 0 },
    stepped: -1e4,
  };
  const begin = (way: number) =>
    Object.assign(push, { fresh: true, way, sum: 0 });
  const spend = () =>
    Object.assign(push, { fresh: false, peak: 0, low: Infinity });

  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey || covered()) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const by = Math.sign(e.deltaY);
    const size = Math.abs(e.deltaY) * (e.deltaMode ? 33 : 1);
    const gap = e.timeStamp - push.last.t;
    const paused = gap > 400 || (gap > 160 && size >= push.last.size);
    push.last = { t: e.timeStamp, size };

    push.recent = [...(paused ? [] : push.recent.slice(-3)), size];
    const now = push.recent.reduce((x, y) => x + y, 0) / push.recent.length;
    if (paused || by !== push.way) begin(by);
    else if (now > push.low * 1.6 + 6) begin(by);
    push.peak = Math.max(push.peak, now);
    if (!push.fresh && now < push.peak * 0.7)
      push.low = Math.min(push.low, now);

    if (has(inner(), by)) {
      // Reaching the end of a long scene is not asking for the next one.
      spend();
      push.stepped = e.timeStamp;
      return;
    }
    e.preventDefault();
    if (!by) return;
    push.sum += size;
    const since = e.timeStamp - push.stepped;
    // Keeping it up, as with a wheel that never stops, goes on and on.
    const held = since > HELD && now > push.peak * 0.85 && now > 30;
    if (since < LOCK || !(held || (push.fresh && push.sum >= 4))) return;
    if (!step(by)) return;
    spend();
    push.stepped = e.timeStamp;
  };

  /* ── Fingers ── */
  const touch = { x: 0, y: 0, mode: "" as "" | "step" | "native", done: false };
  const onStart = (e: TouchEvent) => {
    const t = e.touches[0];
    Object.assign(touch, {
      x: t.clientX,
      y: t.clientY,
      mode: e.touches.length > 1 || covered() ? "native" : "",
      done: false,
    });
  };
  const onMove = (e: TouchEvent) => {
    if (e.touches.length > 1) touch.mode = "native";
    if (touch.mode === "native") return;
    const dx = e.touches[0].clientX - touch.x;
    const dy = touch.y - e.touches[0].clientY;
    if (!touch.mode) {
      if (!dx && !dy) return;
      const by = Math.sign(dy);
      const free = Math.abs(dx) > Math.abs(dy) || has(inner(), by);
      // Pulling down from the very top stays as the browser's refresh.
      touch.mode = free || (by < 0 && window.scrollY < 4) ? "native" : "step";
      if (touch.mode === "native") return;
    }
    if (e.cancelable) e.preventDefault();
    if (touch.done || Math.abs(dy) < SWIPE) return;
    touch.done = true;
    step(Math.sign(dy));
  };

  /* ── Keyboard ── */
  const onKey = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    const at = e.target as HTMLElement;
    if (covered() || at.closest("input, textarea, select")) return;
    if (e.key === " " && at.closest("a, button")) return;
    const by = {
      ArrowDown: 1,
      PageDown: 1,
      ArrowUp: -1,
      PageUp: -1,
      " ": e.shiftKey ? -1 : 1,
      Home: -99,
      End: 99,
    }[e.key];
    if (!by) return;
    e.preventDefault();
    const box = inner();
    if (Math.abs(by) === 1 && has(box, by))
      box!.scrollBy({ top: by * box!.clientHeight * 0.4, behavior: "smooth" });
    else if (!e.repeat) step(by);
  };

  window.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("touchstart", onStart, { passive: true });
  window.addEventListener("touchmove", onMove, { passive: false });
  window.addEventListener("keydown", onKey);
  return () => {
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("touchstart", onStart);
    window.removeEventListener("touchmove", onMove);
    window.removeEventListener("keydown", onKey);
  };
}
