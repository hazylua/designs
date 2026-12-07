// The gallery: every view a system can draw on its own (each component, and each example screen), and the views the
// person put in the chat's context as references for what they ask next.

/** What the gallery draws: a component with its variants and states, or a whole screen from the system's examples. */
export const VIEW_KINDS = ["component", "screen"] as const;
export type ViewKind = (typeof VIEW_KINDS)[number];

/** A view by name: what the chat keeps as a reference and a session records. */
export type ViewRef = { system: string; kind: ViewKind; name: string };

/** A view as the gallery lists it: its file in the repository and the description the file gives. */
export type GalleryView = ViewRef & { file: string; description: string };

export type Gallery = { system: string; version: string; views: GalleryView[] };

/** Why a gallery action was refused. Each code has a message, gallery.error.<code>, in the tool's catalog. */
export type GalleryError = { code: "not-a-system"; system: string } | { code: "not-a-view"; kind: ViewKind; name: string };
