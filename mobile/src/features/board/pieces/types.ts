/** SVG markup per piece, keyed by color + type, e.g. "wk", "bp". */
export type PieceKey = `${'w' | 'b'}${'k' | 'q' | 'r' | 'b' | 'n' | 'p'}`;

export type PieceSvgSet = Record<PieceKey, string>;
