import { handleSync, type SyncEnv } from './server/sync';

export interface Env extends SyncEnv {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const pathname = new URL(request.url).pathname;
    if (pathname === '/api/sync' || pathname.startsWith('/api/sync/')) return handleSync(request, env);
    return env.ASSETS.fetch(request);
  },
};
