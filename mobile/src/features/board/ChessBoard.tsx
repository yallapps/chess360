import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type PanResponderGestureState,
} from 'react-native';

import { legalTargets, turnOf, type LegalTarget } from '@/domain/chess/rules';
import type { Color, MoveInput, PromotionPiece, Square } from '@/domain/chess/types';
import type { PieceSetId } from '@/state/settingsStore';
import { AppText } from '@/ui/components/AppText';
import { useTheme } from '@/ui/theme/ThemeProvider';
import {
  cellToSquare,
  isLightSquare,
  parseBoard,
  pointToSquare,
  squareToCell,
  trackPieces,
  type TrackedPiece,
} from './boardModel';
import { useT } from '@/i18n';
import { Piece, pieceName } from './pieces/Piece';
import { PromotionPicker } from './PromotionPicker';

export interface ChessBoardProps {
  fen: string;
  size: number;
  orientation: Color;
  /** Colours the user may move right now (empty when the board is read-only). */
  movableColors: readonly Color[];
  onMove?: (move: MoveInput) => void;
  lastMove?: { from: Square; to: Square } | null;
  checkSquare?: Square | null;
  pieceSet: PieceSetId;
  showCoordinates: boolean;
  showLegalMoves: boolean;
  animate: boolean;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const DRAG_THRESHOLD = 6;
let pieceIdSeq = 0;
const nextPieceId = () => `p${++pieceIdSeq}`;

export const ChessBoard = memo(function ChessBoard(props: ChessBoardProps) {
  const { fen, size, orientation, movableColors, onMove, lastMove, checkSquare, pieceSet, showCoordinates, showLegalMoves, animate } =
    props;
  const { board: theme } = useTheme();
  const t = useT();
  const cell = size / 8;

  const [selected, setSelected] = useState<Square | null>(null);
  const [promotion, setPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const [dragFrom, setDragFrom] = useState<Square | null>(null);
  const [dragActive, setDragActive] = useState(false);
  // Square a piece was just dropped on: that piece snaps instead of sliding.
  const dropSquare = useRef<Square | null>(null);
  const [screenReader, setScreenReader] = useState(false);
  const dragXY = useRef(new Animated.ValueXY()).current;

  // Stable piece identities so that moves animate instead of re-mounting.
  const trackedRef = useRef<TrackedPiece[]>([]);
  const pieces = useMemo(() => {
    trackedRef.current = trackPieces(trackedRef.current, parseBoard(fen), nextPieceId);
    return trackedRef.current;
  }, [fen]);

  const turn = turnOf(fen);
  const canMoveNow = movableColors.includes(turn);
  const targets = useMemo<LegalTarget[]>(() => (selected ? legalTargets(fen, selected) : []), [fen, selected]);

  // Clear any in-progress interaction when the position changes underneath it.
  useEffect(() => {
    setSelected(null);
    setPromotion(null);
    setDragFrom(null);
    setDragActive(false);
    dropSquare.current = null;
  }, [fen]);

  useEffect(() => {
    // react-native-web always reports a screen reader; on web the board keeps
    // pointer interaction (squares are still labelled).
    if (Platform.OS === 'web') return;
    let alive = true;
    AccessibilityInfo.isScreenReaderEnabled()
      .then((v) => alive && setScreenReader(v))
      .catch((e: unknown) => console.warn('[board] screen reader query failed', e));
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setScreenReader);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);

  const pieceOn = (sq: Square) => pieces.find((p) => p.square === sq) ?? null;

  const isOwnMovable = (sq: Square) => {
    const p = pieceOn(sq);
    return !!p && canMoveNow && p.color === turn;
  };

  const attempt = (from: Square, to: Square): boolean => {
    const target = legalTargets(fen, from).find((t) => t.to === to);
    if (!target) return false;
    if (target.promotion) {
      setPromotion({ from, to });
      return true;
    }
    setSelected(null);
    onMove?.({ from, to });
    return true;
  };

  /** Tap semantics shared by touch and screen-reader activation. */
  const tap = (sq: Square) => {
    if (promotion) return;
    if (selected && selected !== sq && attempt(selected, sq)) return;
    if (selected === sq) setSelected(null);
    else if (isOwnMovable(sq)) setSelected(sq);
    else setSelected(null);
  };

  // PanResponder callbacks are created once; route them through a ref to
  // always see the latest render's state.
  const handlers = useRef({
    grant: (_x: number, _y: number) => {},
    startDrag: () => {},
    move: (_x: number, _y: number) => {},
    release: (_x: number, _y: number, _dragged: boolean) => {},
  });
  const touch = useRef({ startX: 0, startY: 0, dragged: false, wasSelected: false });

  handlers.current.grant = (x, y) => {
    const sq = pointToSquare(x, y, size, orientation);
    touch.current = { startX: x, startY: y, dragged: false, wasSelected: sq !== null && sq === selected };
    if (!sq || promotion) return;
    if (isOwnMovable(sq)) {
      setSelected(sq);
      setDragFrom(sq);
      dragXY.setValue({ x: x - cell / 2, y: y - cell / 2 });
    }
  };
  handlers.current.startDrag = () => {
    if (dragFrom) setDragActive(true);
  };
  handlers.current.move = (x, y) => {
    if (!dragFrom) return;
    dragXY.setValue({ x: x - cell / 2, y: y - cell / 2 });
  };
  handlers.current.release = (x, y, dragged) => {
    const sq = pointToSquare(x, y, size, orientation);
    const from = dragFrom;
    setDragFrom(null);
    setDragActive(false);
    if (!sq) return;
    if (dragged && from) {
      if (sq !== from) {
        dropSquare.current = sq;
        if (!attempt(from, sq)) {
          dropSquare.current = null;
          setSelected(null);
        }
      }
      return;
    }
    // A plain tap.
    if (from && sq === from) {
      if (touch.current.wasSelected) setSelected(null);
      return;
    }
    tap(sq);
  };

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e: GestureResponderEvent) => {
          handlers.current.grant(e.nativeEvent.locationX, e.nativeEvent.locationY);
        },
        onPanResponderMove: (_e, g: PanResponderGestureState) => {
          const t = touch.current;
          if (!t.dragged && Math.hypot(g.dx, g.dy) > DRAG_THRESHOLD) {
            t.dragged = true;
            handlers.current.startDrag();
          }
          if (t.dragged) handlers.current.move(t.startX + g.dx, t.startY + g.dy);
        },
        onPanResponderRelease: (_e, g) => {
          const t = touch.current;
          handlers.current.release(t.startX + g.dx, t.startY + g.dy, t.dragged);
        },
        onPanResponderTerminate: () => {
          handlers.current.release(-1, -1, false);
        },
      }),
    [],
  );

  const squares = useMemo(() => {
    const out: Square[] = [];
    for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) out.push(cellToSquare(col, row, orientation)!);
    return out;
  }, [orientation]);

  const targetSet = new Map(targets.map((t) => [t.to, t]));
  const interactive = movableColors.length > 0 && !!onMove;

  return (
    <View
      style={[styles.board, { width: size, height: size }]}
      accessibilityLabel={t.board.label(turn)}
      {...(interactive && !screenReader ? responder.panHandlers : {})}
    >
      {/* Squares, highlights and coordinates */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {squares.map((sq) => {
          const { col, row } = squareToCell(sq, orientation);
          const light = isLightSquare(sq);
          const highlight =
            sq === selected ? theme.selected : lastMove && (sq === lastMove.from || sq === lastMove.to) ? theme.lastMove : null;
          return (
            <View
              key={sq}
              style={[
                styles.square,
                { left: col * cell, top: row * cell, width: cell, height: cell, backgroundColor: light ? theme.light : theme.dark },
              ]}
            >
              {highlight ? <View style={[StyleSheet.absoluteFill, { backgroundColor: highlight }]} /> : null}
              {sq === checkSquare ? (
                <View style={[styles.check, { borderRadius: cell / 2, shadowColor: theme.check, backgroundColor: theme.check }]} />
              ) : null}
              {showCoordinates && col === 0 ? (
                <AppText style={[styles.rank, { color: light ? theme.coordOnLight : theme.coordOnDark, fontSize: cell * 0.2 }]}>
                  {sq[1]}
                </AppText>
              ) : null}
              {showCoordinates && row === 7 ? (
                <AppText style={[styles.file, { color: light ? theme.coordOnLight : theme.coordOnDark, fontSize: cell * 0.2 }]}>
                  {sq[0]}
                </AppText>
              ) : null}
            </View>
          );
        })}
      </View>

      {/* Pieces */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {pieces.map((p) => (
          <AnimatedPiece
            key={p.id}
            piece={p}
            cell={cell}
            orientation={orientation}
            pieceSet={pieceSet}
            animate={animate}
            hidden={dragActive && p.square === dragFrom}
            snap={p.square === dropSquare.current}
          />
        ))}
      </View>

      {/* Legal move hints */}
      {showLegalMoves ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {targets.map((t) => {
            const { col, row } = squareToCell(t.to, orientation);
            return (
              <View key={t.to} style={[styles.square, { left: col * cell, top: row * cell, width: cell, height: cell }]}>
                {t.capture ? (
                  <View style={[styles.captureRing, { borderRadius: cell / 2, borderColor: theme.hint, borderWidth: cell * 0.08 }]} />
                ) : (
                  <View style={{ width: cell * 0.3, height: cell * 0.3, borderRadius: cell, backgroundColor: theme.hint }} />
                )}
              </View>
            );
          })}
        </View>
      ) : null}

      {/* Dragged piece follows the finger */}
      {dragFrom && dragActive ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.drag, { width: cell, height: cell, transform: [...dragXY.getTranslateTransform(), { scale: 1.18 }] }]}
        >
          {(() => {
            const p = pieceOn(dragFrom);
            return p ? <Piece color={p.color} type={p.type} size={cell} set={pieceSet} /> : null;
          })()}
        </Animated.View>
      ) : null}

      {/* Screen reader mode: every square is an accessible button. */}
      {screenReader && interactive ? (
        <View style={StyleSheet.absoluteFill}>
          {squares.map((sq) => {
            const { col, row } = squareToCell(sq, orientation);
            const p = pieceOn(sq);
            const label = `${sq}${p ? `, ${pieceName(p.color, p.type)}` : ''}${sq === selected ? `, ${t.board.selected}` : ''}${
              targetSet.has(sq) ? `, ${t.board.legalTarget}` : ''
            }`;
            return (
              <Pressable
                key={sq}
                accessibilityRole="button"
                accessibilityLabel={label}
                onPress={() => tap(sq)}
                style={[styles.square, { left: col * cell, top: row * cell, width: cell, height: cell }]}
              />
            );
          })}
        </View>
      ) : null}

      {promotion ? (
        <PromotionPicker
          color={turn}
          pieceSet={pieceSet}
          cell={cell}
          column={squareToCell(promotion.to, orientation).col}
          fromTop={squareToCell(promotion.to, orientation).row === 0}
          onPick={(piece: PromotionPiece) => {
            const { from, to } = promotion;
            setPromotion(null);
            setSelected(null);
            onMove?.({ from, to, promotion: piece });
          }}
          onCancel={() => setPromotion(null)}
        />
      ) : null}
    </View>
  );
});

