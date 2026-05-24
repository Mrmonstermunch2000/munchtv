# PWABuilder packaging notes

## Build URL

PWABuilder must scan the deployed HTTPS URL, not a local preview URL. Deploy the built app from `dist/public`, then enter that production URL at:

https://www.pwabuilder.com/

## Required environment

Set these when building the deployed web app:

```bash
PORT=5173
BASE_PATH=/
SUPABASE_URL=<production supabase url>
SUPABASE_ANON_KEY=<production anon key>
```

If the app is deployed under a subpath, set `BASE_PATH` to that path with a trailing slash, for example `/munch-tv/`.

## Android package

PWABuilder uses a Trusted Web Activity for Android. Use a stable package id, for example:

```text
tv.munch.app
```

After PWABuilder generates the Android package, create this file on the deployed site:

```text
/.well-known/assetlinks.json
```

Use `public/.well-known/assetlinks.example.json` as the starting point. Replace:

- `package_name` with the exact Android package id from PWABuilder.
- `sha256_cert_fingerprints` with the SHA-256 certificate fingerprint from PWABuilder for testing, or from Google Play App Signing for the Play Store release.

The final deployed file must be valid JSON and reachable at:

```text
https://your-domain.example/.well-known/assetlinks.json
```

If Digital Asset Links is wrong or missing, Android can show a browser address bar instead of launching as a fully trusted app.

## Current PWA checklist

- Manifest: `public/manifest.json`
- Service worker: `public/sw.js`
- Icons: `public/icon-192.png`, `public/icon-512.png`, `public/icons/*`
- App shell build: `pnpm --filter "./artifacts/munch-tv" run build`

## Fire TV note

For Fire TV, start from the Android package, then test remote-control navigation and video playback on actual hardware. Fire TV may need Android TV leanback metadata and remote-friendly focus handling in the generated native project before Amazon Appstore submission.

## Store positioning

Munch TV should be listed as a generic IPTV player. Do not describe the app as selling or bundling channels, playlists, movies, series, or IPTV credentials. Users must bring their own provider login or M3U playlist URL.
