import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { Piece } from './Piece';
import { useTheme } from '../theme/useTheme';
import { settingsStore } from '../store/storage';
import { destsFrom, grid, isAttacked, kingSquare, premoveDests, tryPos, type Variant } from '../chess/rules';
import type { PieceType } from '../theme/pieces';
import { sfx } from '../fx';

export interface Arrow {
  from: string;
  to: string;
  color?: string;
}

interface Props {
  fen: string;
  variant?: Variant;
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
  /** cílová pole (hvězdičky v lekcích) */
  stars?: string[];
  /** premove: barva hráče, který si může tah naplánovat, když není na tahu */
  premoveColor?: 'w' | 'b' | null;
  premove?: [string, string] | null;
  onPremove?: (uci: string | null) => void;
  /** pole, kde se právě bralo (efekt slzy u Kresleného stylu) */
  captureAt?: string | null;
}

const FILES = 'abcdefgh';

export function Board({
  fen, variant = 'standard', orientation = 'w', movable = null, lastMove, arrows = [], onMove, showLegal = true, marks = [], stars = [],
  premoveColor = null, premove = null, onPremove, captureAt = null,
}: Props) {
  const { board, pieces } = useTheme();
  const pos = useMemo(() => tryPos(fen, variant) ?? tryPos(fen, 'standard'), [fen, variant]);
  const [selected, setSelected] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ from: string; x: number; y: number; moved: boolean } | null>(null);
  const [promo, setPromo] = useState<{ from: string; to: string; pre?: boolean } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const draggedMove = useRef(false);

  const [prevFen, setPrevFen] = useState(fen);
  if (prevFen !== fen) {
    // nová pozice => zrušit výběr
    setPrevFen(fen);
    setSelected(null);
    setPromo(null);
  }

  const turn: 'w' | 'b' = pos ? (pos.turn === 'white' ? 'w' : 'b') : 'w';
  const canMove = movable === 'both' || movable === turn;
  const canPremove = !!premoveColor && premoveColor !== turn && !!onPremove;
  const cells = useMemo(() => (pos ? grid(pos) : Array.from({ length: 8 }, () => Array(8).fill(null))), [pos]);

  const pieceAt = (sq: string) => cells[8 - +sq[1]][FILES.indexOf(sq[0])];

  const targets = useMemo(() => {
    const m = new Map<string, boolean>();
    if (!selected || !pos) return m;
    const p = cells[8 - +selected[1]][FILES.indexOf(selected[0])];
    if (!p) return m;
    const list = p.color === turn ? destsFrom(pos, selected, variant === 'chess960') : premoveDests(pos, selected);
    for (const to of list) {
      const t = cells[8 - +to[1]][FILES.indexOf(to[0])];
      m.set(to, !!t && t.color !== p.color);
    }
    return m;
  }, [pos, selected, cells, turn, variant]);

  const checkSq = useMemo(() => (pos && pos.isCheck() ? kingSquare(pos, turn) : null), [pos, turn]);

  const squares: string[] = [];
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const rr = orientation === 'w' ? r : 7 - r;
      const cc = orientation === 'w' ? c : 7 - c;
      squares.push(FILES[cc] + (8 - rr));
    }

  const ownPiece = (sq: string) => {
    const p = pieceAt(sq);
    if (!p) return false;
    if (p.color === turn && canMove) return true;
    return canPremove && p.color === premoveColor;
  };

  // animace tahu: figurka "dojede" z výchozího pole
  useLayoutEffect(() => {
    if (!lastMove || !ref.current || !settingsStore.get().animate) return;
    if (draggedMove.current) {
      draggedMove.current = false;
      return;
    }
    const el = ref.current.querySelector(`[data-square="${lastMove[1]}"] .piece`) as HTMLElement | null;
    if (!el?.animate) return;
    const cell = ref.current.getBoundingClientRect().width / 8;
    const fi = squares.indexOf(lastMove[0]);
    const ti = squares.indexOf(lastMove[1]);
    const dx = ((fi % 8) - (ti % 8)) * cell;
    const dy = (Math.floor(fi / 8) - Math.floor(ti / 8)) * cell;
    el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }], { duration: 170, easing: 'ease-out' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen]);

  function tryMove(from: string, to: string): boolean {
    const p = pieceAt(from);
    if (!p || !pos) return false;
    const isPre = p.color !== turn;
    const list = isPre ? premoveDests(pos, from) : destsFrom(pos, from, variant === 'chess960');
    if (!list.includes(to)) return false;
    const promoRank = p.color === 'w' ? '8' : '1';
    if (p.type === 'p' && to[1] === promoRank) {
      setPromo({ from, to, pre: isPre });
      return true;
    }
    setSelected(null);
    if (isPre) {
      onPremove?.(from + to);
      sfx('premove');
      return true;
    }
    const ok = onMove?.(from + to);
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
    if ((!canMove && !canPremove) || promo) return;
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
      if (premove) onPremove?.(null);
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
    if (drag.moved && sq && sq !== drag.from) {
      draggedMove.current = true;
      if (!tryMove(drag.from, sq)) draggedMove.current = false;
    }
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
      aria-label="Board"
    >
      {squares.map((sq, i) => {
        const r = Math.floor(i / 8);
        const c = i % 8;
        const isLight = (FILES.indexOf(sq[0]) + +sq[1]) % 2 === 1;
        const p = pieceAt(sq);
        const hl = lastMove && (lastMove[0] === sq || lastMove[1] === sq);
        const pre = premove && (premove[0] === sq || premove[1] === sq);
        let bg = isLight ? board.light : board.dark;
        if (hl || sq === selected) bg = isLight ? board.hl[0] : board.hl[1];
        const scared = pieces.eyes && p && pos && (isAttacked(pos, sq, p.color === 'w' ? 'b' : 'w') || sq === checkSq);
        const dragging = drag?.moved && drag.from === sq;
        return (
          <div key={sq} className="sq" style={{ background: bg }} data-square={sq}>
            {pre && <div className="sq-pre" />}
            {sq === checkSq && <div className="sq-check" />}
            {marks.includes(sq) && <div className="sq-mark" />}
            {stars.includes(sq) && <div className="sq-star">★</div>}
            {c === 0 && <span className="coord coord-rank" style={{ color: isLight ? board.dark : board.light }}>{sq[1]}</span>}
            {r === 7 && <span className="coord coord-file" style={{ color: isLight ? board.dark : board.light }}>{sq[0]}</span>}
            {p && <Piece set={pieces} type={p.type as PieceType} color={p.color} scared={!!scared} className={'piece' + (dragging ? ' piece-ghost' : '')} />}
            {showLegal && targets.has(sq) && <div className={targets.get(sq) ? 'hint-capture' : 'hint-dot'} />}
            {pieces.eyes && captureAt === sq && <div key={fen} className="tear">💧</div>}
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
            const len = Math.hypot(t.x - f.x, t.y - f.y) || 1;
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
                onClick={() => {
                  const uci = promo.from + promo.to + t;
                  if (promo.pre) onPremove?.(uci);
                  else onMove?.(uci);
                  setPromo(null);
                  setSelected(null);
                }}
              >
                <Piece set={pieces} type={t} color={pieceAt(promo.from)?.color ?? turn} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
