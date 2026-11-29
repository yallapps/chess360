import { replayUci } from '@/domain/chess/replay';
import { START_FEN } from '@/domain/chess/rules';
import { cellToSquare, isLightSquare, parseBoard, pointToSquare, squareToCell, trackPieces, type TrackedPiece } from '../boardModel';

let seq = 0;
const id = () => `n${++seq}`;

function track(fens: string[]): TrackedPiece[][] {
  const out: TrackedPiece[][] = [];
  let prev: TrackedPiece[] = [];
  for (const f of fens) {
    prev = trackPieces(prev, parseBoard(f), id);
    out.push(prev);
  }
  return out;
}

const idAt = (pieces: TrackedPiece[], sq: string) => pieces.find((p) => p.square === sq)?.id;

describe('board geometry', () => {
  it('maps squares for both orientations', () => {
    expect(squareToCell('a1', 'w')).toEqual({ col: 0, row: 7 });
    expect(squareToCell('a1', 'b')).toEqual({ col: 7, row: 0 });
    expect(cellToSquare(4, 4, 'w')).toBe('e4');
    expect(cellToSquare(4, 4, 'b')).toBe('d5');
    expect(pointToSquare(10, 10, 320, 'w')).toBe('a8');
    expect(pointToSquare(-1, 10, 320, 'w')).toBeNull();
  });

  it('colours squares correctly', () => {
    expect(isLightSquare('a1')).toBe(false);
    expect(isLightSquare('h1')).toBe(true);
  });

  it('parses the start position', () => {
    expect(parseBoard(START_FEN)).toHaveLength(32);
  });
});

describe('piece tracking', () => {
  it('keeps the identity of a moved piece', () => {
    const { fens } = replayUci(START_FEN, ['g1f3']);
    const [a, b] = track(fens);
    expect(idAt(b!, 'f3')).toBe(idAt(a!, 'g1'));
    expect(idAt(b!, 'e2')).toBe(idAt(a!, 'e2'));
  });

  it('moves both king and rook when castling', () => {
    const fen = 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1';
    const { fens } = replayUci(fen, ['e1g1']);
    const [a, b] = track(fens);
    expect(idAt(b!, 'g1')).toBe(idAt(a!, 'e1'));
    expect(idAt(b!, 'f1')).toBe(idAt(a!, 'h1'));
  });

  it('removes the pawn captured en passant', () => {
    const { fens } = replayUci(START_FEN, ['e2e4', 'a7a6', 'e4e5', 'd7d5', 'e5d6']);
    const states = track(fens);
    const before = states[4]!;
    const after = states[5]!;
    expect(after).toHaveLength(31);
    expect(idAt(after, 'd6')).toBe(idAt(before, 'e5'));
  });

  it('gives a promoted piece a new identity', () => {
    const { fens } = replayUci('8/P6k/8/8/8/8/8/K7 w - - 0 1', ['a7a8q']);
    const [a, b] = track(fens);
    expect(idAt(b!, 'a8')).toBeDefined();
    expect(b!.map((p) => p.id)).not.toContain(idAt(a!, 'a7'));
  });

  it('restores identities on take-back', () => {
    const { fens } = replayUci(START_FEN, ['e2e4']);
    const [a, b] = track(fens);
    const back = trackPieces(b!, parseBoard(fens[0]!), id);
    expect(idAt(back, 'e2')).toBe(idAt(a!, 'e2'));
  });
});
