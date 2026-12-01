import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Board, type Arrow } from '../components/Board';
import { BotAvatar, EvalChip, Modal, MoveList, PlayerRow, TopBar } from '../components/ui';
import { alwaysTalks, botById, coachLine, gradeMove, GRADE_LABEL, quip, type Grade, type QuipEvent } from '../chess/bots';
import { pickBotMove } from '../chess/botMove';
import { describeScore, getEngine, type Score, type SearchResult } from '../chess/engine';
import { captured, formatClock, outcome, replay, sanList, toCzech, uciToObj } from '../chess/helpers';
import {
  getGame, newId, recordResult, saveGame, settingsStore, TIME_CONTROLS, useStore, type Color, type SavedGame,
} from '../store/storage';
import { navigate } from '../router';
import { useTheme } from '../theme/useTheme';

export function GameScreen({ id }: { id: string }) {
  const initial = useMemo(() => getGame(id), [id]);
  if (!initial) {
    return (
      <div className="screen">
        <TopBar title="Partie nenalezena" />
        <p className="pad muted">Tahle partie už neexistuje.</p>
      </div>
    );
  }
  return <Game key={id} initial={initial} />;
}

function Game({ initial }: { initial: SavedGame }) {
  const settings = useStore(settingsStore);
  const { theme } = useTheme();
  const [game, setGame] = useState(initial);
  const gameRef = useRef(game);
  const turnStart = useRef(0);
  const searchToken = useRef(0);
  const coachToken = useRef(0);
  const evalCache = useRef(new Map<string, Promise<SearchResult>>());
  const [now, setNow] = useState(0);
  const [orientation, setOrientation] = useState<Color>(initial.playerColor);
  const [score, setScore] = useState<Score | null>(null);
  const [hint, setHint] = useState<Arrow[]>([]);
  const [bubble, setBubble] = useState<string | null>(null);
  const [grade, setGrade] = useState<Grade | null>(null);
  /** komentář trenéra k poslednímu tahu hráče (bubble = hláška soupeře) */
  const [coachNote, setCoachNote] = useState<string | null>(null);
  const [confirmResign, setConfirmResign] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [thinking, setThinking] = useState(false);

  const bot = game.mode === 'bot' ? botById(game.botId ?? 'honza') : null;
  const isCoach = bot?.kind === 'coach';
  const chess = useMemo(() => replay(game.moves, game.startFen), [game.moves, game.startFen]);
  const san = useMemo(() => sanList(game.moves, game.startFen), [game.moves, game.startFen]);
  const turn = chess.turn();
  const tc = TIME_CONTROLS.find((t) => t.id === game.timeId) ?? TIME_CONTROLS[0];
  const clockRunning = !!game.clock && !game.result && game.moves.length > 0;
  /** soupeř mluví: trenéři a osobnosti vždy, ostatní boti jen ve funny stylech */
  const chatty = !!bot && (alwaysTalks(bot) || theme.chatty);

  useEffect(() => {
    turnStart.current = Date.now();
  }, []);

  const say = useCallback((ev: QuipEvent) => {
    if (!bot) return;
    setBubble(quip(bot, ev));
  }, [bot]);

  /** Hodnocení pozice (s cache, ať se stejná pozice nepočítá dvakrát). */
  const evaluate = useCallback((fen: string) => {
    let p = evalCache.current.get(fen);
    if (!p) {
      p = getEngine('analysis').search(fen, { depth: 12 });
      evalCache.current.set(fen, p);
    }
    return p;
  }, []);

  /** Trenér ohodnotí tah hráče. */
  const coachMove = useCallback(async (beforeFen: string, afterFen: string, uci: string, player: Color) => {
    if (!bot) return;
    const token = ++coachToken.current;
    const [before, after] = await Promise.all([evaluate(beforeFen), evaluate(afterFen)]);
    if (token !== coachToken.current || !before.best) return;
    const sign = player === 'w' ? 1 : -1;
    const loss = Math.max(0, sign * (before.score.cp - after.score.cp));
    const wasBest = before.best.slice(0, 4) === uci.slice(0, 4);
    let g = gradeMove(loss, wasBest);
    // pořád jasně vyhrává => žádné drama
    if (sign * after.score.cp >= 500 && (g === 'mistake' || g === 'blunder')) g = 'inaccuracy';
    let bestSan = before.best;
    try {
      const c = replay([], beforeFen);
      bestSan = toCzech(c.move(uciToObj(before.best)).san);
    } catch {
      /* necháme UCI */
    }
    setGrade(g);
    setCoachNote(coachLine(bot, g, bestSan));
  }, [bot, evaluate]);

  const commit = useCallback((next: SavedGame) => {
    const finished = !gameRef.current.result && next.result;
    gameRef.current = next;
    setGame(next);
    saveGame(next);
    if (finished) {
      recordResult(next);
      setShowResult(true);
      if (bot) {
        const botWon = (next.result === '1-0') === (next.playerColor === 'b') && next.result !== '1/2-1/2';
        setBubble(quip(bot, botWon ? 'win' : 'lose'));
      }
    }
  }, [bot]);

  /** Provede tah (hráč i bot). */
  const play = useCallback((uci: string): boolean => {
    const g = gameRef.current;
    if (g.result) return false;
    const c = replay(g.moves, g.startFen);
    const beforeFen = c.fen();
    const mover = c.turn();
    let mv;
    try {
      mv = c.move(uciToObj(uci));
    } catch {
      return false;
    }
    const t = Date.now();
    let clock = g.clock;
    if (clock && g.moves.length > 0) {
      const left = clock[mover] - (t - turnStart.current) + tc.inc * 1000;
      clock = { ...clock, [mover]: Math.max(0, left) };
    }
    turnStart.current = t;
    const out = outcome(c);
    setHint([]);
    if (bot && mover === g.playerColor && isCoach) {
      setBubble(null);
      coachMove(beforeFen, c.fen(), uci, mover);
    }
    if (bot && chatty) {
      if (mover !== g.playerColor && mv.captured) say('capture');
      else if (mover !== g.playerColor && c.inCheck()) say('check');
      else if (mover === g.playerColor && mv.captured && Math.random() < 0.6) say('lost_piece');
    }
    commit({ ...g, moves: [...g.moves, uci], clock, result: out?.result, reason: out?.reason });
    return true;
  }, [bot, chatty, coachMove, commit, isCoach, say, tc.inc]);

  // úvodní hláška (u rozehrané partie něco jiného)
  useEffect(() => {
    if (chatty) say(gameRef.current.moves.length === 0 ? 'start' : 'idle');
  }, [chatty, say]);

  // otočení pro 2 hráče na jednom mobilu
  useEffect(() => {
    if (game.mode === 'local' && settings.autoFlip && !game.result) setOrientation(turn);
  }, [game.mode, settings.autoFlip, turn, game.result]);

  // tah bota
  useEffect(() => {
    if (!bot || game.result || turn === game.playerColor) return;
    const token = ++searchToken.current;
    const len = game.moves.length;
    setThinking(true);
    pickBotMove(chess, bot).then((uci) => {
      if (token !== searchToken.current || gameRef.current.moves.length !== len) return;
      setThinking(false);
      if (uci) play(uci);
    });
  }, [bot, chess, game.moves.length, game.playerColor, game.result, play, turn]);

  // hodnocení pozice po každém tahu (trenér ho potřebuje vždy)
  useEffect(() => {
    if (!settings.showEval && !isCoach) return;
    let alive = true;
    evaluate(chess.fen()).then((r) => alive && setScore(r.score));
    return () => {
      alive = false;
    };
  }, [chess, evaluate, isCoach, settings.showEval]);

  // hodiny
  useEffect(() => {
    if (!clockRunning) return;
    const iv = setInterval(() => {
      const t = Date.now();
      setNow(t);
      const g = gameRef.current;
      if (!g.clock || g.result) return;
      const c = replay(g.moves, g.startFen);
      const side = c.turn();
      if (g.clock[side] - (t - turnStart.current) <= 0) {
        commit({ ...g, clock: { ...g.clock, [side]: 0 }, result: side === 'w' ? '0-1' : '1-0', reason: 'Čas vypršel' });
      }
    }, 100);
    return () => clearInterval(iv);
  }, [clockRunning, commit]);

  const remaining = (c: Color) => {
    if (!game.clock) return null;
    const live = clockRunning && c === turn && now ? now - turnStart.current : 0;
    return formatClock(game.clock[c] - Math.max(0, live));
  };

  const canPlayerMove = game.result ? null : game.mode === 'local' ? 'both' : thinking ? null : game.playerColor;

  function undo() {
    const g = gameRef.current;
    if (g.result || !g.moves.length) return;
    searchToken.current++;
    coachToken.current++;
    getEngine('play').stop();
    setThinking(false);
    let moves = g.moves.slice(0, -1);
    if (g.mode === 'bot') {
      // vrátit až na tah hráče
      while (moves.length && replay(moves, g.startFen).turn() !== g.playerColor) moves = moves.slice(0, -1);
    }
    turnStart.current = Date.now();
    setHint([]);
    if (isCoach) {
      setGrade(null);
      setCoachNote(null);
      setBubble('Dobře, zkus to znovu.');
    }
    commit({ ...g, moves });
  }

  async function showHint() {
    if (game.result) return;
    const r = await evaluate(chess.fen());
    if (r.best) setHint([{ from: r.best.slice(0, 2), to: r.best.slice(2, 4) }]);
  }

  function resign() {
    setConfirmResign(false);
    const g = gameRef.current;
    const loser = g.mode === 'bot' ? g.playerColor : turn;
    commit({ ...g, result: loser === 'w' ? '0-1' : '1-0', reason: 'Vzdáno' });
  }

  function rematch() {
    const g = gameRef.current;
    const swap: Color = g.playerColor === 'w' ? 'b' : 'w';
    const fresh: SavedGame = {
      id: newId(), mode: g.mode, botId: g.botId, playerColor: g.mode === 'bot' ? swap : 'w', moves: [], timeId: g.timeId,
      clock: tc.minutes ? { w: tc.minutes * 60000, b: tc.minutes * 60000 } : null, createdAt: Date.now(), updatedAt: Date.now(),
    };
    saveGame(fresh);
    navigate('game/' + fresh.id, true);
  }

  const cap = captured(chess);
  const last = game.moves.length ? game.moves[game.moves.length - 1] : null;
  const top: Color = orientation === 'w' ? 'b' : 'w';
  const bottom: Color = orientation;

  const rowFor = (c: Color) => {
    const isBot = bot && c !== game.playerColor;
    const name = game.mode === 'local' ? (c === 'w' ? 'Bílý' : 'Černý') : isBot ? bot!.name : settings.playerName;
    return (
      <PlayerRow
        name={name}
        rating={isBot ? bot!.elo : undefined}
        avatar={isBot ? <BotAvatar bot={bot!} /> : game.mode === 'local' ? (c === 'w' ? '♔' : '♚') : settings.playerName[0]?.toUpperCase()}
        clock={remaining(c)}
        active={turn === c && !game.result}
        captured={c === 'w' ? cap.w : cap.b}
        capColor={c === 'w' ? 'b' : 'w'}
        diff={c === 'w' ? cap.diff : -cap.diff}
        status={isBot && thinking ? 'přemýšlí…' : undefined}
      />
    );
  };

  const resultText = (() => {
    if (!game.result) return '';
    if (game.result === '1/2-1/2') return 'Remíza';
    const whiteWon = game.result === '1-0';
    if (game.mode === 'local') return whiteWon ? 'Vyhrál bílý' : 'Vyhrál černý';
    return whiteWon === (game.playerColor === 'w') ? 'Vyhrál jsi!' : 'Prohrál jsi';
  })();

  const title = theme.labels.title ?? (isCoach ? 'Trénink' : game.mode === 'bot' ? 'Proti počítači' : '2 hráči, 1 mobil');
  const sub = `Offline · ${tc.label}${bot ? ` · ${bot.name}` : ''}`;

  return (
    <div className="screen game">
      <TopBar title={title} sub={sub} onBack={() => navigate('', true)} />
      {rowFor(top)}
      <div className="board-wrap">
        <Board
          fen={chess.fen()}
          orientation={orientation}
          movable={canPlayerMove}
          lastMove={last ? [last.slice(0, 2), last.slice(2, 4)] : null}
          arrows={hint}
          onMove={play}
          showLegal={settings.showLegal}
        />
      </div>
      {rowFor(bottom)}
      <MoveList san={san} />
      {chatty && (bubble || coachNote) ? (
        <div className={'bubble' + (isCoach ? ' coach' : '')}>
          {isCoach && (
            <span className="coach-av">
              <BotAvatar bot={bot!} />
            </span>
          )}
          <span className="bubble-body">
            {isCoach && coachNote && (
              <span className="block">
                {grade && (
                  <span className="grade" style={{ background: GRADE_LABEL[grade].color }}>
                    {GRADE_LABEL[grade].icon} {GRADE_LABEL[grade].label}
                  </span>
                )}
                {coachNote}
              </span>
            )}
            {bubble && (
              <span className={isCoach && coachNote ? 'block quip-line' : 'block'}>
                {!isCoach && <span className="bubble-who">{bot!.name}: </span>}
                {bubble}
              </span>
            )}
          </span>
        </div>
      ) : settings.showEval ? (
        <EvalChip score={score} text={score ? describeScore(score) : undefined} />
      ) : null}
      {game.result && !showResult && (
        <button className="result-strip" onClick={() => setShowResult(true)}>
          {resultText} · {game.reason} — zobrazit
        </button>
      )}
      <div className="spacer" />
      <div className="actions">
        <button className="act" onClick={undo} disabled={!!game.result || !game.moves.length}>
          <span className="act-g">↶</span>{theme.labels.undo}
        </button>
        <button className="act" onClick={showHint} disabled={!!game.result}>
          <span className="act-g">?</span>{theme.labels.hint}
        </button>
        <button className="act" onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}>
          <span className="act-g">⇅</span>{theme.labels.flip}
        </button>
        <button className="act act-danger" onClick={() => setConfirmResign(true)} disabled={!!game.result}>
          <span className="act-g">⚑</span>{theme.labels.resign}
        </button>
      </div>
      {theme.labels.footer && <div className="footer-blink">{theme.labels.footer}</div>}

      {confirmResign && (
        <Modal>
          <h2>Opravdu se vzdát?</h2>
          <div className="modal-actions">
            <button className="btn" onClick={() => setConfirmResign(false)}>Hrát dál</button>
            <button className="btn btn-danger" onClick={resign}>Vzdát</button>
          </div>
        </Modal>
      )}
      {showResult && game.result && (
        <Modal>
          {bot?.photo && (
            <div className="result-av">
              <BotAvatar bot={bot} />
            </div>
          )}
          <div className="result-big">{game.result.replace(/1\/2/g, '½')}</div>
          <h2>{resultText}</h2>
          <p className="muted">{game.reason}</p>
          {bot && bubble && <p className="small">„{bubble}“</p>}
          <div className="modal-actions col">
            <button className="btn btn-primary" onClick={rematch}>Odveta</button>
            <button className="btn" onClick={() => navigate('analysis/' + game.id)}>Analyzovat partii</button>
            <button className="btn" onClick={() => setShowResult(false)}>Prohlédnout šachovnici</button>
            <button className="btn btn-ghost" onClick={() => navigate('', true)}>Domů</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
