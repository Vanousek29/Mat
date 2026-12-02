// Vše se ukládá lokálně do zařízení (localStorage) => funguje offline.
import { useSyncExternalStore } from 'react';
import type { Variant } from '../chess/rules';

export type Lang = 'cs' | 'en';

export interface CustomTheme {
  bg: string;
  accent: string;
  light: string;
  dark: string;
}

export interface Settings {
  themeId: string;
  /** null = podle stylu */
  boardId: string | null;
  piecesId: string | null;
  playerName: string;
  lang: Lang;
  showLegal: boolean;
  showEval: boolean;
  autoFlip: boolean;
  sound: boolean;
  haptics: boolean;
  animate: boolean;
  premove: boolean;
  engineDepth: number;
  engineLines: number;
  checkUpdates: boolean;
  unlockAll: boolean;
  custom: CustomTheme;
  lastBotId: string;
  lastTime: string;
  lastVariant: Variant;
}

export interface TimeControl {
  id: string;
  label: string;
  /** minuty; 0 = bez času */
  minutes: number;
  inc: number;
}

export const TIME_CONTROLS: TimeControl[] = [
  { id: 'none', label: '∞', minutes: 0, inc: 0 },
  { id: '1', label: '1 min', minutes: 1, inc: 0 },
  { id: '3', label: '3 min', minutes: 3, inc: 0 },
  { id: '5', label: '5 min', minutes: 5, inc: 0 },
  { id: '10', label: '10 min', minutes: 10, inc: 0 },
  { id: '15+10', label: '15 + 10', minutes: 15, inc: 10 },
];

export type GameMode = 'bot' | 'local';
export type Color = 'w' | 'b';
export type MoveClass = 'brilliant' | 'best' | 'excellent' | 'good' | 'inaccuracy' | 'mistake' | 'blunder' | 'book';

export interface Review {
  acc: { w: number; b: number };
  /** win% bílého po každém tahu (index 0 = výchozí pozice) */
  wp: number[];
  classes: MoveClass[];
  best: (string | null)[];
  depth: number;
}

export interface SavedGame {
  id: string;
  mode: GameMode;
  variant?: Variant;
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
  /** tréninkový cíl (koncovky): co musí hráč docílit */
  goal?: 'win' | 'draw';
  trainId?: string;
  campaign?: boolean;
  review?: Review;
  createdAt: number;
  updatedAt: number;
}

export type WDL = { win: number; draw: number; loss: number };

export interface Stats {
  wins: number;
  losses: number;
  draws: number;
  elo: number;
  eloHistory: number[];
  byColor: { w: WDL; b: WDL };
  openings: Record<string, number>;
  mistakes: { inaccuracy: number; mistake: number; blunder: number; reviewed: number };
  solved: string[];
  puzzleRating: number;
  puzzleHistory: number[];
  rushBest: number;
  streak: { lastDay: string; count: number };
  achievements: string[];
  campaign: number;
  beaten: string[];
  lessonsDone: string[];
  openingsDone: string[];
  endgamesDone: string[];
  variantWins: number;
}

const KEY = { settings: 'mat.settings', games: 'mat.games', stats: 'mat.stats', bots: 'mat.custombots' };
export const STORAGE_KEYS = Object.values(KEY);

const sysLang: Lang = typeof navigator !== 'undefined' && !navigator.language?.startsWith('cs') && !navigator.language?.startsWith('sk') ? 'en' : 'cs';

export const DEFAULT_SETTINGS: Settings = {
  themeId: 'klasik', boardId: null, piecesId: null, playerName: sysLang === 'cs' ? 'Hráč' : 'Player', lang: sysLang,
  showLegal: true, showEval: true, autoFlip: false, sound: true, haptics: true, animate: true, premove: true,
  engineDepth: 16, engineLines: 2, checkUpdates: true, unlockAll: false,
  custom: { bg: '#1E2A38', accent: '#4FC3F7', light: '#DCE8F2', dark: '#5B7EA4' },
  lastBotId: 'honza', lastTime: '10', lastVariant: 'standard',
};
const wdl = (): WDL => ({ win: 0, draw: 0, loss: 0 });
export const DEFAULT_STATS: Stats = {
  wins: 0, losses: 0, draws: 0, elo: 800, eloHistory: [800], byColor: { w: wdl(), b: wdl() }, openings: {},
  mistakes: { inaccuracy: 0, mistake: 0, blunder: 0, reviewed: 0 },
  solved: [], puzzleRating: 1000, puzzleHistory: [1000], rushBest: 0, streak: { lastDay: '', count: 0 },
  achievements: [], campaign: 0, beaten: [], lessonsDone: [], openingsDone: [], endgamesDone: [], variantWins: 0,
};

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
export const customBotsStore = createStore(readList<CustomBotData>(KEY.bots), (v) => write(KEY.bots, v));

/** Vlastní soupeř/trenér vytvořený v appce (fotka jako data URL). */
export interface CustomBotData {
  id: string;
  name: string;
  kind: 'coach' | 'star';
  elo: number;
  photo?: string;
  avatar: string;
  desc: string;
  lines: { start: string[]; capture: string[]; lost_piece: string[]; win: string[]; lose: string[]; idle: string[] };
}

export function useStore<T>(store: { get: () => T; subscribe: (cb: () => void) => () => void }): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}

export const updateSettings = (patch: Partial<Settings>) => settingsStore.set((s) => ({ ...s, ...patch }));
export const updateStats = (fn: (s: Stats) => Stats) => statsStore.set(fn);

export function saveGame(g: SavedGame) {
  gamesStore.set((list) => {
    const rest = list.filter((x) => x.id !== g.id);
    return [{ ...g, updatedAt: Date.now() }, ...rest].slice(0, 200); // max 200 partií
  });
}
export const getGame = (id: string) => gamesStore.get().find((g) => g.id === id);
export const deleteGame = (id: string) => gamesStore.set((l) => l.filter((g) => g.id !== id));
export const unfinishedGame = (list: SavedGame[]) => list.find((g) => !g.result && !g.trainId);

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const today = () => new Date().toISOString().slice(0, 10);

/** Den v řadě (úlohy, lekce…). */
export function touchStreak(s: Stats): Stats {
  const t = today();
  const y = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  if (s.streak.lastDay === t) return s;
  return { ...s, streak: { lastDay: t, count: s.streak.lastDay === y ? s.streak.count + 1 : 1 } };
}

/** Záloha všech dat do JSON. */
export function exportAll(): string {
  const data: Record<string, unknown> = { app: 'mat', version: 1, exportedAt: new Date().toISOString() };
  for (const k of STORAGE_KEYS) {
    try {
      data[k] = JSON.parse(localStorage.getItem(k) ?? 'null');
    } catch {
      data[k] = null;
    }
  }
  return JSON.stringify(data);
}

export function importAll(json: string): boolean {
  try {
    const data = JSON.parse(json);
    if (data.app !== 'mat') return false;
    for (const k of STORAGE_KEYS) if (data[k] != null) localStorage.setItem(k, JSON.stringify(data[k]));
    return true;
  } catch {
    return false;
  }
}
