// The icon set: plain path data, no framework. 24x24 viewBox; stroke icons use currentColor, 2px, round caps and joins;
// `fill: true` icons are solid shapes. Render with `Icon` (common/examples.jsx) or paste the path into any <svg>.
// Rule (STYLES.md): never use Unicode characters as icons (triangles, arrows, crosses, hamburgers). Use one of these, an
// SVG from another set, or no icon. Every icon is decorative (`aria-hidden`) unless it stands alone, and then it has a name from the catalog.
// Directional icons (back, next) mirror in right-to-left locales with `rtl:-scale-x-100`; objects and vertical arrows do not.
export const icons = {
  menu: { d: "M4 6h16M4 12h16M4 18h16" },
  newChat: { d: "M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" },
  close: { d: "M6 6l12 12M18 6L6 18" },
  send: { d: "M12 19V5M5 12l7-7 7 7" },
  stack: { d: "M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5" },
  deltaUp: { d: "M12 5l8 14H4z", fill: true },
  deltaDown: { d: "M12 19L4 5h16z", fill: true },
  deltaFlat: { d: "M5 12h14" },
};
