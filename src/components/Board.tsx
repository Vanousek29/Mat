import { useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { Chess, type Square } from 'chess.js';
import { Piece } from './Piece';
import { useTheme } from '../theme/useTheme';
import type { PieceType } from '../theme/pieces';

export interface Arrow {
  from: string;
  to: string;
  color?: string;
}

interface Props {
  fen: string;
  orientation?: 'w' | 'b';
  /** kdo smí táhnout: barva, 'both', nebo null (jen prohlížení) */
  movable?: 'w' | 'b' | 'both' | null;
  lastMove?: [string, string] | null;
  arrows?: Arrow[];
  /** vrátí true, pokud byl tah přijat */
  onMove?: (uci: string) => boolean | void;
  showLegal?: boolean;
  /** zvýrazní pole (např. nápověda u úlohy) */
  marks?: string[];
}

const FILES = 'abcdefgh';

export function Board({ fen, orientation = 'w', movable = null, lastMove, arrows = [], onMove, showLegal = true, marks = [] }: Props) {
  const { board, pieces } = useTheme();
  const chess = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);
  const [selected, setSelected] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ from: string; x: number; y: number; moved: boolean } | null>(null);
  const [promo, setPromo] = useState<{ from: string; to: string } | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  const [prevFen, setPrevFen] = useState(fen);
  if (prevFen !== fen) {
    // nová pozice => zrušit výběr
    setPrevFen(fen);
    setSelected(null);
    setPromo(null);
  }

  const turn = chess.turn();
  const canMove = movable === 'both' || movable === turn;
  const grid = chess.board(); // [rank8..rank1][a..h]

  const targets = useMemo(() => {
    if (!selected) return new Map<string, boolean>();
    const m = new Map<string, boolean>();
    for (const mv of chess.moves({ square: selected as Square, verbose: true })) {
      m.set(mv.to, !!mv.captured);
    }
    return m;
  }, [chess, selected]);

  const checkSq = useMemo(() => {
    if (!chess.inCheck()) return null;
    for (const row of grid) for (const p of row) if (p && p.type === 'k' && p.color === turn) return p.square;
    return null;
  }, [chess, grid, turn]);

  const squares: string[] = [];
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const rr = orientation === 'w' ? r : 7 - r;
      const cc = orientation === 'w' ? c : 7 - c;
      squares.push(FILES[cc] + (8 - rr));
    }

  const pieceAt = (sq: string) => {
    const c = FILES.indexOf(sq[0]);
    const r = 8 - +sq[1];
    return grid[r][c];
  };

  const ownPiece = (sq: string) => {
    const p = pieceAt(sq);
    return !!p && p.color === turn && canMove;
  };

  function tryMove(from: string, to: string): boolean {
    const legal = chess.moves({ square: from as Square, verbose: true }).filter((m) => m.to === to);
    if (!legal.length) return false;
    if (legal.some((m) => m.promotion)) {
      setPromo({ from, to });
      return true;
    }
    const ok = onMove?.(from + to);
    setSelected(null);
    return ok !== false;
  }

  function squareFromPoint(clientX: number, clientY: number): string | null {
    const el = ref.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const c = Math.floor(((clientX - rect.left) / rect.width) * 8);
    const r = Math.floor(((clientY - rect.top) / rect.height) * 8);
    if (c < 0 || c > 7 || r < 0 || r > 7) return null;
    return squares[r * 8 + c];
  }

  function onDown(e: RPointerEvent<HTMLDivElement>) {
    if (!canMove || promo) return;
    const sq = squareFromPoint(e.clientX, e.clientY);
    if (!sq) return;
    if (selected && sq !== selected && targets.has(sq)) {
      tryMove(selected, sq);
      return;
    }
    if (ownPiece(sq)) {
      setSelected(sq);
      const rect = ref.current!.getBoundingClientRect();
      setDrag({ from: sq, x: e.clientX - rect.left, y: e.clientY - rect.top, moved: false });
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    } else {
      setSelected(null);
    }
  }

  function onMovePtr(e: RPointerEvent<HTMLDivElement>) {
    if (!drag) return;
    const rect = ref.current!.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const moved = drag.moved || Math.hypot(x - drag.x, y - drag.y) > 6;
    setDrag({ ...drag, x, y, moved });
  }

  function onUp(e: RPointerEvent<HTMLDivElement>) {
    if (!drag) return;
    const sq = squareFromPoint(e.clientX, e.clientY);
    if (drag.moved && sq && sq !== drag.from) tryMove(drag.from, sq);
    setDrag(null);
  }

  const center = (sq: string) => {
    const i = squares.indexOf(sq);
    return { x: ((i % 8) + 0.5) * 12.5, y: (Math.floor(i / 8) + 0.5) * 12.5 };
  };

  return (
    <div
      className="board"
      ref={ref}
      onPointerDown={onDown}
      onPointerMove={onMovePtr}
      onPointerUp={onUp}
      onPointerCancel={() => setDrag(null)}
      role="grid"
      aria-label="Šachovnice"
    >
      {squares.map((sq, i) => {
        const r = Math.floor(i / 8);
        const c = i % 8;
        const isLight = (FILES.indexOf(sq[0]) + +sq[1]) % 2 === 1;
        const p = pieceAt(sq);
        const hl = lastMove && (lastMove[0] === sq || lastMove[1] === sq);
        let bg = isLight ? board.light : board.dark;
        if (hl || sq === selected) bg = isLight ? board.hl[0] : board.hl[1];
        const scared =
          pieces.eyes && p && (chess.isAttacked(sq as Square, p.color === 'w' ? 'b' : 'w') || sq === checkSq);
        const dragging = drag?.moved && drag.from === sq;
        return (
          <div key={sq} className="sq" style={{ background: bg }} data-square={sq}>
            {sq === checkSq && <div className="sq-check" />}
            {marks.includes(sq) && <div className="sq-mark" />}
            {c === 0 && <span className="coord coord-rank" style={{ color: isLight ? board.dark : board.light }}>{sq[1]}</span>}
            {r === 7 && <span className="coord coord-file" style={{ color: isLight ? board.dark : board.light }}>{sq[0]}</span>}
            {p && <Piece set={pieces} type={p.type as PieceType} color={p.color} scared={!!scared} className={'piece' + (dragging ? ' piece-ghost' : '')} />}
            {showLegal && targets.has(sq) && <div className={targets.get(sq) ? 'hint-capture' : 'hint-dot'} />}
          </div>
        );
      })}

      {arrows.length > 0 && (
        <svg className="arrows" viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3" markerHeight="3" orient="auto-start-reverse">
              <path d="M0 0L10 5L0 10z" fill="context-stroke" />
            </marker>
          </defs>
          {arrows.map((a, i) => {
            const f = center(a.from);
            const t = center(a.to);
            const len = Math.hypot(t.x - f.x, t.y - f.y);
            const k = (len - 4) / len;
            return (
              <line key={i} x1={f.x} y1={f.y} x2={f.x + (t.x - f.x) * k} y2={f.y + (t.y - f.y) * k}
                stroke={a.color ?? 'rgba(255,170,0,0.85)'} strokeWidth={2.4} strokeLinecap="round" markerEnd="url(#ah)" />
            );
          })}
        </svg>
      )}

      {drag?.moved && pieceAt(drag.from) && (
        <div className="drag-piece" style={{ left: drag.x, top: drag.y }}>
          <Piece set={pieces} type={pieceAt(drag.from)!.type as PieceType} color={pieceAt(drag.from)!.color} />
        </div>
      )}

      {promo && (
        <div className="promo" onPointerDown={(e) => e.stopPropagation()}>
          <div className="promo-box">
            {(['q', 'r', 'b', 'n'] as const).map((t) => (
              <button
                key={t}
                className="promo-btn"
                aria-label={{ q: 'Dáma', r: 'Věž', b: 'Střelec', n: 'Jezdec' }[t]}
                onClick={() => {
                  onMove?.(promo.from + promo.to + t);
                  setPromo(null);
                  setSelected(null);
                }}
              >
                <Piece set={pieces} type={t} color={turn} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
