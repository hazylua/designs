import { useLayoutEffect, useRef } from "react";

/** A region that scrolls inside itself and holds a stream: it opens at its end, and when `size` grows it follows the
 *  end, unless the reader has scrolled up to read something earlier, which stays where it is. */
export function useStickToEnd<T extends HTMLElement>(size: number) {
  const ref = useRef<T>(null);
  const atEnd = useRef(true);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && size && atEnd.current) el.scrollTop = el.scrollHeight;
  }, [size]);
  const onScroll = () => {
    const el = ref.current;
    if (el) atEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
  };
  return { ref, onScroll };
}
