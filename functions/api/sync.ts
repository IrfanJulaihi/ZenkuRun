import { handleSync, type SyncEnv } from '../../src/server/sync';

export const onRequest = ({ request, env }: { request: Request; env: SyncEnv }) => handleSync(request, env);
