// The gallery's server data: query keys, and the action each query or change calls.
import { queryOptions } from "@tanstack/react-query";
import { actions } from "astro:actions";
import type { ViewRef } from "./types.ts";

export const referencesQuery = queryOptions({
  queryKey: ["references"],
  queryFn: () => actions.references.orThrow(),
});

export const galleryQuery = (system: string) =>
  queryOptions({
    queryKey: ["gallery", system],
    queryFn: () => actions.gallery.orThrow({ system }),
  });

/** A view's drawing: whole, or as a `sample`, what its tile shows. The gallery asks for a tile's once it scrolls near,
 *  and the system's files only change through a commit, which reloads the page. */
export const viewQuery = (ref: ViewRef, sample = false) =>
  queryOptions({
    queryKey: ["gallery", ref.system, ref.kind, ref.name, sample ? "sample" : "whole"],
    queryFn: () =>
      actions.view.orThrow({
        system: ref.system,
        kind: ref.kind,
        name: ref.name,
        sample,
      }),
  });

export const { addReference, removeReference, resetReferences } = actions;
