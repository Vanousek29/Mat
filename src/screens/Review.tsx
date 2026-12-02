import { useEffect, useMemo, useState } from 'react';
import { Board } from '../components/Board';
import { MoveList, TopBar, EvalBar } from '../components/ui';
import { getEngine, winPct, type Score } from '../chess/engine';
import { replayMoves, makePos, parseSquare, VALUE, type Position } from '../chess/rules';
import { nota } from '../chess/helpers';
import { loadOpenings } from '../chess/results';
import { botById } from '../chess/bots';
import { getGame, saveGame, settingsStore, statsStore, useStore, type MoveClass, type Review } from '../store/storage';
import { useL } from '../i18n';
import { checkAchievements } from '../achievements';
import { navigate } from '../router';
import { sfx } from '../fx';

export const CLASS_INFO: Record<MoveClass, { icon: string; color: string; cs: string; en: string }> = {
  brilliant: { icon: '!!', color: '#26C2A3', cs: 'Brilantní', en: 'Brilliant' },
  best: { icon: '★', color: '#5FBF7A', cs: 'Nejlepší', en: 'Best' },
  excellent: { icon: '👍', color: '#7FCB5A', cs: 'Výborný', en: 'Excellent' },
  good: { icon: '✓', color: '#9BB86A', cs: 'Dobrý', en: 'Good' },
  book: { icon: '📖', color: '#A88865', cs: 'Teorie', en: 'Book' },
  inaccuracy: { icon: '?!', color: '#E0C23B', cs: 'Nepřesnost', en: 'Inaccuracy' },
  mistake: { icon: '?', color: '#E0893B', cs: 'Chyba', en: 'Mistake' },
  blunder: { icon: '??', color: '#E0524A', cs: 'Hrubá chyba', en: 'Blunder' },
};

/** Je tah oběť? (figura stojí na napadeném poli a může ji vzít slabší figura nebo je nekrytá) */
function isSacrifice(after: Position, to: string): boolean {
  const sq = parseSquare(to);
  if (sq === undefined) return false;
  const piece = after.board.get(sq);
  if (!piece || VALUE[piece.role] < 3) return false;
  const enemy = piece.color === 'white' ? 'black' : 'white';
  const attackers = after.kingAttackers(sq, enemy, after.board.occupied);
  if (attackers.isEmpty()) return false;
  const defenders = after.kingAttackers(sq, piece.color, after.board.occupied);
  let minAtt = 99;
  for (const a of attackers) minAtt = Math.min(minAtt, VALUE[after.board.get(a)!.role] || 99);
  return defenders.isEmpty() || minAtt < VALUE[piece.role];
}

