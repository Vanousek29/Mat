import type { Chess } from 'chess.js';
import type { Bot } from './bots';
import { getEngine } from './engine';

/** Vybere tah bota. Slabí boti občas zahrají náhodný tah, silní hrají přes Stockfish s omezenou silou. */
export async function pickBotMove(chess: Chess, bot: Bot): Promise<string | null> {
  const legal = chess.moves({ verbose: true });
  if (!legal.length) return null;
  const started = Date.now();

  let uci: string | null = null;
  if (Math.random() < bot.blunder) {
    // "lidská chyba": náhodný tah, braní mají trochu větší šanci
    const caps = legal.filter((m) => m.captured);
    const pool = caps.length && Math.random() < 0.4 ? caps : legal;
    const m = pool[Math.floor(Math.random() * pool.length)];
    uci = m.from + m.to + (m.promotion ?? '');
  } else {
    const res = await getEngine('play').search(chess.fen(), {
      depth: bot.depth,
      movetime: bot.depth ? undefined : bot.movetime,
      elo: bot.uciElo,
      skill: bot.depth ? 0 : 20,
    });
    uci = res.best;
  }

  // bot "přemýšlí" aspoň chvilku, ať to nepůsobí strojově
  const minThink = bot.movetime < 200 ? 120 : 450 + Math.random() * 600; // bleskovkáři táhnou hned
  const wait = minThink - (Date.now() - started);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  return uci;
}
