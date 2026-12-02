import { useEffect } from 'react';
import { settingsStore, statsStore, useStore } from '../store/storage';
import { applyTheme, BOARDS, customBoard, customTheme, THEMES, type BoardColors, type Theme } from './themes';
import { pieceSetById } from './pieces';
import { isThemeUnlocked } from '../achievements';

export function themeById(id: string, s = settingsStore.get()): Theme {
  if (id === 'custom') return customTheme(s.custom);
  const t = THEMES.find((x) => x.id === id) ?? THEMES[0];
  return isThemeUnlocked(t, statsStore.get()) ? t : THEMES[0];
}

export function boardById(id: string, s = settingsStore.get()): BoardColors {
  if (id === 'custom') return customBoard(s.custom);
  return BOARDS.find((b) => b.id === id) ?? BOARDS[0];
}

/** Aktivní styl + šachovnice + figurky (šachovnici a figurky jde nakombinovat zvlášť). */
export function useTheme() {
  const s = useStore(settingsStore);
  useStore(statsStore);
  const theme = themeById(s.themeId, s);
  return {
    theme,
    board: boardById(s.boardId ?? theme.board, s),
    pieces: pieceSetById(s.piecesId ?? theme.pieces),
    labels: theme.labels[s.lang] ?? theme.labels.cs,
  };
}

export function useApplyTheme() {
  const { theme } = useTheme();
  useEffect(() => applyTheme(theme), [theme]);
}
