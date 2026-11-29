# Chess360 — état d'avancement et guide de reprise

_Dernière mise à jour : 2026-11-29_

Ce document résume tout ce qui a été fait jusqu'ici et explique comment reprendre le développement.
Les documents de référence détaillés (en anglais) restent :

| Document | Contenu |
| --- | --- |
| [`README.md`](../README.md) | Démarrage rapide |
| [`ROADMAP.md`](ROADMAP.md) | Périmètre MVP, phases, vérifications |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | Architecture, décisions (ADR), plan backend et multijoueur |
| [`LICENSING.md`](LICENSING.md) | Audit des dépendances et des licences |

---

## 1. Résumé en une minute

- **Jalon 1 (phases 1 à 4) terminé** : partie d'échecs hors ligne contre Stockfish, jouable de bout en bout.
- **Vérifié** sur la version web (Chromium) : TypeScript strict OK, 75 tests Jest OK, `expo-doctor` 20/20,
  compilation Android et web OK, parcours complet automatisé dans Chrome sans erreur.
- **Pas encore vérifié** : exécution sur un vrai téléphone Android ou iOS.
- **Bloquant avant publication** : Stockfish est sous GPLv3 et embarqué dans l'application → décision de licence.
- **Pas commencé (volontairement)** : backend .NET (phase 6), multijoueur (phase 7), premium (phase 8).

## 2. Avancement par phase

| Phase | Contenu | Statut |
| --- | --- | --- |
| 1 | Initialisation, design system, navigation | ✅ Terminé |
| 2 | Échiquier interactif, règles complètes | ✅ Terminé |
| 3 | Partie hors ligne contre Stockfish | ✅ Terminé (web ; test natif à faire) |
| 4 | Horloges, résultats, historique, persistance | ✅ Terminé |
| 5 | Puzzles, leçons, statistiques | 🟡 Statistiques faites ; puzzles et leçons = écrans « Coming soon » |
| 6 | Backend .NET 10 + authentification | 📐 Conçu dans `ARCHITECTURE.md`, non commencé |
| 7 | Multijoueur en ligne + matchmaking | 📐 Conçu, non commencé |
| 8 | Premium, analytics, mise en production | ⏳ Non commencé |

## 3. Stack technique retenue

| Élément | Choix | Version |
| --- | --- | --- |
| Framework | Expo (managed, CNG) + Expo Router | SDK 58 |
| Runtime | React Native / React | 0.88 / 19.3 |
| Langage | TypeScript strict (`noUncheckedIndexedAccess`) | 6.0 |
| Règles | chess.js (BSD-2) | 1.4.0 |
| Moteur | Stockfish.js 19 « lite single-threaded » WASM (GPL-3.0), vendorisé | 19.0.1 |
| Hôte moteur | `react-native-webview` (natif) / iframe (web) | 14.0.1 |
| État | zustand + persistance AsyncStorage | 5.0 / 2.2 |
| Graphismes | `react-native-svg` + RN Animated (échiquier maison) | 15.16 |
| Tests | Jest + jest-expo + React Native Testing Library | 30 / 58 / 14.1 |

Environnement de dev utilisé : Windows 11, Node 24.12, npm 11.6, .NET SDK 10.0.402 (disponible pour la phase 6).

## 4. Fonctionnalités livrées

### Règles (`src/domain/chess/`)
- Tous les coups passent par chess.js : **aucun coup illégal ne peut entrer dans l'état de partie**.
- Échec, mat, pat, roque, prise en passant, promotion avec choix de la pièce.
- Matériel insuffisant ; triple répétition et 50 coups **à réclamer** ; quintuple répétition et 75 coups
  **automatiques** (règles FIDE).
- Chute du drapeau ; nulle si l'adversaire n'a pas de matériel suffisant pour mater.
- Abandon, proposition de nulle, reprise de coup (parties sans pendule uniquement), départ depuis un FEN,
  export / import PGN.

