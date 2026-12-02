// Offline úlohy: 17 základních matů (ověřeno Stockfishem) + 1000 úloh z databáze Lichess (CC0).
// moves = řešení v UCI; liché indexy (1, 3…) hraje automaticky soupeř. last = tah soupeře, který k pozici vedl.
import RAW from '../data/puzzles.json';
import { lang } from '../i18n';

export interface Puzzle {
  id: string;
  fen: string;
  moves: string[];
  rating: number;
  themes: string[];
  last?: string;
  title?: { cs: string; en: string };
}

const BASIC: Puzzle[] = [
  { id: 'p01', title: { cs: 'Školácký mat', en: "Scholar's mate" }, fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', moves: ['h5f7'], rating: 400, themes: ['mate', 'mateIn1'] },
  { id: 'p02', title: { cs: 'Bláznův mat', en: "Fool's mate" }, fen: 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2', moves: ['d8h4'], rating: 400, themes: ['mate', 'mateIn1'] },
  { id: 'p03', title: { cs: 'Zadní řada', en: 'Back rank' }, fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', moves: ['d1d8'], rating: 500, themes: ['mate', 'mateIn1', 'backRankMate'] },
  { id: 'p04', title: { cs: 'Žebřík', en: 'Ladder' }, fen: 'k7/8/1K6/8/8/8/8/7R w - - 0 1', moves: ['h1h8'], rating: 500, themes: ['mate', 'mateIn1', 'endgame'] },
  { id: 'p05', title: { cs: 'Dáma vniká', en: 'Queen invades' }, fen: '6k1/5ppp/8/8/8/1q6/5PPP/6K1 b - - 0 1', moves: ['b3b1'], rating: 550, themes: ['mate', 'mateIn1', 'backRankMate'] },
  { id: 'p06', title: { cs: 'Udušený mat', en: 'Smothered mate' }, fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', moves: ['g5f7'], rating: 650, themes: ['mate', 'mateIn1'] },
  { id: 'p07', title: { cs: 'Polibek smrti', en: 'Kiss of death' }, fen: '5rk1/6pp/8/6NQ/8/8/8/6K1 w - - 0 1', moves: ['h5h7'], rating: 650, themes: ['mate', 'mateIn1'] },
  { id: 'p08', title: { cs: 'Věž bere', en: 'Rook takes' }, fen: '2r3k1/5ppp/8/8/1Q6/8/5PPP/2R3K1 w - - 0 1', moves: ['c1c8'], rating: 700, themes: ['mate', 'mateIn1', 'backRankMate'] },
  { id: 'p09', title: { cs: 'Král pomáhá', en: 'King helps' }, fen: '6k1/6p1/6Kp/8/8/8/8/1R6 w - - 0 1', moves: ['b1b8'], rating: 700, themes: ['mate', 'mateIn1', 'endgame'] },
  { id: 'p10', title: { cs: 'Dáma u krále', en: 'Queen by the king' }, fen: '7k/5Qpp/8/8/8/8/6PP/6K1 w - - 0 1', moves: ['f7e8'], rating: 750, themes: ['mate', 'mateIn1'] },
  { id: 'p11', title: { cs: 'Kůň v rohu', en: 'Knight in the corner' }, fen: 'r5rk/6pp/7N/8/8/8/1Q4PP/6K1 w - - 0 1', moves: ['h6f7'], rating: 800, themes: ['mate', 'mateIn1'] },
  { id: 'p12', title: { cs: 'Kryté pole', en: 'Covered square' }, fen: '3r2k1/5ppp/8/8/8/8/2Q2PPP/3R2K1 w - - 0 1', moves: ['d1d8'], rating: 800, themes: ['mate', 'mateIn1'] },
  { id: 'p13', title: { cs: 'Dlouhá diagonála', en: 'Long diagonal' }, fen: '7k/6pp/8/8/8/8/1Q6/1R4K1 w - - 0 1', moves: ['b2b8'], rating: 850, themes: ['mate', 'mateIn1'] },
  { id: 'p14', title: { cs: 'Rohová věž', en: 'Corner rook' }, fen: 'r6k/6pp/8/8/8/8/6PP/R4RK1 w - - 0 1', moves: ['a1a8'], rating: 900, themes: ['mate', 'mateIn1'] },
  { id: 'p15', title: { cs: 'Věžový žebřík', en: 'Rook ladder' }, fen: '6k1/8/8/8/8/8/R7/1R4K1 w - - 0 1', moves: ['a2a7', 'g8f8', 'b1b8'], rating: 1000, themes: ['mate', 'mateIn2', 'endgame'] },
  { id: 'p16', title: { cs: 'Légalův mat', en: "Légal's mate" }, fen: 'r2qkbnr/ppp2ppp/2np4/4N3/2B1P1b1/2N5/PPPP1PPP/R1BbK2R w KQkq - 0 1', moves: ['c4f7', 'e8e7', 'c3d5'], rating: 1200, themes: ['mate', 'mateIn2', 'opening'] },
  { id: 'p17', title: { cs: 'Střelec a dáma', en: 'Bishop and queen' }, fen: '6k1/5p1p/6p1/8/8/8/1B3PPP/1Q4K1 w - - 0 1', moves: ['b2f6', 'h7h6', 'b1b8', 'g8h7', 'b8h8'], rating: 1450, themes: ['mate', 'mateIn3'] },
];

const LICHESS: Puzzle[] = (RAW as [string, string, string, number, string, string][]).map(([id, fen, moves, rating, themes, last]) => ({
  id, fen, moves: moves.split(' '), rating, themes: themes ? themes.split(' ') : [], last,
}));

export const PUZZLES: Puzzle[] = [...BASIC, ...LICHESS].sort((a, b) => a.rating - b.rating);
export const puzzleById = (id: string) => PUZZLES.find((p) => p.id === id);

export const THEME_NAMES: Record<string, { cs: string; en: string }> = {
  mate: { cs: 'Mat', en: 'Checkmate' }, mateIn1: { cs: 'Mat 1 tahem', en: 'Mate in 1' }, mateIn2: { cs: 'Mat 2 tahy', en: 'Mate in 2' },
  mateIn3: { cs: 'Mat 3 tahy', en: 'Mate in 3' }, mateIn4: { cs: 'Mat 4 tahy', en: 'Mate in 4' }, fork: { cs: 'Vidlička', en: 'Fork' },
  pin: { cs: 'Vazba', en: 'Pin' }, skewer: { cs: 'Rentgen', en: 'Skewer' }, sacrifice: { cs: 'Oběť', en: 'Sacrifice' },
  discoveredAttack: { cs: 'Odtažný útok', en: 'Discovered attack' }, deflection: { cs: 'Odlákání', en: 'Deflection' },
  attraction: { cs: 'Vlákání', en: 'Attraction' }, hangingPiece: { cs: 'Visící figura', en: 'Hanging piece' },
  backRankMate: { cs: 'Mat na zadní řadě', en: 'Back rank mate' }, endgame: { cs: 'Koncovka', en: 'Endgame' },
  middlegame: { cs: 'Střední hra', en: 'Middlegame' }, opening: { cs: 'Zahájení', en: 'Opening' }, promotion: { cs: 'Proměna', en: 'Promotion' },
  advancedPawn: { cs: 'Daleký pěšec', en: 'Advanced pawn' }, kingsideAttack: { cs: 'Útok na krále', en: 'Kingside attack' },
  trappedPiece: { cs: 'Chycená figura', en: 'Trapped piece' }, crushing: { cs: 'Drtivá výhoda', en: 'Crushing' }, advantage: { cs: 'Výhoda', en: 'Advantage' },
  exposedKing: { cs: 'Odkrytý král', en: 'Exposed king' }, defensiveMove: { cs: 'Obrana', en: 'Defensive move' }, quietMove: { cs: 'Tichý tah', en: 'Quiet move' },
  doubleCheck: { cs: 'Dvojšach', en: 'Double check' }, rookEndgame: { cs: 'Věžová koncovka', en: 'Rook endgame' }, pawnEndgame: { cs: 'Pěšcová koncovka', en: 'Pawn endgame' },
};

export const themeName = (t: string) => THEME_NAMES[t]?.[lang()] ?? t;
export const FILTER_THEMES = ['mateIn1', 'mateIn2', 'mateIn3', 'fork', 'pin', 'skewer', 'sacrifice', 'discoveredAttack', 'deflection', 'hangingPiece', 'backRankMate', 'promotion', 'endgame', 'opening'];

export function puzzleTitle(p: Puzzle) {
  if (p.title) return p.title[lang()];
  const t = p.themes.find((x) => THEME_NAMES[x] && !['middlegame', 'endgame', 'crushing', 'advantage', 'mate'].includes(x)) ?? p.themes[0];
  return t ? themeName(t) : lang() === 'en' ? 'Puzzle' : 'Úloha';
}

/** Denní úloha – stejná pro všechny v daný den, funguje offline. */
export function dailyPuzzle(date = new Date()): Puzzle {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  const pool = PUZZLES.filter((p) => p.rating >= 900 && p.rating <= 1700);
  return pool[(day * 7919) % pool.length];
}

/** Nejbližší nevyřešená úloha k ratingu hráče (s trochou náhody). */
export function nextRated(rating: number, solved: string[], theme?: string): Puzzle {
  const pool = PUZZLES.filter((p) => !solved.includes(p.id) && (!theme || p.themes.includes(theme)));
  const src = pool.length ? pool : PUZZLES;
  const near = src.filter((p) => Math.abs(p.rating - rating) < 150);
  const list = near.length >= 3 ? near : [...src].sort((a, b) => Math.abs(a.rating - rating) - Math.abs(b.rating - rating)).slice(0, 10);
  return list[Math.floor(Math.random() * list.length)];
}

/** Puzzle Rush: n-tá úloha (obtížnost roste). */
export function rushPuzzle(n: number, used: Set<string>): Puzzle {
  const target = 600 + n * 70;
  const list = PUZZLES.filter((p) => !used.has(p.id) && Math.abs(p.rating - target) < 160);
  const pool = list.length ? list : PUZZLES.filter((p) => !used.has(p.id));
  return pool[Math.floor(Math.random() * pool.length)];
}

/** Elo změna po úloze */
export function eloDelta(player: number, puzzle: number, win: boolean, k = 24) {
  const exp = 1 / (1 + Math.pow(10, (puzzle - player) / 400));
  return Math.round(k * ((win ? 1 : 0) - exp));
}
