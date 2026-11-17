// How Self's tokens are shown in use on the preview page (tools/preview.mjs at the repository's root).
// Tooling, not part of the definition: STYLES.md alone says what a component is. Each example is a sketch, one or two
// elements that make a token's effect visible, and never a component to copy.
//
// A rule matches token names: `match` is a name, a pattern where `*` stands for any run of characters, or a list of
// either. The first rule that matches a token gives it its example; a token no rule matches shows only its value.
// So a new token named to an existing pattern (`radius-menu`, `series-7`, `shadow-rise`) gets an example with no change here.
//
// An example reads every value through the tokens' CSS variables (`var(--accent)`), so it follows the mode and density
// of the place it is drawn in, and follows a value while it is being adjusted on the page.

/** The examples' own text. English is the source language; identifiers are prefixed so they cannot meet the page's. */
export const messages = {
  "example.action": "Deploy",
  "example.host": "api-gateway",
  "example.label": "p95 latency",
  "example.value": "182 ms",
  "example.title": "Deployments",
  "example.status": "Connected",
  "example.sentence": "The rollout paused at 40 percent.",
  "example.link": "View the run",
  "example.neutral": "Queued",
  "example.tone.accent": "Selected",
  "example.tone.success": "Healthy",
  "example.tone.warning": "Degraded",
  "example.tone.danger": "Failing",
  "example.notice": "Rollout paused",
  "example.bubble": "Scale it down to four nodes.",
  "example.menu.first": "Restart",
  "example.menu.second": "Roll back",
  "example.confirm": "Roll back?",
};

const wordmark = (lua) => `<span class="ex-brand"><span class="ex-brand__haze">hazy</span><span style="color:var(--${lua})">lua</span><span class="ex-brand__haze">://</span><span>self</span></span>`;
const controls = (t) => `<span class="ex-row"><span class="ex-button">${t("example.action")}</span><span class="ex-field mono">${t("example.host")}</span></span>`;
const reading = (t) => `<span class="ex-sheet ex-reading"><span class="ex-label">${t("example.label")}</span><span class="mono">${t("example.value")}</span></span>`;
const sheet = (t) => `<span class="ex-ground"><span class="ex-sheet">${t("example.sentence")}</span></span>`;
const notice = (t, tone) => `<span class="ex-notice" style="--tone:var(--${tone})">${t("example.notice")}</span>`;
const band = (t, shadow) => `<span class="ex-stack"><span class="ex-band ex-band--over" style="box-shadow:var(--${shadow})">${t("example.title")}</span><span class="ex-stack__body">${t("example.sentence")}</span></span>`;
const footer = (t, shadow) => `<span class="ex-stack"><span class="ex-stack__body">${t("example.sentence")}</span><span class="ex-band ex-band--over" style="box-shadow:var(--${shadow})">${t("example.status")}</span></span>`;
const menu = (t, shadow) => `<span class="ex-ground ex-ground--room"><span class="ex-menu" style="box-shadow:var(--${shadow})"><span>${t("example.menu.first")}</span><span>${t("example.menu.second")}</span></span></span>`;

