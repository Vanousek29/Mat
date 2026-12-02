import { useEffect, useMemo, useRef, useState } from 'react';
import { Board } from '../components/Board';
import { BottomNav, MoveList, TopBar } from '../components/ui';
import { ENDGAMES, LESSONS, OPENINGS, type Lesson } from '../chess/learn';
import { replayMoves, tryPos, colorOf } from '../chess/rules';
import { nota } from '../chess/helpers';
import { Solver } from './Puzzles';
import { newId, saveGame, settingsStore, statsStore, touchStreak, useStore, type SavedGame } from '../store/storage';
import { navigate } from '../router';
import { useL } from '../i18n';
import { haptic, moveFx, sfx } from '../fx';
import { checkAchievements } from '../achievements';

export function LearnHub() {
  const L = useL();
  const stats = useStore(statsStore);
  return (
    <div className="screen">
      <header className="home-head">
        <div className="logo-text">{L('Učit se', 'Learn')}</div>
      </header>
      <main className="scroll pad stack">
        <div className="overline">{L('Lekce pro začátečníky', 'Beginner lessons')} · {stats.lessonsDone.length}/{LESSONS.length}</div>
        <div className="lesson-grid">
          {LESSONS.map((l) => (
            <button key={l.id} className={'lesson' + (stats.lessonsDone.includes(l.id) ? ' done' : '')} onClick={() => navigate('lesson/' + l.id)}>
              <span className="lesson-ic">{l.icon}</span>
              <span className="lesson-name">{l.name[L.lang]}</span>
              {stats.lessonsDone.includes(l.id) && <span className="lesson-check">✓</span>}
            </button>
          ))}
        </div>
        <div className="overline">{L('Trénink zahájení', 'Opening trainer')} · {stats.openingsDone.length}/{OPENINGS.length}</div>
        <div className="list">
          {OPENINGS.map((o) => (
            <button key={o.id} className="list-item" onClick={() => navigate('opening/' + o.id)}>
              <span className="list-n">{o.side === 'w' ? '♔' : '♚'}</span>
              <span className="grow">
                <span className="strong">{o.name[L.lang]}</span>
                <span className="muted small block">{o.desc[L.lang]}</span>
              </span>
              <span className={stats.openingsDone.includes(o.id) ? 'check on' : 'check'}>{stats.openingsDone.includes(o.id) ? '✓' : ''}</span>
            </button>
          ))}
        </div>
        <div className="overline">{L('Koncovky', 'Endgames')} · {stats.endgamesDone.length}/{ENDGAMES.length}</div>
        <div className="list">
          {ENDGAMES.map((e) => (
            <button key={e.id} className="list-item" onClick={() => startEndgame(e.id)}>
              <span className="list-n">{e.goal === 'win' ? '🏆' : '🤝'}</span>
              <span className="grow">
                <span className="strong">{e.name[L.lang]}</span>
                <span className="muted small block">{e.desc[L.lang]}</span>
              </span>
              <span className={stats.endgamesDone.includes(e.id) ? 'check on' : 'check'}>{stats.endgamesDone.includes(e.id) ? '✓' : ''}</span>
            </button>
          ))}
        </div>
      </main>
      <BottomNav />
    </div>
  );
}

function startEndgame(id: string) {
  const e = ENDGAMES.find((x) => x.id === id)!;
  const side = colorOf(tryPos(e.fen)!);
  const g: SavedGame = {
    id: newId(), mode: 'bot', botId: 'mat', playerColor: side, startFen: e.fen, moves: [], timeId: 'none', clock: null,
    goal: e.goal, trainId: e.id, createdAt: Date.now(), updatedAt: Date.now(),
  };
  saveGame(g);
  navigate('game/' + g.id);
}

function markLesson(id: string) {
  statsStore.set((s) => touchStreak(s.lessonsDone.includes(id) ? s : { ...s, lessonsDone: [...s.lessonsDone, id] }));
  checkAchievements();
}

