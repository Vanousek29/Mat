import { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import { Board } from '../components/Board';
import { EvalBar, EvalChip, MoveList, TopBar } from '../components/ui';
import { describeScore, formatScore, getEngine, type SearchResult } from '../chess/engine';
import { nota } from '../chess/helpers';
import { replayMoves, tryPos } from '../chess/rules';
import { botById } from '../chess/bots';
import { gamesStore, getGame, settingsStore, useStore } from '../store/storage';
import { navigate } from '../router';
import { useL } from '../i18n';
import { detectOpening } from '../chess/results';

export function AnalysisScreen({ id, fen }: { id?: string; fen?: string }) {
  const saved = id ? getGame(id) : undefined;
  const ok = !saved || !saved.variant || saved.variant === 'standard';
  return (
    <Analysis
      key={(id ?? 'free') + (fen ?? '')}
      initialMoves={ok ? saved?.moves ?? [] : []}
      startFen={fen ? decodeURIComponent(fen) : ok ? saved?.startFen : undefined}
      orientation={saved?.playerColor ?? 'w'}
      gameId={saved && ok ? saved.id : undefined}
    />
  );
}

function Analysis({ initialMoves, startFen: initialFen, orientation: o0, gameId }: { initialMoves: string[]; startFen?: string; orientation: 'w' | 'b'; gameId?: string }) {
  const L = useL();
  const settings = useStore(settingsStore);
  const games = useStore(gamesStore);
  const [startFen, setStartFen] = useState<string | undefined>(initialFen);
  const [moves, setMoves] = useState<string[]>(initialMoves);
  const [cursor, setCursor] = useState(initialMoves.length);
  const [orientation, setOrientation] = useState(o0);
  const [res, setRes] = useState<SearchResult | null>(null);
  const [importText, setImportText] = useState('');
  const [importErr, setImportErr] = useState('');
  const [showPicker, setShowPicker] = useState(!gameId && !initialFen);
  const [opening, setOpening] = useState<string | null>(null);

  const rep = useMemo(() => replayMoves(moves, startFen), [moves, startFen]);
  const fen = rep.fens[Math.min(cursor, rep.fens.length - 1)];

  // živá analýza aktuální pozice
  useEffect(() => {
    let alive = true;
    const eng = getEngine('analysis');
    eng.stop();
    setRes(null);
    const pos = tryPos(fen);
    if (!pos || pos.isEnd()) return;
    eng.search(fen, { depth: settings.engineDepth, multipv: settings.engineLines }, (r) => alive && setRes(r));
    return () => {
      alive = false;
      eng.stop();
    };
  }, [fen, settings.engineDepth, settings.engineLines]);

  useEffect(() => {
    let alive = true;
    detectOpening(moves.slice(0, cursor), startFen).then((o) => alive && setOpening(o ? `${o.eco} ${o.name}` : null));
    return () => {
      alive = false;
    };
  }, [moves, cursor, startFen]);

  function onMove(uci: string) {
    const next = [...moves.slice(0, cursor), uci];
    if (replayMoves(next, startFen).sans.length !== next.length) return false;
    setMoves(next);
    setCursor(next.length);
    return true;
  }

  const lineSan = (pv: string[]) => {
    const r = replayMoves(pv.slice(0, 6), fen);
    return r.sans.map(nota).join(' ');
  };

  function doImport() {
    setImportErr('');
    const t = importText.trim();
    if (!t) return;
    if (tryPos(t)) {
      setStartFen(t);
      setMoves([]);
      setCursor(0);
      setShowPicker(false);
      return;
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
      setImportErr(L('Tohle není platný FEN ani PGN.', 'Not a valid FEN or PGN.'));
    }
  }

  const finished = games.filter((g) => g.moves.length > 0 && (!g.variant || g.variant === 'standard'));
  const lines = res?.lines.filter(Boolean) ?? [];

  return (
    <div className="screen">
      <TopBar
        title={L('Analýza', 'Analysis')}
        sub={`${L('Engine v mobilu', 'On-device engine')} · ${L('hloubka', 'depth')} ${res?.depth ?? 0}/${settings.engineDepth}`}
        right={<button className="icon-btn" aria-label="Menu" onClick={() => setShowPicker((v) => !v)}>☰</button>}
      />
      {showPicker && (
        <div className="pad stack card-flat">
          <div className="card-title">{L('Načíst partii', 'Load a game')}</div>
          {finished.length > 0 ? (
            <div className="list compact">
              {finished.slice(0, 6).map((g) => (
                <button key={g.id} className="list-item" onClick={() => navigate('analysis/' + g.id, true)}>
                  <span className="grow">
                    <span className="strong">{g.mode === 'bot' ? `${L('Ty vs', 'You vs')} ${botById(g.botId!).name}` : L('2 hráči', '2 players')}</span>
                    <span className="muted small block">
                      {new Date(g.updatedAt).toLocaleDateString(L.lang === 'cs' ? 'cs-CZ' : 'en-GB')} · {g.moves.length} {L('půltahů', 'plies')} · {g.result ?? L('rozehraná', 'ongoing')}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="muted small">{L('Zatím nemáš žádné partie. Můžeš rovnou táhnout na šachovnici nebo vložit FEN/PGN.', 'No games yet. You can move pieces on the board or paste a FEN/PGN.')}</p>
          )}
          <textarea className="input" rows={2} placeholder={L('Vlož FEN nebo PGN…', 'Paste FEN or PGN…')} value={importText} onChange={(e) => setImportText(e.target.value)} />
          {importErr && <div className="bad small">{importErr}</div>}
          <div className="row gap">
            <button className="btn" onClick={doImport}>{L('Načíst', 'Load')}</button>
            <button className="btn" onClick={() => navigate('editor')}>{L('Editor pozice', 'Board editor')}</button>
            <button className="btn btn-ghost" onClick={() => setShowPicker(false)}>{L('Zavřít', 'Close')}</button>
          </div>
        </div>
      )}
      <div className="game-main">
        <div className="board-wrap with-bar">
          <EvalBar score={res?.score ?? null} flipped={orientation === 'b'} />
          <Board
            fen={fen}
            orientation={orientation}
            movable="both"
            lastMove={cursor > 0 ? [moves[cursor - 1].slice(0, 2), moves[cursor - 1].slice(2, 4)] : null}
            arrows={lines.slice(0, 3).map((l, i) => ({ from: l.pv[0].slice(0, 2), to: l.pv[0].slice(2, 4), color: i === 0 ? 'rgba(80,160,255,0.85)' : 'rgba(80,160,255,0.4)' }))}
            onMove={onMove}
            showLegal={settings.showLegal}
          />
        </div>
      </div>
      <div className="game-side">
        {opening && <div className="opening-name">📖 {opening}</div>}
        <EvalChip score={res?.score ?? null} text={res ? describeScore(res.score) : undefined} />
        {lines.map((l, i) => (
          <div key={i} className="pv">
            <span className={'eval-chip mini' + (l.score.cp < 0 ? ' neg' : '')}>{formatScore(l.score)}</span> {lineSan(l.pv)}
          </div>
        ))}
        <MoveList san={rep.sans} current={cursor - 1} onPick={(i) => setCursor(i + 1)} />
        <div className="spacer" />
        <div className="actions">
          <button className="act" onClick={() => setCursor((c) => Math.max(0, c - 1))} disabled={cursor === 0}><span className="act-g">◀</span>{L('Zpět', 'Back')}</button>
          <button className="act" onClick={() => setCursor((c) => Math.min(moves.length, c + 1))} disabled={cursor >= moves.length}><span className="act-g">▶</span>{L('Vpřed', 'Next')}</button>
          <button className="act" onClick={() => setOrientation((x) => (x === 'w' ? 'b' : 'w'))}><span className="act-g">⇅</span>{L('Otočit', 'Flip')}</button>
          {gameId ? (
            <button className="act" onClick={() => navigate('review/' + gameId)}><span className="act-g">📊</span>{L('Rozbor', 'Review')}</button>
          ) : (
            <button className="act" onClick={() => setCursor(0)} disabled={cursor === 0}><span className="act-g">⏮</span>{L('Začátek', 'Start')}</button>
          )}
        </div>
      </div>
    </div>
  );
}
