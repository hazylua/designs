// The five tones and the load thresholds, in a plain module with no UI framework.

/** Chip, Delta, Stat, Meter, Notice, rails and `data-glow` take these names and no others. */
export const TONES = ["neutral", "accent", "success", "warning", "danger"];

/** Load thresholds (fractions of max), also the Meter's tick marks: 75% warns, 90% is critical. */
export const LOAD_MARKS = [0.75, 0.9];

/** The one comparator for load-like ratios. `base` is `accent` because a meter under its thresholds is a proportion, not a state; pass `success` where low means healthy. */
export const loadTone = (ratio, base = "accent") => (ratio >= LOAD_MARKS[1] ? "danger" : ratio >= LOAD_MARKS[0] ? "warning" : base);
