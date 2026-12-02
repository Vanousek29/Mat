import type { Bot } from './bots';
import { getEngine } from './engine';
import { fenOf, legalUcis, toMove, VALUE, type Position, type Variant } from './rules';

/** Vybere tah bota. Slabí boti občas zahrají náhodný tah, silní hrají přes Stockfish s omezenou silou.
 *  Varianty, které Stockfish nezná (Král kopce, Tři šachy, Atomic), hraje vlastní malý engine. */
export async function pickBotMove(pos: Position, bot: Bot, variant: Variant = 'standard'): Promise<string | null> {
  const legal = legalUcis(pos);
  if (!legal.length) return null;
  const started = Date.now();

  let uci: string | null = null;
  if (Math.random() < bot.blunder) {
    uci = legal[Math.floor(Math.random() * legal.length)];
  } else if (variant === 'standard' || variant === 'chess960') {
    const res = await getEngine('play').search(fenOf(pos), {
      depth: bot.depth,
      movetime: bot.depth ? undefined : bot.movetime,
      elo: bot.uciElo,
      skill: bot.depth ? 0 : 20,
      chess960: variant === 'chess960',
    });
    uci = res.best;
  } else {
    // vlastní engine – necháme prohlížeč chvíli dýchat
    await new Promise((r) => setTimeout(r, 30));
    const depth = bot.elo >= 1800 ? 3 : 2;
    uci = searchVariant(pos, depth, variant);
  }
  if (!uci || !toMove(pos, uci)) uci = legal[Math.floor(Math.random() * legal.length)];

  // bot "přemýšlí" aspoň chvilku, ať to nepůsobí strojově
  const minThink = bot.movetime < 200 ? 120 : 450 + Math.random() * 600; // bleskovkáři táhnou hned
  const wait = minThink - (Date.now() - started);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  return uci;
}

// ---------- jednoduchý alfa-beta engine pro varianty ----------
function evaluate(pos: Position, variant: Variant): number {
  // z pohledu strany na tahu
  const out = pos.outcome();
  if (out) {
    if (!out.winner) return 0;
    return out.winner === pos.turn ? 100000 : -100000;
  }
  let score = 0;
  for (const sq of pos.board.occupied) {
    const p = pos.board.get(sq)!;
    let v = VALUE[p.role] * 100;
    const f = sq & 7;
    const r = sq >> 3;
    if (variant === 'kingofthehill' && p.role === 'king') {
      const dist = Math.max(Math.abs(f - 3.5), Math.abs(r - 3.5)) - 0.5;
      v += (3 - dist) * 60;
    }
    if (p.role === 'pawn' || p.role === 'knight' || p.role === 'bishop') {
      v += (3.5 - Math.abs(f - 3.5)) * 4 + (3.5 - Math.abs(r - 3.5)) * 3;
    }
    score += p.color === pos.turn ? v : -v;
  }
  if (variant === '3check' && pos.remainingChecks) {
    const me = pos.remainingChecks[pos.turn];
    const them = pos.remainingChecks[pos.turn === 'white' ? 'black' : 'white'];
    score += (them - me) * 250;
  }
  if (pos.isCheck()) score -= 30;
  return score;
}

function negamax(pos: Position, depth: number, alpha: number, beta: number, variant: Variant): number {
  if (depth === 0 || pos.isEnd()) return evaluate(pos, variant);
  let best = -Infinity;
  for (const uci of legalUcis(pos)) {
    const mv = toMove(pos, uci);
    if (!mv) continue;
    const child = pos.clone();
    child.play(mv);
    const v = -negamax(child, depth - 1, -beta, -alpha, variant);
    if (v > best) best = v;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best === -Infinity ? evaluate(pos, variant) : best;
}

function searchVariant(pos: Position, depth: number, variant: Variant): string | null {
  let bestMove: string | null = null;
  let best = -Infinity;
  const moves = legalUcis(pos).sort(() => Math.random() - 0.5);
  for (const uci of moves) {
    const mv = toMove(pos, uci);
    if (!mv) continue;
    const child = pos.clone();
    child.play(mv);
    const v = -negamax(child, depth - 1, -Infinity, -best, variant);
    if (v > best) {
      best = v;
      bestMove = uci;
    }
  }
  return bestMove;
}
