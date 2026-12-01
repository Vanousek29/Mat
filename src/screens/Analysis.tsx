import { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import { Board } from '../components/Board';
import { EvalBar, EvalChip, MoveList, TopBar } from '../components/ui';
import { describeScore, getEngine, type Score } from '../chess/engine';
import { replay, sanList, toCzech, uciToObj } from '../chess/helpers';
import { botById } from '../chess/bots';
import { gamesStore, getGame, settingsStore, useStore } from '../store/storage';
import { navigate } from '../router';

export function AnalysisScreen({ id }: { id?: string }) {
  const saved = id ? getGame(id) : undefined;
  return <Analysis key={id ?? 'free'} initialMoves={saved?.moves ?? []} startFen={saved?.startFen} orientation={saved?.playerColor ?? 'w'} gameLoaded={!!saved} />;
}

function Analysis({ initialMoves, startFen: initialFen, orientation: o0, gameLoaded }: { initialMoves: string[]; startFen?: string; orientation: 'w' | 'b'; gameLoaded: boolean }) {
  const settings = useStore(settingsStore);
  const games = useStore(gamesStore);
  const [startFen, setStartFen] = useState<string | undefined>(initialFen);
  const [moves, setMoves] = useState<string[]>(initialMoves);
  const [cursor, setCursor] = useState(initialMoves.length);
  const [orientation, setOrientation] = useState(o0);
  const [score, setScore] = useState<Score | null>(null);
  const [pv, setPv] = useState<string[]>([]);
  const [depth, setDepth] = useState(0);
  const [importText, setImportText] = useState('');
  const [importErr, setImportErr] = useState('');
  const [showPicker, setShowPicker] = useState(!gameLoaded);

  const shown = moves.slice(0, cursor);
  const chess = useMemo(() => replay(moves.slice(0, cursor), startFen), [moves, cursor, startFen]);
  const san = useMemo(() => sanList(moves, startFen), [moves, startFen]);
  const fen = chess.fen();

  // živá analýza aktuální pozice
  useEffect(() => {
    let alive = true;
    const eng = getEngine('analysis');
    eng.stop();
    setPv([]);
    setDepth(0);
    eng.search(fen, { depth: 18 }, (r) => {
      if (!alive) return;
      setScore(r.score);
      setPv(r.pv);
      setDepth(r.depth);
    });
    return () => {
      alive = false;
      eng.stop();
    };
  }, [fen]);

  function onMove(uci: string) {
    const next = [...shown, uci];
    setMoves(next);
    setCursor(next.length);
    return true;
  }

  const pvSan = useMemo(() => {
    const c = new Chess(fen);
    const out: string[] = [];
    for (const m of pv.slice(0, 6)) {
      try {
        out.push(toCzech(c.move(uciToObj(m)).san));
      } catch {
        break;
      }
    }
    return out;
  }, [fen, pv]);

  function doImport() {
    setImportErr('');
    const t = importText.trim();
    if (!t) return;
    try {
      const c = new Chess(t);
      setStartFen(c.fen());
      setMoves([]);
      setCursor(0);
      setShowPicker(false);
      return;
    } catch {
      /* není FEN, zkusíme PGN */
    }
    try {
      const c = new Chess();
      c.loadPgn(t);
      const ms = c.history({ verbose: true }).map((m) => m.from + m.to + (m.promotion ?? ''));
      setStartFen(undefined);
      setMoves(ms);
      setCursor(ms.length);
      setShowPicker(false);
    } catch {
      setImportErr('Tohle není platný FEN ani PGN.');
    }
  }

  const best = pv[0];
  const finished = games.filter((g) => g.moves.length > 0);

  return (
    <div className="screen">
      <TopBar
        title="Analýza"
        sub={`Engine v mobilu · hloubka ${depth}`}
        right={<button className="icon-btn" aria-label="Načíst partii" onClick={() => setShowPicker((v) => !v)}>☰</button>}
      />
      {showPicker && (
        <div className="pad stack card-flat">
          <div className="card-title">Načíst partii</div>
          {finished.length > 0 ? (
            <div className="list compact">
              {finished.slice(0, 8).map((g) => (
                <button key={g.id} className="list-item" onClick={() => navigate('analysis/' + g.id, true)}>
                  <span className="grow">
                    <span className="strong">{g.mode === 'bot' ? `Ty vs ${botById(g.botId!).name}` : '2 hráči'}</span>
                    <span className="muted small block">
                      {new Date(g.updatedAt).toLocaleDateString('cs-CZ')} · {g.moves.length} půltahů · {g.result ?? 'rozehraná'}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="muted small">Zatím nemáš žádné partie. Můžeš rovnou táhnout na šachovnici nebo vložit FEN/PGN.</p>
          )}
          <textarea className="input" rows={2} placeholder="Vlož FEN nebo PGN…" value={importText} onChange={(e) => setImportText(e.target.value)} />
          {importErr && <div className="bad small">{importErr}</div>}
          <div className="row gap">
            <button className="btn" onClick={doImport}>Načíst</button>
            <button className="btn btn-ghost" onClick={() => setShowPicker(false)}>Zavřít</button>
          </div>
        </div>
      )}
      <div className="board-wrap with-bar">
        <EvalBar score={score} flipped={orientation === 'b'} />
        <Board
          fen={fen}
          orientation={orientation}
          movable="both"
          lastMove={cursor > 0 ? [moves[cursor - 1].slice(0, 2), moves[cursor - 1].slice(2, 4)] : null}
          arrows={best ? [{ from: best.slice(0, 2), to: best.slice(2, 4), color: 'rgba(80,160,255,0.85)' }] : []}
          onMove={onMove}
          showLegal={settings.showLegal}
        />
      </div>
      <EvalChip score={score} text={score ? describeScore(score) : undefined} />
      <div className="pv">
        <span className="muted small">Nejlepší pokračování: </span>
        {pvSan.length ? pvSan.join(' ') : '…'}
      </div>
      <MoveList san={san} current={cursor - 1} onPick={(i) => setCursor(i + 1)} />
      <div className="spacer" />
      <div className="actions">
        <button className="act" onClick={() => setCursor(0)} disabled={cursor === 0}><span className="act-g">⏮</span>Začátek</button>
        <button className="act" onClick={() => setCursor((c) => Math.max(0, c - 1))} disabled={cursor === 0}><span className="act-g">◀</span>Zpět</button>
        <button className="act" onClick={() => setCursor((c) => Math.min(moves.length, c + 1))} disabled={cursor >= moves.length}><span className="act-g">▶</span>Vpřed</button>
        <button className="act" onClick={() => setOrientation((x) => (x === 'w' ? 'b' : 'w'))}><span className="act-g">⇅</span>Otočit</button>
      </div>
    </div>
  );
}
