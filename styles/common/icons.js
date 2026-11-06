// The icon set: plain path data, no framework. 24x24 viewBox; stroke icons use currentColor, 2px, round caps and joins;
// `fill: true` icons are solid shapes. Render with `Icon` (react/components.jsx, which marks the <svg> `data-slot="icon"`) or
// paste the path into any <svg>. Sizes: 10px beside small data, 16px in controls, 20px for primary glyphs; no other size.
// Grid: every path is drawn on whole or half units of the 24 grid, inside a 2-unit keyline (x and y between 2 and 22), and
// centered on 12,12 (newChat's pen overhangs its square by design), so the icons share one optical size at 16 and 20px and one vertical center with the text beside them.
// Rule (STYLES.md): never use Unicode characters as icons (triangles, arrows, crosses, hamburgers). Use one of these, an
// SVG from another set, or no icon. Every icon is decorative (`aria-hidden`) unless it stands alone, and then it has a name from the catalog.
// Directional icons (back, next) mirror in right-to-left locales with `rtl:-scale-x-100`; objects and vertical arrows do not.
export const icons = {
  menu: { d: "M4 6h16M4 12h16M4 18h16" },
  newChat: { d: "M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" },
  close: { d: "M6 6l12 12M18 6L6 18" },
  send: { d: "M12 19V5M5 12l7-7 7 7" },
  stack: { d: "M12 4.5l9 5-9 5-9-5 9-5zM3 14.5l9 5 9-5" },
  deltaUp: { d: "M12 5l8 14H4z", fill: true },
  deltaDown: { d: "M12 19L4 5h16z", fill: true },
  deltaFlat: { d: "M5 12h14" },
  chevronDown: { d: "M6 9l6 6 6-6" },
  arrowUp: { d: "M12 20V4M6 10l6-6 6 6" },
  arrowDown: { d: "M12 4v16M6 14l6 6 6-6" },
  help: { d: "M9 9a3 3 0 1 1 4.5 2.5c-1 .5-1.5 1-1.5 2.5M12 17.5v.5" },
};
