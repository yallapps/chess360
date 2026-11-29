# Chess360 — scope, roadmap and status

_Last updated: 2026-10-27_

## Starting point

The repository was empty. The app was scaffolded with `create-expo-app` (Expo SDK 58, React Native 0.88,
React 19.3, TypeScript 6) and built incrementally.

## MVP scope (Milestone 1 — offline)

In scope:

- Complete, library-enforced chess rules (chess.js): legal moves, check/mate, stalemate, castling,
  en passant, promotion with piece choice, insufficient material, threefold (claim) and fivefold (automatic),
  50-move (claim) and 75-move (automatic) rules, resignation, draw offers, take-backs, FEN start positions,
  PGN export and import.
- Play against Stockfish 19 (on-device WASM), 8 difficulty levels, 3 thinking-time settings.
- Pass-and-play on one device.
- Clocks (6 presets, Fischer increment), flag-fall incl. "timeout vs insufficient material".
- Interactive board: tap and drag, animated moves, legal-move hints, last-move and check highlight,
  coordinates, flip, captured pieces + material balance, haptics, 4 board themes, 2 piece sets,
  light/dark/system theme, screen-reader square mode.
- Persistence: active game survives app restarts; finished games archived with PGN.
- Game review: move navigation, per-position Stockfish evaluation, eval bar, inaccuracy/mistake/blunder flags.
- Profile statistics derived from local history.

Out of scope for M1 (explicit placeholders in the app): daily puzzles, lessons, premium, accounts,
online play. No network calls are made by the app.

## Phases

| Phase | Content | Status |
| --- | --- | --- |
| 1 | Project setup, design system, navigation | **Done** |
| 2 | Interactive board, complete rules | **Done** |
| 3 | Offline game vs Stockfish | **Done** (verified on web/Chromium; native device test pending, see below) |
| 4 | Clocks, results, history, persistence | **Done** |
| 5 | Puzzles, lessons, basic statistics | Statistics done; puzzles and lessons are placeholders |
| 6 | .NET 10 backend + authentication | Designed (ARCHITECTURE.md), not started |
| 7 | Online multiplayer + matchmaking | Designed, not started |
| 8 | Premium, analytics, production readiness | Not started |

## Verification performed for M1

- `npm run typecheck`: passes (strict, `noUncheckedIndexedAccess`).
- `npm test`: 8 suites, 75 tests pass (rules, clocks, game state, UCI client incl. cancellation, board model,
  board component, stores).
- `npx expo-doctor`: 20/20 checks.
- `npx expo export --platform android --platform web`: both bundles build (Android Hermes bytecode).
- Automated browser run of the web build (headless Chrome via DevTools protocol): onboarding → quick game →
  tap move → Stockfish reply → drag-and-drop move → reply → resign → result dialog → review → full engine
  analysis → settings theme switch. No console errors.

## Known gaps and next steps

1. **Native device test pending.** The engine runs in a WebView Web Worker. It was verified in Chromium
   (same engine as Android System WebView) but not yet on a physical Android device or on iOS
   (WKWebView, iOS 16+ required by the WASM build). First action: `npx expo run:android` / `run:ios`,
   play a game, run an analysis, background/foreground the app during a timed game.
2. **Licensing decision required before any store release** — Stockfish is GPLv3 (docs/LICENSING.md).
3. Difficulty levels are not calibrated against human ratings. Plan: self-play matches between levels and
   against rated engines (e.g. cutechess-cli) to publish honest strength estimates.
4. Engine draw-offer policy is heuristic (accepts when its own eval ≤ −1.5 or level after move 30).
5. ~~Sound effects~~ — done: `expo-audio` + procedurally generated sounds (`scripts/generate-sounds.mjs`).
6. ~~UI strings are English only~~ — done: English + French (`src/i18n/`, typed catalogs). chess.js error messages and PGN headers stay English.
7. Phase 5: puzzle set (Lichess puzzle database is CC0) verified with Stockfish; lesson content.
8. Git: `create-expo-app` initialised a repository inside `mobile/`. Move it to the root before adding `backend/`.
