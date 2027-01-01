for (const group of document.querySelectorAll("[data-preference]")) {
  const name = group.dataset.preference;
  const options = [...group.querySelectorAll('[data-part="option"]')];
  const choose = (option, focus) => {
    for (const o of options) {
      const chosen = o === option;
      o.dataset.chosen = chosen ? "yes" : "no";
      o.setAttribute("aria-checked", String(chosen));
      o.tabIndex = chosen ? 0 : -1;
    }
    if (focus) option.focus();
    document.documentElement.setAttribute(`data-${name}`, option.value);
    localStorage.setItem(`self-web-preview.${name}`, option.value);
  };
  const current = document.documentElement.getAttribute(`data-${name}`);
  const start = options.find((o) => o.value === current) ?? options[0];
  for (const o of options) {
    o.dataset.chosen = o === start ? "yes" : "no";
    o.setAttribute("aria-checked", String(o === start));
    o.tabIndex = o === start ? 0 : -1;
    o.addEventListener("click", () => choose(o, false));
  }
  group.addEventListener("keydown", (event) => {
    const at = options.indexOf(document.activeElement);
    if (at < 0) return;
    const rtl = getComputedStyle(group).direction === "rtl";
    const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, ArrowDown: 1, ArrowUp: -1 }[event.key];
    const to = step !== undefined ? (at + step + options.length) % options.length : event.key === "Home" ? 0 : event.key === "End" ? options.length - 1 : -1;
    if (to < 0) return;
    event.preventDefault();
    choose(options[to], true);
  });
}

for (const picker of document.querySelectorAll('[data-scope="palette-picker"][data-part="container"][data-current-name]')) {
  const button = picker.querySelector('[data-part="button"]');
  const options = picker.querySelector('[data-part="options"]');
  const show = (open) => {
    picker.dataset.open = open ? "yes" : "no";
    button.setAttribute("aria-expanded", String(open));
    options.hidden = !open;
  };
  const say = () => {
    const name = options.querySelector('[aria-checked="true"] [data-part="option-name"]').textContent;
    button.setAttribute("aria-label", picker.dataset.currentName.replace("{name}", name));
  };
  button.addEventListener("click", () => show(options.hidden));
  picker.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || options.hidden) return;
    show(false);
    button.focus();
  });
  new MutationObserver(say).observe(options, { subtree: true, attributeFilter: ["aria-checked"] });
  say();
}

const RESTED = 300;
const LEFT = 100;
[...document.querySelectorAll('[data-scope="preview-card"][data-part="container"]:not([data-open])')].forEach((card, at) => {
  const link = card.querySelector('[data-scope="link"][data-part="container"]');
  const layer = card.querySelector('[data-part="layer"]');
  let waiting;
  const place = () => {
    card.dataset.edge = "start";
    card.dataset.side = "below";
    const at = layer.getBoundingClientRect();
    const words = link.getBoundingClientRect();
    const rtl = getComputedStyle(card).direction === "rtl";
    const { clientWidth, clientHeight } = document.documentElement;
    const past = (left) => Math.max(0, -left, left + at.width - clientWidth);
    const turned = rtl ? words.left : words.right - at.width;
    if (past(turned) < past(at.left)) card.dataset.edge = "end";
    if (at.bottom > clientHeight && words.top - (at.bottom - words.bottom) >= 0) card.dataset.side = "above";
  };
  const set = (open, after = 0) => {
    clearTimeout(waiting);
    const apply = () => {
      card.toggleAttribute("data-open", open);
      if (open) place();
    };
    if (after) waiting = setTimeout(apply, after);
    else apply();
  };
  layer.id ||= `preview-card-${at}`;
  link.setAttribute("aria-describedby", layer.id);
  card.addEventListener("pointerenter", (event) => event.pointerType !== "touch" && set(true, RESTED));
  card.addEventListener("pointerleave", (event) => event.pointerType !== "touch" && set(false, LEFT));
  link.addEventListener("focus", () => link.matches(":focus-visible") && set(true));
  link.addEventListener("blur", () => set(false));
  document.addEventListener("keydown", (event) => event.key === "Escape" && set(false));
});

const atWidth = [...document.querySelectorAll("iframe.at-width-frame")];
const fitFrame = (frame) => {
  const doc = frame.contentDocument;
  if (!doc?.documentElement) return;
  for (const name of ["theme", "mode", "density"]) {
    const value = document.documentElement.getAttribute(`data-${name}`);
    if (value) doc.documentElement.setAttribute(`data-${name}`, value);
  }
  frame.style.blockSize = "0";
  frame.style.blockSize = `${doc.documentElement.scrollHeight}px`;
};
for (const frame of atWidth) {
  frame.addEventListener("load", () => fitFrame(frame));
  fitFrame(frame);
}
new MutationObserver(() => atWidth.forEach(fitFrame)).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-mode", "data-density"] });

const fitDrawing = (drawing) => {
  drawing.style.minBlockSize = "0";
  const top = drawing.getBoundingClientRect().top;
  const bottoms = [...drawing.querySelectorAll("[data-scope]")].map((part) => part.getBoundingClientRect()).filter((box) => box.width && box.height).map((box) => box.bottom);
  drawing.style.minBlockSize = `${Math.ceil(Math.max(top, ...bottoms) - top) + 4}px`;
};
const fitted = [...document.querySelectorAll(".drawing--fitted")];
const fitDrawings = () => fitted.forEach(fitDrawing);
fitDrawings();
document.fonts.ready.then(fitDrawings);
addEventListener("resize", fitDrawings);
new MutationObserver(fitDrawings).observe(document.documentElement, { attributes: true, attributeFilter: ["data-density"] });
