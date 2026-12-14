// The families Self names, served with the app rather than fetched from a font service. `font-display: optional`:
// a face that is not ready by first paint is skipped for that visit, so no text is drawn twice (STYLES.md, Axiom 1).
import plexSansLatin from "@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff2?url";
import plexSansLatinExt from "@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-ext-400-normal.woff2?url";
import plexSerifLatin from "@fontsource/ibm-plex-serif/files/ibm-plex-serif-latin-400-normal.woff2?url";
import lilexLatin from "@fontsource/lilex/files/lilex-latin-400-normal.woff2?url";
import lilexLatinExt from "@fontsource/lilex/files/lilex-latin-ext-400-normal.woff2?url";
import ubuntuLatin from "@fontsource/ubuntu/files/ubuntu-latin-500-normal.woff2?url";

const LATIN =
  "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
const LATIN_EXT =
  "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF";

const face = (family: string, url: string, weight: number, range: string): string =>
  `@font-face{font-family:"${family}";font-style:normal;font-weight:${weight};font-display:optional;src:url(${url}) format("woff2");unicode-range:${range}}`;

/** The @font-face rules for every face the screen uses. */
export const fontFaces = [
  face("IBM Plex Sans", plexSansLatin, 400, LATIN),
  face("IBM Plex Sans", plexSansLatinExt, 400, LATIN_EXT),
  face("IBM Plex Serif", plexSerifLatin, 400, LATIN),
  face("Lilex", lilexLatin, 400, LATIN),
  face("Lilex", lilexLatinExt, 400, LATIN_EXT),
  face("Ubuntu", ubuntuLatin, 500, LATIN),
].join("");
