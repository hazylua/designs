// StatusArea's behavior, in a plain module with no UI framework: one message at most, replaced or wiped, never queued.
// A message is { runs, tone, time, datetime }. `runs` is what `parseRich` makes of a catalog message; `time` is already formatted.
// The look lives in ../components.css, and the first message comes from the server, so this runs only as an enhancement.

/** The animations an area can use. Each moves whole lines or whole words, so joined scripts keep their shapes. */
export const STATUS_ANIMATIONS = ["wipe", "roll", "fade", "words", "cut"];
export const DEFAULT_STATUS_ANIMATION = "wipe";

// What each animation does to the incoming line, to the line it replaces, and to the last line when the area empties.
const ENTER = { wipe: "wipe", roll: "roll", fade: "fade" };
const LEAVE = { wipe: "wipe", roll: "roll" };
const LEAVE_EMPTY = { wipe: "wipe", roll: "roll", fade: "fade", words: "fade" };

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

function makeLine(message, asWords, locale) {
  const line = document.createElement("div");
  line.className = "status-area__line";
  const text = document.createElement("span");
  text.className = "status-area__text";
  fillText(text, message.runs, asWords, locale);
  line.append(text);
  if (message.time) {
    const time = document.createElement("time");
    time.className = "status-area__time";
    time.dir = "ltr";
    time.textContent = message.time;
    if (message.datetime) time.dateTime = message.datetime;
    line.append(time);
  }
  return line;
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
  const chosen = (animation) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return "cut";
    return animation ?? root.dataset.animation ?? DEFAULT_STATUS_ANIMATION;
  };

  const area = {
    /** Shows a message at once, replacing whatever is there. There is no queue: the newest always wins. */
    post(message, animation) {
      const anim = chosen(animation);
      root.dataset.filled = "";
      root.dataset.tone = message.tone ?? "neutral";
      while (slot.children.length > 1) slot.firstElementChild.remove();
      const old = slot.firstElementChild;
      const line = makeLine(message, anim === "words", root.closest("[lang]")?.lang || undefined);
      if (ENTER[anim]) line.dataset.enter = ENTER[anim];
      if (old) {
        delete old.dataset.enter;
        if (LEAVE[anim]) old.dataset.leave = LEAVE[anim];
        else old.remove();
      }
      slot.append(line);
      live.textContent = line.querySelector(".status-area__text").textContent;
      if (old?.isConnected) settle(old, () => old.remove());
      settle(line, () => delete line.dataset.enter);
    },
    /** Empties the area. Its space stays, so nothing around it moves. */
    wipe(animation) {
      if (!root.hasAttribute("data-filled")) return;
      const anim = chosen(animation);
      delete root.dataset.filled;
      live.textContent = "";
      for (const line of [...slot.children]) {
        delete line.dataset.enter;
        if (LEAVE_EMPTY[anim]) {
          line.dataset.leave = LEAVE_EMPTY[anim];
          settle(line, () => line.remove());
        } else line.remove();
      }
    },
    destroy() {
      root.removeEventListener("click", handleClick);
    },
  };

  function handleClick(event) {
    if (!event.target.closest(".status-area__close")) return;
    event.preventDefault();
    area.wipe();
    root.tabIndex = -1;
    root.focus();
    onClose?.();
  }
  root.addEventListener("click", handleClick);
  return area;
}
