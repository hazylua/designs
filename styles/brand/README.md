# Brand assets

The wordmark's rules are in [STYLES.md](../../STYLES.md) ("Identity"). These are notes on the assets.

- **In an app:** use the HTML below, or `Brand` in React. It needs no script and no image.

  ```html
  <a class="brand" href="/"><span class="brand__hazy">hazy</span><span class="brand__lua">lua</span><span class="brand__proto">://</span><span class="brand__name">telemetry</span></a>
  ```

- **Standalone:** [hazylua-logo.svg](hazylua-logo.svg) is one `<text>` element, so it stays editable. It uses the tokens when inlined, and otherwise falls back to `neutral`'s values and deep purple. As an `<img>` it shows Ubuntu only if that font is installed; where the font cannot be guaranteed (an email, a social card), export an outlined copy and keep this file as the source.
- **Font:** Ubuntu 500, under the Ubuntu Font Licence. Self-host it, for example with `@fontsource/ubuntu`; the fallback is the system sans.
