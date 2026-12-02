// Pravidla šachů a variant přes chessops (standard, 960, King of the Hill, tři šachy, Atomic).
import { parseFen, makeFen, INITIAL_FEN } from 'chessops/fen';
import { setupPosition } from 'chessops/variant';
import { makeSanAndPlay } from 'chessops/san';
import { makeSquare, parseSquare, parseUci, makeUci, opposite } from 'chessops/util';
import { chessgroundDests } from 'chessops/compat';
import { normalizeMove, type Position } from 'chessops/chess';
import type { Rules, Role, Move, NormalMove } from 'chessops/types';
import type { Text } from '../i18n';

export type Variant = 'standard' | 'chess960' | 'kingofthehill' | '3check' | 'atomic';

export const VARIANTS: { id: Variant; name: Text; desc: Text }[] = [
  { id: 'standard', name: { cs: 'Klasické šachy', en: 'Standard' }, desc: { cs: 'Normální pravidla.', en: 'Normal rules.' } },
  { id: 'chess960', name: { cs: 'Šachy 960', en: 'Chess960' }, desc: { cs: 'Náhodné rozestavení figur v první řadě.', en: 'Random back-rank setup.' } },
  { id: 'kingofthehill', name: { cs: 'Král kopce', en: 'King of the Hill' }, desc: { cs: 'Vyhraješ i tím, že dostaneš krále do středu (d4, e4, d5, e5).', en: 'You also win by getting your king to the centre (d4, e4, d5, e5).' } },
  { id: '3check', name: { cs: 'Tři šachy', en: 'Three-check' }, desc: { cs: 'Kdo dá soupeři třikrát šach, vyhrává.', en: 'Give check three times to win.' } },
  { id: 'atomic', name: { cs: 'Atomové šachy', en: 'Atomic' }, desc: { cs: 'Každé braní vybuchne a zničí figury okolo (kromě pěšců).', en: 'Every capture explodes, destroying pieces around it (except pawns).' } },
];

const RULES: Record<Variant, Rules> = {
  standard: 'chess', chess960: 'chess', kingofthehill: 'kingofthehill', '3check': '3check', atomic: 'atomic',
};

export const ROLE_CHAR: Record<Role, string> = { king: 'k', queen: 'q', rook: 'r', bishop: 'b', knight: 'n', pawn: 'p' };
const CHAR_ROLE: Record<string, Role> = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
export const VALUE: Record<Role, number> = { pawn: 1, knight: 3, bishop: 3, rook: 5, queen: 9, king: 0 };

export function startFenFor(variant: Variant): string {
  if (variant === 'chess960') return random960();
  if (variant === '3check') return INITIAL_FEN + ' +0+0';
  return INITIAL_FEN;
}

/** Náhodná výchozí pozice Chess960 (Fischer random). */
export function random960(): string {
  const row: (string | null)[] = Array(8).fill(null);
  const free = () => row.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  const rnd = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  row[rnd([0, 2, 4, 6])] = 'b';
  row[rnd([1, 3, 5, 7])] = 'b';
  row[rnd(free())] = 'q';
  row[rnd(free())] = 'n';
  row[rnd(free())] = 'n';
  const [a, k, c] = free();
  row[a] = 'r';
  row[k] = 'k';
  row[c] = 'r';
  const black = row.join('');
  const files = 'ABCDEFGH';
  const castle = files[c] + files[a] + files[c].toLowerCase() + files[a].toLowerCase();
  return `${black}/pppppppp/8/8/8/8/PPPPPPPP/${black.toUpperCase()} w ${castle} - 0 1`;
}

export function makePos(fen: string, variant: Variant = 'standard'): Position {
  const setup = parseFen(fen).unwrap();
  return setupPosition(RULES[variant], setup).unwrap();
}

export function tryPos(fen: string, variant: Variant = 'standard'): Position | null {
  const s = parseFen(fen);
  if (s.isErr) return null;
  const p = setupPosition(RULES[variant], s.value);
  return p.isErr ? null : p.value;
}

export const fenOf = (pos: Position) => makeFen(pos.toSetup());
export const colorOf = (pos: Position): 'w' | 'b' => (pos.turn === 'white' ? 'w' : 'b');

export interface Replay {
  pos: Position;
  sans: string[];
  fens: string[];
  /** byla u tahu i sebraná figura (pro zvuky/efekty) */
  captures: boolean[];
  checks: boolean[];
}

/** Přehraje UCI tahy. Neplatné tahy (poškozené uložení) se zahodí. */
export function replayMoves(moves: string[], startFen?: string, variant: Variant = 'standard'): Replay {
  const pos = makePos(startFen ?? startFenFor(variant === 'chess960' ? 'standard' : variant), variant);
  const out: Replay = { pos, sans: [], fens: [fenOf(pos)], captures: [], checks: [] };
  for (const m of moves) {
    const mv = toMove(pos, m);
    if (!mv) break;
    const cap = isCapture(pos, mv);
    out.sans.push(makeSanAndPlay(pos, mv));
    out.fens.push(fenOf(pos));
    out.captures.push(cap);
    out.checks.push(pos.isCheck());
  }
  return out;
}

/** UCI => legální tah (rošáda e1g1 i e1h1). */
export function toMove(pos: Position, uci: string): Move | null {
  const raw = parseUci(uci);
  if (!raw) return null;
  const mv = normalizeMove(pos, raw);
  return pos.isLegal(mv) ? mv : null;
}

export function isCapture(pos: Position, mv: Move): boolean {
  if (!('from' in mv)) return false;
  const target = pos.board.get(mv.to);
  if (target && target.color !== pos.turn) return true;
  const piece = pos.board.get(mv.from);
  return piece?.role === 'pawn' && pos.epSquare === mv.to;
}

