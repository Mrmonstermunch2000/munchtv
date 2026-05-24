# Munch TV generic IPTV player source

This is the working source version for a generic bring-your-own-provider IPTV player.

## Best-fit hosted architecture

- Cloudflare Pages hosts the PWA frontend.
- Supabase handles auth, user accounts, tenant-aware sessions, and user data.
- User IPTV provider streams should play directly from the user's provider where possible. Do not proxy video through Cloudflare.
- Fly.io is reserved for the later full backend/subscription version.

## Current support

- User login through Supabase.
- User-entered IPTV provider details in Settings.
- Xtream Codes credential form: server URL, username, password.
- M3U playlist URL credential form.
- Live TV, movies, series, and categories UI.
- HLS.js player for live streams.
- Local Live TV favourites.
- Local recently watched Live TV.
- TV/Firestick-friendly focus outlines.
- Responsive mobile, desktop, and TV-style layout.
- PWA manifest and service worker.

## Important product boundary

Munch TV is a player only. It does not sell or include IPTV channels, playlists, movies, series, or credentials. Users must bring their own provider.

Premium subscriptions should unlock app features only: multiple IPTV accounts, favourites sync, parental controls, offline/catch-up tools where legal/provider-supported, no ads, and premium themes.

## Run locally

```bash
pnpm install
pnpm exec tsc --build lib/api-client-react --force
PORT=5173 BASE_PATH=/ pnpm --filter "./artifacts/munch-tv" run dev
```

On Windows PowerShell:

```powershell
$env:PORT='5173'
$env:BASE_PATH='/'
pnpm --filter "./artifacts/munch-tv" run dev
```

For local Supabase/API testing, also set:

```powershell
$env:SUPABASE_URL='https://your-project.supabase.co'
$env:SUPABASE_ANON_KEY='your-public-anon-key'
$env:API_BASE_URL='https://your-api.example.com'
$env:TENANT_ID='default'
```

## Build

```bash
PORT=5173 BASE_PATH=/ pnpm --filter "./artifacts/munch-tv" run build
```

The built frontend is emitted to:

```text
artifacts/munch-tv/dist/public
```

## Cloudflare Pages deploy

Use these Cloudflare Pages settings:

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

`API_BASE_URL` can stay empty for frontend-only smoke testing, but provider catalog endpoints need a hosted API for full live testing.

## Supabase setup

Create a Supabase project and configure:

- Auth providers: email/password first, then add social login later if wanted.
- Site URL: your Cloudflare Pages production URL.
- Redirect URLs: production URL, preview URL, and local dev URL.
- Tables: user profile, IPTV accounts, favourites, recently watched, parental controls, premium entitlement.
- Row Level Security: every user-owned table must filter by authenticated user id and tenant id.

Tenant-aware sessions are stored under:

```text
munch-tv:<tenant-id>:supabase-auth
```

The app resolves tenant by `?tenant=`, hostname first label, saved local tenant, `TENANT_ID`, then `default`.

## Live testing

1. Run local typecheck and build.
2. Deploy to Cloudflare Pages.
3. Add the deployed URL to Supabase Auth settings.
4. Create a test user and confirm refresh keeps the user logged in.
5. Add an Xtream Codes account and an M3U URL account owned by the test user.
6. Confirm Live TV categories, movies, series, playback, favourites, and recently watched.
7. Open the Cloudflare URL on Firestick Silk Browser or the Android WebView shell and verify remote focus and playback.
