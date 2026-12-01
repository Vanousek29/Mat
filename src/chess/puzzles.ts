// Offline úlohy. Řešení ověřené Stockfishem (hloubka 18).
// moves = tahy v UCI; liché indexy (1, 3…) hraje automaticky soupeř.
export interface Puzzle {
  id: string;
  title: string;
  fen: string;
  moves: string[];
  rating: number;
  theme: string;
}

export const PUZZLES: Puzzle[] = [
  { id: 'p01', title: 'Školácký mat', fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', moves: ['h5f7'], rating: 400, theme: 'Mat 1 tahem' },
  { id: 'p02', title: 'Bláznův mat', fen: 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2', moves: ['d8h4'], rating: 400, theme: 'Mat 1 tahem' },
  { id: 'p03', title: 'Zadní řada', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', moves: ['d1d8'], rating: 500, theme: 'Mat 1 tahem' },
  { id: 'p04', title: 'Žebřík', fen: 'k7/8/1K6/8/8/8/8/7R w - - 0 1', moves: ['h1h8'], rating: 500, theme: 'Mat 1 tahem' },
  { id: 'p05', title: 'Dáma vniká', fen: '6k1/5ppp/8/8/8/1q6/5PPP/6K1 b - - 0 1', moves: ['b3b1'], rating: 550, theme: 'Mat 1 tahem' },
  { id: 'p06', title: 'Udušený mat', fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', moves: ['g5f7'], rating: 650, theme: 'Mat 1 tahem' },
  { id: 'p07', title: 'Polibek smrti', fen: '5rk1/6pp/8/6NQ/8/8/8/6K1 w - - 0 1', moves: ['h5h7'], rating: 650, theme: 'Mat 1 tahem' },
  { id: 'p08', title: 'Věž bere', fen: '2r3k1/5ppp/8/8/1Q6/8/5PPP/2R3K1 w - - 0 1', moves: ['c1c8'], rating: 700, theme: 'Mat 1 tahem' },
  { id: 'p09', title: 'Král pomáhá', fen: '6k1/6p1/6Kp/8/8/8/8/1R6 w - - 0 1', moves: ['b1b8'], rating: 700, theme: 'Mat 1 tahem' },
  { id: 'p10', title: 'Dáma u krále', fen: '7k/5Qpp/8/8/8/8/6PP/6K1 w - - 0 1', moves: ['f7e8'], rating: 750, theme: 'Mat 1 tahem' },
  { id: 'p11', title: 'Kůň v rohu', fen: 'r5rk/6pp/7N/8/8/8/1Q4PP/6K1 w - - 0 1', moves: ['h6f7'], rating: 800, theme: 'Mat 1 tahem' },
  { id: 'p12', title: 'Kryté pole', fen: '3r2k1/5ppp/8/8/8/8/2Q2PPP/3R2K1 w - - 0 1', moves: ['d1d8'], rating: 800, theme: 'Mat 1 tahem' },
  { id: 'p13', title: 'Dlouhá diagonála', fen: '7k/6pp/8/8/8/8/1Q6/1R4K1 w - - 0 1', moves: ['b2b8'], rating: 850, theme: 'Mat 1 tahem' },
  { id: 'p14', title: 'Rohová věž', fen: 'r6k/6pp/8/8/8/8/6PP/R4RK1 w - - 0 1', moves: ['a1a8'], rating: 900, theme: 'Mat 1 tahem' },
  { id: 'p15', title: 'Věžový žebřík', fen: '6k1/8/8/8/8/8/R7/1R4K1 w - - 0 1', moves: ['a2a7', 'g8f8', 'b1b8'], rating: 1000, theme: 'Mat 2 tahy' },
  { id: 'p16', title: 'Légalův mat', fen: 'r2qkbnr/ppp2ppp/2np4/4N3/2B1P1b1/2N5/PPPP1PPP/R1BbK2R w KQkq - 0 1', moves: ['c4f7', 'e8e7', 'c3d5'], rating: 1200, theme: 'Mat 2 tahy' },
  { id: 'p17', title: 'Střelec a dáma', fen: '6k1/5p1p/6p1/8/8/8/1B3PPP/1Q4K1 w - - 0 1', moves: ['b2f6', 'h7h6', 'b1b8', 'g8h7', 'b8h8'], rating: 1450, theme: 'Mat 3 tahy' },
];

/** Denní úloha – stejná pro všechny v daný den, funguje offline. */
export function dailyPuzzle(date = new Date()): Puzzle {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return PUZZLES[(day * 7) % PUZZLES.length];
}
