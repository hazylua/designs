// Adding a view to the chat's references and taking it out, from a tile or from the view's own screen.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addReference, referencesQuery, removeReference } from "./queries.ts";
import { sameView } from "./rules.ts";
import type { ViewRef } from "./types.ts";

/** Whether the view is in the chat, and the change that adds it or takes it out. */
export function useInChat(view: ViewRef) {
  const client = useQueryClient();
  const refs = useQuery(referencesQuery);
  const inChat = (refs.data ?? []).some((r) => sameView(r, view));
  const ref: ViewRef = {
    system: view.system,
    kind: view.kind,
    name: view.name,
  };
  const toggle = useMutation({
    mutationFn: () => (inChat ? removeReference.orThrow(ref) : addReference.orThrow(ref)),
    onSuccess: (next: ViewRef[]) => client.setQueryData(referencesQuery.queryKey, next),
  });
  return { inChat, toggle, ready: Boolean(refs.data) };
}
