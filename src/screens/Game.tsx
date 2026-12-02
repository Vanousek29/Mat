import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Board, type Arrow } from '../components/Board';
import { BotAvatar, EvalChip, Modal, MoveList, PlayerRow, TopBar } from '../components/ui';
import {
  alwaysTalks, botById, coachLine, gradeMove, GRADE_LABEL, QUICK_CHAT, quip, type Grade, type QuipEvent,
} from '../chess/bots';
import { pickBotMove } from '../chess/botMove';
import { describeScore, getEngine, type Score, type SearchResult } from '../chess/engine';
import { formatClock, nota } from '../chess/helpers';
import {
  capturedPieces, colorOf, isCapture, makeSquare, outcomeOf, remainingChecks, replayMoves, startFenFor, toMove, VARIANTS,
} from '../chess/rules';
import { finishGame, type FinishInfo } from '../chess/results';
import {
  getGame, newId, saveGame, settingsStore, TIME_CONTROLS, useStore, type Color, type SavedGame,
} from '../store/storage';
import { navigate } from '../router';
import { useTheme } from '../theme/useTheme';
import { useL } from '../i18n';
import { haptic, moveFx, sfx } from '../fx';

export function GameScreen({ id }: { id: string }) {
  const L = useL();
  const initial = useMemo(() => getGame(id), [id]);
  if (!initial) {
    return (
      <div className="screen">
        <TopBar title={L('Partie nenalezena', 'Game not found')} />
        <p className="pad muted">{L('Tahle partie už neexistuje.', 'This game no longer exists.')}</p>
      </div>
    );
  }
  return <Game key={id} initial={initial} />;
}