export function LessonScreen({ id }: { id: string }) {
  const lesson = LESSONS.find((l) => l.id === id) ?? LESSONS[0];
  return <LessonView key={lesson.id} lesson={lesson} />;
}

function LessonView({ lesson }: { lesson: Lesson }) {
  const L = useL();
  const [stepIdx, setStepIdx] = useState(0);
  const [done, setDone] = useState(false);
  const step = lesson.steps[stepIdx];
  const idx = LESSONS.indexOf(lesson);
  const next = LESSONS[idx + 1];

  function stepDone() {
    if (stepIdx + 1 < lesson.steps.length) setTimeout(() => setStepIdx(stepIdx + 1), 700);
    else {
      setDone(true);
      markLesson(lesson.id);
    }
  }

  return (
    <div className="screen">
      <TopBar title={`${lesson.icon} ${lesson.name[L.lang]}`} sub={`${L('Krok', 'Step')} ${stepIdx + 1}/${lesson.steps.length}`} onBack={() => navigate('learn', true)} />
      <div className="lesson-text">{step.text[L.lang]}</div>
      {step.type === 'stars' ? (
        <StarsStep key={stepIdx} fen={step.fen} stars={step.stars} onDone={stepDone} />
      ) : (
        <Solver key={stepIdx} puzzle={{ id: lesson.id + stepIdx, fen: step.fen, moves: step.moves, rating: 0, themes: [], last: step.last }} onDone={stepDone} />
      )}
      <div className="spacer" />
      {done && (
        <div className="pad stack">
          <div className="center good strong">{L('Lekce hotová! 🎉', 'Lesson complete! 🎉')}</div>
          {next ? (
            <button className="btn btn-primary btn-big" onClick={() => navigate('lesson/' + next.id, true)}>{L('Další lekce', 'Next lesson')}: {next.name[L.lang]}</button>
          ) : (
            <button className="btn btn-primary btn-big" onClick={() => navigate('learn', true)}>{L('Zpět na lekce', 'Back to lessons')}</button>
          )}
        </div>
      )}
    </div>
  );
}

/** Sbírání hvězdiček: hráč táhne pořád bílými, černý stojí. */
function StarsStep({ fen: fen0, stars: stars0, onDone }: { fen: string; stars: string[]; onDone: () => void }) {
  const L = useL();
  const settings = useStore(settingsStore);
  const [fen, setFen] = useState(fen0);
  const [stars, setStars] = useState(stars0);
  const [last, setLast] = useState<[string, string] | null>(null);
  const [moves, setMoves] = useState(0);
  function onMove(uci: string) {
    const r = replayMoves([uci], fen);
    if (!r.sans.length) return false;
    const parts = r.fens[1].split(' ');
    parts[1] = 'w';
    parts[3] = '-';
    const nf = parts.join(' ');
    if (!tryPos(nf)) return false;
    moveFx({});
    setFen(nf);
    setLast([uci.slice(0, 2), uci.slice(2, 4)]);
    setMoves((m) => m + 1);
    const to = uci.slice(2, 4);
    if (stars.includes(to)) {
      const left = stars.filter((s) => s !== to);
      setStars(left);
      sfx('right');
      haptic('light');
      if (!left.length) onDone();
    }
    return true;
  }
  return (
    <>
      <div className="puzzle-banner">{stars.length ? `★ ${stars.length} · ${L('tahů', 'moves')}: ${moves}` : L('Výborně!', 'Well done!')}</div>
      <div className="board-wrap">
        <Board fen={fen} movable={stars.length ? 'w' : null} lastMove={last} onMove={onMove} stars={stars} showLegal={settings.showLegal} />
      </div>
    </>
  );
}

