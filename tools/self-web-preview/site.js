// The mode and density controls: each is a Segmented control of choices. Choosing an option moves `data-chosen` and
// `aria-checked` to it, sets the scope on the whole page, and keeps it for the next page, which the inline script in
// each page's head sets before the first paint.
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
  // A radio group's keys (SELF's segmented: arrows move the choice, Home and End go to the ends).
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

// A drawing at a window's width is a page of its own: it takes this page's mode and density, and the frame grows to
// what it draws.
const atWidth = [...document.querySelectorAll("iframe.at-width-frame")];
const fitFrame = (frame) => {
  const doc = frame.contentDocument;
  if (!doc?.documentElement) return;
  for (const name of ["mode", "density"]) doc.documentElement.setAttribute(`data-${name}`, document.documentElement.getAttribute(`data-${name}`));
  frame.style.blockSize = `${doc.documentElement.scrollHeight}px`;
};
for (const frame of atWidth) {
  frame.addEventListener("load", () => fitFrame(frame));
  fitFrame(frame);
}
new MutationObserver(() => atWidth.forEach(fitFrame)).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode", "data-density"] });
