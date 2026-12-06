import type { z } from "zod";

/** A Zod error as sentences, each led by where in the input it is ("candidates.a.by: ..."). */
export const issuesOf = (error: z.ZodError): string[] => error.issues.map((i) => (i.path.length ? `${i.path.map(String).join(".")}: ${i.message}` : i.message));
