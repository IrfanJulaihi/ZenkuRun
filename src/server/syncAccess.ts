import { createRemoteJWKSet, jwtVerify } from 'jose';

export interface SyncAccessEnv {
  CF_ACCESS_TEAM_DOMAIN?: string;
  CF_ACCESS_AUD?: string;
  SYNC_OWNER_EMAIL?: string;
}
const keys = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

export async function hasSyncAccess(request: Request, env: SyncAccessEnv): Promise<boolean> {
  const issuer = env.CF_ACCESS_TEAM_DOMAIN?.trim().replace(/\/$/, '');
  const audience = env.CF_ACCESS_AUD?.trim();
  const owner = env.SYNC_OWNER_EMAIL?.trim().toLowerCase();
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  // Fail closed unless an owner-only Access application is configured.
  if (!issuer?.match(/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/i) || !audience || !owner || !token) return false;
  let jwks = keys.get(issuer);
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL('/cdn-cgi/access/certs', issuer));
    keys.set(issuer, jwks);
  }
  try {
    const { payload } = await jwtVerify(token, jwks, {
      issuer, audience, algorithms: ['RS256'], requiredClaims: ['exp', 'sub', 'email'],
    });
    return typeof payload.email === 'string' && payload.email.toLowerCase() === owner;
  } catch {
    return false;
  }
}