function Game({ initial }: { initial: SavedGame }) {
  const L = useL();
  const settings = useStore(settingsStore);
  const { theme, labels } = useTheme();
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
  const [coachNote, setCoachNote] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [confirmResign, setConfirmResign] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [finish, setFinish] = useState<FinishInfo | null>(null);
  const [thinking, setThinking] = useState(false);
  const [premove, setPremove] = useState<string | null>(null);
  const premoveRef = useRef<string | null>(null);
  const sideRef = useRef<Color>('w');

  const variant = game.variant ?? 'standard';
  const engineOk = variant === 'standard' || variant === 'chess960';
  const bot = game.mode === 'bot' ? botById(game.botId ?? 'honza') : null;
  const isCoach = bot?.kind === 'coach' && variant === 'standard';
  const rep = useMemo(() => replayMoves(game.moves, game.startFen, variant), [game.moves, game.startFen, variant]);
  const fen = rep.fens[rep.fens.length - 1];
  const turn = colorOf(rep.pos);
  useEffect(() => {
    sideRef.current = turn;
  }, [turn]);
  const tc = TIME_CONTROLS.find((t) => t.id === game.timeId) ?? TIME_CONTROLS[0];
  const clockRunning = !!game.clock && !game.result && game.moves.length > 0;
  /** soupeř mluví: trenéři a osobnosti vždy, ostatní boti jen ve funny stylech */
  const chatty = !!bot && (alwaysTalks(bot) || theme.chatty);
  const showEval = settings.showEval && engineOk && !game.goal;

  useEffect(() => {
    turnStart.current = Date.now();
  }, []);

  const say = useCallback((ev: QuipEvent) => {
    if (bot) setBubble(quip(bot, ev));
  }, [bot]);

  /** Hodnocení pozice (s cache, ať se stejná pozice nepočítá dvakrát). */
  const evaluate = useCallback((f: string) => {
    let p = evalCache.current.get(f);
    if (!p) {
      p = getEngine('analysis').search(f, { depth: 12, chess960: variant === 'chess960' });
      evalCache.current.set(f, p);
    }
    return p;
  }, [variant]);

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
    const r = replayMoves([before.best], beforeFen);
    const bestSan = r.sans[0] ? nota(r.sans[0]) : before.best;
    setGrade(g);
    setCoachNote(coachLine(bot, g, bestSan));
  }, [bot, evaluate]);

  const commit = useCallback((next: SavedGame) => {
    const finished = !gameRef.current.result && next.result;
    gameRef.current = next;
    setGame(next);
    saveGame(next);
    if (finished) {
      const info = finishGame(next);
      setFinish(info);
      setShowResult(true);
      setPremove(null);
      premoveRef.current = null;
      if (next.mode === 'local') sfx('end');
      else sfx(info.won || info.goalMet ? 'win' : info.draw ? 'end' : 'lose');
      haptic(info.won ? 'success' : 'heavy');
      if (bot) setBubble(quip(bot, info.won ? 'lose' : info.draw ? 'draw_yes' : 'win'));
    }
  }, [bot]);

  /** Provede tah (hráč i bot). */
  const play = useCallback((uci: string): boolean => {
    const g = gameRef.current;
    if (g.result) return false;
    const v = g.variant ?? 'standard';
    const before = replayMoves(g.moves, g.startFen, v);
    const pos = before.pos;
    const beforeFen = before.fens[before.fens.length - 1];
    const mover = colorOf(pos);
    const mv = toMove(pos, uci);
    if (!mv || !('from' in mv)) return false;
    const cap = isCapture(pos, mv);
    // standardní rošáda se ukládá jako e1g1 (kompatibilní s analýzou)
    let stored = uci;
    const piece = pos.board.get(mv.from);
    const target = pos.board.get(mv.to);
    const castle = piece?.role === 'king' && target?.role === 'rook' && target.color === piece.color;
    if (castle && v !== 'chess960') {
      const kingside = (mv.to & 7) > (mv.from & 7);
      stored = makeSquare(mv.from) + (kingside ? 'g' : 'c') + makeSquare(mv.from)[1];
    } else if (castle) stored = makeSquare(mv.from) + makeSquare(mv.to);
    const after = replayMoves([...g.moves, stored], g.startFen, v);
    if (after.sans.length !== g.moves.length + 1) return false;
    const t = Date.now();
    let clock = g.clock;
    if (clock && g.moves.length > 0) {
      const left = clock[mover] - (t - turnStart.current) + tc.inc * 1000;
      clock = { ...clock, [mover]: Math.max(0, left) };
    }
    turnStart.current = t;
    const check = after.pos.isCheck();
    moveFx({ capture: cap, check, castle });
    const out = outcomeOf(after, v);
    setHint([]);
    if (bot && mover === g.playerColor && isCoach) {
      setBubble(null);
      coachMove(beforeFen, after.fens[after.fens.length - 1], stored, mover);
    }
    if (bot && chatty) {
      if (mover !== g.playerColor && cap) say('capture');
      else if (mover !== g.playerColor && check) say('check');
      else if (mover === g.playerColor && cap && Math.random() < 0.6) say('lost_piece');
    }
    commit({ ...g, moves: [...g.moves, stored], clock, result: out?.result, reason: out ? out.reason[L.lang] : undefined });
    return true;
  }, [L.lang, bot, chatty, coachMove, commit, isCoach, say, tc.inc]);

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
    pickBotMove(rep.pos.clone(), bot, variant).then((uci) => {
      if (token !== searchToken.current || gameRef.current.moves.length !== len) return;
      setThinking(false);
      if (uci) play(uci);
    });
  }, [bot, rep, game.moves.length, game.playerColor, game.result, play, turn, variant]);

  // premove: po tahu bota hned zahrát naplánovaný tah
  useEffect(() => {
    if (!bot || game.result || turn !== game.playerColor || !premoveRef.current) return;
    const pm = premoveRef.current;
    premoveRef.current = null;
    setPremove(null);
    setTimeout(() => play(pm), 60);
  }, [bot, game.playerColor, game.result, play, turn, game.moves.length]);

  // hodnocení pozice po každém tahu (trenér ho potřebuje vždy)
  useEffect(() => {
    if (!showEval && !isCoach) return;
    let alive = true;
    evaluate(fen).then((r) => alive && setScore(r.score));
    return () => {
      alive = false;
    };
  }, [fen, evaluate, isCoach, showEval]);

  // hodiny
  useEffect(() => {
    if (!clockRunning) return;
    const iv = setInterval(() => {
      const t = Date.now();
      setNow(t);
      const g = gameRef.current;
      if (!g.clock || g.result) return;
      const side = sideRef.current;
      if (g.clock[side] - (t - turnStart.current) <= 0) {
        commit({ ...g, clock: { ...g.clock, [side]: 0 }, result: side === 'w' ? '0-1' : '1-0', reason: L('Čas vypršel', 'Time out') });
      }
    }, 100);
    return () => clearInterval(iv);
  }, [clockRunning, commit, L]);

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
    setPremove(null);
    premoveRef.current = null;
    let moves = g.moves.slice(0, -1);
    if (g.mode === 'bot') {
      // vrátit až na tah hráče
      while (moves.length && colorOf(replayMoves(moves, g.startFen, g.variant).pos) !== g.playerColor) moves = moves.slice(0, -1);
    }
    turnStart.current = Date.now();
    setHint([]);
    sfx('click');
    if (isCoach) {
      setGrade(null);
      setCoachNote(null);
      setBubble(L('Dobře, zkus to znovu.', 'Okay, try again.'));
    }
    commit({ ...g, moves });
  }

  async function showHint() {
    if (game.result || !engineOk) return;
    const r = await evaluate(fen);
    if (r.best) setHint([{ from: r.best.slice(0, 2), to: r.best.slice(2, 4) }]);
  }

  function resign() {
    setConfirmResign(false);
    setMenu(false);
    const g = gameRef.current;
    const loser = g.mode === 'bot' ? g.playerColor : turn;
    commit({ ...g, result: loser === 'w' ? '0-1' : '1-0', reason: L('Vzdáno', 'Resigned') });
  }

  async function offerDraw() {
    setMenu(false);
    const g = gameRef.current;
    if (g.mode === 'local') {
      commit({ ...g, result: '1/2-1/2', reason: L('Remíza dohodou', 'Draw agreed') });
      return;
    }
    if (!bot) return;
    const botColor = g.playerColor === 'w' ? 'b' : 'w';
    let botScore = 0;
    if (engineOk) {
      const r = await evaluate(fen);
      botScore = (botColor === 'w' ? 1 : -1) * r.score.cp;
    } else {
      const c = capturedPieces(rep.pos);
      botScore = (botColor === 'w' ? 1 : -1) * c.diff * 100;
    }
    const accept = g.moves.length >= 20 && (Math.abs(botScore) < 60 || botScore < -150);
    if (accept) {
      say('draw_yes');
      commit({ ...gameRef.current, result: '1/2-1/2', reason: L('Remíza dohodou', 'Draw agreed') });
    } else {
      setBubble(quip(bot, 'draw_no'));
      sfx('wrong');
    }
  }

  function quickChat(i: number) {
    setMenu(false);
    if (!bot) return;
    const q = QUICK_CHAT[i];
    const reply = q.reply[L.lang];
    setBubble(`${L('Ty', 'You')}: ${q[L.lang]} → ${reply[Math.floor(Math.random() * reply.length)]}`);
    sfx('click');
  }

  function rematch() {
    const g = gameRef.current;
    const swap: Color = g.playerColor === 'w' ? 'b' : 'w';
    const fresh: SavedGame = {
      id: newId(), mode: g.mode, variant: g.variant, botId: g.botId, playerColor: g.mode === 'bot' ? swap : 'w', moves: [], timeId: g.timeId,
      startFen: g.variant === 'chess960' ? startFenFor('chess960') : g.startFen, goal: g.goal, trainId: g.trainId, campaign: g.campaign,
      clock: tc.minutes ? { w: tc.minutes * 60000, b: tc.minutes * 60000 } : null, createdAt: Date.now(), updatedAt: Date.now(),
    };
    if (g.goal) fresh.playerColor = g.playerColor;
    saveGame(fresh);
    navigate('game/' + fresh.id, true);
  }

  const cap = capturedPieces(rep.pos);
  const checks = variant === '3check' ? remainingChecks(rep.pos) : null;
  const last = game.moves.length ? game.moves[game.moves.length - 1] : null;
  const lastCapture = rep.captures[rep.captures.length - 1] && last ? last.slice(2, 4) : null;
  const top: Color = orientation === 'w' ? 'b' : 'w';
  const bottom: Color = orientation;

  const rowFor = (c: Color) => {
    const isBot = bot && c !== game.playerColor;
    const name = game.mode === 'local' ? (c === 'w' ? L('Bílý', 'White') : L('Černý', 'Black')) : isBot ? bot!.name : settings.playerName;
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
        status={isBot && thinking ? L('přemýšlí…', 'thinking…') : undefined}
        extra={checks ? <span className="chip-mini">{'+'.repeat(3 - checks[c])}</span> : undefined}
      />
    );
  };

  const resultText = (() => {
    if (!game.result) return '';
    if (game.goal && finish) return finish.goalMet ? L('Cíl splněn!', 'Goal reached!') : L('Cíl nesplněn', 'Goal not reached');
    if (game.result === '1/2-1/2') return L('Remíza', 'Draw');
    const whiteWon = game.result === '1-0';
    if (game.mode === 'local') return whiteWon ? L('Vyhrál bílý', 'White wins') : L('Vyhrál černý', 'Black wins');
    return whiteWon === (game.playerColor === 'w') ? L('Vyhrál jsi!', 'You won!') : L('Prohrál jsi', 'You lost');
  })();

  const vName = VARIANTS.find((v) => v.id === variant)!.name[L.lang];
  const title = labels.title ?? (game.goal ? L('Koncovka', 'Endgame') : game.campaign ? L('Kampaň', 'Campaign') : isCoach ? L('Trénink', 'Training') : game.mode === 'bot' ? L('Proti počítači', 'vs Computer') : L('2 hráči, 1 mobil', '2 players, 1 phone'));
  const sub = [variant !== 'standard' ? vName : L('Offline', 'Offline'), tc.label, bot?.name].filter(Boolean).join(' · ');

  return (
    <div className="screen game">
      <TopBar title={title} sub={sub} onBack={() => navigate('', true)} />
      <div className="game-main">
        {rowFor(top)}
        <div className="board-wrap">
          <Board
            fen={fen}
            variant={variant}
            orientation={orientation}
            movable={canPlayerMove}
            lastMove={last ? [last.slice(0, 2), last.slice(2, 4)] : null}
            arrows={hint}
            onMove={play}
            showLegal={settings.showLegal}
            marks={variant === 'kingofthehill' ? ['d4', 'e4', 'd5', 'e5'] : []}
            premoveColor={settings.premove && bot && !game.result ? game.playerColor : null}
            premove={premove ? [premove.slice(0, 2), premove.slice(2, 4)] : null}
            onPremove={(u) => {
              premoveRef.current = u;
              setPremove(u);
            }}
            captureAt={lastCapture}
          />
        </div>
        {rowFor(bottom)}
      </div>
      <div className="game-side">
        <MoveList san={rep.sans} />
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
                      {GRADE_LABEL[grade].icon} {GRADE_LABEL[grade][L.lang]}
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
        ) : showEval ? (
          <EvalChip score={score} text={score ? describeScore(score) : undefined} />
        ) : variant !== 'standard' ? (
          <div className="eval-row"><span className="eval-text">{VARIANTS.find((v) => v.id === variant)!.desc[L.lang]}</span></div>
        ) : null}
        {game.result && !showResult && (
          <button className="result-strip" onClick={() => setShowResult(true)}>
            {resultText} · {game.reason} — {L('zobrazit', 'show')}
          </button>
        )}
        <div className="spacer" />
        <div className="actions">
          <button className="act" onClick={undo} disabled={!!game.result || !game.moves.length}>
            <span className="act-g">↶</span>{labels.undo}
          </button>
          <button className="act" onClick={showHint} disabled={!!game.result || !engineOk}>
            <span className="act-g">?</span>{labels.hint}
          </button>
          <button className="act" onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}>
            <span className="act-g">⇅</span>{labels.flip}
          </button>
          <button className="act" onClick={() => setMenu(true)} disabled={!!game.result}>
            <span className="act-g">⋯</span>{labels.more}
          </button>
        </div>
        {labels.footer && <div className="footer-blink">{labels.footer}</div>}
      </div>

      {menu && (
        <Modal onClose={() => setMenu(false)}>
          <div className="modal-actions col">
            {bot && (
              <div className="chips center-chips">
                {QUICK_CHAT.map((q, i) => (
                  <button key={i} className="chip" onClick={() => quickChat(i)}>{q[L.lang]}</button>
                ))}
              </div>
            )}
            {!game.goal && <button className="btn" onClick={offerDraw}>{game.mode === 'local' ? L('Remíza dohodou', 'Agree to a draw') : L('Nabídnout remízu', 'Offer a draw')}</button>}
            <button className="btn btn-danger" onClick={() => { setMenu(false); setConfirmResign(true); }}>{L('Vzdát se', 'Resign')}</button>
            <button className="btn btn-ghost" onClick={() => setMenu(false)}>{L('Zavřít', 'Close')}</button>
          </div>
        </Modal>
      )}
      {confirmResign && (
        <Modal onClose={() => setConfirmResign(false)}>
          <h2>{L('Opravdu se vzdát?', 'Really resign?')}</h2>
          <div className="modal-actions">
            <button className="btn" onClick={() => setConfirmResign(false)}>{L('Hrát dál', 'Keep playing')}</button>
            <button className="btn btn-danger" onClick={resign}>{L('Vzdát', 'Resign')}</button>
          </div>
        </Modal>
      )}
      {showResult && game.result && (
        <Modal onClose={() => setShowResult(false)}>
          {bot && (
            <div className="result-av">
              <BotAvatar bot={bot} />
            </div>
          )}
          <div className="result-big">{game.result.replace(/1\/2/g, '½')}</div>
          <h2>{resultText}</h2>
          <p className="muted">{game.reason}</p>
          {finish && finish.eloDelta !== 0 && (
            <p className="strong">Elo {finish.eloDelta > 0 ? '+' : ''}{finish.eloDelta}</p>
          )}
          {finish?.campaignUp && <p className="good">{L('Postupuješ v kampani! 🎉', 'Campaign step unlocked! 🎉')}</p>}
          {bot && bubble && <p className="small">„{bubble}“</p>}
          <div className="modal-actions col">
            <button className="btn btn-primary" onClick={rematch}>{game.goal ? L('Zkusit znovu', 'Try again') : L('Odveta', 'Rematch')}</button>
            {variant === 'standard' && <button className="btn" onClick={() => navigate('review/' + game.id)}>{L('Rozbor partie', 'Game review')}</button>}
            <button className="btn" onClick={() => setShowResult(false)}>{L('Prohlédnout šachovnici', 'View board')}</button>
            <button className="btn btn-ghost" onClick={() => navigate(game.campaign ? 'campaign' : game.goal ? 'endgames' : '', true)}>{game.campaign ? L('Kampaň', 'Campaign') : game.goal ? L('Koncovky', 'Endgames') : L('Domů', 'Home')}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