export const rules = [
  // Surfaces
  { match: ["bg", "surface"], html: ({ t }) => sheet(t) },
  { match: "surface-*", html: ({ name, t }) => `<span class="ex-sheet ex-sheet--flush"><span class="ex-band" style="background:var(--${name})">${t("example.title")}</span><span class="ex-row ex-row--pad"><span class="ex-chip" style="color:var(--text);background:var(--${name})">${t("example.neutral")}</span></span></span>` },
  { match: "border", html: ({ t }) => `<span class="ex-sheet ex-sheet--flush"><span class="ex-line">${t("example.label")}</span><span class="ex-line">${t("example.status")}</span></span>` },
  { match: "border-*", html: ({ name, t }) => `<span class="ex-field mono" style="border-color:var(--${name})">${t("example.host")}</span>` },
  { match: "text*", html: ({ t }) => reading(t) },

  // Accent and tones
  { match: "accent*", html: ({ t }) => `<span class="ex-row"><span class="ex-button">${t("example.action")}</span><span class="ex-link">${t("example.link")}</span></span>` },
  { match: ["success", "warning", "danger"], html: ({ name, t }) => `<span class="ex-row"><span class="ex-chip" style="--tone:var(--${name})">${t(`example.tone.${name}`)}</span></span>${notice(t, name)}` },

  // Identity and chart identity
  { match: "brand-lua-*", html: ({ name }) => wordmark(name) },
  { match: ["brand-*", "font-brand"], html: () => wordmark("accent") },
  { match: "series-*", html: () => `<span class="ex-bars">${[55, 80, 40, 95, 65, 30].map((h, i) => `<span style="block-size:${h}%;background:var(--series-${i + 1})"></span>`).join("")}</span>` },

  // Layers
  { match: "scrim", html: ({ t }) => `<span class="ex-scrimmed"><span class="ex-sheet">${t("example.sentence")}</span><span class="ex-scrim"></span><span class="ex-dialog">${t("example.confirm")}</span></span>` },
  { match: "shadow-*-up", html: ({ name, t }) => footer(t, name) },
  { match: ["shadow-pop", "shadow-*-pop"], html: ({ name, t }) => menu(t, name) },
  { match: "shadow-*", html: ({ name, t }) => band(t, name) },
  { match: "edge-color", html: ({ t }) => band(t, "shadow-edge") + footer(t, "shadow-edge-up") },
  { match: "pop-color", html: ({ t }) => menu(t, "shadow-pop") },

  // Type
  { match: "font-mono", html: ({ t }) => reading(t) },
  { match: "font-*", html: ({ name, t }) => `<span class="ex-sheet" style="font-family:var(--${name})">${t("example.sentence")}</span>` },

  // Space and shape
  { match: "space", html: () => `<span class="ex-steps">${[1, 2, 3, 4, 6, 8].map((n) => `<span style="inline-size:calc(var(--space) * ${n});block-size:calc(var(--space) * ${n})"></span>`).join("")}</span>` },
  { match: "radius-card", html: ({ t }) => sheet(t) },
  { match: "radius-bubble", html: ({ t }) => `<span class="ex-bubble">${t("example.bubble")}</span>` },
  { match: ["radius-*", "control-*"], html: ({ t }) => controls(t) },
  { match: "target-*", html: ({ name, t }) => `<span class="ex-target" style="min-inline-size:var(--${name});min-block-size:var(--${name})"><span class="ex-button">${t("example.action")}</span></span>` },
  { match: ["rail*", "notice-*"], html: ({ t }) => notice(t, "warning") },

  // State
  { match: "opacity-disabled", html: ({ name, t }) => `<span class="ex-row"><span class="ex-button" style="opacity:var(--${name})">${t("example.action")}</span></span>` },
  { match: "opacity-*", html: ({ name, t }) => `<span style="display:block;opacity:var(--${name})">${reading(t)}</span>` },
];

