import type { ConfigError, ConfigErrorCode } from "../types.ts";

export class ConfigProblem extends Error {
  readonly error: ConfigError;
  constructor(code: ConfigErrorCode, detail: Record<string, unknown> = {}) {
    super(`${code}: ${JSON.stringify(detail)}`);
    this.error = { code, detail };
  }
}

export function checkNumber(value: unknown, where: string, { min = -Infinity, max = Infinity } = {}): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) {
    throw new ConfigProblem("invalid-number", { where, value, min, max });
  }
  return value;
}
