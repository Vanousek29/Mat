import { useEffect, useMemo, useRef, useState } from 'react';
import { Board } from '../components/Board';
import { BottomNav, Sparkline, TopBar } from '../components/ui';
import {
  dailyPuzzle, eloDelta, FILTER_THEMES, nextRated, PUZZLES, puzzleById, puzzleTitle, rushPuzzle, themeName, type Puzzle,
} from '../chess/puzzles';
import { colorOf, replayMoves } from '../chess/rules';
import { settingsStore, statsStore, touchStreak, useStore } from '../store/storage';
import { navigate } from '../router';
import { useL } from '../i18n';
import { haptic, moveFx, sfx } from '../fx';
import { checkAchievements } from '../achievements';

export function PuzzleList() {
  const L = useL();
  const stats = useStore(statsStore);
  const daily = dailyPuzzle();
  return (
    <div className="screen">
      <header className="home-head">
        <div className="logo-text">{L('Úlohy', 'Puzzles')}</div>
        <div className="status-pill">🔥 {stats.streak.count}</div>
      </header>
      <main className="scroll pad stack">
        <button className="hero" onClick={() => navigate('puzzle/rated', false)}>
          <span className="hero-g">🧩</span>
          <span className="stack-tight">
            <span className="hero-title">{L('Hodnocené úlohy', 'Rated puzzles')}</span>
            <span className="hero-sub">{L('Tvůj rating', 'Your rating')}: {stats.puzzleRating}</span>
          </span>
        </button>
        <div className="tiles">
          <button className="tile" onClick={() => navigate('puzzle/' + daily.id)}>
            <span className="tile-g">★</span>
            <span className="tile-title">{L('Denní úloha', 'Daily puzzle')}</span>
            <span className="tile-sub">{stats.solved.includes(daily.id) ? L('Vyřešeno ✓', 'Solved ✓') : `${daily.rating}`}</span>
          </button>
          <button className="tile" onClick={() => navigate('rush')}>
            <span className="tile-g">⏱️</span>
            <span className="tile-title">Puzzle Rush</span>
            <span className="tile-sub">{L('3 minuty · rekord', '3 minutes · best')} {stats.rushBest}</span>
          </button>
        </div>
        {stats.puzzleHistory.length > 1 && (
          <div className="card">
            <div className="row-between">
              <span className="overline">{L('Vývoj ratingu', 'Rating history')}</span>
              <span className="strong">{stats.puzzleRating}</span>
            </div>
            <Sparkline values={stats.puzzleHistory} />
          </div>
        )}
        <div className="overline">{L('Podle motivu', 'By theme')}</div>
        <div className="chips">
          {FILTER_THEMES.map((t) => (
            <button key={t} className="chip" onClick={() => navigate('puzzle/rated/' + t)}>
              {themeName(t)} <span className="muted small">{PUZZLES.filter((p) => p.themes.includes(t)).length}</span>
            </button>
          ))}
        </div>
        <div className="muted small">{L('Vyřešeno', 'Solved')} {stats.solved.length} / {PUZZLES.length} · {L('úlohy z databáze Lichess (CC0)', 'puzzles from the Lichess database (CC0)')}</div>
      </main>
      <BottomNav />
    </div>
  );
}

