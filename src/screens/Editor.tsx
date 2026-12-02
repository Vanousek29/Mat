import { useState } from 'react';
import { Piece } from '../components/Piece';
import { TopBar } from '../components/ui';
import { useTheme } from '../theme/useTheme';
import { tryPos } from '../chess/rules';
import { botById } from '../chess/bots';
import { newId, saveGame, settingsStore, useStore, type Color, type SavedGame } from '../store/storage';
import { navigate } from '../router';
import { useL } from '../i18n';
import type { PieceType } from '../theme/pieces';
import { sfx } from '../fx';

const FILES = 'abcdefgh';
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';

function parseBoard(b: string): (string | null)[] {
  const out: (string | null)[] = [];
  for (const row of b.split('/')) for (const ch of row) {
    if (/\d/.test(ch)) for (let i = 0; i < +ch; i++) out.push(null);
    else out.push(ch);
  }
  return out;
}
function toBoardFen(cells: (string | null)[]) {
  let s = '';
  for (let r = 0; r < 8; r++) {
    let empty = 0;
    for (let c = 0; c < 8; c++) {
      const p = cells[r * 8 + c];
      if (!p) empty++;
      else {
        if (empty) s += empty;
        empty = 0;
        s += p;
      }
    }
    if (empty) s += empty;
    if (r < 7) s += '/';
  }
  return s;
}

/** Editor pozice: postav si šachovnici a hraj z ní nebo ji analyzuj. */
export function Editor() {
  const L = useL();
  const settings = useStore(settingsStore);
  const { board, pieces } = useTheme();
  const [cells, setCells] = useState(() => parseBoard(START));
  const [tool, setTool] = useState<string>('P');
  const [turn, setTurn] = useState<Color>('w');
  const [flip, setFlip] = useState(false);

  const at = (i: number) => cells[i];
  const castling = () => {
    let c = '';
    if (at(60) === 'K' && at(63) === 'R') c += 'K';
    if (at(60) === 'K' && at(56) === 'R') c += 'Q';
    if (at(4) === 'k' && at(7) === 'r') c += 'k';
    if (at(4) === 'k' && at(0) === 'r') c += 'q';
    return c || '-';
  };
  const fen = `${toBoardFen(cells)} ${turn} ${castling()} - 0 1`;
  const valid = !!tryPos(fen);

  function tap(i: number) {
    sfx('click');
    setCells((c) => {
      const n = c.slice();
      n[i] = tool === 'x' ? null : n[i] === tool ? null : tool;
      return n;
    });
  }

  function play() {
    const bot = botById(settings.lastBotId);
    const g: SavedGame = {
      id: newId(), mode: 'bot', botId: bot.id, playerColor: turn, startFen: fen, moves: [], timeId: 'none', clock: null,
      createdAt: Date.now(), updatedAt: Date.now(),
    };
    saveGame(g);
    navigate('game/' + g.id);
  }

  const idx = Array.from({ length: 64 }, (_, i) => (flip ? 63 - i : i));
  const palette = ['K', 'Q', 'R', 'B', 'N', 'P', 'k', 'q', 'r', 'b', 'n', 'p'];

  return (
    <div className="screen">
      <TopBar title={L('Editor pozice', 'Board editor')} sub={valid ? L('Pozice je platná', 'Position is valid') : L('Neplatná pozice', 'Invalid position')} />
      <div className="palette">
        {palette.map((p) => (
          <button key={p} className={'pal' + (tool === p ? ' on' : '')} onClick={() => setTool(p)}>
            <Piece set={pieces} type={p.toLowerCase() as PieceType} color={p === p.toUpperCase() ? 'w' : 'b'} />
          </button>
        ))}
        <button className={'pal pal-x' + (tool === 'x' ? ' on' : '')} onClick={() => setTool('x')} aria-label={L('Guma', 'Eraser')}>🧽</button>
      </div>
      <div className="board-wrap">
        <div className="board">
          {idx.map((i) => {
            const r = Math.floor(i / 8);
            const c = i % 8;
            const light = (r + c) % 2 === 0;
            const p = cells[i];
            return (
              <button key={i} className="sq sq-btn" style={{ background: light ? board.light : board.dark }} onClick={() => tap(i)} aria-label={FILES[c] + (8 - r)}>
                {p && <Piece set={pieces} type={p.toLowerCase() as PieceType} color={p === p.toUpperCase() ? 'w' : 'b'} className="piece" />}
              </button>
            );
          })}
        </div>
      </div>
      <div className="pad stack">
        <div className="seg">
          <button className={'seg-btn' + (turn === 'w' ? ' on' : '')} onClick={() => setTurn('w')}>{L('Táhne bílý', 'White to move')}</button>
          <button className={'seg-btn' + (turn === 'b' ? ' on' : '')} onClick={() => setTurn('b')}>{L('Táhne černý', 'Black to move')}</button>
        </div>
        <div className="row gap wrap">
          <button className="btn btn-small" onClick={() => setCells(parseBoard(START))}>{L('Výchozí', 'Start')}</button>
          <button className="btn btn-small" onClick={() => setCells(parseBoard('8/8/8/8/8/8/8/8'))}>{L('Vymazat', 'Clear')}</button>
          <button className="btn btn-small" onClick={() => setFlip((f) => !f)}>{L('Otočit', 'Flip')}</button>
        </div>
        <div className="row gap">
          <button className="btn btn-primary grow-btn" disabled={!valid} onClick={play}>{L('Hrát proti', 'Play vs')} {botById(settings.lastBotId).name}</button>
          <button className="btn grow-btn" disabled={!valid} onClick={() => navigate('analysisfen/' + encodeURIComponent(fen))}>{L('Analyzovat', 'Analyse')}</button>
        </div>
        <p className="muted small">{L('Hraješ za stranu, která je na tahu. Soupeře si změníš v „Proti počítači“.', 'You play the side to move. Change the opponent in "Play the computer".')}</p>
      </div>
    </div>
  );
}
