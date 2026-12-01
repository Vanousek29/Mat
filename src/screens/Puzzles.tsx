import { useMemo, useState } from 'react';
import { Board } from '../components/Board';
import { BottomNav, TopBar } from '../components/ui';
import { dailyPuzzle, PUZZLES } from '../chess/puzzles';
import { replay, uciToObj } from '../chess/helpers';
import { markSolved, settingsStore, statsStore, useStore } from '../store/storage';
import { navigate } from '../router';

export function PuzzleList() {
  const stats = useStore(statsStore);
  const daily = dailyPuzzle();
  return (
    <div className="screen">
      <header className="home-head">
        <div className="logo-text">Úlohy</div>
        <div className="status-pill">🔥 {stats.streak.count} {stats.streak.count === 1 ? 'den' : 'dní'}</div>
      </header>
      <main className="scroll pad stack">
        <button className="hero" onClick={() => navigate('puzzle/' + daily.id)}>
          <span className="hero-g">★</span>
          <span className="stack-tight">
            <span className="hero-title">Denní úloha</span>
            <span className="hero-sub">
              {daily.title} · {daily.theme} {stats.solved.includes(daily.id) ? '· vyřešeno ✓' : ''}
            </span>
          </span>
        </button>
        <div className="muted small">Vyřešeno {stats.solved.length} z {PUZZLES.length}</div>
        <div className="list">
          {PUZZLES.map((p, i) => (
            <button key={p.id} className="list-item" onClick={() => navigate('puzzle/' + p.id)}>
              <span className="list-n">{i + 1}</span>
              <span className="grow">
                <span className="strong">{p.title}</span>
                <span className="muted small block">{p.theme} · {p.rating}</span>
              </span>
              <span className={stats.solved.includes(p.id) ? 'check on' : 'check'}>{stats.solved.includes(p.id) ? '✓' : ''}</span>
            </button>
          ))}
        </div>
      </main>
      <BottomNav />
    </div>
  );
}

export function PuzzleScreen({ id }: { id: string }) {
  const puzzle = PUZZLES.find((p) => p.id === id) ?? PUZZLES[0];
  return <Puzzle key={puzzle.id} id={puzzle.id} />;
}

function Puzzle({ id }: { id: string }) {
  const settings = useStore(settingsStore);
  const idx = PUZZLES.findIndex((p) => p.id === id);
  const puzzle = PUZZLES[idx];
  const solver = puzzle.fen.split(' ')[1] as 'w' | 'b';
  const [step, setStep] = useState(0); // kolik tahů řešení už je zahráno
  const [state, setState] = useState<'play' | 'wrong' | 'done'>('play');
  const [marks, setMarks] = useState<string[]>([]);
  const [last, setLast] = useState<[string, string] | null>(null);
  const [wrongFen, setWrongFen] = useState<string | null>(null);

  const played = puzzle.moves.slice(0, step);
  const chess = useMemo(() => replay(played, puzzle.fen), [played, puzzle.fen]);

  function onMove(uci: string) {
    if (state === 'done') return false;
    const expected = puzzle.moves[step];
    const test = replay(played, puzzle.fen);
    try {
      test.move(uciToObj(uci));
    } catch {
      return false;
    }
    // správně je očekávaný tah, nebo jakýkoli jiný tah, který dá mat
    const correct = uci.slice(0, 4) === expected.slice(0, 4) || test.isCheckmate();
    if (!correct) {
      setState('wrong');
      setWrongFen(test.fen());
      setLast([uci.slice(0, 2), uci.slice(2, 4)]);
      return true;
    }
    setMarks([]);
    setState('play');
    setLast([uci.slice(0, 2), uci.slice(2, 4)]);
    const next = step + 1;
    if (next >= puzzle.moves.length || test.isCheckmate()) {
      setStep(puzzle.moves.length);
      setState('done');
      markSolved(puzzle.id);
      return true;
    }
    setStep(next);
    // odpověď soupeře
    setTimeout(() => {
      const reply = puzzle.moves[next];
      setLast([reply.slice(0, 2), reply.slice(2, 4)]);
      setStep(next + 1);
    }, 450);
    return true;
  }

  const nextPuzzle = PUZZLES[(idx + 1) % PUZZLES.length];

  return (
    <div className="screen">
      <TopBar title={puzzle.title} sub={`${puzzle.theme} · ${puzzle.rating}`} />
      <div className="puzzle-banner">
        {state === 'play' && <span>{solver === 'w' ? 'Bílý' : 'Černý'} na tahu – najdi nejlepší tah</span>}
        {state === 'wrong' && <span className="bad">Tohle není ono. Zkus to znovu.</span>}
        {state === 'done' && <span className="good">Vyřešeno! ✓</span>}
      </div>
      <div className="board-wrap">
        <Board
          fen={state === 'wrong' && wrongFen ? wrongFen : chess.fen()}
          orientation={solver}
          movable={state === 'play' && chess.turn() === solver ? solver : null}
          lastMove={last}
          onMove={onMove}
          showLegal={settings.showLegal}
          marks={marks}
        />
      </div>
      <div className="spacer" />
      <div className="pad stack">
        {state === 'wrong' && (
          <button className="btn btn-primary btn-big" onClick={() => { setState('play'); setLast(null); setWrongFen(null); }}>Zkusit znovu</button>
        )}
        {state === 'play' && (
          <button className="btn btn-big" onClick={() => setMarks([puzzle.moves[step].slice(0, 2)])}>Nápověda</button>
        )}
        {state === 'done' && (
          <button className="btn btn-primary btn-big" onClick={() => navigate('puzzle/' + nextPuzzle.id, true)}>Další úloha</button>
        )}
        <button className="btn btn-ghost" onClick={() => navigate('puzzles', true)}>Všechny úlohy</button>
      </div>
    </div>
  );
}
