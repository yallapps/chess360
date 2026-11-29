# Dependencies and licensing

_Audit date: 2026-10-27. Versions are the ones installed in `mobile/package-lock.json`._

## Decision (2026-11-29): Chess360 is free software under GPL-3.0-or-later

The app bundles **Stockfish 19 (Stockfish.js build by Nathan Rugg), licensed GPL-3.0**
(`mobile/vendor/stockfish/Copying.txt`). Distributing a binary that contains GPLv3 code requires providing the
corresponding source under GPLv3. Chess360 therefore adopts **GPL-3.0-or-later** for all of its own code and
original assets (option 1 of the earlier audit, as Lichess's mobile app does).

What this means in practice:

- `LICENSE` (repository root) holds the full GPLv3 text; `mobile/package.json` declares `GPL-3.0-or-later`.
- Every distributed build (APK, store build) must point to its source: Settings → About shows the licence notice
  and a link to https://github.com/yallapps/chess360. Tag each released version in git so the exact source of a
  binary can be found.
- The repository must be public before (or at the same time as) any public binary.
- Third-party code keeps its own licence (table below); all of it is GPLv3-compatible (MIT, BSD, Apache-2.0).
- Monetisation (paid app, subscriptions, services) remains allowed; others may also redistribute the code.
- **iOS App Store**: the store's terms have historically been considered incompatible with GPL distribution
  (VLC was removed in 2011 after a complaint). As the copyright holder of our own code we can ship it, but
  Stockfish's authors could object. Check current practice (other GPL chess apps on the App Store) before iOS release.
- External contributions: accepted under GPL-3.0-or-later (inbound = outbound). A CLA would be needed only to
  relicense later.

Alternatives considered and rejected: proprietary app with a server-side engine (breaks offline play), a
permissive-licence engine (much weaker), Stockfish as a separate download (legally uncertain).

## Runtime dependencies

| Package | Version | Licence | Notes |
| --- | --- | --- | --- |
| expo (+ expo-router, expo-asset, expo-audio, expo-file-system, expo-font, expo-haptics, expo-linking, expo-constants, expo-splash-screen, expo-status-bar) | SDK 58 | MIT | Installed with `npx expo install` for SDK compatibility |
| react / react-native / react-dom / react-native-web | 19.3 / 0.88 / 19.3 / 0.21 | MIT | |
| chess.js | 1.4.0 | BSD-2-Clause | Rules engine. Last release 2025-06; stable API, small surface |
| zustand | 5.0.16 | MIT | State + persistence. Actively maintained |
| react-native-webview | 14.0.1 | MIT | Hosts the engine. Its typings collapse to `never` under strict TS; re-typed in `EngineHost.tsx` |
| react-native-svg | 15.16.0 | MIT | Pieces and icons |
| @react-native-async-storage/async-storage | 2.2.0 | MIT | Local persistence |
| react-native-safe-area-context, react-native-screens | SDK 58 versions | MIT | Required by Expo Router |
| **Stockfish.js 19 lite single-threaded** (vendored, not an npm dependency) | 19.0.1 | **GPL-3.0** | See above. Files and SHA-256 below |

Dev: jest 30, jest-expo 58, @testing-library/react-native 14.1, test-renderer, typescript 6 (all MIT / Apache-2.0).

## Assets

| Asset | Source | Licence |
| --- | --- | --- |
| "Classic" pieces | Wikimedia Commons, `Chess_{k,q,r,b,n,p}{l,d}t45.svg` by Colin M.L. Burnett | Triple-licensed GFDL / BSD / GPL; used under **BSD** (attribution in Settings → About) |
| "Neo" pieces, UI icons | Original artwork in this repository | GPL-3.0-or-later |
| Sound effects (`mobile/assets/sounds/`) | Synthesized by `mobile/scripts/generate-sounds.mjs` | GPL-3.0-or-later |

## Vendored engine files

```
mobile/vendor/stockfish/stockfish-19-lite-single.js    sha256 ccb130d7ff29408531c47d859a49f91d59d4f482d05a53eb1a3231a4f624c91a
mobile/vendor/stockfish/stockfish-19-lite-single.wasm  sha256 ee4f115bdb2d32cadf96cada104a05b5ec257d7ad6f57582190b49bc71f096de
mobile/vendor/stockfish/Copying.txt                    sha256 0b383d5a63da644f628d99c33976ea6487ed89aaa59f0b3257992deac1171e6b
```

Taken from the `stockfish@19.0.1` npm package (`npm pack stockfish@19.0.1`, files under `package/bin/`).
The full package (≈160 MB with the 94 MB networks) is deliberately not a dependency.

**Updating the engine:** `npm pack stockfish@<version>` in a scratch folder, copy the
`stockfish-<v>-lite-single.{js,wasm}` and `Copying.txt` into `vendor/stockfish/`, update file names in
`scripts/build-engine-host.mjs`, run `npm run build:engine`, update the checksums above, then re-run the
engine tests and a manual game on each platform.

## Other risks

- **Native verification**: the WebView worker approach is verified in Chromium only (see ROADMAP).
  The WASM build requires iOS 16+ / Android System WebView with WebAssembly (all supported Android versions).
- **Expo Go**: may lag native module versions; use development builds.
- **Store policies**: an app that downloads executable code is restricted; the engine is bundled, not downloaded.
