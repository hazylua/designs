# Brand: hazylua://

The owner's handle, `hazylua`, written as a protocol the way `https://` starts an address, so that any tool's name fits after it: `hazylua://telemetry`, `hazylua://deploys`. It tells you the tool is part of "hazylua's stuff".

| Part | Text | Color | Token |
|---|---|---|---|
| Handle, first half | `hazy` | neutral gray | `--brand-haze` (`#d1d5db` on dark, `#6b7280` on light) |
| Handle, second half | `lua` | **the theme's accent** | `--accent` |
| Protocol | `://` | neutral gray | `--brand-haze` |
| Tool name | `telemetry` | text color | `--text` |

- **Deep purple `#6D28D9` is only the fallback** of `lua` when the wordmark is used outside an app, with no theme to ask (the standalone SVG opened on its own). Inside an app, `lua` is always `var(--accent)`, so it follows the active theme and mode. Never hard-code a color for it.
- **Typeface: Ubuntu**, weight 500, open source (Ubuntu Font Licence). The token is `--font-brand`. It is the only text in the system that is neither `--font-sans` nor mono. Self-host it (for example the `@fontsource/ubuntu` package, weight 500) instead of linking a third-party font host, so the page needs nothing external; the fallback is the system sans.
- **It is text.** Never rasterize it or put it in an image inside an app; the SVG keeps `<text>` so it stays editable, and the HTML version is real text styled by `.brand`.
- **Transparent background**, always. It sits on whatever surface the header uses.
- **It is a name**: never translated, never mirrored in right-to-left locales (`.brand` forces `direction: ltr`), never set in mono, never split across lines (`white-space: nowrap`).
- **The tool name follows `://` with no space**, in the text color, same face and weight. It is the tool's proper name, supplied by the app as data, not catalog text.
- **Size**: it inherits the font size of its parent. 18px (`text-title`) in a utility header, 12px (`text-meta`) above a conversation title.

## Files

- [hazylua-logo.svg](hazylua-logo.svg): the standalone wordmark, one `<text>` element with a `<tspan>` per part, so it is editable. Colors use the tokens when inlined in a page and fall back to the values above otherwise. As an `<img>` it renders with Ubuntu only if the font is installed on the viewer's system; to use it where the font cannot be guaranteed (an email, a social card), export an outlined copy and keep this file as the source.
- `.brand`, `.brand__hazy`, `.brand__lua`, `.brand__proto`, `.brand__name` in [../tokens.css](../tokens.css): the same wordmark as plain HTML and CSS. Use this one inside apps.
- `Brand` in [../common/examples.jsx](../common/examples.jsx): the React wrapper (`name`, `href`).

```html
<a class="brand" href="/"><span class="brand__hazy">hazy</span><span class="brand__lua">lua</span><span class="brand__proto">://</span><span class="brand__name">telemetry</span></a>
```

## Where it goes

- **Every app shows it**, at the inline-start of the header, as the link to the app's home. The screen's title follows it, after a divider, as the page heading ([utility-apps](../utility-apps/doctrines.md)). In the conversational category it sits as a small line above the conversation title, centered ([conversational](../conversational/doctrines.md)).
- A single-screen tool may let the wordmark be the whole title.
- Pages that are plain HTML include the same markup; it needs no script.
