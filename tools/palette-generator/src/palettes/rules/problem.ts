import type { ConfigError, ConfigErrorCode } from "../types.ts";

// Resolving a config walks nested references, so the first problem found is thrown and caught once, in generate(),
// which returns it as a value. Nothing outside this bucket sees the exception.
export class ConfigProblem extends Error {
  readonly error: ConfigError;
  constructor(code: ConfigErrorCode, detail: Record<string, unknown> = {}) {
    super(`${code}: ${JSON.stringify(detail)}`);
    this.error = { code, detail };
  }
}

/** Returns the value when it is a finite number in [min, max], else throws invalid-number naming `where`. */
export function checkNumber(value: unknown, where: string, { min = -Infinity, max = Infinity } = {}): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) {
    throw new ConfigProblem("invalid-number", { where, value, min, max });
  }
  return value;
}
