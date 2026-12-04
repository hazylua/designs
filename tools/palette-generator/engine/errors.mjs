/** A config the engine cannot use. `code` is stable; `detail` names what was wrong. */
export class PaletteConfigError extends Error {
  constructor(code, detail = {}) {
    super(`${code}: ${JSON.stringify(detail)}`);
    this.name = "PaletteConfigError";
    this.code = code;
    this.detail = detail;
  }
}

export const MODES = ["light", "dark"];
