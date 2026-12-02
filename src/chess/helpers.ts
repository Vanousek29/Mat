import { Chess } from 'chess.js';
import { lang } from '../i18n';

/** Přehraje UCI tahy od výchozí pozice. Neplatné tahy přeskočí (ochrana proti poškozenému uložení). */
export function replay(moves: string[], startFen?: string): Chess {
  const c = new Chess(startFen);
  for (const m of moves) {
    try {
      c.move(uciToObj(m));
    } catch {
      break;
    }
  }
  return c;
}

export function uciToObj(uci: string) {
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] };
}

/** SAN s českými zkratkami figurek (K D V S J). */
export function toCzech(san: string) {
  return san.replace(/[KQRBN]/g, (p) => ({ K: 'K', Q: 'D', R: 'V', B: 'S', N: 'J' })[p]!);
}

/** Zápis tahu podle jazyka (česky K D V S J, anglicky K Q R B N). */
export const nota = (san: string) => (lang() === 'cs' ? toCzech(san) : san);

export function sanList(moves: string[], startFen?: string): string[] {
  const c = new Chess(startFen);
  const out: string[] = [];
  for (const m of moves) {
    try {
      out.push(c.move(uciToObj(m)).san);
    } catch {
      break;
    }
  }
  return out;
}

export interface Outcome {
  result: '1-0' | '0-1' | '1/2-1/2';
  reason: string;
}

export function outcome(c: Chess): Outcome | null {
  if (c.isCheckmate()) return { result: c.turn() === 'w' ? '0-1' : '1-0', reason: 'Mat' };
  if (c.isStalemate()) return { result: '1/2-1/2', reason: 'Pat' };
  if (c.isInsufficientMaterial()) return { result: '1/2-1/2', reason: 'Nedostatek materiálu' };
  if (c.isThreefoldRepetition()) return { result: '1/2-1/2', reason: 'Trojí opakování' };
  if (c.isDraw()) return { result: '1/2-1/2', reason: 'Pravidlo 50 tahů' };
  return null;
}

export function formatClock(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (ms < 10000 && ms > 0) return (Math.max(0, ms) / 1000).toFixed(1);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Sebrané figurky (podle rozdílu oproti základní sadě). */
export function captured(c: Chess): { w: string[]; b: string[]; diff: number } {
  const start: Record<string, number> = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  const val: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };
  const count = { w: { ...start, p: 8 }, b: { ...start } } as Record<'w' | 'b', Record<string, number>>;
  for (const row of c.board()) for (const p of row) if (p && p.type !== 'k') count[p.color][p.type]--;
  const list = (col: 'w' | 'b') =>
    ['q', 'r', 'b', 'n', 'p'].flatMap((t) => Array(Math.max(0, count[col][t])).fill(t) as string[]);
  // w = figurky, které bílý sebral (tj. chybějící černé)
  const w = list('b');
  const b = list('w');
  const sum = (l: string[]) => l.reduce((a, t) => a + val[t], 0);
  return { w, b, diff: sum(w) - sum(b) };
}