// ===== Trénink zahájení =====
export function OpeningScreen({ id }: { id: string }) {
  const L = useL();
  const settings = useStore(settingsStore);
  const op = OPENINGS.find((o) => o.id === id) ?? OPENINGS[0];
  const [ply, setPly] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [showArrow, setShowArrow] = useState(false);
  const [done, setDone] = useState(false);
  const r = useMemo(() => replayMoves(op.moves.slice(0, ply)), [op, ply]);
  const fen = r.fens[r.fens.length - 1];
  const myTurn = colorOf(r.pos) === op.side;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // soupeř táhne sám
  useEffect(() => {
    if (done || myTurn || ply >= op.moves.length) return;
    timer.current = setTimeout(() => {
      const rr = replayMoves(op.moves.slice(0, ply + 1));
      moveFx({ capture: rr.captures[ply], check: rr.checks[ply] });
      setPly(ply + 1);
    }, 500);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [ply, myTurn, done, op]);

  useEffect(() => {
    if (ply >= op.moves.length && !done) {
      setDone(true);
      sfx('win');
      haptic('success');
      statsStore.set((s) => touchStreak(s.openingsDone.includes(op.id) ? s : { ...s, openingsDone: [...s.openingsDone, op.id] }));
      checkAchievements();
    }
  }, [ply, op, done]);

  function onMove(uci: string) {
    const expected = op.moves[ply];
    const exp = replayMoves(op.moves.slice(0, ply + 1)).sans[ply];
    const got = replayMoves([...op.moves.slice(0, ply), uci]).sans[ply];
    if (got === exp || uci.slice(0, 4) === expected) {
      const rr = replayMoves(op.moves.slice(0, ply + 1));
      moveFx({ capture: rr.captures[ply], check: rr.checks[ply] });
      setWrong(0);
      setShowArrow(false);
      setPly(ply + 1);
      return true;
    }
    sfx('wrong');
    haptic('error');
    setWrong((w) => w + 1);
    if (wrong + 1 >= 2) setShowArrow(true);
    return false;
  }

  const expected = op.moves[ply];
  const last = ply > 0 ? op.moves[ply - 1] : null;
  return (
    <div className="screen">
      <TopBar title={op.name[L.lang]} sub={`${op.side === 'w' ? L('Hraješ bílými', 'You play White') : L('Hraješ černými', 'You play Black')} · ${Math.min(ply, op.moves.length)}/${op.moves.length}`} onBack={() => navigate('learn', true)} />
      <div className="puzzle-banner">
        {done ? <span className="good">{L('Zahájení zvládnuto! 🎉', 'Opening learned! 🎉')}</span>
          : myTurn ? (wrong ? <span className="bad">{L('To není teoretický tah. Zkus jiný.', 'Not the book move. Try another.')}</span> : L('Zahraj teoretický tah', 'Play the book move'))
            : L('Soupeř táhne…', 'Opponent is moving…')}
      </div>
      <div className="board-wrap">
        <Board
          fen={fen}
          orientation={op.side}
          movable={!done && myTurn ? op.side : null}
          lastMove={last ? [last.slice(0, 2), last.slice(2, 4)] : null}
          onMove={onMove}
          showLegal={settings.showLegal}
          arrows={showArrow && expected ? [{ from: expected.slice(0, 2), to: expected.slice(2, 4), color: 'rgba(95,191,122,0.85)' }] : []}
        />
      </div>
      <MoveList san={r.sans} />
      <p className="pad muted small">{op.desc[L.lang]}</p>
      <div className="spacer" />
      <div className="pad stack">
        {done ? (
          <button className="btn btn-primary btn-big" onClick={() => { setPly(0); setDone(false); }}>{L('Znovu', 'Again')}</button>
        ) : (
          myTurn && <button className="btn btn-big" onClick={() => setShowArrow(true)}>{L('Ukázat tah', 'Show move')}{expected ? '' : ''}</button>
        )}
        {done && <p className="center muted small">{L('Celá varianta', 'Full line')}: {r.sans.map(nota).join(' ')}</p>}
      </div>
    </div>
  );
}
