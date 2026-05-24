# Cloudflare Pages hosting

This version can be hosted as a static PWA on Cloudflare Pages and loaded on Fire TV products through a browser/WebView wrapper or direct URL.

## Build settings

Use these Cloudflare Pages build settings:

```text
Framework preset: None
Build command: pnpm install --frozen-lockfile && pnpm exec tsc --build lib/api-client-react --force && PORT=5173 BASE_PATH=/ pnpm --filter "./artifacts/munch-tv" run build
Build output directory: artifacts/munch-tv/dist/public
Root directory: /
```

Set these environment variables in Cloudflare Pages:

```text
BASE_PATH=/
PORT=5173
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-public-anon-key
API_BASE_URL=https://your-api.example.com
TENANT_ID=default
```

`API_BASE_URL` should point to the hosted API that proxies Xtream/M3U provider calls and stores user IPTV credentials. The static Cloudflare Pages site cannot run the existing Express API by itself.

## Tenant-aware sessions

Supabase sessions are persisted in local storage using a tenant-specific key:

```text
munch-tv:<tenant-id>:supabase-auth
```

Tenant resolution order:

1. `?tenant=tenant-slug` query parameter.
2. First label of a custom hostname, such as `tenant1.munchtv.example`.
3. Previously saved tenant in local storage.
4. `TENANT_ID` build variable.
5. `default`.

The latest decoded Supabase session id is also stored at:

```text
munch-tv:<tenant-id>:last-session
```

This keeps Fire TV/WebView sessions scoped per tenant and prevents one tenant login from overwriting another tenant's session on the same device.

## Fire TV URL use

For a third-party Fire TV install, the hosted Cloudflare URL is the web app URL the Android/WebView shell should load. Test with the exact production URL because Supabase redirect URLs, service workers, and tenant detection depend on the deployed origin.