### Moteur Stockfish (`src/engine/`)
- Tourne dans un Web Worker à l'intérieur d'un WebView (natif) ou d'une iframe (web) → **l'interface ne se bloque jamais**.
- Le JS et le WASM sont intégrés dans un seul fichier `assets/engine/stockfish-host.html` (2,38 Mo),
  généré par `npm run build:engine`.
- Client UCI : file FIFO, annulation (`stop` + rejet du `bestmove` obsolète), timeouts, redémarrage.
- **8 niveaux** (Novice → Maximum) et **3 temps de réflexion** (rapide / normal / profond).
  Les niveaux ne sont **pas calibrés en Elo** et aucune valeur Elo n'est affichée.
- Politique d'acceptation de nulle par le moteur : heuristique (évaluation ≤ −1,5 ou position égale après le coup 30).

### Horloges (`src/domain/chess/clock.ts`)
- 6 cadences : 1+0, 3+2, 5+0, 10+0, 15+10, 30+0. Basées sur des horodatages (pas de dérive).
- Pause automatique quand l'application passe en arrière-plan ou à la restauration.

### Échiquier (`src/features/board/`)
- Composant maison : toucher et glisser-déposer, animations (identité stable des pièces, donc roque,
  en passant et reprises animés), coups légaux, dernier coup, échec, coordonnées, retournement.
- Pièces capturées et avantage matériel.
- 4 thèmes d'échiquier (nebula, walnut, glacier, tournament), 2 jeux de pièces (Classic — Wikimedia
  cburnett sous BSD, Neo — original).
- Mode lecteur d'écran (cases accessibles), désactivé sur le web.
- Retours haptiques (désactivables).

### Persistance et historique (`src/state/`)
- La partie en cours survit au redémarrage de l'application.
- Parties terminées archivées avec PGN (max 300), import PGN depuis l'écran historique.
- Statistiques du profil calculées à partir de l'historique local (parties importées exclues).

### Revue et analyse (`src/features/analysis/`, `src/app/games/[id].tsx`)
- Navigation coup par coup, barre d'évaluation, analyse Stockfish (profondeur 12) annulable.
- Classement : imprécision (≥ 70 cp), erreur (≥ 150 cp), gaffe (≥ 300 cp), meilleur coup suggéré.
- Partage du PGN.

### Écrans
| Écran | Route | État |
| --- | --- | --- |
| Onboarding | `onboarding.tsx` | ✅ |
| Accueil (statut moteur, reprise, partie rapide, parties récentes) | `(tabs)/index.tsx` | ✅ |
| Configuration de partie (mode, niveau, couleur, temps, cadence, FEN) | `play/setup.tsx` | ✅ |
| Partie | `play/game.tsx` | ✅ |
| Historique + import PGN | `games/index.tsx` | ✅ |
| Revue / analyse | `games/[id].tsx` | ✅ |
| Profil + statistiques | `(tabs)/profile.tsx` | ✅ |
| Réglages | `(tabs)/settings.tsx` | ✅ |
| Apprendre (puzzles, leçons) | `(tabs)/learn.tsx` | 🟡 Coming soon |
| Premium | `premium.tsx` | 🟡 Aperçu, aucun paiement |

## 5. Organisation du code

```
CHESS360/
  README.md
  docs/                       ROADMAP, ARCHITECTURE, LICENSING, ce fichier
  mobile/                     Application Expo (contient aussi le dépôt .git, voir §8)
    app.json, package.json, tsconfig.json, metro.config.js, jest.setup.ts
    assets/engine/            stockfish-host.html (généré)
    vendor/stockfish/         Stockfish.js 19 lite single (.js, .wasm, Copying.txt)
    scripts/
      build-engine-host.mjs   Génère l'hôte HTML du moteur
      import-classic-pieces.mjs  Génère classicSet.ts depuis les SVG Wikimedia
    test/assetStub.js
    src/
      app/                    Routes Expo Router (écrans uniquement)
      domain/                 TypeScript pur, sans React — entièrement testé
        chess/                rules, clock, material, replay, types
        game/gameState.ts     Modèle de partie immuable + transitions
      engine/                 EngineClient, uci, difficulty, host/, EngineProvider
      features/
        board/                ChessBoard, boardModel, PromotionPicker, pieces/
        game/                 PlayerBar, MoveList, ResultDialog, useComputerOpponent, setup
        analysis/             classify, useGameAnalysis, EvalBar
      state/                  settingsStore, gameStore, historyStore, storage
      ui/                     theme (tokens, ThemeProvider), components, haptics
```

