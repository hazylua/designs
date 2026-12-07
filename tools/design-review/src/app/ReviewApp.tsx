// The screen's one island: the text catalog and the server-data cache around whichever screen the page shows.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { I18nextProvider } from "react-i18next";
import { Gallery } from "../gallery/ui.ts";
import { Home, SessionScreen } from "../sessions/ui.ts";
import { createI18n } from "./i18n.ts";

export type Screen = { name: "home" } | { name: "session"; id: string } | { name: "gallery"; systems: string[] };

export function ReviewApp({ screen, locale }: { screen: Screen; locale: string }) {
  const [i18n] = useState(() => createI18n(locale));
  // A local tool reads its own files: data is fresh until something changes it, and a failure is shown, not retried.
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false, refetchOnWindowFocus: false } } }));
  return (
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={client}>
        {screen.name === "home" ? <Home /> : screen.name === "gallery" ? <Gallery systems={screen.systems} /> : <SessionScreen id={screen.id} />}
      </QueryClientProvider>
    </I18nextProvider>
  );
}
