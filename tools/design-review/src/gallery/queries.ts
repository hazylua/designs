// The gallery's server data: query keys, and the action each query or change calls.
import { queryOptions } from "@tanstack/react-query";
import { actions } from "astro:actions";
import type { ViewRef } from "./types.ts";

export const referencesQuery = queryOptions({ queryKey: ["references"], queryFn: () => actions.references.orThrow() });

export const galleryQuery = (system: string) => queryOptions({ queryKey: ["gallery", system], queryFn: () => actions.gallery.orThrow({ system }) });

/** A view's drawing. The gallery asks for it once the view scrolls near, and the system's files only change through
 *  a commit, which reloads the page. */
export const viewQuery = (ref: ViewRef) =>
  queryOptions({
    queryKey: ["gallery", ref.system, ref.kind, ref.name],
    queryFn: () => actions.view.orThrow({ system: ref.system, kind: ref.kind, name: ref.name }),
  });

export const { addReference, removeReference, resetReferences } = actions;
