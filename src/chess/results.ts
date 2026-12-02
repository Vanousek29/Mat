// Zpracování dohrané partie: statistiky, Elo, kampaň, odznaky.
import { statsStore, type SavedGame, type Stats, touchStreak } from '../store/storage';
import { botById, CAMPAIGN } from './bots';
import { checkAchievements } from '../achievements';
import { replayMoves } from './rules';

export interface FinishInfo {
  won: boolean;
  draw: boolean;
  eloDelta: number;
  goalMet?: boolean;
  campaignUp?: boolean;
}

let openingsCache: Record<string, string> | null = null;
export async function loadOpenings() {
  if (!openingsCache) openingsCache = (await import('../data/openings.json')).default as Record<string, string>;
  return openingsCache;
}

/** Název zahájení podle pozic v partii (poslední známá pozice). */
export async function detectOpening(moves: string[], startFen?: string): Promise<{ eco: string; name: string } | null> {
  if (startFen) return null;
  const book = await loadOpenings();
  const r = replayMoves(moves.slice(0, 30));
  let found: string | null = null;
  for (const f of r.fens) {
    const key = f.split(' ').slice(0, 4).join(' ');
    if (book[key]) found = book[key];
  }
  if (!found) return null;
  const [eco, name] = found.split('|');
  return { eco, name };
}

export function finishGame(g: SavedGame): FinishInfo {
  const draw = g.result === '1/2-1/2';
  const whiteWon = g.result === '1-0';
  const won = !draw && whiteWon === (g.playerColor === 'w');
  const info: FinishInfo = { won, draw, eloDelta: 0 };
  if (g.mode !== 'bot') return info;
  const bot = botById(g.botId ?? 'honza');
  const extra: string[] = [];

  if (g.goal) {
    info.goalMet = g.goal === 'win' ? won : won || draw;
    statsStore.set((s) => (info.goalMet && g.trainId && !s.endgamesDone.includes(g.trainId) ? { ...s, endgamesDone: [...s.endgamesDone, g.trainId] } : s));
    checkAchievements();
    return info;
  }

  const variant = g.variant ?? 'standard';
  statsStore.set((s: Stats) => {
    let n: Stats = { ...s };
    const col = g.playerColor;
    n.byColor = { ...s.byColor, [col]: { ...s.byColor[col], win: s.byColor[col].win + (won ? 1 : 0), draw: s.byColor[col].draw + (draw ? 1 : 0), loss: s.byColor[col].loss + (!won && !draw ? 1 : 0) } };
    n.wins += won ? 1 : 0;
    n.draws += draw ? 1 : 0;
    n.losses += !won && !draw ? 1 : 0;
    if (variant === 'standard' && !g.startFen) {
      const exp = 1 / (1 + Math.pow(10, (bot.elo - s.elo) / 400));
      const k = s.eloHistory.length < 15 ? 40 : 24;
      info.eloDelta = Math.round(k * ((won ? 1 : draw ? 0.5 : 0) - exp));
      n.elo = Math.max(100, s.elo + info.eloDelta);
      n.eloHistory = [...s.eloHistory, n.elo].slice(-100);
    }
    if (won && !n.beaten.includes(bot.id)) n.beaten = [...n.beaten, bot.id];
    if (won && variant !== 'standard') n.variantWins += 1;
    if (won && g.campaign && CAMPAIGN[s.campaign] === bot.id) {
      n.campaign = s.campaign + 1;
      info.campaignUp = true;
    }
    n = touchStreak(n);
    return n;
  });
  if (won) {
    const r = replayMoves(g.moves, g.startFen, variant);
    if (r.pos.isCheckmate() && Math.ceil(g.moves.length / 2) <= 20) extra.push('fast_mate');
  }
  // zahájení do statistik
  if (variant === 'standard' && g.moves.length >= 4) {
    detectOpening(g.moves, g.startFen).then((o) => {
      if (o) statsStore.set((s) => ({ ...s, openings: { ...s.openings, [o.name.split(':')[0]]: (s.openings[o.name.split(':')[0]] ?? 0) + 1 } }));
    });
  }
  checkAchievements(extra);
  return info;
}
