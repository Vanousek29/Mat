// Vše se ukládá lokálně do zařízení (localStorage) => funguje offline.
import { useSyncExternalStore } from 'react';

export interface Settings {
  themeId: string;
  /** null = podle stylu */
  boardId: string | null;
  piecesId: string | null;
  playerName: string;
  showLegal: boolean;
  showEval: boolean;
  autoFlip: boolean;
  lastBotId: string;
  lastTime: string;
}

export interface TimeControl {
  id: string;
  label: string;
  /** minuty; 0 = bez času */
  minutes: number;
  inc: number;
}

export const TIME_CONTROLS: TimeControl[] = [
  { id: 'none', label: 'Bez času', minutes: 0, inc: 0 },
  { id: '3', label: '3 min', minutes: 3, inc: 0 },
  { id: '5', label: '5 min', minutes: 5, inc: 0 },
  { id: '10', label: '10 min', minutes: 10, inc: 0 },
  { id: '15+10', label: '15 + 10', minutes: 15, inc: 10 },
];

export type GameMode = 'bot' | 'local';
export type Color = 'w' | 'b';

export interface SavedGame {
  id: string;
  mode: GameMode;
  botId?: string;
  /** za koho hraje hráč (u 'local' = kdo je dole na začátku) */
  playerColor: Color;
  startFen?: string;
  moves: string[]; // UCI
  timeId: string;
  /** zbývající čas v ms (null = bez času) */
  clock: { w: number; b: number } | null;
  result?: '1-0' | '0-1' | '1/2-1/2';
  reason?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Stats {
  wins: number;
  losses: number;
  draws: number;
  solved: string[];
  streak: { lastDay: string; count: number };
}

const KEY = { settings: 'mat.settings', games: 'mat.games', stats: 'mat.stats' };

const DEFAULT_SETTINGS: Settings = {
  themeId: 'klasik', boardId: null, piecesId: null, playerName: 'Hráč',
  showLegal: true, showEval: true, autoFlip: false, lastBotId: 'honza', lastTime: '10',
};
const DEFAULT_STATS: Stats = { wins: 0, losses: 0, draws: 0, solved: [], streak: { lastDay: '', count: 0 } };

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}
function readList<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
function write(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* plné úložiště / private mode – ignorujeme */
  }
}

// --- malý reaktivní store ---
function createStore<T>(initial: T, persist: (v: T) => void) {
  let value = initial;
  const subs = new Set<() => void>();
  return {
    get: () => value,
    set(next: T | ((v: T) => T)) {
      value = typeof next === 'function' ? (next as (v: T) => T)(value) : next;
      persist(value);
      subs.forEach((s) => s());
    },
    subscribe(cb: () => void) {
      subs.add(cb);
      return () => subs.delete(cb);
    },
  };
}

export const settingsStore = createStore(read(KEY.settings, DEFAULT_SETTINGS), (v) => write(KEY.settings, v));
export const gamesStore = createStore(readList<SavedGame>(KEY.games), (v) => write(KEY.games, v));
export const statsStore = createStore(read(KEY.stats, DEFAULT_STATS), (v) => write(KEY.stats, v));

export function useStore<T>(store: { get: () => T; subscribe: (cb: () => void) => () => void }): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}

export const updateSettings = (patch: Partial<Settings>) => settingsStore.set((s) => ({ ...s, ...patch }));

export function saveGame(g: SavedGame) {
  gamesStore.set((list) => {
    const rest = list.filter((x) => x.id !== g.id);
    return [{ ...g, updatedAt: Date.now() }, ...rest].slice(0, 50); // max 50 partií
  });
}
export const getGame = (id: string) => gamesStore.get().find((g) => g.id === id);
export const deleteGame = (id: string) => gamesStore.set((l) => l.filter((g) => g.id !== id));
export const unfinishedGame = (list: SavedGame[]) => list.find((g) => !g.result);

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function recordResult(g: SavedGame) {
  if (g.mode !== 'bot' || !g.result) return;
  const won = (g.result === '1-0' && g.playerColor === 'w') || (g.result === '0-1' && g.playerColor === 'b');
  statsStore.set((s) => ({
    ...s,
    wins: s.wins + (won ? 1 : 0),
    draws: s.draws + (g.result === '1/2-1/2' ? 1 : 0),
    losses: s.losses + (!won && g.result !== '1/2-1/2' ? 1 : 0),
  }));
}

export function markSolved(id: string) {
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  statsStore.set((s) => ({
    ...s,
    solved: s.solved.includes(id) ? s.solved : [...s.solved, id],
    streak:
      s.streak.lastDay === today ? s.streak
        : { lastDay: today, count: s.streak.lastDay === yesterday ? s.streak.count + 1 : 1 },
  }));
}
