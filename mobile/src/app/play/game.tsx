import { Redirect, router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import { summarizeMaterial } from '@/domain/chess/material';
import { findKing, opposite } from '@/domain/chess/rules';
import type { Color, MoveInput } from '@/domain/chess/types';
import { canTakeBack, currentFen, isHumanTurn } from '@/domain/game/gameState';
import { useT } from '@/i18n';
import { ChessBoard } from '@/features/board/ChessBoard';
import { useBoardSize } from '@/features/board/useBoardSize';
import { colorName, describeClaim, displayTimeControl, levelName } from '@/features/game/describe';
import { MoveList } from '@/features/game/MoveList';
import { PlayerBar } from '@/features/game/PlayerBar';
import { ResultDialog } from '@/features/game/ResultDialog';
import { useComputerOpponent } from '@/features/game/useComputerOpponent';
import { useGame } from '@/state/gameStore';
import { useSettings } from '@/state/settingsStore';
import { AppText } from '@/ui/components/AppText';
import { Button, IconButton } from '@/ui/components/Button';
import { Dialog } from '@/ui/components/Dialog';
import { ScreenHeader } from '@/ui/components/ScreenHeader';
import { Screen } from '@/ui/components/Surface';
import { haptic } from '@/ui/haptics';
import { playSound, releaseSounds } from '@/ui/sounds';
import { useTheme } from '@/ui/theme/ThemeProvider';
import { radius, spacing } from '@/ui/theme/tokens';

type PendingDialog = 'resign' | 'draw-local' | null;

export default function GameScreen() {
  const game = useGame((s) => s.game);
  const actions = useGame.getState();
  const settings = useSettings();
  const { colors } = useTheme();
  const t = useT();
  const g = t.game;
  const boardSize = useBoardSize();
  const opponent = useComputerOpponent(game);

  const [flipped, setFlipped] = useState(false);
  const [dialog, setDialog] = useState<PendingDialog>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [resultDismissed, setResultDismissed] = useState(false);

  // Flag-fall detection; the clock display itself ticks inside PlayerBar.
  const hasClock = !!game?.clock && !game.outcome;
  useEffect(() => {
    if (!hasClock) return;
    const id = setInterval(() => useGame.getState().tick(), 200);
    return () => clearInterval(id);
  }, [hasClock]);

  // Pause clocks while the app is in the background.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') useGame.getState().resume();
      else useGame.getState().pause();
    });
    return () => sub.remove();
  }, []);

  // Free the native audio players when leaving the game screen.
  useEffect(() => releaseSounds, []);

  // Sound + haptic feedback for every new move (human or engine) and game end.
  const moveCount = game?.moves.length ?? 0;
  const prevCount = useRef(moveCount);
  useEffect(() => {
    if (!game) return;
    if (moveCount > prevCount.current) {
      const last = game.moves[moveCount - 1]!;
      const kind = game.outcome ? 'gameEnd' : last.san.includes('+') ? 'check' : last.captured ? 'capture' : 'move';
      haptic(kind);
      playSound(kind);
      setNotice(null);
    }
    prevCount.current = moveCount;
  }, [moveCount, game]);

  const onMove = useCallback((input: MoveInput) => {
    if (!useGame.getState().move(input)) {
      haptic('error');
      playSound('error');
    }
  }, []);

  const material = useMemo(() => summarizeMaterial(game?.moves ?? []), [game?.moves]);

  if (!game) return <Redirect href="/play/setup" />;

  const { config, status, outcome } = game;
  const fen = currentFen(game);
  const isComputer = config.mode === 'computer';
  const baseOrientation: Color = isComputer ? config.playerColor : 'w';
  const orientation = flipped ? opposite(baseOrientation) : baseOrientation;
  const level = levelName(config.level);
  const last = game.moves[game.moves.length - 1];
  const humanTurn = isHumanTurn(game);
  const movable: Color[] = outcome || !humanTurn ? [] : isComputer ? [config.playerColor] : [status.turn];

  const playerLabel = (color: Color) => {
    if (!isComputer) return { name: colorName(color), subtitle: undefined, icon: 'user' as const };
    if (color === config.playerColor) return { name: settings.playerName, subtitle: undefined, icon: 'user' as const };
    return { name: t.common.stockfish, subtitle: level, icon: 'cpu' as const };
  };

  const bar = (color: Color) => {
    const label = playerLabel(color);
    return (
      <PlayerBar
        name={label.name}
        subtitle={label.subtitle}
        icon={label.icon}
        color={color}
        captured={material.capturedBy[color]}
        advantage={material.advantage[color]}
        pieceSet={settings.pieceSet}
        clock={game.clock}
        active={!outcome && status.turn === color}
        thinking={isComputer && color !== config.playerColor && opponent.thinking}
      />
    );
  };

  const offerDraw = () => {
    if (status.claimableDraw) {
      actions.claimDraw();
      return;
    }
    if (!isComputer) {
      setDialog('draw-local');
      return;
    }
    if (opponent.respondToDrawOffer()) actions.agreeDraw();
    else setNotice(g.declines);
  };

  const statusText = outcome
    ? g.over
    : status.inCheck
      ? g.check
      : isComputer
        ? humanTurn
          ? g.yourMove
          : g.thinking
        : g.toMove(colorName(status.turn));

  return (
    <Screen scroll={false} edges={['top', 'bottom']} contentStyle={styles.content}>
      <ScreenHeader
        title={isComputer ? t.common.vsStockfish(level) : t.common.passAndPlay}
        subtitle={displayTimeControl(config.timeControlLabel)}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />

      {opponent.error ? (
        <View style={[styles.banner, { borderColor: colors.danger, backgroundColor: colors.surface }]} accessibilityRole="alert">
          <AppText variant="caption" style={styles.flex}>
            {g.engineStopped} {opponent.error.message}
          </AppText>
          <Button label={g.restartEngine} compact variant="secondary" onPress={opponent.retry} />
        </View>
      ) : isComputer && opponent.engineStatus === 'starting' && !humanTurn ? (
        <View style={[styles.banner, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <AppText variant="caption" color="textMuted">
            {g.startingEngine}
          </AppText>
        </View>
      ) : null}

      <View style={styles.boardArea}>
        {bar(opposite(orientation))}
        <View style={[styles.boardFrame, { borderColor: colors.border }]}>
          <ChessBoard
            fen={fen}
            size={boardSize}
            orientation={orientation}
            movableColors={movable}
            onMove={onMove}
            lastMove={last ? { from: last.from, to: last.to } : null}
            checkSquare={status.inCheck ? findKing(fen, status.turn) : null}
            pieceSet={settings.pieceSet}
            showCoordinates={settings.showCoordinates}
            showLegalMoves={settings.showLegalMoves}
            animate={settings.animations}
          />
        </View>
        {bar(orientation)}
      </View>

      <View style={styles.statusRow} accessibilityLiveRegion="polite">
        <View style={[styles.dot, { backgroundColor: status.inCheck && !outcome ? colors.danger : colors.primary }]} />
        <AppText variant="bodyStrong">{statusText}</AppText>
        {notice ? (
          <AppText variant="caption" color="textMuted" style={styles.flex} numberOfLines={2}>
            {notice}
          </AppText>
        ) : null}
      </View>

      <MoveList
        sans={game.moves.map((m) => m.san)}
        activePly={game.moves.length - 1}
        startMoveNumber={Number(config.initialFen.split(' ')[5] ?? 1)}
        startsWithBlack={config.initialFen.split(' ')[1] === 'b'}
      />

      {outcome ? (
        <View style={styles.endActions}>
          <Button label={g.review} icon="search" variant="secondary" style={styles.flex} onPress={() => router.push(`/games/${game.id}`)} />
          <Button label={t.common.newGame} icon="play" style={styles.flex} onPress={() => router.replace('/play/setup')} />
        </View>
      ) : (
        <View style={styles.controls}>
          <IconButton icon="undo" label={g.takeback} onPress={actions.takeBack} disabled={!canTakeBack(game)} />
          <IconButton icon="flip" label={t.common.flip} onPress={() => setFlipped((f) => !f)} />
          <IconButton
            icon="handshake"
            label={status.claimableDraw ? g.claimDraw : g.drawShort}
            onPress={offerDraw}
            disabled={game.moves.length < 2}
            active={!!status.claimableDraw}
          />
          <IconButton icon="flag" label={g.resign} onPress={() => setDialog('resign')} disabled={game.moves.length < 1} />
        </View>
      )}

      {status.claimableDraw && !outcome ? (
        <AppText variant="caption" color="textMuted" align="center">
          {g.claimable(describeClaim(status.claimableDraw))}
        </AppText>
      ) : null}

      <Dialog
        visible={dialog === 'resign'}
        title={g.resignTitle}
        message={isComputer ? g.resignVsEngine : g.resigns(colorName(status.turn))}
        onDismiss={() => setDialog(null)}
        actions={
          <>
            <Button
              label={g.resign}
              variant="danger"
              onPress={() => {
                setDialog(null);
                actions.resign();
              }}
            />
            <Button label={g.keepPlaying} variant="ghost" onPress={() => setDialog(null)} />
          </>
        }
      />
      <Dialog
        visible={dialog === 'draw-local'}
        title={g.drawOffered}
        message={g.drawOfferMessage(colorName(status.turn))}
        onDismiss={() => setDialog(null)}
        actions={
          <>
            <Button
              label={g.acceptDraw}
              onPress={() => {
                setDialog(null);
                actions.agreeDraw();
              }}
            />
            <Button label={g.decline} variant="ghost" onPress={() => setDialog(null)} />
          </>
        }
      />
      <ResultDialog
        game={game}
        visible={!!outcome && !resultDismissed}
        onClose={() => setResultDismissed(true)}
        onRematch={() => {
          setResultDismissed(false);
          setFlipped(false);
          actions.start(config);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md, paddingTop: 0 },
  flex: { flex: 1 },
  boardArea: { gap: spacing.sm, alignItems: 'stretch' },
  boardFrame: { alignSelf: 'center', borderRadius: radius.sm, borderWidth: 1, padding: 2 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 24 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  controls: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 'auto' },
  endActions: { flexDirection: 'row', gap: spacing.md, marginTop: 'auto' },
  banner: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderWidth: 1, borderRadius: radius.md, padding: spacing.md },
});
