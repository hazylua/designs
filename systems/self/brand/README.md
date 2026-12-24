# Brand assets

The wordmark's rules are in [STYLES.md](../STYLES.md) ("Identity"). These are notes on the asset.

- **In an app:** the wordmark is text, never an image: `hazy`, `lua`, `://` and the tool's name as four runs, in `font-brand` at weight 500, with `hazy` and `://` in `color-brand-haze`, `lua` in `color-text`, the name in `color-brand-name`, and an underscore in `color-brand` that shows under the pointer or focus.
- **Standalone:** [hazylua-logo.svg](hazylua-logo.svg) is one `<text>` element, so it stays editable. It uses the tokens when inlined, and otherwise falls back to the neutral theme's values and `color-brand-lua-fallback`. As an image it shows Ubuntu only if that font is installed; where the font cannot be guaranteed (an email, a social card), export an outlined copy and keep this file as the source.
- **Font:** Ubuntu 500, under the Ubuntu Font Licence. Self-host it; the fallback is the system sans.
