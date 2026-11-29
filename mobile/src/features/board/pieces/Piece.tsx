import { memo } from 'react';
import { SvgXml } from 'react-native-svg';

import type { Color, PieceSymbol } from '@/domain/chess/types';
import type { PieceSetId } from '@/state/settingsStore';
import { classicSet } from './classicSet';
import { neoSet } from './neoSet';
import type { PieceSvgSet } from './types';

export const PIECE_SETS: Record<PieceSetId, { name: string; svgs: PieceSvgSet }> = {
  classic: { name: 'Classic', svgs: classicSet },
  neo: { name: 'Neo', svgs: neoSet },
};

const NAMES: Record<PieceSymbol, string> = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };

export function pieceName(color: Color, type: PieceSymbol): string {
  return `${color === 'w' ? 'white' : 'black'} ${NAMES[type]}`;
}

interface PieceProps {
  color: Color;
  type: PieceSymbol;
  size: number;
  set: PieceSetId;
}

export const Piece = memo(function Piece({ color, type, size, set }: PieceProps) {
  return <SvgXml xml={PIECE_SETS[set].svgs[`${color}${type}`]} width={size} height={size} />;
});
