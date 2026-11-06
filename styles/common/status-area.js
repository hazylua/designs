// StatusArea's behavior, in a plain module with no UI framework: one message at most, replaced or wiped, never queued.
// A message is { runs, tone, time, datetime, closeLabel, closeAction }. `runs` is what `parseRich` makes of a catalog message; `time` is
// already formatted; `closeLabel` is catalog text, and without it the message has no close button. The look lives in ../components.css,
// and the first message comes from the server, so this runs only as an enhancement.
//
// A message is one element: its tint, rail, text, time and close button move together, over a reserved place that never changes size.
import { icons } from "./icons.js";

/** The animations an area can use. Each moves a whole message, or whole words, so joined scripts keep their shapes. */
export const STATUS_ANIMATIONS = ["wipe", "roll", "fade", "words", "cut"];
export const DEFAULT_STATUS_ANIMATION = "wipe";

// What each animation does to the incoming message, to the one it replaces, and to the last one when the area empties.
const ENTER = { wipe: "wipe", roll: "roll", fade: "fade" };
const LEAVE = { wipe: "wipe", roll: "roll" };
const LEAVE_EMPTY = { wipe: "wipe", roll: "roll", fade: "fade", words: "fade" };

// Long enough for a screen reader to take the announcement; the visible message stays readable to it after that.
const LIVE_MS = 5000;
const SVG = "http://www.w3.org/2000/svg";

/** A word keeps the spaces and punctuation after it, so a unit never splits a word. */
function wordUnits(text, locale) {
  const units = [];
  for (const s of new Intl.Segmenter(locale, { granularity: "word" }).segment(text)) {
    if (s.isWordLike || units.length === 0) units.push(s.segment);
    else units[units.length - 1] += s.segment;
  }
  return units;
}

function fillText(host, runs, asWords, locale) {
  const word = (text) => {
    const span = document.createElement("span");
    span.className = "status-area__word";
    span.textContent = text;
    return span;
  };
  const content = (text) => (asWords ? wordUnits(text, locale).map(word) : [document.createTextNode(text)]);
  for (const run of runs) {
    if (run.mono) {
      const mono = document.createElement("span");
      mono.className = asWords ? "mono status-area__word" : "mono";
      mono.dir = "ltr";
      mono.textContent = run.text;
      host.append(mono);
    } else if (run.bold) {
      const strong = document.createElement("strong");
      strong.append(...content(run.text));
      host.append(strong);
    } else host.append(...content(run.text));
  }
  if (asWords) {
    const words = [...host.querySelectorAll(".status-area__word")];
    words.forEach((el, i) => el.style.setProperty("--status-word", i / Math.max(1, words.length - 1)));
  }
}

function makeClose(label) {
  const button = document.createElement("button");
  button.className = "button status-area__close";
  button.dataset.variant = "icon";
  button.setAttribute("aria-label", label);
  const svg = document.createElementNS(SVG, "svg");
  for (const [k, v] of Object.entries({ viewBox: "0 0 24 24", width: 16, height: 16, fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" })) svg.setAttribute(k, v);
  const path = document.createElementNS(SVG, "path");
  path.setAttribute("d", icons.close.d);
  svg.append(path);
  button.append(svg);
  return button;
}

function makeMessage(message, asWords, locale) {
  const el = document.createElement("div");
  el.className = "status-area__message";
  el.dataset.tone = message.tone ?? "neutral";
  const text = document.createElement("div");
  text.className = "status-area__text";
  text.tabIndex = 0;
  fillText(text, message.runs, asWords, locale);
  el.append(text);
  if (message.time) {
    const time = document.createElement("time");
    time.className = "status-area__time";
    time.dir = "ltr";
    time.textContent = message.time;
    if (message.datetime) time.dateTime = message.datetime;
    el.append(time);
  }
  if (message.closeLabel) {
    const button = makeClose(message.closeLabel);
    if (message.closeAction) {
      const form = document.createElement("form");
      form.className = "status-area__form";
      form.method = "post";
      form.action = message.closeAction;
      button.type = "submit";
      form.append(button);
      el.append(form);
    } else {
      button.type = "button";
      el.append(button);
    }
  }
  return el;
}

/** Runs `done` once the element's animations end, or at once when it has none. */
function settle(el, done) {
  Promise.allSettled(el.getAnimations({ subtree: true }).map((a) => a.finished)).then(() => {
    if (el.isConnected) done();
  });
}

/**
 * Enhances a server-rendered `.status-area`. `data-animation` on it names its animation, and a post or wipe can pass another.
 * The close button wipes in place and moves focus to the area; `onClose` tells the app, which keeps its own state.
 */
export function createStatusArea(root, { onClose } = {}) {
  const slot = root.querySelector(".status-area__slot");
  const live = root.querySelector(".status-area__live");
  let silence;
  const chosen = (animation) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return "cut";
    return animation ?? root.dataset.animation ?? DEFAULT_STATUS_ANIMATION;
  };
  const current = () => slot.querySelector(".status-area__message:not([data-leave])");

  const area = {
    /** Shows a message at once, replacing whatever is there. There is no queue: the newest always wins. */
    post(message, animation) {
      const anim = chosen(animation);
      for (const stale of slot.querySelectorAll("[data-leave]")) stale.remove();
      const old = current();
      const hadFocus = old?.contains(document.activeElement);
      const next = makeMessage(message, anim === "words", root.closest("[lang]")?.lang || undefined);
      if (ENTER[anim]) next.dataset.enter = ENTER[anim];
      if (old && !LEAVE[anim] && !ENTER[anim]) old.remove();
      else if (old) {
        delete old.dataset.enter;
        old.inert = true;
        // It stays under the new message until that one has fully arrived, so the reserved place never shows between the two.
        old.dataset.leave = LEAVE[anim] ?? "hold";
      }
      slot.append(next);
      if (hadFocus) (next.querySelector(".status-area__close") ?? root).focus();
      clearTimeout(silence);
      live.textContent = next.querySelector(".status-area__text").textContent;
      silence = setTimeout(() => (live.textContent = ""), LIVE_MS);
      settle(next, () => {
        old?.remove();
        delete next.dataset.enter;
      });
    },
    /** Empties the area. Its place stays, so nothing around it moves. */
    wipe(animation) {
      const old = current();
      if (!old) return;
      const anim = chosen(animation);
      clearTimeout(silence);
      live.textContent = "";
      delete old.dataset.enter;
      old.inert = true;
      if (LEAVE_EMPTY[anim]) {
        old.dataset.leave = LEAVE_EMPTY[anim];
        settle(old, () => old.remove());
      } else old.remove();
    },
    destroy() {
      clearTimeout(silence);
      root.removeEventListener("click", handleClick);
    },
  };

  function handleClick(event) {
    if (!event.target.closest(".status-area__close")) return;
    event.preventDefault();
    root.tabIndex = -1;
    root.focus();
    area.wipe();
    onClose?.();
  }
  root.addEventListener("click", handleClick);
  return area;
}
