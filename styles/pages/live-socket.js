// Live data over a WebSocket, framework-agnostic. No React, no DOM beyond the WebSocket constructor you pass in.
// Two bindings use it: `useLiveSocket` in scenarios/workbench.jsx (React) and the module script in html-first.html (plain DOM). Everything
// that decides what the screen shows (state, staleness, reconnect timing, a bad frame) lives here, so another framework only
// rewrites the binding.
//
// It holds no user-visible text and does no formatting. States are identifiers, not display text: "connecting" (first attempt),
// "live", "reconnecting" (after a loss); the binding shows their catalog message (`conn.<state>`). Times stay numbers (epoch ms)
// until the binding formats them with Intl in the document's locale and renders them as mono, left-to-right, isolated values.
// The socket is an enhancement: the page around it is complete without it.
// Staleness is derived from the time of the last frame, never guessed from the connection state alone.

/**
 * Opens `url` and keeps it open with exponential backoff (min..max ms). Calls:
 *   onState(state)           on every transition
 *   onFrame(data)            for each parsed JSON frame
 *   onError({ code, detail}) a frame that is not JSON ("bad-frame") or a socket error ("socket-error")
 * Returns { close(), state() }. `WebSocketImpl` defaults to the platform's WebSocket; pass another to test or demo.
 */
export function createLiveSocket({ url, WebSocketImpl = globalThis.WebSocket, onState, onFrame, onError, min = 500, max = 8000 }) {
  let ws = null;
  let timer = null;
  let attempt = 0;
  let closed = false;
  let state = "connecting";
  const set = (next) => {
    state = next;
    onState(next);
  };

  function open() {
    set(attempt === 0 ? "connecting" : "reconnecting");
    try {
      ws = new WebSocketImpl(url);
    } catch {
      // A URL the platform rejects: report it and retry like a lost connection, instead of throwing out of a timer.
      ws = null;
      onError({ code: "socket-error", detail: url });
      retry();
      return;
    }
    ws.onopen = () => {
      attempt = 0;
      set("live");
    };
    ws.onmessage = (event) => {
      let data;
      try {
        data = JSON.parse(event.data);
      } catch {
        onError({ code: "bad-frame", detail: String(event.data).slice(0, 80) });
        return;
      }
      // Outside the try: a bug in the binding's handler is not a bad frame.
      onFrame(data);
    };
    ws.onerror = () => onError({ code: "socket-error", detail: url });
    ws.onclose = () => {
      if (closed) return;
      retry();
    };
  }

  function retry() {
    attempt += 1;
    set("reconnecting");
    timer = setTimeout(open, Math.min(max, min * 2 ** (attempt - 1)));
  }

  open();
  return {
    state: () => state,
    close() {
      closed = true;
      clearTimeout(timer);
      ws?.close();
    },
  };
}

/** True when no frame arrived for `afterMs` (default 3000). Pass `now` to keep it pure and testable. */
export function isStale(lastFrameAt, now, afterMs = 3000) {
  return lastFrameAt === null || now - lastFrameAt > afterMs;
}

/**
 * A WebSocket stand-in for demos and tests: connects after a moment, then sends a frame every `everyMs` using `makeFrame`.
 * `DemoSocket.dropAll()` closes every open demo socket, which exercises the reconnect path. It sends no network traffic.
 */
export function createDemoSocket(makeFrame, everyMs = 1000) {
  const open = new Set();
  class DemoSocket {
    constructor(url) {
      this.url = url;
      this.timers = [setTimeout(() => this.#connect(), 400)];
    }
    #connect() {
      open.add(this);
      this.onopen?.();
      this.timers.push(setInterval(() => this.onmessage?.({ data: JSON.stringify(makeFrame()) }), everyMs));
    }
    close() {
      this.timers.forEach((t) => (clearTimeout(t), clearInterval(t)));
      open.delete(this);
      this.onclose?.();
    }
  }
  DemoSocket.dropAll = () => [...open].forEach((s) => s.close());
  return DemoSocket;
}
