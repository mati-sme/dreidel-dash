# Dreidel Dash (סביבון זהב)

Hanukkah collection game for two iPads, in Hebrew (RTL). Collect the 7 Hanukkah things (dreidel, sufganiya, menorah, candle, oil jug, gold coin, coin) in 45-second rounds. A red ring means a big dreidel is about to land there: if it lands on you, you are out for the round. Collecting all 7 types lights the menorah (+5).

Play: https://mati-sme.github.io/dreidel-dash/

## Modes
- One player. Drag a finger anywhere (invisible floating joystick).
- Two players on one screen: left half of the screen drives blue, right half drives gold.
- Two iPads: one taps "שני אייפדים" > "פותחים חדר" and gets a 4-digit code; the other taps "שני אייפדים" > "מצטרפים לחדר" and types it (or opens `?room=1234`). The host starts the round. Both see the same items, dreidels and shared 7-item set in real time.

## Tech
Vanilla JS and canvas, no build. Art is drawn in code (paper-cut sticker style). `js/game.js` is the simulation (host-authoritative; each player's own position is client-side so moving feels instant). Online play uses Supabase Realtime *broadcast* channels (`dd-<code>`), with no tables and no login. The anon/publishable key in `js/config.js` is public by design. The existing Cloudflare `party-games` Worker could not be extended because the Cloudflare connector was signed out when this was built.
PWA: `manifest.webmanifest`, `apple-touch-icon`, service worker (`sw.js`, bump `CACHE` on every release) so one-player and same-screen play work offline after the first load.

## Tests
`test/e2e.mjs` (Playwright-core + Chrome, iPad viewport, touch emulation): `URL=http://127.0.0.1:8893/ node test/e2e.mjs`.
