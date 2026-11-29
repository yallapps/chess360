import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { START_FEN } from '@/domain/chess/rules';
import { ThemeProvider } from '@/ui/theme/ThemeProvider';
import { ChessBoard, type ChessBoardProps } from '../ChessBoard';

// Screen-reader mode renders one accessible button per square, which lets the
// tests drive the same tap logic as touch input without simulating gestures.
beforeEach(() => {
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(true);
});

async function renderBoard(props: Partial<ChessBoardProps> = {}) {
  const onMove = jest.fn();
  await render(
    <ThemeProvider>
      <ChessBoard
        fen={START_FEN}
        size={320}
        orientation="w"
        movableColors={['w']}
        onMove={onMove}
        pieceSet="classic"
        showCoordinates
        showLegalMoves
        animate={false}
        {...props}
      />
    </ThemeProvider>,
  );
  // Let the screen-reader query resolve.
  await act(async () => {});
  return onMove;
}

const square = (label: RegExp) => screen.getByRole('button', { name: label });

describe('ChessBoard', () => {
  it('moves a piece with two taps', async () => {
    const onMove = await renderBoard();
    await fireEvent.press(square(/^e2, white pawn$/));
    expect(square(/^e4, legal move$/)).toBeTruthy();
    await fireEvent.press(square(/^e4, legal move$/));
    expect(onMove).toHaveBeenCalledWith({ from: 'e2', to: 'e4' });
  });

  it('does not select opponent pieces or make illegal moves', async () => {
    const onMove = await renderBoard();
    await fireEvent.press(square(/^e7, black pawn$/));
    expect(screen.queryByRole('button', { name: /selected/ })).toBeNull();
    await fireEvent.press(square(/^e2, white pawn$/));
    await fireEvent.press(square(/^e5$/));
    expect(onMove).not.toHaveBeenCalled();
  });

  it('asks which piece to promote to', async () => {
    const onMove = await renderBoard({ fen: '8/P6k/8/8/8/8/8/K7 w - - 0 1' });
    await fireEvent.press(square(/^a7, white pawn$/));
    await fireEvent.press(square(/^a8, legal move$/));
    await fireEvent.press(screen.getByRole('button', { name: 'Promote to white knight' }));
    expect(onMove).toHaveBeenCalledWith({ from: 'a7', to: 'a8', promotion: 'n' });
  });

  it('is read-only when no colour may move', async () => {
    await renderBoard({ movableColors: [] });
    expect(screen.queryByRole('button', { name: /^e2/ })).toBeNull();
  });
});