**Flux de données** : les écrans lisent les stores zustand → les stores appellent les transitions pures de
`domain/` → l'adversaire IA (`useComputerOpponent`) observe le store, interroge `EngineClient` et joue via la
même action `move()` que l'humain. L'échiquier est une vue pure (reçoit un FEN, émet `{from, to, promotion}`).

**Invariants à préserver** :
1. Aucun coup illégal dans l'état (tout passe par `tryMove()`).
2. Aucun coup après la fin de la partie.
3. Aucun coup moteur obsolète (recherche liée à un FEN, annulée si la position change, FEN revérifié).
4. Le fil UI ne bloque jamais sur le moteur.

## 6. Commandes utiles

Depuis `mobile/` :

```bash
npm install
npm test               # Jest : 8 suites, 75 tests
npm run typecheck      # tsc --noEmit (strict)
npx expo start         # serveur de dev ; « w » pour l'aperçu web
npx expo-doctor        # santé du projet
npm run build:engine   # régénère assets/engine/stockfish-host.html (seulement si mise à jour du moteur)

# Sur appareil / émulateur (Expo Go ne suffit pas : react-native-webview est un module natif)
npx expo run:android
npx expo run:ios       # macOS uniquement
npx eas-cli@latest build --profile development --platform android
```

## 7. Vérifications effectivement exécutées (2026-10-27)

| Vérification | Résultat |
| --- | --- |
| `npm run typecheck` | ✅ 0 erreur |
| `npm test` | ✅ 8 suites, 75 tests |
| `npx expo-doctor` | ✅ 20/20 |
| `npx expo export --platform android --platform web` | ✅ bundles générés (Hermes ~3 Mo) |
| Parcours automatisé Chrome headless (protocole DevTools) sur le build web | ✅ onboarding → partie rapide → coup au toucher (e2e4) → réponse Stockfish → glisser-déposer (g1f3) → réponse → abandon → résultat → revue → analyse complète → réglages (thème clair, pièces Neo). Aucune erreur console |
| Moteur seul dans Chrome | ✅ `uciok`, `bestmove e7e5` profondeur 14 en ~277 ms |
| Android physique / émulateur | ❌ non testé |
| iOS (WKWebView, iOS 16+ requis) | ❌ non testé |

## 8. Points ouverts (par priorité)

1. **Test natif** — lancer `npx expo run:android` puis `run:ios` : jouer une partie, lancer une analyse,
   passer l'app en arrière-plan pendant une partie chronométrée. Point de risque principal : chargement du
   WASM dans le WebView (interception de `fetch` dans le worker).
2. ~~**Licence GPLv3 de Stockfish**~~ — ✅ tranché le 2026-11-29 : Chess360 passe en **GPL-3.0-or-later** (`LICENSE`,
   mention + lien vers le code source dans Réglages → À propos). Le dépôt doit être public avant toute diffusion
   d'un binaire. Reste à vérifier : compatibilité App Store (voir `LICENSING.md`).
3. ~~**Dépôt git**~~ — ✅ fait : dépôt unique à la racine (branche `chore/monorepo-m1`, pas encore fusionnée dans `master`).
4. **Calibrage des niveaux** — matchs auto (cutechess-cli) pour publier des estimations de force honnêtes.
5. ~~**i18n**~~ — ✅ fait le 2026-11-29 : anglais + français (`src/i18n/`, catalogues typés, `useT()`), langue
   système détectée via `Intl` ou choisie dans Réglages. Restent en anglais : messages d'erreur de chess.js
   (FEN/PGN invalide) et en-têtes PGN (format de données).
