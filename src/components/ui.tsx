import type { ReactNode } from 'react';
import { back, navigate, useRoute } from '../router';
import { formatScore, type Score } from '../chess/engine';
import { toCzech } from '../chess/helpers';
import { Piece } from './Piece';
import { useTheme } from '../theme/useTheme';
import type { Bot } from '../chess/bots';
import type { PieceType } from '../theme/pieces';

export function TopBar({ title, sub, right, onBack }: { title: ReactNode; sub?: ReactNode; right?: ReactNode; onBack?: () => void }) {
  return (
    <header className="topbar">
      <button className="icon-btn" aria-label="Zpět" onClick={onBack ?? (() => back())}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
          <path d="M15 5l-7 7 7 7" />
        </svg>
      </button>
      <div className="topbar-title">
        <div className="title">{title}</div>
        {sub && <div className="sub">{sub}</div>}
      </div>
      <div className="topbar-right">{right ?? <span style={{ width: 44 }} />}</div>
    </header>
  );
}

const NAV = [
  { path: '', g: '♟', label: 'Hrát' },
  { path: 'puzzles', g: '♞', label: 'Úlohy' },
  { path: 'online', g: '♔', label: 'Přátelé' },
  { path: 'styles', g: '♝', label: 'Styly' },
  { path: 'profile', g: '♚', label: 'Profil' },
];

export function BottomNav() {
  const [route = ''] = useRoute();
  return (
    <nav className="bottomnav">
      {NAV.map((n) => (
        <button key={n.label} className={'nav-item' + (route === n.path ? ' on' : '')} onClick={() => navigate(n.path, true)}>
          <span className="nav-g">{n.g}</span>
          {n.label}
        </button>
      ))}
    </nav>
  );
}

export function PlayerRow({ name, rating, avatar, clock, active, captured, capColor = 'b', diff, status }: {
  name: string;
  rating?: number | string;
  avatar: ReactNode;
  clock?: string | null;
  active?: boolean;
  captured?: string[];
  /** barva sebraných figurek */
  capColor?: 'w' | 'b';
  diff?: number;
  status?: string;
}) {
  const { pieces } = useTheme();
  return (
    <div className="player">
      <div className="player-l">
        <div className="avatar">{avatar}</div>
        <div>
          <div className="player-name">
            {name} {rating !== undefined && <span className="muted">({rating})</span>}
          </div>
          <div className="captured">
            {status && <span className="muted small">{status}</span>}
            {captured?.map((t, i) => (
              <Piece key={i} set={pieces} type={t as PieceType} color={capColor} className="cap-piece" />
            ))}
            {!!diff && diff > 0 && <span className="muted small">+{diff}</span>}
          </div>
        </div>
      </div>
      {clock && <div className={'clock' + (active ? ' active' : '')}>{clock}</div>}
    </div>
  );
}

export function MoveList({ san, current, onPick }: { san: string[]; current?: number; onPick?: (i: number) => void }) {
  const rows: { n: number; w?: [string, number]; b?: [string, number] }[] = [];
  san.forEach((m, i) => {
    if (i % 2 === 0) rows.push({ n: i / 2 + 1, w: [m, i] });
    else rows[rows.length - 1].b = [m, i];
  });
  const cur = current ?? san.length - 1;
  return (
    <div className="movelist" ref={(el) => el?.scrollTo({ left: el.scrollWidth })}>
      {rows.length === 0 && <span className="muted">Zatím žádné tahy</span>}
      {rows.map((r) => (
        <span key={r.n} className="move-pair">
          <span className="move-n">{r.n}.</span>
          {[r.w, r.b].map((m) =>
            m ? (
              <button key={m[1]} className={'move' + (m[1] === cur ? ' on' : '')} onClick={() => onPick?.(m[1])}>
                {toCzech(m[0])}
              </button>
            ) : null,
          )}
        </span>
      ))}
    </div>
  );
}

export function EvalChip({ score, text }: { score: Score | null; text?: string }) {
  return (
    <div className="eval-row">
      <div className={'eval-chip' + (score && score.cp < 0 ? ' neg' : '')}>{score ? formatScore(score) : '…'}</div>
      <div className="eval-text">{text ?? 'Počítám…'}</div>
    </div>
  );
}

export function EvalBar({ score, flipped }: { score: Score | null; flipped?: boolean }) {
  const cp = score ? Math.max(-1000, Math.min(1000, score.cp)) : 0;
  const white = 50 + 50 * (2 / (1 + Math.exp(-cp / 250)) - 1);
  return (
    <div className={'evalbar' + (flipped ? ' flipped' : '')} aria-label="Hodnocení pozice">
      <div className="evalbar-white" style={{ height: white + '%' }} />
    </div>
  );
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="toggle">
      <span>{label}</span>
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
      <span className="toggle-ui" aria-hidden="true" />
    </label>
  );
}

export function Modal({ children }: { children: ReactNode }) {
  return (
    <div className="modal-bg">
      <div className="modal">{children}</div>
    </div>
  );
}

/** Avatar soupeře – fotka (trenéři) nebo emoji. */
export function BotAvatar({ bot }: { bot: Bot }) {
  if (bot.photo) return <img className="avatar-img" src={import.meta.env.BASE_URL + bot.photo} alt="" draggable={false} />;
  return <>{bot.avatar}</>;
}
