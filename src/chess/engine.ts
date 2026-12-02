import { tr } from '../i18n';
// Tenká obálka nad Stockfishem (WASM ve Web Workeru). Vše běží v mobilu, bez internetu.
export interface Score {
  /** centipěšce z pohledu bílého */
  cp: number;
  /** mat za N tahů (kladné = bílý matuje), jinak null */
  mate: number | null;
}

export interface SearchResult {
  best: string | null; // UCI tah, např. "e2e4"
  score: Score;
  pv: string[];
  depth: number;
  /** při multipv > 1: všechny varianty seřazené od nejlepší */
  lines: { score: Score; pv: string[] }[];
}

export interface SearchOptions {
  depth?: number;
  movetime?: number;
  /** omezení síly přes UCI_Elo (1320–3190); undefined = plná síla */
  elo?: number;
  /** Skill Level 0–20 */
  skill?: number;
  multipv?: number;
  chess960?: boolean;
}

const ENGINE_URL = `${import.meta.env.BASE_URL}engine/stockfish.js`;

export class Engine {
  private worker: Worker;
  private listeners = new Set<(line: string) => void>();
  private ready: Promise<void>;
  private queue: Promise<unknown> = Promise.resolve();
  private searching = false;
  private gen = 0;

  constructor() {
    this.worker = new Worker(ENGINE_URL);
    this.worker.onmessage = (e) => {
      const line = typeof e.data === 'string' ? e.data : '';
      if (line) this.listeners.forEach((l) => l(line));
    };
    this.ready = this.waitFor('uciok', () => this.send('uci')).then(() => this.isReady());
  }

  private send(cmd: string) {
    this.worker.postMessage(cmd);
  }

  private waitFor(prefix: string, start: () => void, onLine?: (l: string) => void): Promise<string> {
    return new Promise((resolve) => {
      const fn = (line: string) => {
        onLine?.(line);
        if (line.startsWith(prefix)) {
          this.listeners.delete(fn);
          resolve(line);
        }
      };
      this.listeners.add(fn);
      start();
    });
  }

  private async isReady() {
    await this.waitFor('readyok', () => this.send('isready'));
  }

  /** Zastaví běžící výpočet a zahodí výpočty čekající ve frontě (vrátí se s tím, co stihly). */
  stop() {
    this.gen++;
    if (this.searching) this.send('stop');
  }

  /** Hledá nejlepší tah. Volání se řadí do fronty, takže se nikdy nepřekrývají. */
  search(fen: string, opts: SearchOptions = {}, onInfo?: (r: SearchResult) => void): Promise<SearchResult> {
    const myGen = this.gen;
    const run = async (): Promise<SearchResult> => {
      await this.ready;
      if (myGen !== this.gen) return { best: null, score: { cp: 0, mate: null }, pv: [], depth: 0, lines: [] };
      const whiteToMove = fen.split(' ')[1] !== 'b';
      this.send(`setoption name UCI_LimitStrength value ${opts.elo ? 'true' : 'false'}`);
      if (opts.elo) this.send(`setoption name UCI_Elo value ${Math.max(1320, Math.min(3190, opts.elo))}`);
      this.send(`setoption name Skill Level value ${opts.skill ?? 20}`);
      this.send(`setoption name MultiPV value ${opts.multipv ?? 1}`);
      this.send(`setoption name UCI_Chess960 value ${opts.chess960 ? 'true' : 'false'}`);
      await this.isReady();
      this.send(`position fen ${fen}`);

      const res: SearchResult = { best: null, score: { cp: 0, mate: null }, pv: [], depth: 0, lines: [] };
      const go = opts.depth ? `go depth ${opts.depth}` : `go movetime ${opts.movetime ?? 1000}`;
      this.searching = true;
      const last = await this.waitFor(
        'bestmove',
        () => this.send(go),
        (line) => {
          if (!line.startsWith('info') || !line.includes(' pv ')) return;
          const depth = /\bdepth (\d+)/.exec(line);
          const cp = /score cp (-?\d+)/.exec(line);
          const mate = /score mate (-?\d+)/.exec(line);
          const mpv = /\bmultipv (\d+)/.exec(line);
          const idx = mpv ? +mpv[1] - 1 : 0;
          const sign = whiteToMove ? 1 : -1;
          let score: Score = { cp: 0, mate: null };
          if (cp) score = { cp: sign * +cp[1], mate: null };
          if (mate) {
            const m = sign * +mate[1];
            score = { cp: m > 0 ? 10000 - Math.abs(m) : -10000 + Math.abs(m), mate: m };
          }
          const pv = line.split(' pv ')[1].trim().split(' ');
          res.lines[idx] = { score, pv };
          if (idx === 0) {
            if (depth) res.depth = +depth[1];
            res.score = score;
            res.pv = pv;
          }
          onInfo?.({ ...res, lines: res.lines.slice() });
        },
      );
      this.searching = false;
      const bm = last.split(' ')[1];
      res.best = bm && bm !== '(none)' ? bm : null;
      return res;
    };
    const p = this.queue.then(run, run);
    this.queue = p.catch(() => undefined);
    return p;
  }

  terminate() {
    this.worker.terminate();
  }
}

let shared: { play?: Engine; analysis?: Engine } = {};

/** Dva sdílené enginy: jeden hraje za bota, druhý dělá nápovědu/hodnocení/analýzu. */
export function getEngine(kind: 'play' | 'analysis'): Engine {
  if (!shared[kind]) shared = { ...shared, [kind]: new Engine() };
  return shared[kind]!;
}

/** Lidsky čitelné hodnocení pozice. */
export function formatScore(s: Score): string {
  if (s.mate !== null) return (s.mate > 0 ? '+' : '-') + 'M' + Math.abs(s.mate);
  const v = s.cp / 100;
  return (v > 0 ? '+' : '') + v.toFixed(1);
}

export function describeScore(s: Score): string {
  if (s.mate !== null)
    return s.mate > 0 ? tr(`Bílý dává mat za ${s.mate}.`, `White mates in ${s.mate}.`) : tr(`Černý dává mat za ${-s.mate}.`, `Black mates in ${-s.mate}.`);
  const a = Math.abs(s.cp);
  const w = s.cp > 0;
  if (a < 40) return tr('Vyrovnaná pozice.', 'Equal position.');
  if (a < 120) return w ? tr('Bílý má malou výhodu.', 'White is slightly better.') : tr('Černý má malou výhodu.', 'Black is slightly better.');
  if (a < 300) return w ? tr('Bílý má jasnou výhodu.', 'White is clearly better.') : tr('Černý má jasnou výhodu.', 'Black is clearly better.');
  return w ? tr('Bílý vyhrává.', 'White is winning.') : tr('Černý vyhrává.', 'Black is winning.');
}

/** Šance na výhru bílého v % (vzorec jako Lichess). */
export function winPct(s: Score): number {
  const cp = Math.max(-1000, Math.min(1000, s.cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}
