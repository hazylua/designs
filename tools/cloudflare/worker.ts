// The Worker behind hazylua.dev/designs/*. Static files from dist/ answer everything except the palette generator's
// API and MCP routes, which run its own fetch handler. `run_worker_first` in wrangler.jsonc sends only those paths
// here; every other request is served from the assets without running this code.
import { respondToServerRoute } from "../palette-generator/src/app/server.ts";

type Env = { ASSETS: { fetch: (request: Request) => Promise<Response> } };

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return (await respondToServerRoute(request)) ?? env.ASSETS.fetch(request);
  },
};
