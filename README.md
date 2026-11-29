# Chess360

Free and open-source chess app for Android and iOS (React Native + Expo), with a planned .NET 10 backend for online play.

**Current milestone (M1): offline chess against Stockfish** — complete rules, 8 difficulty levels, clocks,
move history, persistence, game review with on-device engine analysis.

| Path | Content |
| --- | --- |
| [`mobile/`](mobile/) | Expo SDK 58 app (TypeScript strict, Expo Router) |
| [`docs/ETAT_AVANCEMENT.md`](docs/ETAT_AVANCEMENT.md) | État d'avancement et guide de reprise (FR) |
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | MVP scope, phased roadmap and current status |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Architecture, decisions (ADRs), planned backend and multiplayer design |
| [`docs/LICENSING.md`](docs/LICENSING.md) | Licence decision (GPL-3.0-or-later) and dependency audit |

`backend/` does not exist yet: it is Phase 6 and intentionally not started before the offline game is stable.

## Quick start

Requirements: Node.js 20+ (tested with 24.12), npm 11. For devices: Expo Go is **not** sufficient
(see below); use a development build or the web preview.

```bash
cd mobile
npm install
npm test            # Jest: rules, clocks, engine protocol, board, stores
npm run typecheck   # tsc --noEmit (strict)
npx expo start      # dev server; press "w" for the web preview
```

Run on a device or emulator (requires Android Studio / Xcode, or EAS):

```bash
npx expo run:android     # or: npx expo run:ios (macOS)
# or in the cloud:
npx eas-cli@latest build --profile development --platform android
```

`react-native-webview` is a native module; Expo Go may not ship the exact version this project uses,
so a development build is the supported way to run on devices. The web preview runs the same engine in an iframe.

## Engine asset

The Stockfish engine is shipped as `mobile/assets/engine/stockfish-host.html`, generated from the vendored
Stockfish.js build in `mobile/vendor/stockfish/`:

```bash
npm run build:engine
```

Re-run it only when updating the engine (see docs/LICENSING.md for the update procedure).

## Licence

Chess360 is free software, released under the **GNU General Public License v3.0 or later** — see [`LICENSE`](LICENSE).
It bundles [Stockfish](https://stockfishchess.org) (GPLv3); third-party licences are listed in
[`docs/LICENSING.md`](docs/LICENSING.md).