export function ReviewScreen({ id }: { id: string }) {
  const L = useL();
  const settings = useStore(settingsStore);
  const game = useMemo(() => getGame(id), [id]);
  const [review, setReview] = useState<Review | null>(game?.review ?? null);
  const [progress, setProgress] = useState(0);
  const [cursor, setCursor] = useState(0);
  const rep = useMemo(() => (game ? replayMoves(game.moves, game.startFen) : null), [game]);

  useEffect(() => {
    if (!game || !rep || review) return;
    let alive = true;
    const eng = getEngine('analysis');
    const depth = Math.min(settings.engineDepth, 14);
    (async () => {
      const book = game.startFen ? {} : await loadOpenings();
      const scores: Score[] = [];
      const best: (string | null)[] = [];
      for (let i = 0; i < rep.fens.length; i++) {
        const posI = makePos(rep.fens[i]);
        if (posI.isEnd()) {
          const out = posI.outcome();
          scores.push({ cp: out?.winner === 'white' ? 10000 : out?.winner === 'black' ? -10000 : 0, mate: null });
          best.push(null);
        } else {
          const r = await eng.search(rep.fens[i], { depth });
          if (!alive) return;
          scores.push(r.score);
          best.push(r.best);
        }
        setProgress((i + 1) / rep.fens.length);
      }
      const wp = scores.map(winPct);
      const sb = makePos(rep.fens[0]).turn === 'black';
      const moverOf = (i: number): 'w' | 'b' => ((i % 2 === 0) !== sb ? 'w' : 'b');
      const classes: MoveClass[] = [];
      const accs: { w: number[]; b: number[] } = { w: [], b: [] };
      let inBook = !game.startFen;
      for (let i = 0; i < game.moves.length; i++) {
        const mover = moverOf(i);
        const before = mover === 'w' ? wp[i] : 100 - wp[i];
        const after = mover === 'w' ? wp[i + 1] : 100 - wp[i + 1];
        const drop = Math.max(0, before - after);
        const acc = Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * drop) - 3.1669));
        accs[mover].push(acc);
        const epd = rep.fens[i + 1].split(' ').slice(0, 4).join(' ');
        if (inBook && (book as Record<string, string>)[epd]) {
          classes.push('book');
          continue;
        }
        inBook = false;
        const uci = game.moves[i];
        const isBest = best[i]?.slice(0, 4) === uci.slice(0, 4);
        let c: MoveClass;
        if (drop >= 15) c = 'blunder';
        else if (drop >= 10) c = 'mistake';
        else if (drop >= 5) c = 'inaccuracy';
        else if (isBest) c = after >= 50 && isSacrifice(makePos(rep.fens[i + 1]), uci.slice(2, 4)) ? 'brilliant' : 'best';
        else c = drop < 1.5 ? 'excellent' : 'good';
        classes.push(c);
      }
      const avg = (l: number[]) => (l.length ? Math.round((l.reduce((a, b) => a + b, 0) / l.length) * 10) / 10 : 100);
      const result: Review = { acc: { w: avg(accs.w), b: avg(accs.b) }, wp, classes, best, depth };
      if (!alive) return;
      setReview(result);
      sfx('right');
      saveGame({ ...game, review: result });
      // statistiky chyb hráče (jen poprvé)
      if (!game.review && game.mode === 'bot') {
        const mine = classes.filter((_, i) => moverOf(i) === game.playerColor);
        statsStore.set((s) => ({
          ...s,
          mistakes: {
            inaccuracy: s.mistakes.inaccuracy + mine.filter((x) => x === 'inaccuracy').length,
            mistake: s.mistakes.mistake + mine.filter((x) => x === 'mistake').length,
            blunder: s.mistakes.blunder + mine.filter((x) => x === 'blunder').length,
            reviewed: s.mistakes.reviewed + 1,
          },
        }));
        const won = (game.result === '1-0' && game.playerColor === 'w') || (game.result === '0-1' && game.playerColor === 'b');
        if (won && result.acc[game.playerColor] >= 90) checkAchievements(['accuracy_90']);
      }
    })();
    return () => {
      alive = false;
      eng.stop();
    };
  }, [game, rep, review, settings.engineDepth]);

  if (!game || !rep) {
    return (
      <div className="screen">
        <TopBar title={L('Rozbor', 'Review')} />
        <p className="pad muted">{L('Partie nenalezena.', 'Game not found.')}</p>
      </div>
    );
  }

  const bot = game.botId ? botById(game.botId) : null;
  const names = {
    w: game.mode === 'bot' ? (game.playerColor === 'w' ? settings.playerName : bot!.name) : L('Bílý', 'White'),
    b: game.mode === 'bot' ? (game.playerColor === 'b' ? settings.playerName : bot!.name) : L('Černý', 'Black'),
  };

  if (!review) {
    return (
      <div className="screen">
        <TopBar title={L('Rozbor partie', 'Game review')} />
        <div className="pad stack center grow-center">
          <div className="result-big">♞</div>
          <p>{L('Engine prochází partii…', 'The engine is going through the game…')}</p>
          <div className="progress"><div style={{ width: `${Math.round(progress * 100)}%` }} /></div>
          <p className="muted small">{Math.round(progress * 100)} %</p>
        </div>
      </div>
    );
  }

  const fen = rep.fens[cursor];
  const moveIdx = cursor - 1;
  const cls = moveIdx >= 0 ? review.classes[moveIdx] : null;
  const bestBefore = moveIdx >= 0 ? review.best[moveIdx] : null;
  const bestSan = bestBefore ? replayMoves([bestBefore], rep.fens[moveIdx]).sans[0] : null;
  const startBlack = makePos(rep.fens[0]).turn === 'black';
  const colorOfMove = (i: number): 'w' | 'b' => ((i % 2 === 0) !== startBlack ? 'w' : 'b');
  const countC = (c: MoveClass, col: 'w' | 'b') => review.classes.filter((x, i) => x === c && colorOfMove(i) === col).length;
  const icons = review.classes.map((c) => (['brilliant', 'inaccuracy', 'mistake', 'blunder', 'best'].includes(c) ? <span className="mv-ic" style={{ color: CLASS_INFO[c].color }}>{CLASS_INFO[c].icon}</span> : null));
  const w = 100;
  const h = 40;
  const pts = review.wp.map((v, i) => `${(i / Math.max(1, review.wp.length - 1)) * w},${h - (v / 100) * h}`).join(' ');

  return (
    <div className="screen">
      <TopBar title={L('Rozbor partie', 'Game review')} sub={`${names.w} vs ${names.b} · ${game.result ?? '*'}`} />
      <div className="scroll">
        <div className="pad stack">
          <div className="review-head">
            {(['w', 'b'] as const).map((c) => (
              <div key={c} className="acc-card">
                <span className="muted small">{names[c]}</span>
                <span className="acc">{review.acc[c].toFixed(1)}</span>
                <span className="muted small">{L('přesnost', 'accuracy')}</span>
              </div>
            ))}
          </div>
          <svg className="wp-graph" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" onClick={(e) => {
            const r = (e.target as SVGElement).closest('svg')!.getBoundingClientRect();
            setCursor(Math.round(((e.clientX - r.left) / r.width) * (review.wp.length - 1)));
          }}>
            <rect width={w} height={h} fill="#2a2a2a" />
            <polygon points={`0,${h} ${pts} ${w},${h}`} fill="#f2f2f0" />
            <line x1={0} x2={w} y1={h / 2} y2={h / 2} stroke="#888" strokeWidth="0.3" />
            <line x1={(cursor / Math.max(1, review.wp.length - 1)) * w} x2={(cursor / Math.max(1, review.wp.length - 1)) * w} y1={0} y2={h} stroke="var(--accent)" strokeWidth="0.8" />
          </svg>
          <table className="class-table">
            <tbody>
              {(['brilliant', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'blunder'] as MoveClass[]).map((c) => (
                <tr key={c}>
                  <td className="ct-n">{countC(c, 'w')}</td>
                  <td><span className="mv-ic" style={{ color: CLASS_INFO[c].color }}>{CLASS_INFO[c].icon}</span> {CLASS_INFO[c][L.lang]}</td>
                  <td className="ct-n">{countC(c, 'b')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="board-wrap with-bar">
          <EvalBar score={{ cp: review.wp[cursor] !== undefined ? Math.round(Math.log(100 / Math.max(0.01, review.wp[cursor]) - 1) / -0.00368208) : 0, mate: null }} flipped={game.playerColor === 'b'} />
          <Board
            fen={fen}
            orientation={game.playerColor}
            lastMove={moveIdx >= 0 ? [game.moves[moveIdx].slice(0, 2), game.moves[moveIdx].slice(2, 4)] : null}
            arrows={review.best[cursor] ? [{ from: review.best[cursor]!.slice(0, 2), to: review.best[cursor]!.slice(2, 4), color: 'rgba(80,190,120,0.85)' }] : []}
          />
        </div>
        {cls && (
          <div className="bubble">
            <span className="grade" style={{ background: CLASS_INFO[cls].color }}>{CLASS_INFO[cls].icon} {CLASS_INFO[cls][L.lang]}</span>
            <span className="strong">{nota(rep.sans[moveIdx])}</span>
            {['inaccuracy', 'mistake', 'blunder', 'good', 'excellent'].includes(cls) && bestSan && (
              <span> · {L('Nejlepší bylo', 'Best was')} <b>{nota(bestSan)}</b></span>
            )}
          </div>
        )}
        <MoveList san={rep.sans} current={moveIdx} onPick={(i) => setCursor(i + 1)} icons={icons} />
      </div>
      <div className="actions">
        <button className="act" onClick={() => setCursor(0)} disabled={cursor === 0}><span className="act-g">⏮</span>{L('Začátek', 'Start')}</button>
        <button className="act" onClick={() => setCursor((c) => Math.max(0, c - 1))} disabled={cursor === 0}><span className="act-g">◀</span>{L('Zpět', 'Back')}</button>
        <button className="act" onClick={() => setCursor((c) => Math.min(rep.sans.length, c + 1))} disabled={cursor >= rep.sans.length}><span className="act-g">▶</span>{L('Vpřed', 'Next')}</button>
        <button className="act" onClick={() => navigate('analysis/' + game.id)}><span className="act-g">♝</span>{L('Analýza', 'Analysis')}</button>
      </div>
    </div>
  );
}