interface AnimatedPieceProps {
  piece: TrackedPiece;
  cell: number;
  orientation: Color;
  pieceSet: PieceSetId;
  animate: boolean;
  hidden: boolean;
  snap: boolean;
}

function AnimatedPiece({ piece, cell, orientation, pieceSet, animate, hidden, snap }: AnimatedPieceProps) {
  const { col, row } = squareToCell(piece.square, orientation);
  const pos = useRef(new Animated.ValueXY({ x: col * cell, y: row * cell })).current;
  const geometry = useRef({ cell, orientation });

  useEffect(() => {
    const target = { x: col * cell, y: row * cell };
    const resized = geometry.current.cell !== cell || geometry.current.orientation !== orientation;
    geometry.current = { cell, orientation };
    // Snap on resize/flip or after a drag (the piece is already under the finger).
    if (!animate || resized || snap) {
      pos.setValue(target);
      return;
    }
    const anim = Animated.timing(pos, {
      toValue: target,
      duration: 170,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    anim.start();
    return () => anim.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [col, row, cell, orientation, animate]);

  return (
    <Animated.View
      style={[styles.piece, { width: cell, height: cell, opacity: hidden ? 0 : 1, transform: pos.getTranslateTransform() }]}
    >
      <Piece color={piece.color} type={piece.type} size={cell} set={pieceSet} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  board: { position: 'relative', overflow: 'hidden', borderRadius: 6 },
  square: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  piece: { position: 'absolute', left: 0, top: 0 },
  drag: { position: 'absolute', left: 0, top: 0, zIndex: 10 },
  check: { width: '86%', height: '86%', opacity: 0.75, shadowOpacity: 1, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } },
  captureRing: { width: '92%', height: '92%' },
  rank: { position: 'absolute', left: 3, top: 1, fontWeight: '700' },
  file: { position: 'absolute', right: 3, bottom: 0, fontWeight: '700' },
});
