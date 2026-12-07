// Keeps the two candidates' scrolling together while the lock is on: each kind of scroller (the drawing, the values)
// is registered per side, and scrolling one moves its twin to the same offset. The choice is remembered.
import { useCallback, useRef, useState } from "react";
import type { Side } from "../candidates/ui.ts";

export type ScrollKind = "drawing" | "values";
type Scroller = Window | HTMLElement;

const KEY = "design-review.lockScroll";
// A scroller the lock just moved fires its own scroll event; it is not passed back, or a twin that cannot scroll as
// far (its content is shorter) would pull the one being scrolled back to where it stopped.
const ECHO_MS = 120;

const positionOf = (s: Scroller): [number, number] => ("document" in s ? [s.scrollX, s.scrollY] : [s.scrollLeft, s.scrollTop]);
const twinOf = (side: Side): Side => (side === "a" ? "b" : "a");

export type ScrollLock = { isLocked: boolean; setLocked: (on: boolean) => void; register: (kind: ScrollKind, side: Side, scroller: Scroller | null) => void };

export function useScrollLock(): ScrollLock {
  // The screen renders in the browser only (client:only), so the remembered choice can be read as it starts.
  const [isLocked, setIsLocked] = useState(() => localStorage.getItem(KEY) !== "off");
  const locked = useRef(isLocked);
  const scrollers = useRef(new Map<string, Scroller>());
  const listeners = useRef(new Map<string, () => void>());
  const movedAt = useRef(new WeakMap<Scroller, number>());

  const setLocked = useCallback((on: boolean) => {
    locked.current = on;
    setIsLocked(on);
    localStorage.setItem(KEY, on ? "on" : "off");
  }, []);

  const follow = useCallback((kind: ScrollKind, side: Side) => {
    if (!locked.current) return;
    const from = scrollers.current.get(`${kind}:${side}`);
    const twin = scrollers.current.get(`${kind}:${twinOf(side)}`);
    if (!from || !twin || performance.now() - (movedAt.current.get(from) ?? -Infinity) < ECHO_MS) return;
    const [left, top] = positionOf(from);
    const [x, y] = positionOf(twin);
    if (x === left && y === top) return;
    movedAt.current.set(twin, performance.now());
    twin.scrollTo(left, top);
  }, []);

  /** Registers a scroller, replacing the one before it (an iframe's window is a new one on every drawing). */
  const register = useCallback(
    (kind: ScrollKind, side: Side, scroller: Scroller | null) => {
      const key = `${kind}:${side}`;
      const before = scrollers.current.get(key);
      const listener = listeners.current.get(key);
      if (before && listener) before.removeEventListener("scroll", listener);
      if (!scroller) {
        scrollers.current.delete(key);
        return;
      }
      const next = () => follow(kind, side);
      scrollers.current.set(key, scroller);
      listeners.current.set(key, next);
      scroller.addEventListener("scroll", next, { passive: true });
    },
    [follow],
  );

  return { isLocked, setLocked, register };
}
