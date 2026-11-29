import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';

import { replayUci } from '@/domain/chess/replay';
import { findKing, opposite, parseUci, tryMove } from '@/domain/chess/rules';
import type { Color } from '@/domain/chess/types';
import { getLevel } from '@/engine/difficulty';
import { classifyMove, type MoveQuality } from '@/features/analysis/classify';
import { EvalBar } from '@/features/analysis/EvalBar';
import { useGameAnalysis } from '@/features/analysis/useGameAnalysis';
import { ChessBoard } from '@/features/board/ChessBoard';
import { useBoardSize } from '@/features/board/useBoardSize';
import { describeReason } from '@/features/game/describe';
import { MoveList } from '@/features/game/MoveList';
import { useHistory } from '@/state/historyStore';
import { useSettings } from '@/state/settingsStore';
import { AppText } from '@/ui/components/AppText';
import { Button, IconButton } from '@/ui/components/Button';
import { Icon } from '@/ui/components/Icon';
import { ScreenHeader } from '@/ui/components/ScreenHeader';
import { Card, Screen, StateView } from '@/ui/components/Surface';
import { useTheme } from '@/ui/theme/ThemeProvider';
import { spacing } from '@/ui/theme/tokens';

const QUALITY_LABEL: Record<MoveQuality, string> = {
  best: 'Best move',
  good: 'Good move',
  inaccuracy: 'Inaccuracy',
  mistake: 'Mistake',
  blunder: 'Blunder',
};