/** Legální cílová pole pro dané pole (včetně e1g1 i e1h1 u rošády). */
export function destsFrom(pos: Position, sq: string, chess960 = false): string[] {
  return chessgroundDests(pos, { chess960 }).get(sq as never) ?? [];
}

/** Pseudolegální tahy pro premove (soupeř je na tahu, my plánujeme). */
export function premoveDests(pos: Position, sq: string): string[] {
  const s = parseSquare(sq);
  if (s === undefined) return [];
  const piece = pos.board.get(s);
  if (!piece || piece.color === pos.turn) return [];
  const clone = pos.clone();
  clone.turn = piece.color;
  clone.epSquare = undefined;
  try {
    return Array.from(clone.dests(s)).map((x) => makeSquare(x));
  } catch {
    return [];
  }
}

export interface BoardPiece {
  square: string;
  type: string; // k q r b n p
  color: 'w' | 'b';
}

/** 8×8 pole od 8. řady (jako chess.js board()). */
export function grid(pos: Position): (BoardPiece | null)[][] {
  const out: (BoardPiece | null)[][] = [];
  for (let r = 7; r >= 0; r--) {
    const row: (BoardPiece | null)[] = [];
    for (let f = 0; f < 8; f++) {
      const sq = r * 8 + f;
      const p = pos.board.get(sq);
      row.push(p ? { square: makeSquare(sq), type: ROLE_CHAR[p.role], color: p.color === 'white' ? 'w' : 'b' } : null);
    }
    out.push(row);
  }
  return out;
}

export function kingSquare(pos: Position, color: 'w' | 'b'): string | null {
  const k = pos.board.kingOf(color === 'w' ? 'white' : 'black');
  return k === undefined ? null : makeSquare(k);
}

export function isAttacked(pos: Position, sq: string, by: 'w' | 'b'): boolean {
  const s = parseSquare(sq);
  if (s === undefined) return false;
  return pos.kingAttackers(s, by === 'w' ? 'white' : 'black', pos.board.occupied).nonEmpty();
}

export interface GameOutcome {
  result: '1-0' | '0-1' | '1/2-1/2';
  reason: Text;
}

export function outcomeOf(r: Replay, variant: Variant): GameOutcome | null {
  const pos = r.pos;
  const out = pos.outcome();
  if (out) {
    const result = out.winner === 'white' ? '1-0' : out.winner === 'black' ? '0-1' : '1/2-1/2';
    let reason: Text = { cs: 'Remíza', en: 'Draw' };
    if (pos.isVariantEnd()) {
      reason =
        variant === 'kingofthehill' ? { cs: 'Král na kopci', en: 'King of the hill' }
          : variant === '3check' ? { cs: 'Třetí šach', en: 'Third check' }
            : { cs: 'Výbuch krále', en: 'King exploded' };
    } else if (pos.isCheckmate()) reason = { cs: 'Mat', en: 'Checkmate' };
    else if (pos.isStalemate()) reason = { cs: 'Pat', en: 'Stalemate' };
    else if (pos.isInsufficientMaterial()) reason = { cs: 'Nedostatek materiálu', en: 'Insufficient material' };
    return { result, reason };
  }
  // trojí opakování a 50 tahů
  if (pos.halfmoves >= 100) return { result: '1/2-1/2', reason: { cs: 'Pravidlo 50 tahů', en: '50-move rule' } };
  const key = (f: string) => f.split(' ').slice(0, 4).join(' ');
  const last = key(r.fens[r.fens.length - 1]);
  if (r.fens.filter((f) => key(f) === last).length >= 3) return { result: '1/2-1/2', reason: { cs: 'Trojí opakování', en: 'Threefold repetition' } };
  return null;
}

/** Sebrané figurky + materiálový rozdíl. */
export function capturedPieces(pos: Position): { w: string[]; b: string[]; diff: number } {
  const start: Record<string, number> = { q: 1, r: 2, b: 2, n: 2, p: 8 };
  const left = { w: { ...start }, b: { ...start } };
  for (const sq of pos.board.occupied) {
    const p = pos.board.get(sq)!;
    if (p.role === 'king') continue;
    const c = p.color === 'white' ? 'w' : 'b';
    left[c][ROLE_CHAR[p.role]]--;
  }
  const list = (c: 'w' | 'b') => ['q', 'r', 'b', 'n', 'p'].flatMap((t) => Array(Math.max(0, left[c][t])).fill(t) as string[]);
  const val: Record<string, number> = { q: 9, r: 5, b: 3, n: 3, p: 1 };
  const w = list('b');
  const b = list('w');
  const sum = (l: string[]) => l.reduce((a, t) => a + val[t], 0);
  return { w, b, diff: sum(w) - sum(b) };
}

export function remainingChecks(pos: Position): { w: number; b: number } | null {
  const rc = pos.remainingChecks;
  return rc ? { w: rc.white, b: rc.black } : null;
}

export function legalUcis(pos: Position): string[] {
  const out: string[] = [];
  for (const [from, dests] of pos.allDests()) {
    for (const to of dests) {
      const piece = pos.board.get(from)!;
      const toRank = to >> 3;
      if (piece.role === 'pawn' && (toRank === 0 || toRank === 7)) {
        for (const pr of ['q', 'r', 'b', 'n']) out.push(makeSquare(from) + makeSquare(to) + pr);
      } else out.push(makeUci({ from, to } as NormalMove));
    }
  }
  return out;
}

export { makeUci, parseUci, makeSquare, parseSquare, opposite, CHAR_ROLE };
export type { Position };
