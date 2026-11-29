import { memo } from 'react';
import { SvgXml } from 'react-native-svg';

import type { Color, PieceSymbol } from '@/domain/chess/types';
import { getMessages } from '@/i18n';
import type { PieceSetId } from '@/state/settingsStore';
import { classicSet } from './classicSet';
import { neoSet } from './neoSet';
import type { PieceSvgSet } from './types';

export const PIECE_SETS: Record<PieceSetId, { name: string; svgs: PieceSvgSet }> = {
  classic: { name: 'Classic', svgs: classicSet },
  neo: { name: 'Neo', svgs: neoSet },
};

export function pieceName(color: Color, type: PieceSymbol): string {
  const p = getMessages().pieces;
  return p.pieceName(color, p.names[type]);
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
