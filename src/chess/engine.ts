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
}

export interface SearchOptions {
  depth?: number;
  movetime?: number;
  /** omezení síly přes UCI_Elo (1320–3190); undefined = plná síla */
  elo?: number;
  /** Skill Level 0–20 */
  skill?: number;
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
      if (myGen !== this.gen) return { best: null, score: { cp: 0, mate: null }, pv: [], depth: 0 };
      const whiteToMove = fen.split(' ')[1] !== 'b';
      this.send(`setoption name UCI_LimitStrength value ${opts.elo ? 'true' : 'false'}`);
      if (opts.elo) this.send(`setoption name UCI_Elo value ${Math.max(1320, Math.min(3190, opts.elo))}`);
      this.send(`setoption name Skill Level value ${opts.skill ?? 20}`);
      await this.isReady();
      this.send(`position fen ${fen}`);

      const res: SearchResult = { best: null, score: { cp: 0, mate: null }, pv: [], depth: 0 };
      const go = opts.depth ? `go depth ${opts.depth}` : `go movetime ${opts.movetime ?? 1000}`;
      this.searching = true;
      const last = await this.waitFor(
        'bestmove',
        () => this.send(go),
        (line) => {
          if (!line.startsWith('info') || !line.includes(' pv ') || line.includes('multipv 2')) return;
          const depth = /\bdepth (\d+)/.exec(line);
          const cp = /score cp (-?\d+)/.exec(line);
          const mate = /score mate (-?\d+)/.exec(line);
          const sign = whiteToMove ? 1 : -1;
          if (depth) res.depth = +depth[1];
          if (cp) res.score = { cp: sign * +cp[1], mate: null };
          if (mate) {
            const m = sign * +mate[1];
            res.score = { cp: m > 0 ? 10000 : -10000, mate: m };
          }
          res.pv = line.split(' pv ')[1].trim().split(' ');
          onInfo?.({ ...res });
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
  if (s.mate !== null) return s.mate > 0 ? `Bílý dává mat za ${s.mate}.` : `Černý dává mat za ${-s.mate}.`;
  const a = Math.abs(s.cp);
  const side = s.cp > 0 ? 'Bílý' : 'Černý';
  if (a < 40) return 'Vyrovnaná pozice.';
  if (a < 120) return `${side} má malou výhodu.`;
  if (a < 300) return `${side} má jasnou výhodu.`;
  return `${side} vyhrává.`;
}
