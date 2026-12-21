import { respondToServerRoute } from "../palette-generator/src/app/server.ts";

type Env = { ASSETS: { fetch: (request: Request) => Promise<Response> } };

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return (await respondToServerRoute(request)) ?? env.ASSETS.fetch(request);
  },
};
