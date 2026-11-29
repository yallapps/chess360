# Chess360 — architecture

## 1. Mobile app (`mobile/`)

```
src/
  app/                 Expo Router routes (screens only)
    (tabs)/            Home, Learn, Profile, Settings
    play/setup.tsx     Game mode + options
    play/game.tsx      Game screen
    games/             History list, review & analysis ([id].tsx)
    onboarding.tsx, premium.tsx
  domain/              Pure TypeScript, no React / RN imports — fully unit-tested
    chess/rules.ts     chess.js wrapper: moves, status, draw claims, PGN/FEN
    chess/clock.ts     Timestamp-based chess clock
    chess/material.ts  Captures and material balance
    game/gameState.ts  Immutable game model + transitions (move, resign, draw, takeback, flag)
  engine/              Stockfish integration
    EngineClient.ts    UCI protocol client: FIFO request tracking, cancellation, timeouts
    uci.ts             UCI line parsing, score helpers
    difficulty.ts      Levels and time budgets
    host/              WebView (native) / iframe (web) hosting the engine worker
    EngineProvider.tsx Single engine instance, lifecycle, restart
  features/            UI features (board, game, analysis)
  state/               zustand stores persisted to AsyncStorage (settings, active game, history)
  ui/                  Design system: tokens, theme provider, components, haptics
```

Data flow: screens read zustand stores; stores call pure `domain/` transitions; the computer opponent
(`features/game/useComputerOpponent.ts`) observes the store and calls `EngineClient`, then applies the
engine's move through the same `move()` action as the human. The board is a pure view: it receives a FEN
and emits `{from, to, promotion}`.

### Invariants

- **No illegal move can reach the game state.** Every move (human, engine, replay, PGN) goes through
  `tryMove()` → chess.js. The engine's move is rejected and reported if it is ever illegal.
- **No move after the game ends.** `applyMove` refuses moves when `outcome` is set or a flag has fallen.
- **No stale engine move.** Each search is bound to the FEN it was started for; it is aborted when the
  position changes, its `bestmove` is discarded by the client, and the store FEN is re-checked before applying.
- **The UI thread never blocks on the engine.** Stockfish runs in a Web Worker inside a WebView process.

## 2. Architecture decisions

### ADR-001 — Expo (managed, CNG) + Expo Router
Expo is React Native's recommended framework; SDK 58 is current. Native folders are generated
(`npx expo prebuild`), never edited. Expo Router gives typed, file-based routes.

### ADR-002 — chess.js for rules
BSD-2-Clause, mature, TypeScript types. We never implement legality ourselves. On top of it we add what
chess.js leaves to the app: fivefold / 75-move automatic draws vs threefold / 50-move claims, and flag-fall
adjudication with insufficient mating material.

### ADR-003 — Stockfish.js "lite single-threaded" WASM in a WebView worker
Options considered:

| Option | Verdict |
| --- | --- |
| Native module (C++ Stockfish via JSI/NDK) | Strongest, but requires maintaining native builds for 2 platforms; revisit later |
| `stockfish` npm full build (≈94 MB, multithreaded) | Too large; needs cross-origin isolation |
| **Lite single-threaded WASM (≈1.8 MB) in WebView Web Worker** | **Chosen**: small, no special headers, runs off the JS thread, same code on web |
| ASM.js build | Slower and weaker, larger; fallback only |
| Server-side engine | Requires network; violates "offline first"; may be used later for premium deep analysis |

The engine JS and WASM are inlined into one HTML asset (`scripts/build-engine-host.mjs`) so it loads from a
string with no file-URL permissions. The worker's WASM fetch is intercepted and served from memory.
The lite network is weaker than full Stockfish but far stronger than any human; this does not limit M1.

### ADR-004 — zustand + AsyncStorage
Small API, selector-based subscriptions, built-in persistence. Domain logic stays in pure functions so the
store is a thin shell. AsyncStorage is enough for M1 volumes (≤300 archived games). If history grows or
needs querying, migrate to `expo-sqlite`.

### ADR-005 — Board built in-house (react-native-svg + RN Animated)
Existing RN chessboard packages are either unmaintained or depend on gesture/animation stacks we do not
otherwise need. The custom board (~400 lines) gives full control over look, animation, drag-and-drop,
promotion UI and accessibility. Pieces have stable identities, so castling, en passant and take-backs animate.

### ADR-006 — No network, no auth in the offline game
The offline experience never depends on the backend. Accounts will be optional and additive.

## 3. Backend plan (Phase 6 — not implemented)

.NET 10 Web API, Clean Architecture:

```
backend/
  src/Chess360.Domain/          Entities, value objects, domain rules (no dependencies)
  src/Chess360.Application/     Use cases (CQRS handlers), validation (FluentValidation), interfaces
  src/Chess360.Infrastructure/  EF Core (PostgreSQL / Npgsql), Redis, identity, external services
  src/Chess360.Api/             Minimal APIs / controllers, SignalR hubs, OpenAPI, ProblemDetails
  tests/                        xUnit unit tests + integration tests (WebApplicationFactory + Testcontainers PostgreSQL)
```

Entities: `User`, `Game` (FENs, PGN, time control, status, result, termination), `GameMove` (ply, UCI, SAN,
FEN after, clock remaining, server timestamp), `PlayerStats`, `Rating` (Glicko-2 per time-control category,
with history), `Puzzle` (FEN, solution, rating, themes), `Subscription` (store, product, status, expiry,
last verified receipt).

Cross-cutting: Serilog structured logging, global exception handler → RFC 9457 ProblemDetails, API versioning
(`/api/v1`), options validated at startup, secrets in user-secrets / environment / Key Vault (never in git),
JWT access tokens (short-lived) + rotating refresh tokens stored hashed; on the device tokens live in
`expo-secure-store`.

Server-side move validation needs a chess rules library in .NET (candidates: Gera.Chess, ChessDotNet —
licence and maintenance to verify at Phase 6) or a small service running chess.js; the decision will be an ADR.

## 4. Multiplayer design (Phase 7 — not implemented)

- **Authority**: the server holds the game state. Clients send move intents
  (`MakeMove(gameId, uci, clientMoveId)`); the server validates legality, turn, and game status, appends the
  move, updates clocks with server timestamps, and broadcasts. Results and rating changes are computed only
  on the server.
- **SignalR hub** per game group; messages carry a monotonic `ply` so clients detect gaps and resync.
- **Clocks**: server is the source of truth; clients render `remaining - (now - serverSentAt + offset)` with
  an RTT-based offset; lag compensation capped per move.
- **Reconnection**: client rejoins with last known ply and receives a full snapshot; a disconnect timer
  (e.g. 60 s) ends the game as abandoned, claimed by the opponent.
- **Matchmaking**: Redis-backed queue per time control and rating band, widening over time; private games via
  invite codes / deep links (`chess360://`).
- **Anti-cheat (basic)**: server-side legality and timing checks, rate limiting, engine-correlation analysis
  run asynchronously on finished rated games, reports + manual review. No client-side trust.

## 5. Monetisation readiness (Phase 8)

Feature gating will read an entitlement from the backend; the backend validates App Store / Play receipts
(server notifications) — the client never grants itself premium. No payment or ad SDK is included today.