6. ~~**Sons**~~ — ✅ fait le 2026-11-29 : `expo-audio` (sans permission micro ni lecture en arrière-plan), 5 sons
   synthétisés par `scripts/generate-sounds.mjs` (aucune licence tierce), réglage « Effets sonores », respect
   du mode silencieux. Nécessite une recompilation de l'APK (module natif).
7. **Phase 5** — base de puzzles (base Lichess, CC0) vérifiée avec Stockfish ; contenu des leçons.
8. **Phase 6** — backend .NET 10 (Clean Architecture, PostgreSQL, JWT, SignalR) : plan dans `ARCHITECTURE.md` §3.
   Choisir une bibliothèque de règles côté serveur (licence et maintenance à vérifier).

## 9. Pièges rencontrés (à connaître)

| Problème | Solution appliquée |
| --- | --- |
| TypeScript 6 : `types` vide par défaut, `jest` introuvable | `"types": ["jest", "node"]` dans `tsconfig.json` |
| Typings `react-native-webview` qui se réduisent à `never` | Re-typage en `TypedWebView` dans `EngineHost.tsx` |
| `StyleSheet.absoluteFillObject` supprimé dans RN 0.88 | Utiliser `StyleSheet.absoluteFill` |
| Tabs : export `expo-router` déprécié | Importer depuis `expo-router/js-tabs` |
| `blockList` Metro sur `vendor/` bloquait `react-native/Libraries/vendor` | Regex ancrée sur le dossier `vendor` du projet (`metro.config.js`) |
| RN-web : `isScreenReaderEnabled` renvoie toujours `true` (désactivait le glisser) | Détection lecteur d'écran ignorée sur le web |
| RNTL 14 : `render` et `fireEvent.press` sont asynchrones | `await render(...)`, `await fireEvent.press(...)` |
| Installation sous Windows : devDependencies mal placées, conflit peer `react-dom` | Installer `react-dom@19.3.0` + `react-native-web`, puis les paquets de test avec `--save-dev` |
| Wikimedia renvoie des pages de limitation au lieu des SVG | Téléchargements espacés (script `import-classic-pieces.mjs`) |
| Build Android Windows : `ninja: Filename longer than 260 characters` (gesture-handler, chemin de 336 car.) | `subst` ne suffit pas (Gradle résout le vrai chemin). Installer `cmake;3.31.6` (ninja 1.12, chemins longs) et mettre `cmake.dir=C:/Users/<user>/AppData/Local/Android/Sdk/cmake/3.31.6` dans `android/local.properties` (à refaire après **chaque** `expo prebuild`, même sans `--clean` : le fichier est supprimé et `networkTimeout` revient à 10000). `LongPathsEnabled=1` est déjà actif |
| Build Android : timeout au téléchargement de Gradle | `networkTimeout=120000` dans `android/gradle/wrapper/gradle-wrapper.properties` |
| Build Android : JDK absent | Microsoft OpenJDK 17 (`winget install Microsoft.OpenJDK.17`), `JAVA_HOME` à définir dans le shell |
| Build lent (~50 min pour 4 ABI) | `./gradlew assembleDebug -PreactNativeArchitectures=arm64-v8a` (~4 min ensuite) |

## 10. Pour reprendre

1. Lire ce fichier puis `ROADMAP.md` §« Known gaps ».
2. `cd mobile && npm install && npm test && npm run typecheck` pour confirmer l'état.
3. Prochaine étape recommandée : **test natif Android** (point 1 du §8), puis décision de licence.
4. Ne pas démarrer le multijoueur (phase 7) avant que le MVP soit validé sur appareil.
5. Après chaque phase : tests, typecheck, mise à jour de `ROADMAP.md` et de ce fichier.
