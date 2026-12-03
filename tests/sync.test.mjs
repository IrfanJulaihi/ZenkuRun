import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { createServer } from 'vite';
import { SignJWT, exportJWK, generateKeyPair } from 'jose';
import { chromium } from 'playwright-core';

test('owner-only auto-sync survives offline edits, conflicts, and deletes across browsers', { timeout: 60_000 }, async (t) => {
  process.env.VITE_LOCAL_SYNC = '1';
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  sql.exec(readFileSync('d1-schema.sql', 'utf8'));
  sql.exec("INSERT INTO activities (id,date,distance_km,duration_seconds,workout_type,effort) VALUES ('legacy','2026-12-01',5,1800,'easy',4)");
  const wrap = (query, args = []) => ({
    bind: (...values) => wrap(query, values),
    all: async () => ({ results: sql.prepare(query).all(...args) }),
    first: async () => sql.prepare(query).get(...args) ?? null,
    run: async () => ({ meta: { changes: Number(sql.prepare(query).run(...args).changes) } }),
  });
  const DB = {
    prepare: wrap,
    async batch(stmts) {
      sql.exec('BEGIN');
      try {
        const result = [];
        for (const stmt of stmts) result.push(await stmt.run());
        sql.exec('COMMIT');
        return result;
      } catch (error) {
        sql.exec('ROLLBACK'); throw error;
      }
    },
  };
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const owner = 'runner@example.test';
  const aud = 'test-audience';
  const iss = 'https://fixture.cloudflareaccess.com';
  const jwk = { ...await exportJWK(publicKey), kid: 'local-test-key', alg: 'RS256', use: 'sig' };
  const sign = (email, audience = aud) => new SignJWT({ email }).setProtectedHeader({ alg: 'RS256', kid: jwk.kid })
    .setIssuer(iss).setAudience(audience).setSubject(email).setIssuedAt().setExpirationTime('5m').sign(privateKey);
  const token = await sign(owner);
  const foreignToken = await sign('someone@example.test');
  const wrongAudience = await sign(owner, 'other-audience');
  const env = { DB, CF_ACCESS_TEAM_DOMAIN: iss, CF_ACCESS_AUD: aud, SYNC_OWNER_EMAIL: owner };
  const liveFetch = globalThis.fetch;
  globalThis.fetch = (url, ...args) => String(url) === iss + '/cdn-cgi/access/certs'
    ? Promise.resolve(Response.json({ keys: [jwk] })) : liveFetch(url, ...args);
  t.after(() => { globalThis.fetch = liveFetch; });
  let api;
  const vite = await createServer({
    server: { host: '127.0.0.1', port: 0 },
    optimizeDeps: { noDiscovery: true, include: ['react', 'react-dom/client', 'react/jsx-dev-runtime', 'lucide-react'] },
    plugins: [{
      name: 'sync-test-fixture',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url !== '/api/sync') return next();
          const headers = new Headers(req.headers);
          // Test harness only: mimic Cloudflare Access on authenticated browser contexts.
          if (headers.get('cookie')?.includes('fake-test-access=1')) headers.set('Cf-Access-Jwt-Assertion', token);
          const init = { method: req.method, headers };
          if (req.method === 'POST') Object.assign(init, { body: Readable.toWeb(req), duplex: 'half' });
          api(new Request(`http://${headers.get('host')}/api/sync`, init), env).then(async r => {
            res.writeHead(r.status, Object.fromEntries(r.headers));
            res.end(await r.text());
          }).catch(err => { res.statusCode = 500; res.end(String(err)); });
        });
      },
    }],
  });
  t.after(() => vite.close());
  ({ handleSync: api } = await vite.ssrLoadModule('/src/server/sync.ts'));
  await vite.listen();
  const origin = `http://127.0.0.1:${vite.httpServer.address().port}`;
  const direct = (jwt, method = 'GET', changes, source = origin) => api(new Request(origin + '/api/sync', {
    method, headers: {
      ...(jwt ? { 'Cf-Access-Jwt-Assertion': jwt } : {}),
      ...(method === 'POST' ? { Origin: source, 'Content-Type': 'application/json' } : {}),
    },
    ...(changes ? { body: JSON.stringify(changes) } : {}),
  }), env);
  assert.equal((await direct(null)).status, 403);
  assert.equal((await direct(foreignToken)).status, 403);
  assert.equal((await direct(wrongAudience)).status, 403);
  assert.equal((await direct(token, 'POST', [{key:'x',base:0,value:{}}], 'https://outside.test')).status, 403);
  let serverData = await (await direct(token)).json();
  assert.equal(serverData.records[0].value.distanceKm, 5);
  assert.match((await direct(token)).headers.get('Cache-Control'), /no-store/);

  const getCloud = async id => (await (await direct(token)).json()).records.find(r => r.key === 'activities:' + id);
  const apply = async c => (await (await direct(token,'POST',[c])).json());
  const legacy = await getCloud('legacy');
  const edited = { ...legacy.value, distanceKm: 6 };
  await apply({ ...legacy, base: legacy.revision, value: edited });
  assert.deepEqual((await apply({key:legacy.key, base:legacy.revision, value:legacy.value})).conflicts, [legacy.key]);
  assert.equal((await getCloud('legacy')).value.distanceKm, 6);
  assert.equal((await direct(token,'POST',[{key:'activities:wrong',base:0,value:{id:'other'}}])).status,400);

  const browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), args: ['--no-sandbox'] });
  t.after(() => browser.close());
  async function device(isMobile) {
    const context = await browser.newContext({
      serviceWorkers: 'block', isMobile, hasTouch: isMobile,
      viewport: isMobile ? { width: 390, height: 844 } : { width: 1250, height: 900 },
    });
    await context.addCookies([{ url: origin, name:'fake-test-access',value:'1' }]);
    const page = await context.newPage();
    if (process.env.SYNC_TEST_DEBUG) { page.on('console', m => console.log('browser:', m.type(), m.text())); page.on('pageerror', e => console.log('pageerror:', e)); page.on('response', async r => { if (r.url().endsWith('/api/sync')) console.log(r.request().method(), r.status(), await r.text()); }); }
    await page.goto(origin);
    await page.waitForFunction(() => !!JSON.parse(localStorage.getItem('zenkurun_activities_v1') || '[]').find(run => run.id === 'legacy'));
    return { context, page };
  }
  const mobile = await device(true);
  const desktop = await device(false);
  const runs = page => page.evaluate(() => JSON.parse(localStorage.getItem('zenkurun_activities_v1') || '[]'));
  const waitRun = (page, distance) => page.waitForFunction(km =>
    JSON.parse(localStorage.getItem('zenkurun_activities_v1') || '[]').some(r => r.distanceKm === km), distance);
  const wake = page => page.evaluate(() => window.dispatchEvent(new Event('focus')));
  async function logRun(page, km) {
    await page.getByRole('button', {name:'Log Run', exact:true}).first().click();
    await page.getByPlaceholder('e.g. 10.50').fill(String(km));
    await page.getByPlaceholder('00', { exact:true }).first().fill('29');
    await page.getByRole('button', {name:'Log Activity', exact:true}).click();
    await waitRun(page, km);
  }
  // The actual mobile entry point: save a run with no sync buttons or file transfer.
  const pushed = mobile.page.waitForResponse(r => r.url().endsWith('/api/sync') && r.request().method() === 'POST');
  await Promise.all([pushed, logRun(mobile.page, 7.32)]);
  { const res = await pushed; assert.ok(res.ok(), await res.text()); }
  const run = (await runs(mobile.page)).find(r => r.distanceKm === 7.32);
  await wake(desktop.page);
  await waitRun(desktop.page, 7.32);
  await desktop.page.getByRole('button', {name:'Sync & backups'}).click();
  assert.equal(await desktop.page.getByRole('button',{name:/upload local|download d1/i}).count(),0);
  await desktop.page.getByRole('button',{name:'Done',exact:true}).click();

  await mobile.context.setOffline(true);
  await logRun(mobile.page, 8.54);
  const offlineRun = (await runs(mobile.page)).find(r => r.distanceKm === 8.54);
  assert.equal(await getCloud(offlineRun.id), undefined);
  const reconnected = mobile.page.waitForResponse(r => r.url().endsWith('/api/sync') && r.request().method() === 'POST');
  await mobile.context.setOffline(false);
  { const res = await reconnected; assert.ok(res.ok(), await res.text()); }
  await wake(desktop.page);
  await waitRun(desktop.page, 8.54);

  const prior = await getCloud(run.id);
  const deletion = await apply({key:prior.key,base:prior.revision,value:null});
  assert.deepEqual(deletion.conflicts, []);
  await wake(desktop.page);
  await desktop.page.waitForFunction(id => !JSON.parse(localStorage.getItem('zenkurun_activities_v1') || '[]').some(r => r.id === id), run.id);
  const stale = await apply({key:prior.key,base:prior.revision,value:prior.value});
  assert.deepEqual(stale.conflicts, [prior.key]);
  assert.equal((await getCloud(run.id)).value, null);
});