export default function GameReview() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const archived = useHistory((s) => s.games.find((g) => g.id === id));
  const settings = useSettings();
  const { colors } = useTheme();
  const boardSize = useBoardSize(380);

  const replay = useMemo(() => {
    if (!archived) return null;
    try {
      return { ...replayUci(archived.initialFen, archived.moves), error: null };
    } catch (e) {
      return { moves: [], fens: [archived.initialFen], error: e instanceof Error ? e.message : String(e) };
    }
  }, [archived]);

  const fens = replay?.fens ?? [];
  const analysis = useGameAnalysis(fens);
  const [ply, setPly] = useState(() => (replay ? replay.moves.length - 1 : -1));
  const [flipped, setFlipped] = useState(false);

  const qualities = useMemo(() => {
    if (!replay) return [];
    return replay.moves.map((m, i) => {
      const before = analysis.evals[i];
      const after = analysis.evals[i + 1];
      if (!before || !after) return null;
      return classifyMove(before.cp, after.cp, m.color, before.bestmove === m.uci);
    });
  }, [replay, analysis.evals]);

  if (!archived || !replay) {
    return (
      <Screen edges={['top', 'bottom']}>
        <ScreenHeader title="Game not found" />
        <StateView icon="search" title="This game is no longer available" message="It may have been deleted from your history." />
      </Screen>
    );
  }

  const orientation: Color = flipped ? opposite(archived.playerColor) : archived.playerColor;
  const fen = fens[ply + 1]!;
  const move = ply >= 0 ? replay.moves[ply] : undefined;
  const evalHere = analysis.evals[ply + 1] ?? null;
  const bestHere = analysis.evals[ply + 1]?.bestmove;
  const bestSan = bestHere ? tryMove(fen, parseUci(bestHere)!)?.san : null;
  const quality = ply >= 0 ? qualities[ply] : null;
  // The engine's preferred move in the position before the displayed move.
  const preferredUci = ply >= 0 ? analysis.evals[ply]?.bestmove : null;
  const preferredSan = preferredUci && preferredUci !== move?.uci ? tryMove(fens[ply]!, parseUci(preferredUci)!)?.san : null;
  const inCheck = move?.san.includes('+') || move?.san.includes('#');

  const counts = (color: Color) => {
    const c = { inaccuracy: 0, mistake: 0, blunder: 0 };
    replay.moves.forEach((m, i) => {
      const q = qualities[i];
      if (m.color === color && q && q in c) c[q as keyof typeof c]++;
    });
    return c;
  };

  const exportPgn = () => {
    Share.share({ message: archived.pgn, title: 'Chess360 game (PGN)' }).catch((e: unknown) => {
      console.warn('[share]', e);
    });
  };

  const title =
    archived.mode === 'computer' ? `vs Stockfish · ${getLevel(archived.level).name}` : 'Pass & play';
  const isRunning = analysis.state.phase === 'running';

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader
        title={title}
        subtitle={`${archived.result} · ${describeReason(archived.reason)}`}
        right={
          <>
            <IconButton icon="share" label="PGN" onPress={exportPgn} />
          </>
        }
      />

      {replay.error ? (
        <AppText color="danger" accessibilityRole="alert">
          This record is damaged: {replay.error}
        </AppText>
      ) : null}

      <EvalBar cp={evalHere?.cp ?? null} score={evalHere?.score ?? null} width={boardSize} />

      <View style={styles.boardWrap}>
        <ChessBoard
          fen={fen}
          size={boardSize}
          orientation={orientation}
          movableColors={[]}
          lastMove={move ? { from: move.from, to: move.to } : null}
          checkSquare={inCheck ? findKing(fen, move!.color === 'w' ? 'b' : 'w') : null}
          pieceSet={settings.pieceSet}
          showCoordinates={settings.showCoordinates}
          showLegalMoves={false}
          animate={settings.animations}
        />
      </View>

      <View style={styles.nav}>
        <IconButton icon="chevronsLeft" label="Start" onPress={() => setPly(-1)} disabled={ply < 0} />
        <IconButton icon="chevronLeft" label="Back" onPress={() => setPly((p) => Math.max(-1, p - 1))} disabled={ply < 0} />
        <IconButton icon="flip" label="Flip" onPress={() => setFlipped((f) => !f)} />
        <IconButton
          icon="chevronRight"
          label="Next"
          onPress={() => setPly((p) => Math.min(replay.moves.length - 1, p + 1))}
          disabled={ply >= replay.moves.length - 1}
        />
        <IconButton
          icon="chevronsRight"
          label="End"
          onPress={() => setPly(replay.moves.length - 1)}
          disabled={ply >= replay.moves.length - 1}
        />
      </View>

      <MoveList
        sans={replay.moves.map((m) => m.san)}
        activePly={ply}
        startMoveNumber={Number(archived.initialFen.split(' ')[5] ?? 1)}
        startsWithBlack={archived.initialFen.split(' ')[1] === 'b'}
        onSelectPly={setPly}
      />

      <Card>
        {analysis.state.phase === 'idle' ? (
          <>
            <AppText variant="heading">Engine analysis</AppText>
            <AppText color="textMuted">
              Stockfish evaluates every position and flags inaccuracies, mistakes and blunders. Runs on your device.
            </AppText>
            <Button label="Analyze game" icon="search" onPress={analysis.start} disabled={!analysis.engineReady || fens.length < 2} />
          </>
        ) : analysis.state.phase === 'error' ? (
          <>
            <AppText color="danger">Analysis failed: {analysis.state.message}</AppText>
            <Button label="Try again" variant="secondary" onPress={analysis.start} />
          </>
        ) : (
          <>
            <View style={styles.qualityRow}>
              {quality ? (
                <AppText variant="heading" color={quality === 'blunder' || quality === 'mistake' ? 'danger' : quality === 'inaccuracy' ? 'warning' : 'success'}>
                  {move?.san} · {QUALITY_LABEL[quality]}
                </AppText>
              ) : (
                <AppText variant="heading">{ply < 0 ? 'Starting position' : move?.san}</AppText>
              )}
              {isRunning ? (
                <AppText variant="caption" color="textMuted">
                  {analysis.state.phase === 'running' ? `${analysis.state.done}/${analysis.state.total}` : ''}
                </AppText>
              ) : null}
            </View>
            {preferredSan ? (
              <AppText color="textMuted">
                Engine preferred <AppText variant="bodyStrong">{preferredSan}</AppText>
              </AppText>
            ) : null}
            {bestSan ? (
              <View style={styles.qualityRow}>
                <Icon name="sparkle" color={colors.primary} size={18} />
                <AppText color="textMuted" style={styles.flex}>
                  Best next move: <AppText variant="bodyStrong">{bestSan}</AppText>
                </AppText>
              </View>
            ) : null}
            {(['w', 'b'] as const).map((c) => {
              const k = counts(c);
              return (
                <AppText key={c} variant="caption" color="textMuted">
                  {c === 'w' ? 'White' : 'Black'}: {k.inaccuracy} inaccuracies · {k.mistake} mistakes · {k.blunder} blunders
                </AppText>
              );
            })}
            {isRunning ? <Button label="Stop analysis" variant="ghost" compact onPress={analysis.cancel} /> : null}
          </>
        )}
      </Card>

      <Button label="Back to games" variant="ghost" onPress={() => router.replace('/games')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  boardWrap: { alignItems: 'center' },
  nav: { flexDirection: 'row', justifyContent: 'space-between' },
  qualityRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
});
