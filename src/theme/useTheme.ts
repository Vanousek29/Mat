import { useEffect } from 'react';
import { settingsStore, useStore } from '../store/storage';
import { applyTheme, boardById, themeById } from './themes';
import { pieceSetById } from './pieces';

/** Aktivní styl + šachovnice + figurky (šachovnici a figurky jde nakombinovat zvlášť). */
export function useTheme() {
  const s = useStore(settingsStore);
  const theme = themeById(s.themeId);
  return {
    theme,
    board: boardById(s.boardId ?? theme.board),
    pieces: pieceSetById(s.piecesId ?? theme.pieces),
  };
}

export function useApplyTheme() {
  const { theme } = useTheme();
  useEffect(() => applyTheme(theme), [theme]);
}