/** Řešení jedné úlohy. Vrací přes onDone, jestli byla vyřešena napoprvé. */
export function Solver({ puzzle, onDone, strict = false, children }: {
  puzzle: Puzzle;
  onDone: (clean: boolean) => void;
  /** Puzzle Rush: první chyba = konec úlohy */
  strict?: boolean;
  children?: (state: 'play' | 'wrong' | 'done', hint: () => void, retry: () => void) => React.ReactNode;
}) {
  const L = useL();
  const settings = useStore(settingsStore);
  const solver = colorOf(replayMoves([], puzzle.fen).pos);
  const [step, setStep] = useState(0);
  const [state, setState] = useState<'play' | 'wrong' | 'done'>('play');
  const [marks, setMarks] = useState<string[]>([]);
  const [last, setLast] = useState<[string, string] | null>(puzzle.last ? [puzzle.last.slice(0, 2), puzzle.last.slice(2, 4)] : null);
  const [wrongFen, setWrongFen] = useState<string | null>(null);
  const clean = useRef(true);

  const r = useMemo(() => replayMoves(puzzle.moves.slice(0, step), puzzle.fen), [puzzle, step]);
  const fen = r.fens[r.fens.length - 1];

  function onMove(uci: string) {
    if (state !== 'play') return false;
    const expected = puzzle.moves[step];
    const test = replayMoves([...puzzle.moves.slice(0, step), uci], puzzle.fen);
    if (test.sans.length !== step + 1) return false;
    // správně je očekávaný tah, nebo jakýkoli jiný tah, který dá mat
    const expSan = replayMoves(puzzle.moves.slice(0, step + 1), puzzle.fen).sans[step];
    const correct = test.sans[step] === expSan || uci.slice(0, 4) === expected.slice(0, 4) || test.pos.isCheckmate();
    setLast([uci.slice(0, 2), uci.slice(2, 4)]);
    if (!correct) {
      clean.current = false;
      setState('wrong');
      setWrongFen(test.fens[test.fens.length - 1]);
      sfx('wrong');
      haptic('error');
      if (strict) setTimeout(() => onDone(false), 700);
      return true;
    }
    moveFx({ capture: test.captures[step], check: test.checks[step] });
    setMarks([]);
    const next = step + 1;
    if (next >= puzzle.moves.length || test.pos.isCheckmate()) {
      setStep(puzzle.moves.length);
      setState('done');
      setTimeout(() => sfx('right'), 150);
      haptic('success');
      onDone(clean.current);
      return true;
    }
    setStep(next);
    // odpověď soupeře
    setTimeout(() => {
      const reply = puzzle.moves[next];
      const rr = replayMoves(puzzle.moves.slice(0, next + 1), puzzle.fen);
      moveFx({ capture: rr.captures[next], check: rr.checks[next] });
      setLast([reply.slice(0, 2), reply.slice(2, 4)]);
      setStep(next + 1);
    }, 450);
    return true;
  }

  const hint = () => {
    clean.current = false;
    setMarks([puzzle.moves[step].slice(0, 2)]);
  };
  const retry = () => {
    setState('play');
    setWrongFen(null);
    setLast(null);
  };

  return (
    <>
      <div className="puzzle-banner">
        {state === 'play' && <span>{solver === 'w' ? L('Bílý', 'White') : L('Černý', 'Black')} {L('na tahu – najdi nejlepší tah', 'to move – find the best move')}</span>}
        {state === 'wrong' && <span className="bad">{L('Tohle není ono.', "That's not it.")}</span>}
        {state === 'done' && <span className="good">{L('Vyřešeno!', 'Solved!')} ✓</span>}
      </div>
      <div className="board-wrap">
        <Board
          fen={state === 'wrong' && wrongFen ? wrongFen : fen}
          orientation={solver}
          movable={state === 'play' && colorOf(r.pos) === solver ? solver : null}
          lastMove={last}
          onMove={onMove}
          showLegal={settings.showLegal}
          marks={marks}
        />
      </div>
      {children?.(state, hint, retry)}
    </>
  );
}

function recordPuzzle(p: Puzzle, clean: boolean, rated: boolean): number {
  let delta = 0;
  statsStore.set((s) => {
    let n = { ...s };
    if (rated) {
      delta = eloDelta(s.puzzleRating, p.rating, clean);
      n.puzzleRating = Math.max(100, s.puzzleRating + delta);
      n.puzzleHistory = [...s.puzzleHistory, n.puzzleRating].slice(-100);
    }
    if (!s.solved.includes(p.id)) n.solved = [...s.solved, p.id];
    n = touchStreak(n);
    return n;
  });
  checkAchievements();
  return delta;
}

export function PuzzleScreen({ id, theme }: { id: string; theme?: string }) {
  const stats = useStore(statsStore);
  const rated = id === 'rated';
  const [puzzle, setPuzzle] = useState<Puzzle>(() => (rated ? nextRated(stats.puzzleRating, stats.solved, theme) : puzzleById(id) ?? PUZZLES[0]));
  const [key, setKey] = useState(0);
  return <PuzzleView key={puzzle.id + key} puzzle={puzzle} rated={rated} next={() => {
    const s = statsStore.get();
    setPuzzle(rated ? nextRated(s.puzzleRating, s.solved, theme) : PUZZLES[(PUZZLES.indexOf(puzzle) + 1) % PUZZLES.length]);
    setKey((k) => k + 1);
  }} />;
}

function PuzzleView({ puzzle, rated, next }: { puzzle: Puzzle; rated: boolean; next: () => void }) {
  const L = useL();
  const stats = useStore(statsStore);
  const [delta, setDelta] = useState<number | null>(null);
  /** rating už byl započítán (chyba nebo vyřešení) */
  const done = useRef(false);
  const handle = (clean: boolean) => {
    const countRating = rated && !done.current;
    done.current = true;
    const d = recordPuzzle(puzzle, clean, countRating);
    if (countRating) setDelta(d);
  };
  return (
    <div className="screen">
      <TopBar
        title={rated ? L('Hodnocené úlohy', 'Rated puzzles') : puzzleTitle(puzzle)}
        sub={`${puzzleTitle(puzzle)} · ${puzzle.rating}${rated ? ` · ${L('ty', 'you')} ${stats.puzzleRating}` : ''}`}
        onBack={() => navigate('puzzles', true)}
      />
      <Solver puzzle={puzzle} onDone={handle}>
        {(state, hint, retry) => (
          <>
            {delta !== null && rated && (
              <div className={'center strong ' + (delta >= 0 ? 'good' : 'bad')}>{delta >= 0 ? '+' : ''}{delta}</div>
            )}
            <div className="spacer" />
            <div className="pad stack">
              {state === 'wrong' && (
                <button className="btn btn-primary btn-big" onClick={() => {
                  if (rated && !done.current) {
                    done.current = true;
                    setDelta(recordPuzzleFail(puzzle));
                  }
                  retry();
                }}>{L('Zkusit znovu', 'Try again')}</button>
              )}
              {state === 'play' && <button className="btn btn-big" onClick={hint}>{L('Nápověda', 'Hint')}</button>}
              {state === 'done' && <button className="btn btn-primary btn-big" onClick={next}>{L('Další úloha', 'Next puzzle')}</button>}
              {state !== 'done' && <button className="btn btn-ghost" onClick={next}>{L('Přeskočit', 'Skip')}</button>}
            </div>
          </>
        )}
      </Solver>
    </div>
  );
}