export const css = `
.ex-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-inline-size:0}
.ex-row--pad{padding:8px}
.ex-ground{display:block;background:var(--bg);border:1px solid var(--border);border-radius:var(--radius-ctl);padding:8px}
.ex-ground--room{padding:8px 8px 16px}
.ex-sheet{display:block;background:var(--surface);color:var(--text);border:1px solid var(--border);border-radius:var(--radius-card);padding:8px;font-size:var(--type-small);line-height:var(--type-small-lh);overflow-wrap:anywhere}
.ex-sheet--flush{padding:0;overflow:hidden}
.ex-reading{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 8px;line-height:1}
.ex-label{color:var(--text-muted);font-size:var(--type-meta)}
.ex-line{display:block;padding:6px 8px;line-height:1}
.ex-line + .ex-line{border-block-start:1px solid var(--border)}
.ex-band{display:block;background:var(--surface-2);color:var(--text);padding:6px 8px;font-size:var(--type-meta);font-weight:600;line-height:1}
.ex-band--over{position:relative;z-index:1;background:var(--surface)}
.ex-stack{display:block;background:var(--bg);border:1px solid var(--border);border-radius:var(--radius-ctl);overflow:hidden}
.ex-stack + .ex-stack{margin-block-start:8px}
.ex-stack__body{display:block;padding:8px;color:var(--text);font-size:var(--type-small);line-height:var(--type-small-lh)}
.ex-button{display:inline-flex;align-items:center;block-size:var(--control-h);padding-inline:12px;background:var(--accent);color:var(--accent-contrast);border:1px solid transparent;border-radius:var(--radius-ctl);font-size:var(--type-body);font-weight:600;line-height:1;cursor:default;transition:background var(--duration-fast)}
.ex-button:hover{background:var(--accent-hover)}
.ex-field{display:inline-flex;align-items:center;block-size:var(--control-h);padding-inline:8px;background:var(--surface);color:var(--text);border:1px solid var(--border-strong);border-radius:var(--radius-ctl);line-height:1}
.ex-link{color:var(--accent);font-size:var(--type-small);text-decoration:underline;line-height:1}
.ex-chip{display:inline-flex;align-items:center;justify-content:center;padding:4px 8px;border-radius:var(--radius-ctl);font-size:var(--type-meta);font-weight:600;line-height:1;color:var(--tone);background:color-mix(in srgb,var(--tone) 12%,var(--surface))}
.ex-notice{position:relative;display:block;margin-block-start:8px;background:color-mix(in srgb,var(--tone) 12%,var(--surface));color:var(--text);border:1px solid var(--border);border-radius:var(--radius-card);padding:8px;padding-inline-start:var(--notice-start);font-size:var(--type-small);line-height:1;overflow:hidden}
.example > .ex-notice:first-child{margin-block-start:0}
.ex-notice::before{content:"";position:absolute;inset-block:0;inset-inline-start:0;inline-size:var(--rail-edge);background:var(--tone)}
.ex-notice::after{content:"";position:absolute;inset-block:6px;inset-inline-start:12px;inline-size:var(--rail-bar);border-radius:var(--rail-bar);background:var(--tone)}
.ex-brand{display:inline-flex;font-family:var(--font-brand);font-size:var(--type-title);font-weight:500;letter-spacing:-.03em;line-height:1;color:var(--text);direction:ltr;unicode-bidi:isolate}
.ex-brand__haze{color:var(--brand-haze)}
.ex-bars{display:flex;align-items:flex-end;gap:4px;block-size:56px;padding:6px 8px 0;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-ctl)}
.ex-bars span{flex:1;min-inline-size:0}
.ex-scrimmed{position:relative;display:grid;place-items:center}
.ex-scrimmed > *{grid-area:1 / 1}
.ex-scrimmed .ex-sheet{inline-size:100%}
.ex-scrim{inline-size:100%;block-size:100%;background:var(--scrim);border-radius:var(--radius-card)}
.ex-dialog{background:var(--surface);color:var(--text);border:1px solid var(--border);border-radius:var(--radius-card);box-shadow:var(--shadow-pop);padding:6px 8px;font-size:var(--type-small);font-weight:600;line-height:1}
.ex-menu{display:inline-grid;background:var(--surface);color:var(--text);border:1px solid var(--border);border-radius:var(--radius-ctl);font-size:var(--type-small);line-height:1}
.ex-menu span{padding:6px 8px}
.ex-menu span + span{border-block-start:1px solid var(--border)}
.ex-steps{display:flex;flex-wrap:wrap;align-items:flex-end;gap:8px}
.ex-steps span{background:var(--text)}
.ex-bubble{display:inline-block;background:var(--surface-2);color:var(--text);border-radius:var(--radius-bubble);padding:8px 12px;font-size:var(--type-small);line-height:var(--type-small-lh)}
.ex-target{display:inline-grid;place-items:center;outline:1px dotted var(--border-strong);outline-offset:-1px}
`;
