# ZenkuRun

A personal run log and training planner. Runs, recovery check-ins, shoes, the weekly plan, and goal settings are saved locally first. On the private hosted app, edits sync automatically in the foreground and retry on reconnect. Reopen or return to the app on another device to fetch changes; there are no routine upload/download buttons. JSON backup and import remain under **Sync & backups**.

## Cloudflare setup

1. Use the existing ZenkuRun D1 database, bound as `DB`. If using the Worker configuration, set `database_id` to the actual D1 ID through your deployment configuration. For a new database use `d1-schema.sql`; for an existing one keep the legacy tables and back them up before the first deployment.
2. Protect the ZenkuRun hostname with an owner-only [Cloudflare Access self-hosted application](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/). Use the same private URL on each device. Set these server-side values in the deployment (not in Vite's public environment):
   - `CF_ACCESS_TEAM_DOMAIN`: your full `https://<team>.cloudflareaccess.com` issuer.
   - `CF_ACCESS_AUD`: your ZenkuRun Access application's audience.
   - `SYNC_OWNER_EMAIL`: the only signed-in email permitted to access the sync store.
3. Deploy code and configuration together. Confirm anonymous sync requests are denied, then sign in on both devices and check that a test run saved on one appears on the other. Do not enable syncing on an unprotected hostname or point a preview at the live database for unreviewed testing.

The first authorized sync copies existing D1 records to the new revisioned store without removing old tables. Existing browser-only records are sent automatically; a record already in the cloud is not overwritten by a stale first-time copy. Subsequent same-record conflicts use the first accepted edit, with the other device's version retained in its JSON backup. Deletion markers keep offline stale copies from restoring deleted records.

## Development

Use Node 22.13+ (or Node 24), then run:

```sh
npm ci
npm run build
npx playwright-core install chromium --only-shell
npm run test:sync
```

The integration test uses isolated mobile/desktop browser contexts, test-only Access signing keys, and an in-memory SQLite database. It does not call a real Cloudflare account. Set `CHROMIUM_PATH` if using an existing Chromium executable.