function recordPuzzleFail(p: Puzzle): number {
  let delta = 0;
  statsStore.set((s) => {
    delta = eloDelta(s.puzzleRating, p.rating, false);
    const r = Math.max(100, s.puzzleRating + delta);
    return { ...s, puzzleRating: r, puzzleHistory: [...s.puzzleHistory, r].slice(-100) };
  });
  return delta;
}

// ===== Puzzle Rush =====
export function Rush() {
  const L = useL();
  const stats = useStore(statsStore);
  const [phase, setPhase] = useState<'intro' | 'play' | 'over'>('intro');
  const [score, setScore] = useState(0);
  const [strikes, setStrikes] = useState(0);
  const [endAt, setEndAt] = useState(0);
  const [now, setNow] = useState(0);
  const used = useRef(new Set<string>());
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [n, setN] = useState(0);
  const [newBest, setNewBest] = useState(false);

  function start() {
    used.current = new Set();
    setScore(0);
    setStrikes(0);
    setN(0);
    const p = rushPuzzle(0, used.current);
    used.current.add(p.id);
    setPuzzle(p);
    const t = Date.now();
    setEndAt(t + 180000);
    setNow(t);
    setPhase('play');
  }

  function over(final: number) {
    setPhase('over');
    sfx('end');
    const best = final > statsStore.get().rushBest;
    setNewBest(best);
    if (best) statsStore.set((s) => ({ ...s, rushBest: final }));
    checkAchievements();
  }

  useEffect(() => {
    if (phase !== 'play') return;
    const iv = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= endAt) over(score);
    }, 200);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, endAt, score]);

  function onDone(clean: boolean) {
    const s = clean ? score + 1 : score;
    const k = clean ? strikes : strikes + 1;
    setScore(s);
    setStrikes(k);
    if (k >= 3) {
      setTimeout(() => over(s), 500);
      return;
    }
    setTimeout(() => {
      const p = rushPuzzle(n + 1, used.current);
      used.current.add(p.id);
      setN(n + 1);
      setPuzzle(p);
    }, clean ? 350 : 700);
  }

  const left = Math.max(0, endAt - now);
  return (
    <div className="screen">
      <TopBar title="Puzzle Rush" sub={L('3 minuty, 3 chyby', '3 minutes, 3 strikes')} onBack={() => navigate('puzzles', true)} />
      {phase === 'intro' && (
        <div className="pad stack center grow-center">
          <div className="result-big">⏱️</div>
          <p>{L('Vyřeš co nejvíc úloh za 3 minuty. Úlohy jsou čím dál těžší. Tři chyby a konec.', 'Solve as many puzzles as you can in 3 minutes. They get harder. Three strikes and you are out.')}</p>
          <p className="strong">{L('Rekord', 'Best')}: {stats.rushBest}</p>
          <button className="btn btn-primary btn-big" onClick={start}>{L('Start', 'Start')}</button>
        </div>
      )}
      {phase === 'play' && puzzle && (
        <>
          <div className="rush-bar">
            <span className="rush-score">{score}</span>
            <span className="rush-strikes">{'✕'.repeat(strikes)}<span className="muted">{'✕'.repeat(3 - strikes)}</span></span>
            <span className={'clock' + (left < 20000 ? ' active' : '')}>{Math.floor(left / 60000)}:{String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}</span>
          </div>
          <Solver key={puzzle.id} puzzle={puzzle} strict onDone={onDone} />
        </>
      )}
      {phase === 'over' && (
        <div className="pad stack center grow-center">
          <div className="result-big">{score}</div>
          <h2>{newBest ? L('Nový rekord! 🎉', 'New record! 🎉') : L('Konec', 'Game over')}</h2>
          <p className="muted">{L('Rekord', 'Best')}: {Math.max(score, stats.rushBest)}</p>
          <button className="btn btn-primary btn-big" onClick={start}>{L('Znovu', 'Again')}</button>
          <button className="btn btn-ghost" onClick={() => navigate('puzzles', true)}>{L('Zpět na úlohy', 'Back to puzzles')}</button>
        </div>
      )}
    </div>
  );
}
